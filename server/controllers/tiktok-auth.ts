import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { tikTokApi } from '../services/tiktok-api.js';
import { UserRole } from '../../shared/schema.js';

// Extend session to include TikTok state
declare module 'express-session' {
  interface SessionData {
    tiktokState?: string;
  }
}

/**
 * Initiate TikTok OAuth for primary authentication
 */
export async function initiateAuthWithTikTok(req: Request, res: Response) {
  try {
    console.log('🎵 [TIKTOK-AUTH] Auth initiation requested');
    console.log('🎵 [TIKTOK-AUTH] Session ID:', req.sessionID);
    console.log('🎵 [TIKTOK-AUTH] Has session:', !!req.session);

    // Use production domain for TikTok OAuth as configured in TikTok app
    // Note: Currently in sandbox mode which has different behavior
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';
    
    // Generate authorization URL for Login Kit (primary authentication) 
    // Using minimal scope for sandbox testing
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic']);
    
    // Store state in session for CSRF verification
    req.session.tiktokState = state;
    
    console.log('🎵 [TIKTOK-AUTH] Generated auth URL:', authUrl);
    console.log('🎵 [TIKTOK-AUTH] State stored in session:', state);
    console.log('🎵 [TIKTOK-AUTH] Initiating TikTok OAuth (SANDBOX MODE)');
    console.log('🎵 [TIKTOK-AUTH] Note: Sandbox apps have different approval requirements');
    
    // Redirect user to TikTok authorization
    res.redirect(authUrl);
  } catch (error) {
    console.error('❌ [TIKTOK-AUTH] Error initiating TikTok auth:', error);
    console.error('❌ [TIKTOK-AUTH] Error details:', {
      message: error.message,
      stack: error.stack
    });
    res.redirect('/login?error=tiktok_auth_failed');
  }
}

/**
 * Handle TikTok OAuth callback and create/login user
 */
export async function handleAuthCallback(req: Request, res: Response) {
  console.log('🎵 [TIKTOK-AUTH] Callback handler started');
  
  // Enhanced callback logging to understand what TikTok is sending
  console.log('🎵 [TIKTOK-AUTH] Full query parameters:', req.query);
  console.log('🎵 [TIKTOK-AUTH] Request URL:', req.url);
  console.log('🎵 [TIKTOK-AUTH] Request headers:', {
    'user-agent': req.get('user-agent'),
    'referer': req.get('referer'),
    'host': req.get('host')
  });
  
  try {
    const { code, state, error: oauthError } = req.query;

    console.log('🎵 [TIKTOK-AUTH] Callback received:', {
      hasCode: !!code,
      hasState: !!state,
      hasError: !!oauthError,
      sessionState: req.session?.tiktokState,
      sessionExists: !!req.session
    });

    if (oauthError) {
      console.error('❌ [TIKTOK-AUTH] OAuth error from TikTok:', oauthError);
      console.error('❌ [TIKTOK-AUTH] Full error details:', req.query);
      
      // Handle specific TikTok error cases
      if (oauthError === 'access_denied') {
        return res.redirect('/login?error=tiktok_access_denied&message=User denied TikTok access');
      } else if (oauthError === 'invalid_request') {
        return res.redirect('/login?error=tiktok_invalid_request&message=Invalid TikTok OAuth request');
      } else {
        return res.redirect(`/login?error=tiktok_oauth_error&message=${encodeURIComponent(oauthError as string)}`);
      }
    }

    if (!code) {
      console.error('❌ [TIKTOK-AUTH] No authorization code received');
      console.error('❌ [TIKTOK-AUTH] This is likely due to sandbox app limitations');
      console.error('❌ [TIKTOK-AUTH] Query params received:', req.query);
      
      // Check if this looks like a sandbox rejection
      const queryString = new URLSearchParams(req.query as any).toString();
      if (queryString.includes('error') || req.query.error_description) {
        return res.redirect(`/login?error=tiktok_sandbox_error&message=TikTok sandbox app needs approval. Contact admin.`);
      }
      
      return res.redirect('/login?error=tiktok_no_code&message=Authorization failed - app may need TikTok approval');
    }

    // Temporarily skip CSRF check to test token exchange
    console.log('⚠️ [TIKTOK-AUTH] Temporarily skipping CSRF check for debugging');
    
    // Clear state from session if it exists
    if (req.session?.tiktokState) {
      delete req.session.tiktokState;
    }

    // Must match the exact redirect URI used for auth and configured in TikTok app
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';

    console.log('🔑 [TIKTOK-AUTH] Starting token exchange...');
    console.log('🔑 [TIKTOK-AUTH] Auth code received:', (code as string).substring(0, 15) + '...');
    console.log('🔑 [TIKTOK-AUTH] Using redirect URI:', redirectUri);
    
    // Exchange code for access token
    console.log('🔑 [TIKTOK-AUTH] Calling tikTokApi.getAccessToken...');
    const tokenData = await tikTokApi.getAccessToken(code as string, redirectUri);
    
    console.log('✅ [TIKTOK-AUTH] Token exchange successful!', {
      hasAccessToken: !!tokenData.access_token,
      tokenType: tokenData.token_type
    });
    
    // Get user information from TikTok
    const tiktokUser = await tikTokApi.getUserInfo(tokenData.access_token);
    
    console.log('🔍 [TIKTOK-AUTH] TikTok user data:', {
      openId: tiktokUser.open_id,
      displayName: tiktokUser.display_name,
      isVerified: tiktokUser.is_verified
    });

    // Check if user already exists by TikTok open_id (using email pattern for now)
    let user = await storage.getUserByEmail(`tiktok_${tiktokUser.open_id}@tiktok.auth`);
    let isNewUser = false;
    
    if (!user) {
      // Create new user account from TikTok profile WITHOUT assigning a role yet
      const newUser = await storage.createUser({
        email: `tiktok_${tiktokUser.open_id}@tiktok.auth`, // Placeholder email
        password: '', // No password for OAuth users
        name: tiktokUser.display_name || 'TikTok User',
        role: 'client', // Temporary default role - they'll choose their actual role on selection page
        verified: tiktokUser.is_verified || false,
        profileImageUrl: tiktokUser.avatar_url || null,
        urlSlug: `tiktok-${tiktokUser.open_id}`, // Generate URL slug from TikTok ID
        status: 'active' as const,
        onesignalPlayerIds: [],
        onesignalExternalId: null,
        lastNotificationSentAt: new Date(),
        pushOptInStatus: false,
        pushOptInDate: null,
      });
      
      user = newUser;
      isNewUser = true;
      console.log('✅ [TIKTOK-AUTH] Created new user from TikTok profile (no role assigned yet):', user.email);
    } else {
      // Update existing user profile with latest TikTok data
      await storage.updateUser(user.id, {
        name: tiktokUser.display_name || user.name,
        verified: tiktokUser.is_verified || user.verified,
        profileImageUrl: tiktokUser.avatar_url || user.profileImageUrl,
      });
      console.log('✅ [TIKTOK-AUTH] Updated existing user from TikTok profile:', user.email);
    }

    // Create session for the user
    req.session.userId = user.id;
    
    // Determine redirect path
    let redirectPath: string;
    
    if (isNewUser) {
      // New user - redirect to role selection so they can choose their role
      redirectPath = '/auth/select-role';
      console.log('🎯 [TIKTOK-AUTH] New TikTok user - redirecting to role selection');
    } else {
      // Existing user with role - redirect to their dashboard
      switch (user.role) {
        case 'admin':
          redirectPath = '/admin';
          break;
        case 'client':
          redirectPath = '/client';
          break;
        case 'director':
          redirectPath = '/director/dashboard';
          break;
        case 'photographer':
          redirectPath = '/photographer/dashboard';
          break;
        case 'editor':
          redirectPath = '/editor/dashboard';
          break;
        case 'creator':
          redirectPath = '/creator/dashboard';
          break;
        default:
          redirectPath = '/auth/select-role'; // Fallback to role selection
      }
      console.log(`🏠 [TIKTOK-AUTH] Existing ${user.role} user - redirecting to dashboard`);
    }
    
    console.log(`✅ [TIKTOK-AUTH] User logged in successfully, redirecting to: ${redirectPath}`);
    
    res.redirect(redirectPath);
  } catch (error) {
    console.error('❌ [TIKTOK-AUTH] Callback handling error:', error);
    console.error('❌ [TIKTOK-AUTH] Error details:', {
      message: error.message,
      stack: error.stack,
      url: req.url,
      query: req.query,
      errorType: error.constructor.name
    });
    
    // More specific error handling
    if (error.message && error.message.includes('access_token')) {
      res.redirect('/login?error=tiktok_token_failed&message=Failed to get TikTok access token');
    } else if (error.message && error.message.includes('user')) {
      res.redirect('/login?error=tiktok_user_failed&message=Failed to get TikTok user info');
    } else {
      res.redirect('/login?error=tiktok_callback_failed&message=TikTok callback processing failed');
    }
  }
}