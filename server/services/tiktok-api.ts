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
  username?: string; // Added per TikTok spec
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

  /**
   * Extract and log TikTok's log_id from error responses
   * This is critical for debugging with TikTok support
   */
  private extractAndLogTikTokErrorId(errorData: any): void {
    if (errorData && typeof errorData === 'object') {
      const logId = errorData.log_id || errorData.logid || errorData.error?.log_id;
      if (logId) {
        console.error('❌ [TIKTOK] TikTok log_id:', logId, '<-- SAVE THIS FOR TIKTOK SUPPORT');
      }
    }
  }

  constructor() {
    this.clientKey = process.env.TIKTOK_CLIENT_KEY!;
    this.clientSecret = process.env.TIKTOK_CLIENT_SECRET!;

    if (!this.clientKey || !this.clientSecret) {
      throw new Error('TikTok API credentials not configured. Please set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET environment variables.');
    }

    // Trim any whitespace that might cause issues
    this.clientKey = this.clientKey.trim();
    this.clientSecret = this.clientSecret.trim();

    // Add response interceptor to catch JSON parsing errors
    axios.interceptors.response.use(
      (response) => response,
      (error) => {
        // If it's a JSON parsing error, log the raw response
        if (error.message?.includes('JSON') || error.message?.includes('Unterminated')) {
          console.error('❌ [TIKTOK-AXIOS] JSON parsing error detected!');
          console.error('❌ [TIKTOK-AXIOS] Error message:', error.message);
          console.error('❌ [TIKTOK-AXIOS] URL:', error.config?.url);
          console.error('❌ [TIKTOK-AXIOS] Method:', error.config?.method);
          console.error('❌ [TIKTOK-AXIOS] Status:', error.response?.status);
          console.error('❌ [TIKTOK-AXIOS] Headers:', JSON.stringify(error.response?.headers, null, 2));
          
          // Try to log raw response text
          if (error.response?.data) {
            console.error('❌ [TIKTOK-AXIOS] Raw response (first 500 chars):', 
              String(error.response.data).substring(0, 500));
          }
        }
        return Promise.reject(error);
      }
    );

    console.log('🎵 [TIKTOK] TikTok API service initialized (SANDBOX MODE)');
    console.log('🔑 [TIKTOK] Client key length:', this.clientKey.length);
    console.log('🔑 [TIKTOK] Client key prefix:', this.clientKey.substring(0, 8) + '...');
    console.log('⚠️  [TIKTOK] Note: Sandbox apps require special approval from TikTok');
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
      console.log('🔑 [TIKTOK] Auth code prefix:', authCode.substring(0, 10) + '...');
      console.log('🔑 [TIKTOK] Redirect URI:', redirectUri);
      
      // Create URL-encoded form data
      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        code: authCode,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      });
      
      // DO NOT log formData - contains client_secret!
      
      const response: AxiosResponse<TikTokTokenResponse> = await axios.post(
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
        hasAccessToken: !!response.data?.access_token,
        hasRefreshToken: !!response.data?.refresh_token,
        dataKeys: Object.keys(response.data || {}),
        scope: response.data?.scope
      });

      if (response.data?.access_token) {
        console.log('✅ [TIKTOK] Successfully obtained access token');
        console.log('✅ [TIKTOK] Token scope:', response.data.scope);
        console.log('✅ [TIKTOK] Expires in:', response.data.expires_in, 'seconds');
        return response.data;
      } else {
        throw new Error('Invalid response format from TikTok token endpoint - missing access_token');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] Token exchange failed:', error);
      if (axios.isAxiosError(error)) {
        // Log wire-level facts for error responses
        const corrId = generateCorrId();
        const responseText = error.response?.data ? 
          (typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data)) : 
          '';
        
        if (error.response) {
          sniffResponse(error.response.status, error.response.headers, responseText, corrId);
        }
        
        // Log detailed error information for debugging
        console.error('❌ [TIKTOK] HTTP Status:', error.response?.status);
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        this.extractAndLogTikTokErrorId(error.response?.data);
        console.error('❌ [TIKTOK] Response headers:', error.response?.headers);
        
        // Preserve the axios error structure for error normalization
        throw error;
      }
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
      
      const response: AxiosResponse<TikTokTokenResponse> = await axios.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 30000,
        }
      );

      if (response.data?.access_token) {
        console.log('✅ [TIKTOK] Successfully refreshed access token');
        console.log('✅ [TIKTOK] New token scope:', response.data.scope);
        console.log('✅ [TIKTOK] New token expires in:', response.data.expires_in, 'seconds');
        return response.data;
      } else {
        throw new Error('Invalid response format from TikTok refresh endpoint - missing access_token');
      }
    } catch (error) {
      console.error('❌ [TIKTOK] Token refresh failed:', error);
      if (axios.isAxiosError(error)) {
        // Log detailed error information for debugging
        console.error('❌ [TIKTOK] HTTP Status:', error.response?.status);
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        this.extractAndLogTikTokErrorId(error.response?.data);
        
        // Preserve the axios error structure for error normalization
        throw error;
      }
      throw error;
    }
  }

  /**
   * Get user information
   * SPEC: GET request with fields in query string (not POST with JSON body)
   */
  async getUserInfo(accessToken: string): Promise<TikTokUserInfo> {
    try {
      console.log('👤 [TIKTOK] Fetching user information');
      
      // Build fields list per TikTok spec - comma-separated in query string
      const fields = [
        'open_id',
        'union_id',
        'avatar_url',
        'avatar_url_100', 
        'avatar_large_url',
        'display_name',
        'username', // Added per spec
        'bio_description',
        'profile_deep_link',
        'is_verified',
        'follower_count',
        'following_count',
        'likes_count',
        'video_count'
      ].join(',');
      
      const url = `${this.baseUrl}/v2/user/info/?fields=${encodeURIComponent(fields)}`;
      
      const response: AxiosResponse<{ data: { user: TikTokUserInfo } }> = await axios.get(
        url,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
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
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        this.extractAndLogTikTokErrorId(error.response?.data);
        const errorData = error.response?.data;
        throw new Error(`TikTok user info fetch failed: ${errorData?.error?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Get user's videos
   * SPEC: POST with JSON body for cursor/max_count, fields in query string
   */
  async getUserVideos(
    accessToken: string, 
    cursor: number = 0, 
    maxCount: number = 20
  ): Promise<TikTokVideosResponse> {
    try {
      console.log(`🎥 [TIKTOK] Fetching user videos (cursor: ${cursor}, max: ${maxCount})`);
      
      // Fields go in query string per TikTok spec
      const fields = [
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
      ].join(',');
      
      const url = `${this.baseUrl}/v2/video/list/?fields=${encodeURIComponent(fields)}`;
      
      const response: AxiosResponse<{ data: TikTokVideosResponse }> = await axios.post(
        url,
        {
          cursor,
          max_count: Math.min(maxCount, 20), // TikTok API limit is 20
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
        console.error('❌ [TIKTOK] Response data:', JSON.stringify(error.response?.data, null, 2));
        this.extractAndLogTikTokErrorId(error.response?.data);
        const errorData = error.response?.data;
        throw new Error(`TikTok videos fetch failed: ${errorData?.error?.message || error.message}`);
      }
      throw error;
    }
  }

  /**
   * Revoke access token (logout)
   * SPEC: Uses legacy endpoint with form-urlencoded body
   */
  async revokeToken(accessToken: string): Promise<boolean> {
    try {
      console.log('🚪 [TIKTOK] Revoking access token');
      
      // Use legacy revoke endpoint with form-urlencoded per TikTok spec
      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        token: accessToken,
      });
      
      await axios.post(
        'https://open-api.tiktok.com/oauth/revoke/', // Legacy endpoint
        formData.toString(),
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
   * Generate cryptographically secure random state for OAuth CSRF protection
   * Using crypto.getRandomValues instead of Math.random for security
   */
  private generateRandomState(): string {
    const randomBytes = crypto.getRandomValues(new Uint8Array(24));
    return Array.from(randomBytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

// Export singleton instance
export const tikTokApi = new TikTokApiService();