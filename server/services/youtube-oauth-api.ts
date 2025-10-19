import crypto from 'crypto';
import { google } from 'googleapis';

/**
 * YouTube OAuth Service
 * Handles OAuth 2.0 flow for YouTube Data API v3
 */

const YOUTUBE_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID || '';
const YOUTUBE_CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET || '';
const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/userinfo.profile'
];

export interface YouTubeTokenData {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
}

export interface YouTubeUserInfo {
  id: string;
  email?: string;
  name: string;
  picture?: string;
}

export interface YouTubeChannelData {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  customUrl?: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

export interface YouTubeVideoData {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  embedUrl: string;
  tags?: string[];
}

class YouTubeOAuthAPI {
  private oauth2Client: any;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      YOUTUBE_CLIENT_ID,
      YOUTUBE_CLIENT_SECRET
    );
  }

  /**
   * Generate YouTube OAuth authorization URL
   */
  generateAuthUrl(redirectUri: string): { authUrl: string; state: string } {
    // Generate random state for CSRF protection
    const state = crypto.randomBytes(32).toString('hex');

    this.oauth2Client.redirectUri = redirectUri;

    const authUrl = this.oauth2Client.generateAuthUrl({
      access_type: 'offline', // Get refresh token
      scope: YOUTUBE_SCOPES,
      state,
      prompt: 'consent' // Force consent screen to always get refresh token
    });

    return { authUrl, state };
  }

  /**
   * Exchange authorization code for access token
   */
  async getAccessToken(code: string, redirectUri: string): Promise<YouTubeTokenData> {
    try {
      this.oauth2Client.redirectUri = redirectUri;
      
      const { tokens } = await this.oauth2Client.getToken(code);

      if (!tokens.access_token) {
        throw new Error('No access token received');
      }

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token || '',
        expires_in: tokens.expiry_date ? Math.floor((tokens.expiry_date - Date.now()) / 1000) : 3600,
        scope: tokens.scope || YOUTUBE_SCOPES.join(' '),
        token_type: tokens.token_type || 'Bearer'
      };
    } catch (error: any) {
      console.error('❌ [YOUTUBE-OAUTH] Token exchange error:', error);
      throw new Error(`Failed to exchange code for token: ${error.message}`);
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<YouTubeTokenData> {
    try {
      this.oauth2Client.setCredentials({
        refresh_token: refreshToken
      });

      const { credentials } = await this.oauth2Client.refreshAccessToken();

      if (!credentials.access_token) {
        throw new Error('No access token received on refresh');
      }

      return {
        access_token: credentials.access_token,
        refresh_token: credentials.refresh_token || refreshToken,
        expires_in: credentials.expiry_date ? Math.floor((credentials.expiry_date - Date.now()) / 1000) : 3600,
        scope: credentials.scope || YOUTUBE_SCOPES.join(' '),
        token_type: credentials.token_type || 'Bearer'
      };
    } catch (error: any) {
      console.error('❌ [YOUTUBE-OAUTH] Token refresh error:', error);
      throw new Error(`Failed to refresh token: ${error.message}`);
    }
  }

  /**
   * Get user's YouTube channel information
   */
  async getChannelInfo(accessToken: string): Promise<YouTubeChannelData> {
    try {
      this.oauth2Client.setCredentials({
        access_token: accessToken
      });

      const youtube = google.youtube({
        version: 'v3',
        auth: this.oauth2Client
      });

      const response = await youtube.channels.list({
        part: ['snippet', 'statistics'],
        mine: true
      });

      const channel = response.data.items?.[0];
      if (!channel || !channel.id) {
        throw new Error('No YouTube channel found for this account');
      }

      return {
        id: channel.id,
        title: channel.snippet?.title || '',
        description: channel.snippet?.description || '',
        thumbnailUrl: channel.snippet?.thumbnails?.high?.url || 
                     channel.snippet?.thumbnails?.default?.url || '',
        customUrl: channel.snippet?.customUrl,
        subscriberCount: parseInt(channel.statistics?.subscriberCount || '0', 10),
        videoCount: parseInt(channel.statistics?.videoCount || '0', 10),
        viewCount: parseInt(channel.statistics?.viewCount || '0', 10)
      };
    } catch (error: any) {
      console.error('❌ [YOUTUBE-OAUTH] Channel info error:', error);
      throw new Error(`Failed to fetch channel info: ${error.message}`);
    }
  }

  /**
   * Get user's YouTube videos
   */
  async getVideos(accessToken: string, maxResults: number = 50): Promise<YouTubeVideoData[]> {
    try {
      this.oauth2Client.setCredentials({
        access_token: accessToken
      });

      const youtube = google.youtube({
        version: 'v3',
        auth: this.oauth2Client
      });

      // First, get the channel to find uploads playlist
      const channelResponse = await youtube.channels.list({
        part: ['contentDetails'],
        mine: true
      });

      const uploadsPlaylistId = channelResponse.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsPlaylistId) {
        throw new Error('No uploads playlist found');
      }

      // Get videos from uploads playlist
      const playlistResponse = await youtube.playlistItems.list({
        part: ['snippet', 'contentDetails'],
        playlistId: uploadsPlaylistId,
        maxResults
      });

      const videoIds = playlistResponse.data.items
        ?.map(item => item.contentDetails?.videoId)
        .filter(Boolean) as string[] || [];

      if (videoIds.length === 0) {
        return [];
      }

      // Get detailed video statistics and content details
      const videosResponse = await youtube.videos.list({
        part: ['snippet', 'statistics', 'contentDetails'],
        id: videoIds
      });

      const videos: YouTubeVideoData[] = videosResponse.data.items?.map(video => ({
        id: video.id!,
        title: video.snippet?.title || '',
        description: video.snippet?.description || '',
        thumbnailUrl: video.snippet?.thumbnails?.high?.url || 
                     video.snippet?.thumbnails?.default?.url || '',
        publishedAt: video.snippet?.publishedAt || '',
        duration: video.contentDetails?.duration || 'PT0S',
        viewCount: parseInt(video.statistics?.viewCount || '0', 10),
        likeCount: parseInt(video.statistics?.likeCount || '0', 10),
        commentCount: parseInt(video.statistics?.commentCount || '0', 10),
        embedUrl: `https://www.youtube.com/embed/${video.id}`,
        tags: video.snippet?.tags || []
      })) || [];

      return videos;
    } catch (error: any) {
      console.error('❌ [YOUTUBE-OAUTH] Videos fetch error:', error);
      throw new Error(`Failed to fetch videos: ${error.message}`);
    }
  }

  /**
   * Revoke YouTube access token
   */
  async revokeToken(accessToken: string): Promise<void> {
    try {
      await this.oauth2Client.revokeToken(accessToken);
    } catch (error: any) {
      console.error('❌ [YOUTUBE-OAUTH] Token revocation error:', error);
      // Don't throw - revocation failures are non-critical
    }
  }
}

export const youtubeOAuthApi = new YouTubeOAuthAPI();
