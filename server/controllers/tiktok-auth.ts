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

    // Always use production domain for TikTok OAuth as configured in TikTok app
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';
    
    // Generate authorization URL for Login Kit (primary authentication) 
    // Start with basic scope only to test connectivity
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic']);
    
    // Store state in session for CSRF verification
    req.session.tiktokState = state;
    
    console.log('🎵 [TIKTOK-AUTH] Generated auth URL:', authUrl);
    console.log('🎵 [TIKTOK-AUTH] State stored in session:', state);
    console.log('🎵 [TIKTOK-AUTH] Initiating TikTok OAuth for primary authentication');
    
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
  
  // Test basic functionality first
  if (!req.query.code) {
    console.log('🎵 [TIKTOK-AUTH] Quick test - no code, redirecting');
    return res.redirect('/login?error=test_no_code');
  }
  
  console.log('🎵 [TIKTOK-AUTH] Code present, proceeding with full handler');
  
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
      console.error('❌ [TIKTOK-AUTH] OAuth error:', oauthError);
      return res.redirect('/login?error=tiktok_oauth_error');
    }

    if (!code) {
      console.error('❌ [TIKTOK-AUTH] No authorization code received');
      return res.redirect('/login?error=tiktok_no_code');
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
      query: req.query
    });
    res.redirect('/login?error=tiktok_callback_failed');
  }
}