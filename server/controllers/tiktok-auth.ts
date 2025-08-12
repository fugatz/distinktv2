import { Request, Response } from 'express';
import { storage } from '../storage';
import { tikTokApi } from '../services/tiktok-api.js';
import { UserRole } from '../../shared/schema';

/**
 * Initiate TikTok OAuth for primary authentication
 */
export async function initiateAuthWithTikTok(req: Request, res: Response) {
  try {
    // Generate redirect URI for primary authentication
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    const redirectUri = `${baseUrl}/auth/tiktok/callback`;
    
    // Generate authorization URL for Login Kit (primary authentication)
    const authUrl = tikTokApi.generateAuthUrl(redirectUri, ['user.info.basic', 'user.info.profile', 'user.info.stats']);
    
    console.log('🎵 [TIKTOK-AUTH] Initiating TikTok OAuth for primary authentication');
    
    // Redirect user to TikTok authorization
    res.redirect(authUrl);
  } catch (error) {
    console.error('❌ [TIKTOK-AUTH] Error initiating TikTok auth:', error);
    res.redirect('/login?error=tiktok_auth_failed');
  }
}

/**
 * Handle TikTok OAuth callback and create/login user
 */
export async function handleAuthCallback(req: Request, res: Response) {
  try {
    const { code, state, error: oauthError } = req.query;

    if (oauthError) {
      console.error('❌ [TIKTOK-AUTH] OAuth error:', oauthError);
      return res.redirect('/login?error=tiktok_oauth_error');
    }

    if (!code) {
      console.error('❌ [TIKTOK-AUTH] No authorization code received');
      return res.redirect('/login?error=tiktok_no_code');
    }

    // Generate redirect URI (must match the one used for auth)
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    const redirectUri = `${baseUrl}/auth/tiktok/callback`;

    // Exchange code for access token
    const tokenData = await tikTokApi.getAccessToken(code as string, redirectUri);
    
    // Get user information from TikTok
    const tiktokUser = await tikTokApi.getUserInfo(tokenData.access_token);
    
    console.log('🔍 [TIKTOK-AUTH] TikTok user data:', {
      openId: tiktokUser.open_id,
      displayName: tiktokUser.display_name,
      isVerified: tiktokUser.is_verified
    });

    // Check if user already exists by TikTok open_id (using email pattern for now)
    let user = await storage.getUserByEmail(`tiktok_${tiktokUser.open_id}@tiktok.auth`);
    
    if (!user) {
      // Create new user account from TikTok profile
      const newUser = await storage.createUser({
        email: `tiktok_${tiktokUser.open_id}@tiktok.auth`, // Placeholder email
        password: '', // No password for OAuth users
        name: tiktokUser.display_name || 'TikTok User',
        role: 'creator' as UserRole, // Default to creator for TikTok users
        verified: tiktokUser.is_verified || false,
        profileImageUrl: tiktokUser.avatar_url || null,
      });
      
      user = newUser;
      console.log('✅ [TIKTOK-AUTH] Created new user from TikTok profile:', user.email);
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
    
    // Determine redirect based on user role
    let redirectPath = '/creator/dashboard'; // Default for TikTok users
    
    if (user.role === 'admin') {
      redirectPath = '/admin';
    } else if (user.role === 'client') {
      redirectPath = '/client/';
    } else if (user.role === 'director') {
      redirectPath = '/director/dashboard';
    } else if (user.role === 'photographer') {
      redirectPath = '/photographer/dashboard';
    } else if (user.role === 'editor') {
      redirectPath = '/editor/dashboard';
    }
    
    console.log(`✅ [TIKTOK-AUTH] User logged in successfully, redirecting to: ${redirectPath}`);
    
    res.redirect(redirectPath);
  } catch (error) {
    console.error('❌ [TIKTOK-AUTH] Callback handling error:', error);
    res.redirect('/login?error=tiktok_callback_failed');
  }
}