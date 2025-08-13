import axios, { AxiosResponse } from 'axios';
import { sniffResponse, logWithCorrId, generateCorrId } from '../utils/oauth-errors.js';

export interface TikTokTokenResponse {
  access_token: string;
  expires_in: number;
  open_id: string;
  refresh_expires_in: number;
  refresh_token: string;
  scope: string;
  token_type: string;
}

export interface TikTokUserInfo {
  open_id: string;
  union_id?: string;
  avatar_url?: string;
  avatar_url_100?: string;
  avatar_large_url?: string;
  display_name: string;
  bio_description?: string;
  profile_deep_link: string;
  is_verified: boolean;
  follower_count: number;
  following_count: number;
  likes_count: number;
  video_count: number;
}

export interface TikTokVideoInfo {
  id: string;
  title?: string;
  video_description: string;
  duration: number;
  cover_image_url: string;
  share_url: string;
  like_count: number;
  comment_count: number;
  share_count: number;
  view_count: number;
  create_time: number;
}

export interface TikTokVideosResponse {
  videos: TikTokVideoInfo[];
  cursor: number;
  has_more: boolean;
}

class TikTokApiService {
  private readonly baseUrl = 'https://open.tiktokapis.com';
  private readonly authBaseUrl = 'https://www.tiktok.com';
  private readonly clientKey: string;
  private readonly clientSecret: string;

  constructor() {
    this.clientKey = process.env.TIKTOK_CLIENT_KEY!;
    this.clientSecret = process.env.TIKTOK_CLIENT_SECRET!;

    if (!this.clientKey || !this.clientSecret) {
      throw new Error('TikTok API credentials not configured. Please set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET environment variables.');
    }

    // Trim any whitespace that might cause issues
    this.clientKey = this.clientKey.trim();
    this.clientSecret = this.clientSecret.trim();

    console.log('🎵 [TIKTOK] TikTok API service initialized (SANDBOX MODE)');
    console.log('🔑 [TIKTOK] Client key length:', this.clientKey.length);
    console.log('🔑 [TIKTOK] Client key prefix:', this.clientKey.substring(0, 8) + '...');
    console.log('⚠️  [TIKTOK] IMPORTANT: Login Kit requires production approval - sandbox apps cannot complete OAuth');
    console.log('📋 [TIKTOK] Submit app for review to enable TikTok authentication');
  }

  /**
   * Generate TikTok OAuth authorization URL
   */
  generateAuthUrl(redirectUri: string, scopes: string[] = ['user.info.basic']): { authUrl: string; state: string } {
    const scope = scopes.join(',');
    const state = this.generateRandomState();
    
    const authUrl = new URL('/v2/auth/authorize/', this.authBaseUrl);
    authUrl.searchParams.append('client_key', this.clientKey);
    authUrl.searchParams.append('scope', scope);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('redirect_uri', redirectUri);
    authUrl.searchParams.append('state', state);

    console.log(`🔗 [TIKTOK] Generated auth URL with scope: ${scope}`);
    console.log(`🔗 [TIKTOK] Full auth URL: ${authUrl.toString()}`);
    console.log(`🔑 [TIKTOK] Using client_key: ${this.clientKey.substring(0, 8)}...`);
    return { authUrl: authUrl.toString(), state };
  }

  /**
   * Exchange authorization code for access token
   */
  async getAccessToken(authCode: string, redirectUri: string): Promise<TikTokTokenResponse> {
    try {
      console.log('🔑 [TIKTOK] Exchanging auth code for access token');
      console.log('🔑 [TIKTOK] Using client_key:', this.clientKey.substring(0, 8) + '...');
      console.log('🔑 [TIKTOK] Auth code:', authCode.substring(0, 10) + '...');
      console.log('🔑 [TIKTOK] Redirect URI:', redirectUri);
      
      // Create URL-encoded form data
      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        code: authCode,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      });
      
      console.log('🔑 [TIKTOK] Request payload:', formData.toString());
      
      const response: AxiosResponse<{ data: TikTokTokenResponse }> = await axios.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 30000,
        }
      );

      // Log wire-level facts for debugging
      const corrId = generateCorrId();
      const responseText = JSON.stringify(response.data);
      sniffResponse(response.status, response.headers, responseText, corrId);
      
      logWithCorrId('TT_TOKEN_SUCCESS', corrId, {
        status: response.status,
        hasData: !!response.data?.data,
        dataKeys: Object.keys(response.data || {}),
        tokenPresent: !!response.data?.data?.access_token
      });

      if (response.data?.data) {
        console.log('✅ [TIKTOK] Successfully obtained access token');
        return response.data.data;
      } else {
        throw new Error('Invalid response format from TikTok token endpoint');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] Token exchange failed:', error);
      
      const corrId = generateCorrId();
      
      if (axios.isAxiosError(error)) {
        // Handle network-level failures (Status: 0)
        if (!error.response) {
          // Network error, timeout, DNS failure, etc.
          logWithCorrId('TT_NETWORK_FAIL', corrId, {
            code: error.code,
            message: error.message,
            errno: (error as any).errno,
            syscall: (error as any).syscall,
            address: (error as any).address,
            port: (error as any).port,
            timeout: error.code === 'ECONNABORTED'
          });
          
          // Create descriptive error for user - likely sandbox restriction
          throw new Error(`TikTok Login Kit requires app approval: ${error.message}`);
        }
        
        // Log wire-level facts for error responses
        const responseText = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data)) : 
          '';
        
        sniffResponse(error.response.status, error.response.headers, responseText, corrId);
        
        // Log detailed error information for debugging
        console.error('❌ [TIKTOK] HTTP Status:', error.response?.status);
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        console.error('❌ [TIKTOK] Response headers:', error.response?.headers);
        
        // Preserve the axios error structure for error normalization
        throw error;
      }
      
      // Non-axios errors (programming errors, etc.)
      logWithCorrId('TT_UNKNOWN_ERROR', corrId, {
        errorType: error.constructor.name,
        message: error.message,
        stack: error.stack?.substring(0, 500) // truncate stack trace
      });
      
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<TikTokTokenResponse> {
    try {
      console.log('🔄 [TIKTOK] Refreshing access token');
      
      // Create URL-encoded form data
      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      });
      
      const response: AxiosResponse<{ data: TikTokTokenResponse }> = await axios.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 30000,
        }
      );

      if (response.data?.data) {
        console.log('✅ [TIKTOK] Successfully refreshed access token');
        return response.data.data;
      } else {
        throw new Error('Invalid response format from TikTok refresh endpoint');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] Token refresh failed:', error);
      if (axios.isAxiosError(error)) {
        // Log detailed error information for debugging
        console.error('❌ [TIKTOK] HTTP Status:', error.response?.status);
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        
        // Preserve the axios error structure for error normalization
        throw error;
      }
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(accessToken: string): Promise<TikTokUserInfo> {
    try {
      console.log('👤 [TIKTOK] Fetching user information');
      
      const response: AxiosResponse<{ data: { user: TikTokUserInfo } }> = await axios.post(
        `${this.baseUrl}/v2/user/info/`,
        {
          fields: [
            'open_id',
            'union_id',
            'avatar_url',
            'avatar_url_100', 
            'avatar_large_url',
            'display_name',
            'bio_description',
            'profile_deep_link',
            'is_verified',
            'follower_count',
            'following_count',
            'likes_count',
            'video_count'
          ],
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      if (response.data?.data?.user) {
        const userInfo = response.data.data.user;
        console.log(`✅ [TIKTOK] Retrieved user info for @${userInfo.display_name}`);
        return userInfo;
      } else {
        throw new Error('Invalid response format from TikTok user info endpoint');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] User info fetch failed:', error);
      if (axios.isAxiosError(error)) {
        const errorData = error.response?.data;
        throw new Error(`TikTok user info fetch failed: ${errorData?.error?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get user's videos
   */
  async getUserVideos(
    accessToken: string, 
    cursor: number = 0, 
    maxCount: number = 20
  ): Promise<TikTokVideosResponse> {
    try {
      console.log(`🎥 [TIKTOK] Fetching user videos (cursor: ${cursor}, max: ${maxCount})`);
      
      const response: AxiosResponse<{ data: TikTokVideosResponse }> = await axios.post(
        `${this.baseUrl}/v2/video/list/`,
        {
          cursor,
          max_count: Math.min(maxCount, 20), // TikTok API limit is 20
          fields: [
            'id',
            'title',
            'video_description',
            'duration',
            'cover_image_url',
            'share_url',
            'like_count',
            'comment_count',
            'share_count',
            'view_count',
            'create_time'
          ],
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      if (response.data?.data) {
        const videosData = response.data.data;
        console.log(`✅ [TIKTOK] Retrieved ${videosData.videos?.length || 0} videos`);
        return videosData;
      } else {
        throw new Error('Invalid response format from TikTok videos endpoint');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] Videos fetch failed:', error);
      if (axios.isAxiosError(error)) {
        const errorData = error.response?.data;
        throw new Error(`TikTok videos fetch failed: ${errorData?.error?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Revoke access token (logout)
   */
  async revokeToken(accessToken: string): Promise<boolean> {
    try {
      console.log('🚪 [TIKTOK] Revoking access token');
      
      await axios.post(
        `${this.baseUrl}/v2/oauth/revoke/`,
        {
          client_key: this.clientKey,
          client_secret: this.clientSecret,
          token: accessToken,
        },
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 30000,
        }
      );

      console.log('✅ [TIKTOK] Successfully revoked access token');
      return true;
    } catch (error) {
      console.error('❌ [TIKTOK] Token revocation failed:', error);
      // Don't throw here - revocation failure isn't critical
      return false;
    }
  }

  /**
   * Validate access token
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await this.getUserInfo(accessToken);
      return true;
    } catch (error) {
      console.log('🔍 [TIKTOK] Token validation failed - token is likely expired');
      return false;
    }
  }

  /**
   * Share content to TikTok (Share Kit functionality)
   */
  async shareToTikTok(accessToken: string, videoUrl: string, description: string): Promise<any> {
    try {
      console.log('📤 [TIKTOK] Sharing content to TikTok');
      
      const response = await axios.post(`${this.baseUrl}/v2/post/publish/video/init/`, {
        post_info: {
          title: description.substring(0, 150), // TikTok title limit
          description: description,
          privacy_level: 'SELF_ONLY', // Default to private for demo safety
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
          video_cover_timestamp_ms: 1000
        },
        source_info: {
          source: 'PULL_FROM_URL',
          video_url: videoUrl
        }
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8'
        }
      });

      console.log('✅ [TIKTOK] Share to TikTok successful');
      return response.data;
    } catch (error: any) {
      console.error('❌ [TIKTOK] Error sharing to TikTok:', error.response?.data || error.message);
      throw new Error(`Failed to share to TikTok: ${error.response?.data?.error?.message || error.message}`);
    }
  }

  /**
   * Generate random state for OAuth
   */
  private generateRandomState(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }
}

// Export singleton instance
export const tikTokApi = new TikTokApiService();