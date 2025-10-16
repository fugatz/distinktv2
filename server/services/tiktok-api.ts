// server/services/tiktok-api.ts
import axios, { AxiosInstance, AxiosResponse } from "axios";
import { randomBytes } from "node:crypto";
import {
  sniffResponse,
  logWithCorrId,
  generateCorrId,
} from "../utils/oauth-errors.js";

/** ========= Types ========= */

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
  username?: string;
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
  embed_link?: string;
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

/** ========= Helper Functions ========= */

/**
 * Try to parse JSON safely, returning raw data if not JSON
 */
function tryParseJson(data: any, headers: any) {
  const ct = String(headers?.['content-type'] || headers?.['Content-Type'] || '');
  const isJson = /application\/json|^json\b/i.test(ct);
  
  if (!isJson) {
    return { _raw: String(data), _contentType: ct };
  }
  
  if (typeof data === 'object') return data;
  
  try {
    return JSON.parse(String(data));
  } catch (e: any) {
    const preview = String(data).slice(0, 500);
    throw new Error(`Non-parseable JSON (ct=${ct}): ${e.message}; preview="${preview}"`);
  }
}

/** ========= Service ========= */

class TikTokApiService {
  private readonly baseUrl = "https://open.tiktokapis.com";
  private readonly authBaseUrl = "https://www.tiktok.com";
  private readonly clientKey: string;
  private readonly clientSecret: string;
  private readonly http: AxiosInstance;

  constructor() {
    this.clientKey = (process.env.TIKTOK_CLIENT_KEY || "").trim();
    this.clientSecret = (process.env.TIKTOK_CLIENT_SECRET || "").trim();

    if (!this.clientKey || !this.clientSecret) {
      throw new Error(
        "TikTok API credentials not configured. Set TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET.",
      );
    }

    this.http = axios.create({
      timeout: 30000,
      transitional: { forcedJSONParsing: false },
      headers: {
        'Accept': 'application/json, text/plain, */*',
        'User-Agent': 'DistinktTikTokClient/1.0 (+https://distinkt.co)',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    // Response interceptor: improved error logging
    this.http.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        const ct = error.response?.headers?.['content-type'] || error.response?.headers?.['Content-Type'];
        const raw = typeof error.response?.data === 'string' ? error.response?.data : JSON.stringify(error.response?.data || {});
        
        console.error('❌ [TT FAIL]', {
          url: error.config?.url,
          method: error.config?.method,
          status,
          contentType: ct,
          preview: raw.slice(0, 500)
        });
        
        return Promise.reject(error);
      },
    );

    console.log("🎵 [TIKTOK] TikTok API service initialized");
    console.log("🔑 [TIKTOK] Client key length:", this.clientKey.length);
    console.log(
      "🔑 [TIKTOK] Client key prefix:",
      this.clientKey.substring(0, 8) + "...",
    );
  }

  /** ===== Stage 1: OAuth (Login / Authorization) ===== */

  /**
   * Build the TikTok OAuth authorize URL.
   * NOTE: Persist the returned `state` server-side and verify it on callback.
   */
  generateAuthUrl(
    redirectUri: string,
    scopes: string[] = ["user.info.basic"],
  ): { authUrl: string; state: string } {
    const scope = scopes.join(",");
    const state = this.generateRandomState();

    const authUrl = new URL("/v2/auth/authorize/", this.authBaseUrl);
    authUrl.searchParams.append("client_key", this.clientKey);
    authUrl.searchParams.append("scope", scope);
    authUrl.searchParams.append("response_type", "code");
    authUrl.searchParams.append("redirect_uri", redirectUri);
    authUrl.searchParams.append("state", state);

    console.log(`🔗 [TIKTOK] Generated auth URL (scopes: ${scope})`);
    return { authUrl: authUrl.toString(), state };
  }

  /**
   * Exchange authorization code -> access token.
   * Supports both response shapes: flat or { data: {...} }.
   */
  async getAccessToken(
    authCode: string,
    redirectUri: string,
  ): Promise<TikTokTokenResponse> {
    try {
      console.log("🔑 [TIKTOK] Exchanging auth code for access token");

      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        code: authCode,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      });

      const resp = await this.http.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        { 
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          responseType: 'text'
        },
      );

      const parsed = tryParseJson(resp.data, resp.headers);
      
      // Check if we got HTML or non-JSON response
      if ((parsed as any)._raw) {
        console.error('❌ [TIKTOK] Received non-JSON response:', {
          contentType: (parsed as any)._contentType,
          preview: (parsed as any)._raw.slice(0, 500)
        });
        throw new Error(`TikTok returned non-JSON response: ${(parsed as any)._contentType}`);
      }

      const body: any = (parsed as any).data ?? parsed;
      const tok = body as Partial<TikTokTokenResponse>;
      
      if (!tok?.access_token) {
        throw new Error('Invalid token response: missing access_token');
      }

      console.log("✅ [TIKTOK] Token exchange successful");
      return tok as TikTokTokenResponse;
    } catch (error) {
      console.error("❌ [TIKTOK] Token exchange failed");
      this.handleAxiosError(error);
      throw error;
    }
  }

  /**
   * Refresh an access token.
   */
  async refreshAccessToken(refreshToken: string): Promise<TikTokTokenResponse> {
    try {
      console.log("🔄 [TIKTOK] Refreshing access token");

      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      });

      const resp = await this.http.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        { 
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          responseType: 'text'
        },
      );

      const parsed = tryParseJson(resp.data, resp.headers);
      
      // Check if we got HTML or non-JSON response
      if ((parsed as any)._raw) {
        console.error('❌ [TIKTOK] Received non-JSON response from token refresh:', {
          contentType: (parsed as any)._contentType,
          preview: (parsed as any)._raw.slice(0, 500)
        });
        throw new Error(`TikTok returned non-JSON response: ${(parsed as any)._contentType}`);
      }

      const tok = ((parsed as any)?.data ?? parsed) as Partial<TikTokTokenResponse>;
      
      if (!tok?.access_token) {
        throw new Error('Invalid refresh response: missing access_token');
      }

      console.log(
        "✅ [TIKTOK] Token refreshed (expires_in:",
        tok.expires_in,
        "s)",
      );
      return tok as TikTokTokenResponse;
    } catch (error) {
      console.error("❌ [TIKTOK] Token refresh failed");
      this.handleAxiosError(error);
      throw error;
    }
  }

  /** ===== Stage 2: Display APIs (Profile, Videos) ===== */

  /**
   * Get user information.
   * SPEC: GET with `fields` as comma-separated query param.
   * Ensure scopes cover requested fields (e.g., user.info.profile / user.info.stats).
   */
  async getUserInfo(accessToken: string): Promise<TikTokUserInfo> {
    try {
      console.log("👤 [TIKTOK] Fetching user information");

      const fields = [
        "open_id",
        "union_id",
        "avatar_url",
        "avatar_url_100",
        "avatar_large_url",
        "display_name",
        "username",
        "bio_description",
        "profile_deep_link",
        "is_verified",
        "follower_count",
        "following_count",
        "likes_count",
        "video_count",
      ].join(",");

      const url = `${this.baseUrl}/v2/user/info/?fields=${encodeURIComponent(fields)}`;
      const resp = await this.http.get(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
        responseType: 'text'
      });

      const parsed = tryParseJson(resp.data, resp.headers);
      
      // Check if we got HTML or non-JSON response
      if ((parsed as any)._raw) {
        console.error('❌ [TIKTOK] Received non-JSON response from user info:', {
          contentType: (parsed as any)._contentType,
          preview: (parsed as any)._raw.slice(0, 500)
        });
        throw new Error(`TikTok returned non-JSON response: ${(parsed as any)._contentType}`);
      }

      const body: any = parsed;
      const user = body?.data?.user;
      
      if (!user) {
        throw new Error('Invalid response from user info endpoint');
      }
      
      console.log(
        `✅ [TIKTOK] Retrieved user info for display_name="${user.display_name}"`,
      );
      return user;
    } catch (error) {
      console.error("❌ [TIKTOK] User info fetch failed");
      this.handleAxiosError(error);
      throw error;
    }
  }

  /**
   * List user videos.
   * SPEC: POST body carries { cursor, max_count }; `fields` are in the query string.
   * Requires `video.list` scope.
   */
  async getUserVideos(
    accessToken: string,
    cursor = 0,
    maxCount = 20,
  ): Promise<TikTokVideosResponse> {
    try {
      console.log(
        `🎥 [TIKTOK] Fetching user videos (cursor=${cursor}, max=${maxCount})`,
      );

      const fields = [
        "id",
        "title",
        "video_description",
        "duration",
        "cover_image_url",
        "share_url",
        "embed_link", // important for webviews/embeds
        "like_count",
        "comment_count",
        "share_count",
        "view_count",
        "create_time",
      ].join(",");

      const url = `${this.baseUrl}/v2/video/list/?fields=${encodeURIComponent(fields)}`;
      const resp = await this.http.post(
        url,
        { cursor, max_count: Math.min(maxCount, 20) },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          responseType: 'text'
        },
      );

      const parsed = tryParseJson(resp.data, resp.headers);
      
      // Check if we got HTML or non-JSON response
      if ((parsed as any)._raw) {
        console.error('❌ [TIKTOK] Received non-JSON response from video list:', {
          contentType: (parsed as any)._contentType,
          preview: (parsed as any)._raw.slice(0, 500)
        });
        throw new Error(`TikTok returned non-JSON response: ${(parsed as any)._contentType}`);
      }

      const body: any = parsed;
      const data = body?.data;
      
      if (!data) {
        throw new Error('Invalid response from video list endpoint');
      }
      
      console.log(`✅ [TIKTOK] Retrieved ${data.videos?.length ?? 0} videos`);
      return data;
    } catch (error) {
      console.error("❌ [TIKTOK] Videos fetch failed");
      this.handleAxiosError(error);
      throw error;
    }
  }

  /** ===== Misc endpoints ===== */

  /**
   * Revoke (logout) an access token.
   * Uses new v2 revoke endpoint with form-urlencoded payload.
   */
  async revokeToken(accessToken: string): Promise<boolean> {
    try {
      console.log("🚪 [TIKTOK] Revoking access token");

      const formData = new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        token: accessToken,
        token_type_hint: "access_token",
      });

      await this.http.post(
        "https://open.tiktokapis.com/v2/oauth/revoke/",
        formData.toString(),
        { 
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          responseType: 'text'
        },
      );

      console.log("✅ [TIKTOK] Access token revoked");
      return true;
    } catch (_error) {
      console.error("❌ [TIKTOK] Token revocation failed (non-fatal)");
      return false;
    }
  }

  /**
   * Best-effort validation by calling a protected resource.
   */
  async validateToken(accessToken: string): Promise<boolean> {
    try {
      await this.getUserInfo(accessToken);
      return true;
    } catch {
      console.log(
        "🔍 [TIKTOK] Token validation failed (likely expired/insufficient scope)",
      );
      return false;
    }
  }

  /**
   * Content Posting API (Share).
   * NOTE: Requires product enablement, approved scopes (e.g., video.publish/upload),
   * and often a verified domain/URL prefix if using PULL_FROM_URL.
   */
  async shareToTikTok(
    accessToken: string,
    videoUrl: string,
    description: string,
  ): Promise<any> {
    try {
      console.log("📤 [TIKTOK] Initiating video publish (direct post)");
      const payload = {
        post_info: {
          title: description.substring(0, 150),
          description,
          privacy_level: "SELF_ONLY",
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
          video_cover_timestamp_ms: 1000,
        },
        source_info: { source: "PULL_FROM_URL", video_url: videoUrl },
      };

      const response = await this.http.post(
        `${this.baseUrl}/v2/post/publish/video/init/`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json; charset=UTF-8",
          },
        },
      );

      console.log("✅ [TIKTOK] Publish init call succeeded");
      return response.data;
    } catch (error: any) {
      this.handleAxiosError(error);
      throw new Error(
        `Failed to share to TikTok: ${error?.response?.data?.error?.message || error.message}`,
      );
    }
  }

  /** ===== Helpers ===== */

  /** CSRF state: cryptographically strong, Node-safe */
  private generateRandomState(): string {
    return randomBytes(24).toString("hex");
  }

  /** TikTok error correlation id extractor */
  private extractAndLogTikTokErrorId(maybeData: any): void {
    if (!maybeData || typeof maybeData !== "object") return;
    const logId =
      maybeData.log_id || maybeData.logid || maybeData.error?.log_id;
    if (logId)
      console.error(
        "❌ [TIKTOK] log_id:",
        logId,
        "<-- save for TikTok support",
      );
  }

  /** Uniform axios error logging */
  private handleAxiosError(err: unknown) {
    const isAxios = (axios as any).isAxiosError?.(err);
    if (isAxios) {
      const ax = err as any;
      const corrId = generateCorrId();
      const status = ax.response?.status ?? 0;
      const headers = ax.response?.headers || {};
      const body =
        typeof ax.response?.data === "string"
          ? ax.response?.data
          : JSON.stringify(ax.response?.data || {});
      sniffResponse(status, headers, body, corrId);

      console.error("❌ [TIKTOK] HTTP status:", status);
      if (ax.response?.data)
        console.error(
          "❌ [TIKTOK] Body:",
          JSON.stringify(ax.response.data, null, 2),
        );
      this.extractAndLogTikTokErrorId(ax.response?.data);
    } else {
      console.error("❌ [TIKTOK] Non-axios error:", (err as Error)?.message);
    }
  }
}

/** Export singleton instance */
export const tikTokApi = new TikTokApiService();
