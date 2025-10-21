import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { db } from '../db.js';
import { tikTokOAuthTokens, creatorSocialAccounts, creatorProfiles, oauthStates } from '../../shared/schema.js';
import { tikTokApi, TikTokUserInfo, TikTokVideoInfo } from '../services/tiktok-api.js';
import { eq, and, sql, lt } from 'drizzle-orm';
import crypto from 'crypto';

/**
 * Get TikTok OAuth URL (returns JSON) - Working version used by TikTokIntegration component
 * Uses database-backed state storage for cross-browser reliability
 */
export async function getTikTokAuthUrl(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    if (!creatorId) {
      return res.status(400).json({ error: 'Creator ID is required' });
    }

    // Verify creator exists
    const creator = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.id, parseInt(creatorId)))
      .limit(1);

    if (creator.length === 0) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    // Generate redirect URI - use env var for production
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || 'https://distinkt.co/api/tiktok/callback';
    
    console.log(`🔗 [TIKTOK-AUTH] Generating auth URL for creator ${creatorId}`);
    console.log(`🔗 [TIKTOK-AUTH] Using redirect URI: ${redirectUri}`);
    
    // Generate auth URL with scopes
    const scopes = ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list'];
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, scopes);
    
    console.log(`🔗 [TIKTOK-AUTH] Generated auth URL with state: ${state}`);
    
    // Store state in database with 10-minute expiration (CSRF protection)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    await db.insert(oauthStates).values({
      state,
      provider: 'tiktok',
      creatorId: parseInt(creatorId),
      userId: creator[0].userId,
      expiresAt,
    });
    
    console.log(`✅ [TIKTOK-AUTH] State stored in database (expires in 10 minutes)`);
    
    // Return auth URL as JSON (frontend will handle redirect)
    return res.json({ 
      authUrl, 
      redirectUri,
      state 
    });
  } catch (error) {
    console.error('❌ [TIKTOK] Error generating auth URL:', error);
    return res.status(500).json({ error: 'Failed to generate authorization URL' });
  }
}

/**
 * Start TikTok OAuth flow - redirect user to TikTok (database-backed state storage)
 * Uses PostgreSQL instead of session cookies for cross-browser reliability (Safari ITP, Chrome 3P deprecation)
 */
export async function startTikTokOAuth(req: Request, res: Response) {
  try {
    // Verify user is authenticated
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Get creator ID from user
    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;

    // Generate redirect URI - use env var for production
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || 'https://distinkt.co/api/tiktok/oauth/callback';
    
    console.log(`🔗 [TIKTOK-AUTH] Starting OAuth flow for creator ${creatorId}`);
    console.log(`🔗 [TIKTOK-AUTH] Using redirect URI: ${redirectUri}`);
    
    // Start with basic scope, user can reauth later for more scopes
    const scopes = ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list'];
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, scopes);
    
    console.log(`🔗 [TIKTOK-AUTH] Generated auth URL with state: ${state}`);
    
    // Store state in database with 10-minute expiration (CSRF protection)
    // This eliminates reliance on session cookies for OAuth callback validation
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    await db.insert(oauthStates).values({
      state,
      provider: 'tiktok',
      creatorId,
      userId: req.user.id,
      expiresAt,
    });
    
    console.log(`✅ [TIKTOK-AUTH] State stored in database (expires in 10 minutes)`);
    
    // Redirect user to TikTok authorization page
    // No session.save() needed - state is in database
    return res.redirect(authUrl);
  } catch (error) {
    console.error('❌ [TIKTOK] Error starting OAuth:', error);
    return res.redirect('/creator-profile-edit?tab=integrations&tiktok=error&message=start_failed');
  }
}

/**
 * Handle TikTok OAuth callback (GET request from TikTok redirect) - database-backed state validation
 * No session cookies needed - validates state from PostgreSQL for cross-browser reliability
 */
export async function handleTikTokCallback(req: Request, res: Response) {
  console.log('🚨🚨🚨 [TT-CALLBACK] FUNCTION ENTRY - Handler called!');
  console.log('🚨🚨🚨 [TT-CALLBACK] URL:', req.originalUrl);
  console.log('🚨🚨🚨 [TT-CALLBACK] Query:', JSON.stringify(req.query));
  
  try {
    const { code, state, error: oauthError, error_description, log_id } = req.query;
    console.log('[TT CALLBACK] hit', { 
      hasCode: !!code, 
      state, 
      error: oauthError, 
      error_description, 
      log_id
    });

    // Handle TikTok errors
    if (oauthError) {
      console.error('❌ [TIKTOK-CALLBACK] OAuth error from TikTok:', oauthError);
      console.error('❌ [TIKTOK-CALLBACK] Error description:', error_description || 'none');
      console.error('❌ [TIKTOK-CALLBACK] TikTok log_id:', log_id || 'none');
      return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=${encodeURIComponent(String(error_description || oauthError))}`);
    }

    if (!code || !state) {
      console.error('❌ [TIKTOK-CALLBACK] Missing code or state');
      return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=missing_params`);
    }

    // Validate CSRF state from database (not session cookies)
    const [stateRecord] = await db.select()
      .from(oauthStates)
      .where(and(
        eq(oauthStates.state, state as string),
        eq(oauthStates.provider, 'tiktok')
      ))
      .limit(1);

    if (!stateRecord) {
      console.error('❌ [TIKTOK-CALLBACK] Invalid or expired state:', state);
      return res.status(400).send('Invalid or expired OAuth state - please try again');
    }

    // Check if state has expired
    if (new Date() > stateRecord.expiresAt) {
      console.error('❌ [TIKTOK-CALLBACK] Expired state:', { 
        state, 
        expiresAt: stateRecord.expiresAt,
        now: new Date() 
      });
      // Clean up expired state
      await db.delete(oauthStates).where(eq(oauthStates.id, stateRecord.id));
      return res.status(400).send('OAuth state expired - please try connecting again');
    }

    const creatorId = stateRecord.creatorId;
    
    if (!creatorId) {
      console.error('❌ [TIKTOK-CALLBACK] No creator ID in state record');
      return res.status(400).send('Invalid OAuth state - no creator ID');
    }

    console.log(`✅ [TIKTOK-CALLBACK] State validated from database for creator ${creatorId}`);

    // Delete state from database (one-time use)
    await db.delete(oauthStates).where(eq(oauthStates.id, stateRecord.id));

    // Exchange code for token
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || 'https://distinkt.co/api/tiktok/oauth/callback';
    console.log(`🔑 [TIKTOK-CALLBACK] Exchanging code for access token`);
    
    const tokenData = await tikTokApi.getAccessToken(code as string, redirectUri);
    console.log(`✅ [TIKTOK-CALLBACK] Successfully received access token`);
    
    // Fetch user info immediately to prove Display API works
    const userInfo = await tikTokApi.getUserInfo(tokenData.access_token);
    console.log(`✅ [TIKTOK-CALLBACK] Retrieved user info for @${userInfo.display_name}`);
    
    // Calculate expiry date
    const expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));

    // Mark any existing tokens as revoked for this creator
    await db.update(tikTokOAuthTokens)
      .set({ connectionStatus: 'revoked', updatedAt: new Date() })
      .where(eq(tikTokOAuthTokens.creatorId, creatorId));

    // Store new tokens
    await db.insert(tikTokOAuthTokens).values({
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
    });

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
    
    // Redirect back with success (working version uses ?tiktok=success)
    res.redirect(`/creator-profile-edit?tab=integrations&tiktok=success`);
  } catch (error) {
    console.error('❌ [TIKTOK-CALLBACK] Exchange failed:', error);
    console.error('❌ [TIKTOK-CALLBACK] Error details:', error instanceof Error ? error.message : String(error));
    
    // Extract error message for user feedback
    const errorMessage = error instanceof Error ? error.message : 'Connection failed';
    const encodedMessage = encodeURIComponent(errorMessage);
    
    return res.redirect(`/creator-profile-edit?tab=integrations&tiktok=error&message=${encodedMessage}`);
  }
}

/**
 * Get creator's TikTok profile information
 * Uses withTikTok wrapper for auto-refresh and error handling
 */
export async function getCreatorTikTokProfile(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    const id = parseInt(creatorId);
    
    // Import the wrapper function
    const { withTikTok, dbGetTokens, dbSaveTokens } = await import('../lib/tiktok-client.js');
    
    // Use withTikTok wrapper for automatic refresh + retry
    const userInfo = await withTikTok(
      id,
      dbGetTokens,
      dbSaveTokens,
      (accessToken) => tikTokApi.getUserInfo(accessToken)
    );

    console.log(`📊 [TIKTOK] Retrieved profile for creator ${creatorId}`);
    
    res.json({
      profile: userInfo,
      connectionStatus: 'active',
      lastSynced: new Date(),
    });
  } catch (error: any) {
    console.error('❌ [TIKTOK] Error getting profile:', error);
    
    // Handle specific error types
    if (error.needsReauth) {
      return res.status(error.status ?? 401).json({ 
        error: error.message,
        needsReauth: true 
      });
    }
    
    if (error.needsConnection) {
      return res.status(404).json({ 
        error: error.message,
        needsConnection: true 
      });
    }
    
    res.status(error.status ?? 500).json({ 
      error: error.message ?? 'Failed to get TikTok profile' 
    });
  }
}

/**
 * Get creator's TikTok videos
 * Uses withTikTok wrapper for auto-refresh and error handling
 */
export async function getCreatorTikTokVideos(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    const { cursor = '0', maxCount = '20' } = req.query;
    const id = parseInt(creatorId);
    
    // Import the wrapper function
    const { withTikTok, dbGetTokens, dbSaveTokens } = await import('../lib/tiktok-client.js');
    
    // Use withTikTok wrapper for automatic refresh + retry
    const videosData = await withTikTok(
      id,
      dbGetTokens,
      dbSaveTokens,
      (accessToken) => tikTokApi.getUserVideos(
        accessToken,
        parseInt(cursor as string),
        parseInt(maxCount as string)
      )
    );

    console.log(`🎥 [TIKTOK] Retrieved ${videosData.videos.length} videos for creator ${creatorId}`);
    
    res.json(videosData);
  } catch (error: any) {
    console.error('❌ [TIKTOK] Error getting videos:', error);
    
    // Handle specific error types
    if (error.needsReauth) {
      return res.status(error.status ?? 401).json({ 
        error: error.message,
        needsReauth: true 
      });
    }
    
    if (error.needsConnection) {
      return res.status(404).json({ 
        error: error.message,
        needsConnection: true 
      });
    }
    
    res.status(error.status ?? 500).json({ 
      error: error.message ?? 'Failed to get TikTok videos' 
    });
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
 * Calls TikTok's revoke API and clears local tokens
 * Be forgiving: if remote revoke fails, still remove locally
 */
export async function disconnectTikTokAccount(req: Request, res: Response) {
  try {
    const { creatorId } = req.params;
    
    // Get current token to revoke
    const [tokenRecord] = await db.select()
      .from(tikTokOAuthTokens)
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId)))
      .limit(1);
    
    // Try to revoke at TikTok (but don't fail if this errors)
    if (tokenRecord?.accessToken) {
      try {
        await tikTokApi.revokeToken(tokenRecord.accessToken);
        console.log(`✅ [TIKTOK] Successfully revoked token at TikTok`);
      } catch (revokeErr) {
        console.warn('⚠️ [TIKTOK] Remote revoke failed, continuing with local cleanup:', revokeErr);
      }
    }
    
    // Always deactivate tokens locally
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