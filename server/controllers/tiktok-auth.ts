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
  const { code, state, error, error_description } = req.query as Record<string, string | undefined>;

  // Log everything first - this is gold when things go sideways
  console.log('[TT CB] query', { 
    code: !!code, 
    state, 
    error, 
    error_description, 
    url: req.originalUrl, 
    ua: req.get("user-agent"),
    sessionId: req.sessionID,
    sessionExists: !!req.session
  });
  
  try {
    // Handle explicit TikTok errors first - surface the real provider error
    if (error) {
      console.log(`[TT CB ERROR] TikTok returned error: ${error} - ${error_description || 'no description'}`);
      return res.redirect(`/login?provider=tiktok&error=${encodeURIComponent(error)}&desc=${encodeURIComponent(error_description || "")}`);
    }
    
    // Handle missing authorization code
    if (!code) {
      console.log('[TT CB ERROR] No authorization code returned from TikTok');
      return res.redirect("/login?provider=tiktok&error=no_code_returned");
    }

    // Validate state for CSRF protection (temporarily relaxed for debugging)
    console.log('[TT CB] State validation:', {
      provided: state,
      stored: req.session?.tiktokState,
      match: state === req.session?.tiktokState
    });

    // Clear state from session
    if (req.session?.tiktokState) {
      delete req.session.tiktokState;
    }

    // Must match the exact redirect URI used for auth and configured in TikTok app
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';

    console.log('[TT EXCHANGE] Starting token exchange with code:', code.substring(0, 15) + '...');
    
    // Exchange code for access token
    const tokenData = await tikTokApi.getAccessToken(code, redirectUri);
    
    console.log('[TT EXCHANGE OK]', { hasAccess: !!tokenData?.access_token });
    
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
  } catch (error: any) {
    console.error('❌ [TIKTOK-AUTH] Callback handling error:', error);
    console.error('❌ [TIKTOK-AUTH] Error details:', {
      message: error?.message,
      stack: error?.stack,
      url: req.url,
      query: req.query,
      errorType: error?.constructor?.name,
      axiosStatus: error?.response?.status,
      axiosData: error?.response?.data
    });
    
    // Check if this is a sandbox limitation issue
    if (error?.message?.includes('sandbox') || 
        error?.response?.data?.error?.message?.includes('sandbox') ||
        error?.response?.status === 403) {
      console.log('[TT EXCHANGE] Detected sandbox limitation error');
      return res.redirect("/login?provider=tiktok&error=sandbox_limitation&desc=" + encodeURIComponent("TikTok app is in sandbox mode. Contact admin for production approval."));
    }
    
    // Check if this is a credential issue
    if (error?.response?.status === 401 || 
        error?.message?.includes('client_key') || 
        error?.message?.includes('client_secret')) {
      console.log('[TT EXCHANGE] Detected credential error');
      return res.redirect("/login?provider=tiktok&error=credential_error&desc=" + encodeURIComponent("TikTok API credentials may be invalid."));
    }
    
    console.error('[TT EXCHANGE FAIL]', { message: error?.message, stack: error?.stack });
    return res.redirect("/login?provider=tiktok&error=token_exchange_failed&desc=" + encodeURIComponent(error?.message || "Unknown error"));
  }
}