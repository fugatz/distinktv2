import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { tikTokApi } from '../services/tiktok-api.js';
import { normalizeTikTokError, generateCorrId, logWithCorrId, safeSample, OAuthError } from '../utils/oauth-errors.js';
import { UserRole } from '../../shared/schema.js';

// Extend session to include TikTok state and correlation ID
declare module 'express-session' {
  interface SessionData {
    tiktokState?: string;
    tiktokCorrId?: string;
  }
}

/**
 * Initiate TikTok OAuth for primary authentication
 */
export async function initiateAuthWithTikTok(req: Request, res: Response) {
  try {
    const corrId = generateCorrId();
    logWithCorrId('TT_AUTH_START', corrId, { 
      sessionId: req.sessionID,
      hasSession: !!req.session 
    });

    // Use production domain for TikTok OAuth as configured in TikTok app
    // Note: Currently in sandbox mode which has different behavior
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';
    
    // Generate authorization URL for Login Kit (primary authentication) 
    // Using minimal scope for sandbox testing
    const { authUrl, state } = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic']);
    
    // Store state and correlation ID in session for CSRF verification and tracing
    req.session.tiktokState = state;
    req.session.tiktokCorrId = corrId;
    
    logWithCorrId('TT_AUTH_REDIRECT', corrId, { 
      scopes: ['user.info.basic'], 
      redirectUri,
      stateStored: !!state,
      authUrlGenerated: !!authUrl 
    });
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
  
  // Get correlation ID from session or generate new one
  const corrId = req.session.tiktokCorrId || generateCorrId();
  
  logWithCorrId('TT_CB_START', corrId, { 
    hasCode: !!code, 
    state, 
    error, 
    error_description, 
    url: req.originalUrl, 
    userAgent: req.get("user-agent")?.substring(0, 50), // truncate UA
    sessionId: req.sessionID,
    sessionExists: !!req.session
  });
  
  try {
    // Handle explicit TikTok errors first - surface the real provider error
    if (error) {
      const normalizedError = normalizeTikTokError({ error, error_description }, corrId);
      logWithCorrId('TT_CB_ERROR', corrId, { 
        kind: normalizedError.kind,
        cause: normalizedError.cause,
        hint: normalizedError.hint,
        rawError: error,
        errorDesc: error_description 
      });
      return res.redirect(`/login?provider=tiktok&error=${normalizedError.kind}&desc=${encodeURIComponent(normalizedError.hint || normalizedError.cause)}`);
    }
    
    // Handle missing authorization code
    if (!code) {
      logWithCorrId('TT_CB_NO_CODE', corrId, { hasState: !!state });
      const normalizedError = normalizeTikTokError({ error: 'no_code' }, corrId);
      return res.redirect(`/login?provider=tiktok&error=${normalizedError.kind}&desc=${encodeURIComponent(normalizedError.hint || normalizedError.cause)}`);
    }

    // Validate state for CSRF protection
    if (!state || state !== req.session.tiktokState) {
      logWithCorrId('TT_CB_CSRF_FAIL', corrId, { 
        expectedState: req.session.tiktokState?.substring(0, 10), // truncate for security
        receivedState: state?.substring(0, 10)
      });
      const normalizedError = normalizeTikTokError({ error: 'invalid_state' }, corrId);
      return res.redirect(`/login?provider=tiktok&error=${normalizedError.kind}&desc=${encodeURIComponent(normalizedError.hint || normalizedError.cause)}`);
    }

    // Clear state from session
    if (req.session?.tiktokState) {
      delete req.session.tiktokState;
    }

    // Must match the exact redirect URI used for auth and configured in TikTok app
    const redirectUri = 'https://distinkt.co/api/auth/tiktok/callback';

    logWithCorrId('TT_EXCHANGE_START', corrId, { 
      codeLength: code.length,
      redirectUri 
    });
    
    // Exchange code for access token
    const tokenData = await tikTokApi.getAccessToken(code, redirectUri);
    
    logWithCorrId('TT_EXCHANGE_SUCCESS', corrId, { 
      hasAccessToken: !!tokenData?.access_token,
      hasRefreshToken: !!tokenData?.refresh_token,
      expiresIn: tokenData?.expires_in 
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
  } catch (error: any) {
    const normalizedError = normalizeTikTokError(error, corrId);
    
    logWithCorrId('TT_EXCHANGE_FAIL', corrId, {
      kind: normalizedError.kind,
      cause: normalizedError.cause,
      hint: normalizedError.hint,
      status: error?.response?.status || 0,
      data: safeSample(error?.response?.data),
      errorType: error?.constructor?.name,
      isNetworkError: !error?.response,
      errorCode: error?.code,
      errorMessage: error?.message
    });
    
    // For sandbox restrictions, provide clearer messaging
    if (normalizedError.kind === 'sandbox_block') {
      console.error('🚫 [TIKTOK-AUTH] TikTok Login Kit blocked - app requires production approval');
      console.error('📋 [TIKTOK-AUTH] Sandbox apps cannot complete OAuth flows until approved by TikTok');
    }
    
    return res.redirect(`/login?provider=tiktok&error=${normalizedError.kind}&desc=${encodeURIComponent(normalizedError.hint || normalizedError.cause)}`);
  }
}