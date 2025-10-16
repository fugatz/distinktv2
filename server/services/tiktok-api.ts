import axios, { AxiosInstance, AxiosResponse } from "axios";
import {
  sniffResponse,
  logWithCorrId,
  generateCorrId,
} from "../utils/oauth-errors.js";
import { randomBytes } from "node:crypto";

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
    });

    // Response interceptor: surface parsing anomalies for debugging
    this.http.interceptors.response.use(
      (response) => response,
      (error) => {
        if (
          error?.message?.toLowerCase().includes("json") ||
          error?.message?.includes("Unterminated")
        ) {
          // Helpful diagnostics without leaking secrets
          console.error("❌ [TIKTOK-AXIOS] JSON parsing anomaly on", {
            url: error.config?.url,
            method: error.config?.method,
            status: error.response?.status,
          });
          if (error.response?.data) {
            const preview = String(error.response.data);
            console.error(
              "❌ [TIKTOK-AXIOS] Raw response (first 500 chars):",
              preview.slice(0, 500),
            );
          }
        }
        return Promise.reject(error);
      },
    );

    console.log(
      "🎵 [TIKTOK] TikTok API service initialized (SANDBOX/DEV ready)",
    );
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
   * Handles both possible response shapes:
   *  - { access_token, ... }  OR  { data: { access_token, ... } }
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

      const response: AxiosResponse<any> = await this.http.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
      );

      // Wire-level diagnostics (sanitized)
      const corrId = generateCorrId();
      sniffResponse(
        response.status,
        response.headers,
        JSON.stringify(response.data ?? {}),
        corrId,
      );

      const tok = (response.data?.data ??
        response.data) as Partial<TikTokTokenResponse>;
      logWithCorrId("TT_TOKEN_SUCCESS", corrId, {
        status: response.status,
        hasAccessToken: !!tok?.access_token,
        hasRefreshToken: !!tok?.refresh_token,
        scope: tok?.scope,
      });

      if (!tok?.access_token) {
        throw new Error("Invalid token response: missing access_token");
      }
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

      const response: AxiosResponse<any> = await this.http.post(
        `${this.baseUrl}/v2/oauth/token/`,
        formData.toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
      );

      const tok = (response.data?.data ??
        response.data) as Partial<TikTokTokenResponse>;
      if (!tok?.access_token)
        throw new Error("Invalid refresh response: missing access_token");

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
   * Ensure you requested the scopes that back these fields (e.g., user.info.profile / user.info.stats).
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
      const response: AxiosResponse<{ data: { user: TikTokUserInfo } }> =
        await this.http.get(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

      const user = response.data?.data?.user;
      if (!user) throw new Error("Invalid response from user info endpoint");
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
        "like_count",
        "comment_count",
        "share_count",
        "view_count",
        "create_time",
      ].join(",");

      const url = `${this.baseUrl}/v2/video/list/?fields=${encodeURIComponent(fields)}`;
      const response: AxiosResponse<{ data: TikTokVideosResponse }> =
        await this.http.post(
          url,
          { cursor, max_count: Math.min(maxCount, 20) },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          },
        );

      const data = response.data?.data;
      if (!data) throw new Error("Invalid response from video list endpoint");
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
   * Uses legacy revoke endpoint with form-urlencoded payload.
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
        "https://open-api.tiktok.com/oauth/revoke/",
        formData.toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
      );

      console.log("✅ [TIKTOK] Access token revoked");
      return true;
    } catch (error) {
      console.error("❌ [TIKTOK] Token revocation failed (non-fatal)");
      // Keep non-fatal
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
   * and often verified domain/URL prefix if using PULL_FROM_URL.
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

  /** Extract & log TikTok log_id for support correlation */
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
    if ((axios as any).isAxiosError?.(err)) {
      const ax = err as any;
      const corrId = generateCorrId();
      const status = ax.response?.status;
      const headers = ax.response?.headers || {};
      const body =
        typeof ax.response?.data === "string"
          ? ax.response?.data
          : JSON.stringify(ax.response?.data || {});
      sniffResponse(status || 0, headers, body, corrId);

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

  /** CSRF state: cryptographically strong, Node-safe */
  private generateRandomState(): string {
    return randomBytes(24).toString("hex");
  }
}

/** Export singleton instance */
export const tikTokApi = new TikTokApiService();
