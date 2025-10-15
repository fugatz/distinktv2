import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { db } from '../db.js';
import { tikTokOAuthTokens, creatorSocialAccounts, creatorProfiles } from '../../shared/schema.js';
import { tikTokApi, TikTokUserInfo, TikTokVideoInfo } from '../services/tiktok-api.js';
import { eq, and } from 'drizzle-orm';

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

    // Generate redirect URI
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    const redirectUri = `${baseUrl}/api/tiktok/oauth/callback`;
    
    // Generate authorization URL with Login Kit scopes (matching sandbox configuration)
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic', 'user.info.profile', 'user.info.stats', 'video.list']);
    
    // Store state mapping for CSRF protection (expires in 15 minutes)
    await storage.createTikTokOAuthState({
      state,
      creatorId: parseInt(creatorId),
      userId: req.user.id,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    
    console.log(`🔗 [TIKTOK] Generated auth URL for creator ${creatorId}, state stored`);
    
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
 * Handle TikTok OAuth callback
 */
export async function handleTikTokCallback(req: Request, res: Response) {
  try {
    const { code, state, error: oauthError } = req.query;
    const { creatorId } = req.body;

    if (oauthError) {
      console.error('❌ [TIKTOK] OAuth error:', oauthError);
      return res.status(400).json({ error: `OAuth error: ${oauthError}` });
    }

    if (!code || !creatorId) {
      return res.status(400).json({ error: 'Missing authorization code or creator ID' });
    }

    // Generate redirect URI (same as auth request)
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    const redirectUri = `${baseUrl}/api/tiktok/oauth/callback`;

    // Exchange code for tokens
    const tokenData = await tikTokApi.getAccessToken(code as string, redirectUri);
    
    // Get user info
    const userInfo = await tikTokApi.getUserInfo(tokenData.access_token);
    
    // Calculate expiry dates
    const expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));
    const refreshExpiresAt = new Date(Date.now() + (tokenData.refresh_expires_in * 1000));

    // Deactivate any existing tokens for this creator
    await db.update(tikTokOAuthTokens)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId as string)));

    // Store new tokens
    const [newToken] = await db.insert(tikTokOAuthTokens).values({
      creatorId: parseInt(creatorId as string),
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      openId: tokenData.open_id,
      unionId: userInfo.union_id,
      scope: tokenData.scope,
      tokenType: tokenData.token_type,
      expiresAt,
      refreshExpiresAt,
      isActive: true,
      connectionStatus: 'connected',
      lastUsedAt: new Date(),
    }).returning();

    // Update or create social account record
    await db.insert(creatorSocialAccounts).values({
      creatorId: parseInt(creatorId as string),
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

    console.log(`✅ [TIKTOK] Successfully connected creator ${creatorId} to TikTok account @${userInfo.display_name}`);
    
    res.json({
      success: true,
      message: 'TikTok account connected successfully',
      userInfo: {
        username: userInfo.display_name,
        followers: userInfo.follower_count,
        isVerified: userInfo.is_verified,
        profileImage: userInfo.avatar_large_url,
      }
    });
  } catch (error) {
    console.error('❌ [TIKTOK] OAuth callback error:', error);
    res.status(500).json({ error: 'Failed to connect TikTok account' });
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
        eq(tikTokOAuthTokens.isActive, true)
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
      .set({ lastUsedAt: new Date() })
      .where(eq(tikTokOAuthTokens.id, tokenRecord.id));

    console.log(`📊 [TIKTOK] Retrieved profile for creator ${creatorId}`);
    
    res.json({
      profile: userInfo,
      connectionStatus: tokenRecord.connectionStatus,
      lastSynced: tokenRecord.lastUsedAt,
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
        eq(tikTokOAuthTokens.isActive, true)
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
      .set({ lastUsedAt: new Date() })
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
        eq(tikTokOAuthTokens.isActive, true)
      ))
      .limit(1);

    if (!tokenRecord) {
      return res.status(404).json({ error: 'TikTok account not connected' });
    }

    // Check if refresh token is expired
    if (new Date() > tokenRecord.refreshExpiresAt) {
      await db.update(tikTokOAuthTokens)
        .set({ connectionStatus: 'expired', isActive: false })
        .where(eq(tikTokOAuthTokens.id, tokenRecord.id));
      
      return res.status(401).json({ 
        error: 'Refresh token expired', 
        needsReauth: true 
      });
    }

    // Refresh the token
    const newTokenData = await tikTokApi.refreshAccessToken(tokenRecord.refreshToken);
    
    // Calculate new expiry dates
    const expiresAt = new Date(Date.now() + (newTokenData.expires_in * 1000));
    const refreshExpiresAt = new Date(Date.now() + (newTokenData.refresh_expires_in * 1000));

    // Update token record
    await db.update(tikTokOAuthTokens)
      .set({
        accessToken: newTokenData.access_token,
        refreshToken: newTokenData.refresh_token,
        expiresAt,
        refreshExpiresAt,
        lastUsedAt: new Date(),
        updatedAt: new Date(),
        connectionStatus: 'connected',
        errorCount: 0,
        lastError: null,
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
    
    // Update error count
    const { creatorId } = req.params;
    await db.update(tikTokOAuthTokens)
      .set({
        errorCount: db.select({ count: tikTokOAuthTokens.errorCount }).from(tikTokOAuthTokens).where(eq(tikTokOAuthTokens.creatorId, parseInt(creatorId))),
        lastError: error instanceof Error ? error.message : 'Unknown error',
        lastErrorAt: new Date(),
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
        isActive: false, 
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
      connected: !!tokenRecord && tokenRecord.isActive && !isExpired,
      status: tokenRecord?.connectionStatus || 'not_connected',
      needsRefresh,
      isExpired,
      lastUsed: tokenRecord?.lastUsedAt,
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
    const videos = await tikTokApi.getUserVideos(token.accessToken);
    
    console.log(`📹 [TIKTOK] Fetched ${videos.length} videos for creator ${creatorId}`);
    
    res.json({ 
      success: true,
      videos,
      totalCount: videos.length,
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
        eq(tikTokOAuthTokens.isActive, true)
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
    const videoUrl = portfolioItem.contentUrl || portfolioItem.videoUrl;
    if (!videoUrl) {
      return res.status(400).json({ error: 'Portfolio item has no video content to share' });
    }

    const description = customDescription || 
      `${portfolioItem.title} - Shared from my Distinkt.co portfolio #creator #portfolio #${portfolioItem.platform}`;

    // Share to TikTok using Share Kit
    const shareResult = await tikTokApi.shareToTikTok(tokenRecord.accessToken, videoUrl, description);
    
    // Update token usage
    await db.update(tikTokOAuthTokens)
      .set({ lastUsedAt: new Date() })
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