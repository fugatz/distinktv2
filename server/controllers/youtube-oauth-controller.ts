import { Request, Response } from 'express';
import { db } from '../db.js';
import { youTubeOAuthTokens, creatorProfiles, platformSyncedContent } from '../../shared/schema.js';
import { youtubeOAuthApi } from '../services/youtube-oauth-api.js';
import { eq, and } from 'drizzle-orm';

// Extend session type for YouTube OAuth
declare module "express-session" {
  interface SessionData {
    youtubeState?: string;
    youtubeCreatorId?: number;
  }
}

/**
 * Get the appropriate redirect URI for the current environment
 */
function getYouTubeRedirectUri(req: Request): string {
  // 1. Explicit environment variable takes precedence
  if (process.env.YOUTUBE_REDIRECT_URI) {
    return process.env.YOUTUBE_REDIRECT_URI;
  }

  // 2. Production domain
  if (req.hostname === 'distinkt.co' || req.hostname === 'www.distinkt.co') {
    return 'https://distinkt.co/api/youtube/oauth/callback';
  }

  // 3. Replit environment
  if (process.env.REPL_SLUG && process.env.REPL_OWNER) {
    return `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co/api/youtube/oauth/callback`;
  }

  // 4. Fallback for local development
  const protocol = req.protocol || 'http';
  const host = req.get('host') || 'localhost:5000';
  return `${protocol}://${host}/api/youtube/oauth/callback`;
}

/**
 * Start YouTube OAuth flow - redirect user to Google
 */
export async function startYouTubeOAuth(req: Request, res: Response) {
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

    console.log(`🔗 [YOUTUBE-AUTH] Starting OAuth flow for creator ${creatorId}`);
    
    // Generate redirect URI using environment-aware helper
    const redirectUri = getYouTubeRedirectUri(req);
    
    console.log(`🔗 [YOUTUBE-AUTH] Using redirect URI: ${redirectUri}`);
    
    // Clear any old state before generating new one
    delete req.session.youtubeState;
    delete req.session.youtubeCreatorId;
    
    // Generate auth URL with state for CSRF protection
    const { authUrl, state } = youtubeOAuthApi.generateAuthUrl(redirectUri);
    
    console.log(`🔗 [YOUTUBE-AUTH] Generated auth URL with state: ${state}`);
    
    // Store state in session (CSRF protection)
    req.session.youtubeState = state;
    req.session.youtubeCreatorId = creatorId;
    
    console.log(`🔗 [YOUTUBE-AUTH] State stored in session`);
    
    // Save session before redirect to ensure state is persisted
    req.session.save((err) => {
      if (err) {
        console.error('❌ [YOUTUBE-AUTH] Session save error:', err);
        return res.redirect('/creator-profile-edit?tab=integrations&yt_error=session_save_failed');
      }
      console.log(`✅ [YOUTUBE-AUTH] Session saved, redirecting to Google`);
      return res.redirect(authUrl);
    });
  } catch (error: any) {
    console.error('❌ [YOUTUBE] Error starting OAuth:', error);
    return res.redirect('/creator-profile-edit?tab=integrations&yt_error=start_failed');
  }
}

/**
 * Handle YouTube OAuth callback (GET request from Google redirect)
 */
export async function handleYouTubeCallback(req: Request, res: Response) {
  console.log('🚨 [YT-CALLBACK] Handler called');
  console.log('🚨 [YT-CALLBACK] URL:', req.originalUrl);
  console.log('🚨 [YT-CALLBACK] Query:', JSON.stringify(req.query));
  
  try {
    const { code, state, error: oauthError, error_description } = req.query;
    
    console.log('[YT CALLBACK] hit', {
      hasCode: !!code,
      state,
      error: oauthError,
      error_description,
      hasSession: !!req.session,
      sessionState: req.session.youtubeState,
      sessionCreatorId: req.session.youtubeCreatorId
    });

    // Handle OAuth errors
    if (oauthError) {
      console.error('❌ [YOUTUBE-CALLBACK] OAuth error from Google:', oauthError);
      console.error('❌ [YOUTUBE-CALLBACK] Error description:', error_description || 'none');
      return res.redirect(`/creator-profile-edit?tab=integrations&yt_error=${encodeURIComponent(String(oauthError))}&desc=${encodeURIComponent(String(error_description || ''))}`);
    }

    if (!code || !state) {
      console.error('❌ [YOUTUBE-CALLBACK] Missing code or state');
      return res.redirect(`/creator-profile-edit?tab=integrations&yt_error=missing_params`);
    }

    // Validate CSRF state from session
    const expectedState = req.session.youtubeState;
    const creatorId = req.session.youtubeCreatorId;

    if (!expectedState || !creatorId) {
      console.error('❌ [YOUTUBE-CALLBACK] No state in session');
      return res.status(400).send('CSRF state mismatch - session expired');
    }

    if (state !== expectedState) {
      console.error('❌ [YOUTUBE-CALLBACK] State mismatch:', { expected: expectedState, received: state });
      return res.status(400).send('CSRF state mismatch');
    }

    console.log(`✅ [YOUTUBE-CALLBACK] State validated from session for creator ${creatorId}`);

    // Clear state from session (one-time use)
    delete req.session.youtubeState;
    delete req.session.youtubeCreatorId;

    // Exchange code for token using the same redirect URI as authorization
    const redirectUri = getYouTubeRedirectUri(req);
    
    console.log(`🔑 [YOUTUBE-CALLBACK] Exchanging code for access token`);
    
    const tokenData = await youtubeOAuthApi.getAccessToken(code as string, redirectUri);
    console.log(`✅ [YOUTUBE-CALLBACK] Successfully received access token`);
    console.log(`🔐 [YOUTUBE-CALLBACK] Granted scopes: ${tokenData.scope}`);
    
    // Fetch channel info immediately
    let channelInfo;
    try {
      channelInfo = await youtubeOAuthApi.getChannelInfo(tokenData.access_token);
      console.log(`✅ [YOUTUBE-CALLBACK] Retrieved channel info for ${channelInfo.title}`);
    } catch (channelError: any) {
      console.error('❌ [YOUTUBE-CALLBACK] Channel info fetch failed:', channelError.message);
      console.error('🔐 [YOUTUBE-CALLBACK] This usually means scopes are not configured in Google Cloud Console');
      console.error('🔐 [YOUTUBE-CALLBACK] Required scopes: https://www.googleapis.com/auth/youtube.readonly');
      console.error('🔐 [YOUTUBE-CALLBACK] Granted scopes:', tokenData.scope);
      throw new Error(`Failed to fetch channel info: ${channelError.message}`);
    }
    
    // Calculate expiry date
    const expiresAt = new Date(Date.now() + (tokenData.expires_in * 1000));

    // Mark any existing tokens as revoked for this creator
    await db.update(youTubeOAuthTokens)
      .set({ connectionStatus: 'revoked', updatedAt: new Date() })
      .where(eq(youTubeOAuthTokens.creatorId, creatorId));

    // Store new tokens
    await db.insert(youTubeOAuthTokens).values({
      creatorId,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      youtubeChannelId: channelInfo.id,
      youtubeChannelTitle: channelInfo.title,
      youtubeChannelCustomUrl: channelInfo.customUrl,
      youtubeChannelThumbnail: channelInfo.thumbnailUrl,
      scope: tokenData.scope.split(' '),
      tokenType: tokenData.token_type,
      expiresIn: tokenData.expires_in,
      expiresAt,
      connectionStatus: 'active',
      lastRefreshedAt: new Date(),
    });

    console.log(`✅ [YOUTUBE-CALLBACK] Tokens stored, redirecting to profile edit`);
    
    // Redirect back to profile edit page with success
    return res.redirect('/creator-profile-edit?tab=integrations&yt_success=true');
  } catch (error: any) {
    console.error('❌ [YOUTUBE-CALLBACK] Error:', error);
    return res.redirect(`/creator-profile-edit?tab=integrations&yt_error=callback_failed&desc=${encodeURIComponent(error.message)}`);
  }
}

/**
 * Disconnect YouTube account
 */
export async function disconnectYouTube(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;

    // Get current active token
    const tokenRecord = await db.select().from(youTubeOAuthTokens)
      .where(and(
        eq(youTubeOAuthTokens.creatorId, creatorId),
        eq(youTubeOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    // Revoke token with Google
    if (tokenRecord.length > 0 && tokenRecord[0].accessToken) {
      await youtubeOAuthApi.revokeToken(tokenRecord[0].accessToken);
    }

    // Mark tokens as revoked
    await db.update(youTubeOAuthTokens)
      .set({ connectionStatus: 'revoked', updatedAt: new Date() })
      .where(eq(youTubeOAuthTokens.creatorId, creatorId));

    // Delete all YouTube synced content for this creator
    await db.delete(platformSyncedContent)
      .where(and(
        eq(platformSyncedContent.creatorId, creatorId),
        eq(platformSyncedContent.platform, 'youtube')
      ));

    return res.json({ message: 'YouTube disconnected successfully' });
  } catch (error: any) {
    console.error('❌ [YOUTUBE] Disconnect error:', error);
    return res.status(500).json({
      error: 'Failed to disconnect YouTube',
      message: error.message
    });
  }
}

/**
 * Refresh YouTube access token
 */
export async function refreshYouTubeToken(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;

    // Get current active token
    const tokenRecord = await db.select().from(youTubeOAuthTokens)
      .where(and(
        eq(youTubeOAuthTokens.creatorId, creatorId),
        eq(youTubeOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (tokenRecord.length === 0 || !tokenRecord[0].refreshToken) {
      return res.status(404).json({ error: 'No active YouTube connection found' });
    }

    console.log(`🔄 [YOUTUBE] Refreshing token for creator ${creatorId}`);

    // Refresh the token
    const newTokenData = await youtubeOAuthApi.refreshAccessToken(tokenRecord[0].refreshToken);

    // Update stored tokens
    const expiresAt = new Date(Date.now() + (newTokenData.expires_in * 1000));
    
    await db.update(youTubeOAuthTokens)
      .set({
        accessToken: newTokenData.access_token,
        refreshToken: newTokenData.refresh_token || tokenRecord[0].refreshToken,
        expiresIn: newTokenData.expires_in,
        expiresAt,
        lastRefreshedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(youTubeOAuthTokens.id, tokenRecord[0].id));

    console.log(`✅ [YOUTUBE] Token refreshed successfully`);

    return res.json({ message: 'Token refreshed successfully' });
  } catch (error: any) {
    console.error('❌ [YOUTUBE] Token refresh error:', error);
    return res.status(500).json({
      error: 'Failed to refresh token',
      message: error.message
    });
  }
}

/**
 * Get YouTube connection status
 */
export async function getYouTubeConnectionStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;

    // Get current active token
    const tokenRecord = await db.select().from(youTubeOAuthTokens)
      .where(and(
        eq(youTubeOAuthTokens.creatorId, creatorId),
        eq(youTubeOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (tokenRecord.length === 0) {
      return res.json({ connected: false });
    }

    const token = tokenRecord[0];

    return res.json({
      connected: true,
      channelId: token.youtubeChannelId,
      channelTitle: token.youtubeChannelTitle,
      channelCustomUrl: token.youtubeChannelCustomUrl,
      channelThumbnail: token.youtubeChannelThumbnail,
      connectedAt: token.createdAt,
      lastRefreshed: token.lastRefreshedAt
    });
  } catch (error: any) {
    console.error('❌ [YOUTUBE] Connection status error:', error);
    return res.status(500).json({
      error: 'Failed to get connection status',
      message: error.message
    });
  }
}

/**
 * Sync YouTube videos to platform_synced_content
 */
export async function syncYouTubeVideos(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;
    const maxResults = parseInt(req.query.maxResults as string) || 50;

    // Get current active token
    const tokenRecord = await db.select().from(youTubeOAuthTokens)
      .where(and(
        eq(youTubeOAuthTokens.creatorId, creatorId),
        eq(youTubeOAuthTokens.connectionStatus, 'active')
      ))
      .limit(1);

    if (tokenRecord.length === 0) {
      return res.status(404).json({ error: 'No active YouTube connection found' });
    }

    console.log(`🔄 [YOUTUBE] Syncing videos for creator ${creatorId}`);

    // Fetch videos from YouTube API
    const videos = await youtubeOAuthApi.getVideos(tokenRecord[0].accessToken, maxResults);

    // Sync to platform_synced_content table
    for (const video of videos) {
      // Parse duration from ISO 8601 to seconds
      const durationMatch = video.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      const hours = parseInt(durationMatch?.[1] || '0', 10);
      const minutes = parseInt(durationMatch?.[2] || '0', 10);
      const seconds = parseInt(durationMatch?.[3] || '0', 10);
      const durationInSeconds = hours * 3600 + minutes * 60 + seconds;

      // Check if video already exists
      const existing = await db.select().from(platformSyncedContent)
        .where(and(
          eq(platformSyncedContent.creatorId, creatorId),
          eq(platformSyncedContent.platform, 'youtube'),
          eq(platformSyncedContent.platformContentId, video.id)
        ))
        .limit(1);

      if (existing.length > 0) {
        // Update existing record
        await db.update(platformSyncedContent)
          .set({
            title: video.title,
            description: video.description,
            thumbnailUrl: video.thumbnailUrl,
            contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
            embedUrl: video.embedUrl,
            views: video.viewCount,
            likes: video.likeCount,
            comments: video.commentCount,
            duration: durationInSeconds,
            publishedAt: new Date(video.publishedAt),
            platformData: video as any,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(platformSyncedContent.id, existing[0].id));
      } else {
        // Insert new record
        await db.insert(platformSyncedContent).values({
          creatorId,
          platform: 'youtube',
          platformContentId: video.id,
          title: video.title,
          description: video.description,
          contentType: 'video',
          contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
          embedUrl: video.embedUrl,
          thumbnailUrl: video.thumbnailUrl,
          views: video.viewCount,
          likes: video.likeCount,
          comments: video.commentCount,
          duration: durationInSeconds,
          publishedAt: new Date(video.publishedAt),
          platformData: video as any,
        });
      }
    }

    console.log(`✅ [YOUTUBE] Synced ${videos.length} videos`);

    return res.json({ 
      videos, 
      syncedCount: videos.length,
      message: `Successfully synced ${videos.length} videos`
    });
  } catch (error: any) {
    console.error('❌ [YOUTUBE] Sync error:', error);
    return res.status(500).json({
      error: 'Failed to sync YouTube videos',
      message: error.message
    });
  }
}
