import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { db } from '../db.js';
import { tikTokOAuthTokens, creatorSocialAccounts, creatorProfiles } from '../../shared/schema.js';
import { tikTokApi, TikTokUserInfo, TikTokVideoInfo } from '../services/tiktok-api.js';
import { eq, and, sql } from 'drizzle-orm';

/**
 * Generate TikTok OAuth authorization URL
 */
export async function getTikTokAuthUrl(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    if (!creatorId) {
      return res.status(400).json({ error: 'Creator ID is required' });
    }

    // Verify creator exists and user has access
    const creator = await db.select().from(creatorProfiles).where(eq(creatorProfiles.id, parseInt(creatorId))).limit(1);
    if (creator.length === 0) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    // Verify user is authenticated
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Generate redirect URI - prioritize explicit TIKTOK_REDIRECT_URI for production
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || (() => {
      const baseUrl = process.env.REPLIT_DOMAINS 
        ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
        : `http://localhost:${process.env.PORT || 5000}`;
      return `${baseUrl}/api/tiktok/oauth/callback`;
    })();
    
    console.log(`🔗 [TIKTOK-AUTH] Starting OAuth flow for creator ${creatorId}`);
    console.log(`🔗 [TIKTOK-AUTH] TIKTOK_REDIRECT_URI env: ${process.env.TIKTOK_REDIRECT_URI ? 'SET' : 'NOT SET'}`);
    console.log(`🔗 [TIKTOK-AUTH] Using redirect URI: ${redirectUri}`);
    console.log(`🔗 [TIKTOK-AUTH] Environment: NODE_ENV=${process.env.NODE_ENV}, REPLIT_DOMAINS=${process.env.REPLIT_DOMAINS}`);
    
    // Generate authorization URL with Login Kit scopes (matching sandbox configuration)
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list']);
    
    console.log(`🔗 [TIKTOK-AUTH] Generated auth URL with state: ${state}`);
    console.log(`🔗 [TIKTOK-AUTH] Auth URL: ${authUrl.substring(0, 100)}...`);
    
    // Store state mapping for CSRF protection (expires in 15 minutes)
    await storage.createTikTokOAuthState({
      state,
      creatorId: parseInt(creatorId),
      userId: req.user.id,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    
    console.log(`🔗 [TIKTOK-AUTH] State stored in database, expires in 15 minutes`);
    
    res.json({ 
      authUrl, // Return just the URL string, not the object
      state, // Return state for frontend reference (optional)
      redirectUri,
      creatorId: parseInt(creatorId)
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error generating auth URL:', error);
    res.status(500).json({ error: 'Failed to generate authorization URL' });
  }
}

/**
 * Handle TikTok OAuth callback (GET request from TikTok redirect)
 */
export async function handleTikTokCallback(req: Request, res: Response) {
  // ULTRA CRITICAL: Log IMMEDIATELY before anything else
  console.log('🚨🚨🚨 [TT-CALLBACK] FUNCTION ENTRY - Handler called!');
  console.log('🚨🚨🚨 [TT-CALLBACK] URL:', req.originalUrl);
  console.log('🚨🚨🚨 [TT-CALLBACK] Query:', JSON.stringify(req.query));
  console.log('🚨🚨🚨 [TT-CALLBACK] Method:', req.method);
  
  try {
    // Enhanced logging per guide - catch ALL callback attempts
    const { code, state, error: oauthError, error_description, log_id } = req.query;
    console.log('[TT CALLBACK] hit', { 
      hasCode: !!code, 
      state, 
      error: oauthError, 
      error_description, 
      log_id, 
      url: req.originalUrl,
      userAgent: req.get('user-agent'),
      hasSession: !!req.session,
      isAuthenticated: !!(req as any).isAuthenticated?.()
    });
    
    console.log(`🔙 [TIKTOK-CALLBACK] Received callback from TikTok`);
    console.log(`🔙 [TIKTOK-CALLBACK] Full query params:`, JSON.stringify(req.query, null, 2));
    console.log(`🔙 [TIKTOK-CALLBACK] Request URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);

    if (oauthError) {
      console.error('❌ [TIKTOK-CALLBACK] OAuth error from TikTok:', oauthError);
      console.error('❌ [TIKTOK-CALLBACK] Error description:', error_description || 'none');
      console.error('❌ [TIKTOK-CALLBACK] TikTok log_id:', log_id || 'none'); // Critical for debugging with TikTok support
      console.error('❌ [TIKTOK-CALLBACK] Full error details:', JSON.stringify(req.query, null, 2));
      
      // Surface ALL TikTok error details in URL for debugging
      return res.redirect(`/creator-profile-edit?tab=integrations&tt_error=${encodeURIComponent(String(oauthError))}&desc=${encodeURIComponent(String(error_description || ''))}&log_id=${encodeURIComponent(String(log_id || ''))}`);
    }

    if (!code) {
      console.error('❌ [TIKTOK-CALLBACK] Missing authorization code');
      return res.redirect(`/creator-profile-edit?tab=integrations&tt_error=no_code`);
    }

    if (!state) {
      console.error('❌ [TIKTOK-CALLBACK] Missing state parameter');
      return res.redirect(`/creator-profile-edit?tab=integrations&tt_error=csrf_failed`);
    }

    // Validate state and get creator ID from database
    console.log(`🔍 [TIKTOK-CALLBACK] Looking up state in database: ${state}`);
    const stateRecord = await storage.getTikTokOAuthState(state as string);
    
    if (!stateRecord) {
      console.error('❌ [TIKTOK-CALLBACK] Invalid state - not found in database');
      console.error('❌ [TIKTOK-CALLBACK] State value was:', state);
      return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=invalid_state`);
    }

    // Check if state is expired
    if (new Date() > stateRecord.expiresAt) {
      console.error('❌ [TIKTOK-CALLBACK] State expired');
      return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=state_expired`);
    }

    // Check if state was already used
    if (stateRecord.used) {
      console.error('❌ [TIKTOK-CALLBACK] State already used');
      return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=state_reused`);
    }

    // Mark state as used
    await storage.markTikTokOAuthStateUsed(state as string);
    console.log(`✅ [TIKTOK-CALLBACK] State validated successfully`);

    const creatorId = stateRecord.creatorId;
    console.log(`✅ [TIKTOK-CALLBACK] Creator ID from state: ${creatorId}`);

    // Generate redirect URI (same as auth request) - prioritize explicit TIKTOK_REDIRECT_URI for production
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || (() => {
      const baseUrl = process.env.REPLIT_DOMAINS 
        ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
        : `http://localhost:${process.env.PORT || 5000}`;
      return `${baseUrl}/api/tiktok/oauth/callback`;
    })();

    console.log(`🔑 [TIKTOK-CALLBACK] Exchanging code for access token`);
    console.log(`🔑 [TIKTOK-CALLBACK] Using redirect URI for token exchange: ${redirectUri}`);
    console.log(`🔑 [TIKTOK-CALLBACK] Code length: ${(code as string).length}`);

    // Exchange code for tokens
    const tokenData = await tikTokApi.getAccessToken(code as string, redirectUri);
    console.log(`✅ [TIKTOK-CALLBACK] Successfully received access token`);
    
    // Get user info
    const userInfo = await tikTokApi.getUserInfo(tokenData.access_token);
    
    // Calculate expiry date
    const expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));

    // Mark any existing tokens as revoked for this creator
    await db.update(tikTokOAuthTokens)
      .set({ connectionStatus: 'revoked', updatedAt: new Date() })
      .where(eq(tikTokOAuthTokens.creatorId, creatorId));

    // Store new tokens
    const [newToken] = await db.insert(tikTokOAuthTokens).values({
      creatorId,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      tikTokUserId: tokenData.open_id,
      tikTokUsername: userInfo.username || userInfo.display_name,
      tikTokDisplayName: userInfo.display_name,
      tikTokAvatarUrl: userInfo.avatar_large_url,
      scope: tokenData.scope.split(','),
      tokenType: tokenData.token_type,
      expiresIn: tokenData.expires_in,
      expiresAt,
      connectionStatus: 'active',
      lastRefreshedAt: new Date(),
    }).returning();

    // Update or create social account record
    await db.insert(creatorSocialAccounts).values({
      creatorId,
      platform: 'tiktok',
      username: userInfo.display_name,
      profileUrl: userInfo.profile_deep_link,
      profileImageUrl: userInfo.avatar_large_url,
      platformUserId: userInfo.open_id,
      followers: userInfo.follower_count,
      following: userInfo.following_count,
      totalPosts: userInfo.video_count,
      platformMetrics: {
        likes_count: userInfo.likes_count,
        is_verified: userInfo.is_verified,
        bio_description: userInfo.bio_description,
      },
      isVerified: userInfo.is_verified,
      accountStatus: 'active',
      lastSyncedAt: new Date(),
    }).onConflictDoUpdate({
      target: [creatorSocialAccounts.creatorId, creatorSocialAccounts.platform],
      set: {
        username: userInfo.display_name,
        profileUrl: userInfo.profile_deep_link,
        profileImageUrl: userInfo.avatar_large_url,
        platformUserId: userInfo.open_id,
        followers: userInfo.follower_count,
        following: userInfo.following_count,
        totalPosts: userInfo.video_count,
        platformMetrics: {
          likes_count: userInfo.likes_count,
          is_verified: userInfo.is_verified,
          bio_description: userInfo.bio_description,
        },
        isVerified: userInfo.is_verified,
        lastSyncedAt: new Date(),
        updatedAt: new Date(),
      }
    });

    console.log(`✅ [TIKTOK-CALLBACK] Successfully connected creator ${creatorId} to TikTok account @${userInfo.display_name}`);
    
    // Redirect back to profile edit page with success message
    // Use full page redirect (recommended by TikTok to avoid cookie/popup issues)
    res.redirect(`/creator-profile-edit?tab=integrations&tiktok=success`);
  } catch (error) {
    console.error('❌ [TIKTOK-CALLBACK] OAuth callback error:', error);
    console.error('❌ [TIKTOK-CALLBACK] Error type:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('❌ [TIKTOK-CALLBACK] Error message:', error instanceof Error ? error.message : String(error));
    console.error('❌ [TIKTOK-CALLBACK] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    
    const errorMessage = error instanceof Error ? error.message : 'connection_failed';
    res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=${encodeURIComponent(errorMessage)}`);
  }
}

/**
 * Get creator's TikTok profile information
 */
export async function getCreatorTikTokProfile(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    // Get active token
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(and(
        eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)),
        eq(tikTokOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (!tokenRecord) {
      return res.status(404).json({ error: 'TikTok account not connected' });
    }

    // Check if token is expired
    if (new Date() > tokenRecord.expiresAt) {
      return res.status(401).json({ error: 'TikTok token expired', needsReauth: true });
    }

    // Get fresh user info
    const userInfo = await tikTokApi.getUserInfo(tokenRecord.accessToken);
    
    // Update last used time
    await db.update(tikTokOAuthTokens)
      .set({ lastRefreshedAt: new Date() })
      .where(eq(tikTokOAuthTokens.id, tokenRecord.id));

    console.log(`📊 [TIKTOK] Retrieved profile for creator ${creatorId}`);
    
    res.json({
      profile: userInfo,
      connectionStatus: tokenRecord.connectionStatus,
      lastSynced: tokenRecord.lastRefreshedAt,
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error getting profile:', error);
    res.status(500).json({ error: 'Failed to get TikTok profile' });
  }
}

/**
 * Get creator's TikTok videos
 */
export async function getCreatorTikTokVideos(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    const { cursor = '0', maxCount = '20' } = req.query;
    
    // Get active token
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(and(
        eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)),
        eq(tikTokOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (!tokenRecord) {
      return res.status(404).json({ error: 'TikTok account not connected' });
    }

    // Check if token is expired
    if (new Date() > tokenRecord.expiresAt) {
      return res.status(401).json({ error: 'TikTok token expired', needsReauth: true });
    }

    // Get videos
    const videosData = await tikTokApi.getUserVideos(
      tokenRecord.accessToken,
      parseInt(cursor as string),
      parseInt(maxCount as string)
    );
    
    // Update last used time
    await db.update(tikTokOAuthTokens)
      .set({ lastRefreshedAt: new Date() })
      .where(eq(tikTokOAuthTokens.id, tokenRecord.id));

    console.log(`🎥 [TIKTOK] Retrieved ${videosData.videos.length} videos for creator ${creatorId}`);
    
    res.json(videosData);
  } catch (error) {
    console.error('❌ [TIKTOK] Error getting videos:', error);
    res.status(500).json({ error: 'Failed to get TikTok videos' });
  }
}

/**
 * Refresh TikTok access token
 */
export async function refreshTikTokToken(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    // Get active token
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(and(
        eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)),
        eq(tikTokOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (!tokenRecord) {
      return res.status(404).json({ error: 'TikTok account not connected' });
    }

    // Refresh the token
    const newTokenData = await tikTokApi.refreshAccessToken(tokenRecord.refreshToken);
    
    // Calculate new expiry date
    const expiresAt = new Date(Date.now() + (newTokenData.expires_in * 1000));

    // Update token record
    await db.update(tikTokOAuthTokens)
      .set({
        accessToken: newTokenData.access_token,
        refreshToken: newTokenData.refresh_token,
        expiresIn: newTokenData.expires_in,
        expiresAt,
        lastRefreshedAt: new Date(),
        updatedAt: new Date(),
        connectionStatus: 'active',
        refreshAttempts: 0,
        lastErrorMessage: null,
      })
      .where(eq(tikTokOAuthTokens.id, tokenRecord.id));

    console.log(`🔄 [TIKTOK] Token refreshed for creator ${creatorId}`);
    
    res.json({
      success: true,
      message: 'Token refreshed successfully',
      expiresAt,
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Token refresh error:', error);
    
    // Update error info
    const { creatorId } = req.params;
    await db.update(tikTokOAuthTokens)
      .set({
        refreshAttempts: sql`${tikTokOAuthTokens.refreshAttempts} + 1`,
        lastErrorMessage: error instanceof Error ? error.message : 'Unknown error',
        updatedAt: new Date(),
      })
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)));
    
    res.status(500).json({ error: 'Failed to refresh token' });
  }
}

/**
 * Disconnect TikTok account
 */
export async function disconnectTikTokAccount(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    // Deactivate tokens
    await db.update(tikTokOAuthTokens)
      .set({ 
        connectionStatus: 'revoked',
        updatedAt: new Date(),
      })
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)));

    // Update social account status
    await db.update(creatorSocialAccounts)
      .set({ 
        accountStatus: 'inactive',
        syncEnabled: false,
        updatedAt: new Date(),
      })
      .where(and(
        eq(creatorSocialAccounts.creatorId, parseInt(creatorId)),
        eq(creatorSocialAccounts.platform, 'tiktok')
      ));

    console.log(`🔌 [TIKTOK] Disconnected TikTok account for creator ${creatorId}`);
    
    res.json({
      success: true,
      message: 'TikTok account disconnected successfully'
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect TikTok account' });
  }
}

/**
 * Get TikTok connection status for creator
 */
export async function getTikTokConnectionStatus(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    // Get active token and social account
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)))
      .limit(1);

    const [socialAccount] = await db.select()
      .from(creatorSocialAccounts)
      .where(and(
        eq(creatorSocialAccounts.creatorId, parseInt(creatorId)),
        eq(creatorSocialAccounts.platform, 'tiktok')
      ))
      .limit(1);

    if (!tokenRecord && !socialAccount) {
      return res.json({
        connected: false,
        status: 'not_connected'
      });
    }

    const isExpired = tokenRecord ? new Date() > tokenRecord.expiresAt : false;
    const needsRefresh = tokenRecord ? new Date() > new Date(tokenRecord.expiresAt.getTime() - 24 * 60 * 60 * 1000) : false; // Refresh if expires within 24h

    res.json({
      connected: !!tokenRecord && tokenRecord.connectionStatus === 'active' && !isExpired,
      status: tokenRecord?.connectionStatus || 'not_connected',
      needsRefresh,
      isExpired,
      lastUsed: tokenRecord?.lastRefreshedAt,
      account: socialAccount ? {
        username: socialAccount.username,
        followers: socialAccount.followers,
        isVerified: socialAccount.isVerified,
        profileImage: socialAccount.profileImageUrl,
        lastSynced: socialAccount.lastSyncedAt,
      } : null,
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error checking connection status:', error);
    res.status(500).json({ error: 'Failed to check connection status' });
  }
}

/**
 * Get user's TikTok videos using Display API - simple version
 */
export async function getUserVideos(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    if (!creatorId) {
      return res.status(400).json({ error: 'Creator ID is required' });
    }

    // Get creator's TikTok tokens
    const tokens = await db.select().from(tikTokOAuthTokens)
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)))
      .limit(1);

    if (tokens.length === 0) {
      return res.status(404).json({ 
        error: 'TikTok account not connected',
        message: 'Please connect your TikTok account first'
      });
    }

    const token = tokens[0];
    
    // Check if token is still valid
    if (token.expiresAt && new Date() > token.expiresAt) {
      return res.status(401).json({ 
        error: 'TikTok token expired',
        message: 'Please reconnect your TikTok account'
      });
    }

    // Fetch user's videos using Display API
    const videosResponse = await tikTokApi.getUserVideos(token.accessToken);
    
    console.log(`📹 [TIKTOK] Fetched ${videosResponse.videos?.length || 0} videos for creator ${creatorId}`);
    
    res.json({ 
      success: true,
      videos: videosResponse.videos || [],
      totalCount: videosResponse.videos?.length || 0,
      hasMore: videosResponse.has_more || false,
      cursor: videosResponse.cursor,
      creatorId: parseInt(creatorId)
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error fetching user videos:', error);
    res.status(500).json({ error: 'Failed to fetch TikTok videos' });
  }
}

/**
 * Get TikTok connection status for a creator - simple version
 */
export async function getConnectionStatus(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    if (!creatorId) {
      return res.status(400).json({ error: 'Creator ID is required' });
    }

    // Check if creator has TikTok tokens
    const tokens = await db.select().from(tikTokOAuthTokens)
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)))
      .limit(1);

    if (tokens.length === 0) {
      return res.json({
        connected: false,
        status: 'not_connected',
        message: 'TikTok account not connected'
      });
    }

    const token = tokens[0];
    
    // Check token validity
    const isExpired = token.expiresAt && new Date() > token.expiresAt;
    
    if (isExpired) {
      return res.json({
        connected: false,
        status: 'token_expired',
        message: 'TikTok token has expired, please reconnect',
        expiredAt: token.expiresAt
      });
    }

    res.json({
      connected: true,
      status: 'connected',
      username: token.tikTokUsername || null,
      connectedAt: token.createdAt,
      expiresAt: token.expiresAt,
      scopes: token.scope || []
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error checking connection status:', error);
    res.status(500).json({ error: 'Failed to check TikTok connection status' });
  }
}

/**
 * Share portfolio item to TikTok (Share Kit functionality)
 */
export async function sharePortfolioToTikTok(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    const { portfolioItemId, customDescription } = req.body;
    
    if (!portfolioItemId) {
      return res.status(400).json({ error: 'Portfolio item ID is required' });
    }

    // Verify creator exists and user has access
    const creator = await db.select().from(creatorProfiles).where(eq(creatorProfiles.id, parseInt(creatorId))).limit(1);
    if (creator.length === 0) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    // Get portfolio item to share
    const portfolioItem = await storage.getCreatorPortfolioItem(parseInt(portfolioItemId));
    if (!portfolioItem) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    // Get active TikTok token
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(and(
        eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)),
        eq(tikTokOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (!tokenRecord) {
      return res.status(401).json({ 
        error: 'TikTok account not connected',
        needsConnection: true 
      });
    }

    // Check if token is expired
    if (new Date() > tokenRecord.expiresAt) {
      return res.status(401).json({ 
        error: 'TikTok token expired',
        needsRefresh: true 
      });
    }

    // Prepare content for sharing
    const videoUrl = portfolioItem.contentUrl;
    if (!videoUrl) {
      return res.status(400).json({ error: 'Portfolio item has no video content to share' });
    }

    const description = customDescription || 
      `${portfolioItem.title} - Shared from my Distinkt.co portfolio #creator #portfolio #${portfolioItem.platform}`;

    // Share to TikTok using Share Kit
    const shareResult = await tikTokApi.shareToTikTok(tokenRecord.accessToken, videoUrl, description);
    
    // Update token usage
    await db.update(tikTokOAuthTokens)
      .set({ lastRefreshedAt: new Date() })
      .where(eq(tikTokOAuthTokens.id, tokenRecord.id));

    console.log(`📤 [TIKTOK] Successfully shared portfolio item ${portfolioItemId} to TikTok for creator ${creatorId}`);
    
    res.json({
      success: true,
      message: 'Portfolio item shared to TikTok successfully',
      shareResult
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error sharing to TikTok:', error);
    res.status(500).json({ 
      error: 'Failed to share portfolio item to TikTok',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}