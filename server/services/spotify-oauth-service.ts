import crypto from 'crypto';
import { db } from '../db';
import { musicProfiles, users, type UserRole } from '@shared/schema';
import { eq } from 'drizzle-orm';

export class SpotifyOAuthService {
  private clientId: string;
  private clientSecret: string;
  private redirectUri: string;

  constructor() {
    this.clientId = process.env.SPOTIFY_CLIENT_ID!;
    this.clientSecret = process.env.SPOTIFY_CLIENT_SECRET!;
    
    // Dynamic redirect URI based on environment
    if (process.env.NODE_ENV === 'production') {
      this.redirectUri = 'https://distinkt.co/api/spotify/callback';
    } else {
      // For development, use the current Replit domain from REPLIT_DOMAINS
      const replitDomains = process.env.REPLIT_DOMAINS;
      if (replitDomains) {
        const firstDomain = replitDomains.split(',')[0];
        this.redirectUri = `https://${firstDomain}/api/spotify/callback`;
      } else {
        this.redirectUri = 'http://localhost:5000/api/spotify/callback';
      }
    }
    
    console.log('Spotify OAuth redirect URI:', this.redirectUri);
    
    if (!this.clientId || !this.clientSecret) {
      throw new Error('Spotify Client ID and Secret are required');
    }
  }

  /**
   * Generate authorization URL for Spotify OAuth
   */
  generateAuthUrl(userId: number): string {
    const state = crypto.randomBytes(16).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    
    // Store state and code verifier for this user
    this.storeVerifier(userId, codeVerifier, state);

    const scopes = [
      'playlist-read-private',
      'playlist-read-collaborative', 
      'user-read-recently-played',
      'user-read-playback-state',
      'user-top-read'
    ].join(' ');

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      scope: scopes,
      redirect_uri: this.redirectUri,
      state: `${userId}:${state}`,
      code_challenge_method: 'S256',
      code_challenge: codeChallenge
    });

    return `https://accounts.spotify.com/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, userId: number, state: string): Promise<any> {
    const { codeVerifier } = this.getVerifier(userId, state);
    
    if (!codeVerifier) {
      throw new Error('Invalid state or code verifier not found');
    }

    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.redirectUri,
        code_verifier: codeVerifier
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Token exchange failed: ${errorData.error_description || errorData.error}`);
    }

    const tokenData = await response.json();
    
    // Store access token and refresh token in database
    await this.storeTokens(userId, tokenData);
    
    return tokenData;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(userId: number): Promise<string> {
    const [profile] = await db
      .select({
        spotifyRefreshToken: musicProfiles.spotifyRefreshToken
      })
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId));

    if (!profile?.spotifyRefreshToken) {
      throw new Error('No refresh token found for user');
    }

    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: profile.spotifyRefreshToken
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Token refresh failed: ${errorData.error_description || errorData.error}`);
    }

    const tokenData = await response.json();
    
    // Update tokens in musicProfiles
    await db
      .update(musicProfiles)
      .set({
        spotifyRefreshToken: tokenData.refresh_token || profile.spotifyRefreshToken,
        spotifyConnected: true,
        lastUpdated: new Date()
      })
      .where(eq(musicProfiles.userId, userId));

    return tokenData.access_token;
  }

  /**
   * Get valid access token (using refresh token)
   * Note: Spotify doesn't return token expiry anymore, so we always refresh when needed
   */
  async getValidAccessToken(userId: number): Promise<string | null> {
    const [profile] = await db
      .select({
        spotifyRefreshToken: musicProfiles.spotifyRefreshToken
      })
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId));

    if (!profile?.spotifyRefreshToken) {
      return null;
    }

    // Always refresh to get a fresh token
    try {
      return await this.refreshAccessToken(userId);
    } catch (error) {
      console.error('Failed to refresh Spotify token:', error);
      return null;
    }
  }

  /**
   * Fetch user's top artists and tracks using OAuth token
   */
  async fetchUserTopData(accessToken: string): Promise<{
    topArtists: any[];
    topTracks: any[];
    genres: string[];
  }> {
    try {
      // Fetch top artists (medium term = ~6 months)
      const artistsResponse = await fetch(
        'https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=50',
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      // Fetch top tracks (medium term = ~6 months)
      const tracksResponse = await fetch(
        'https://api.spotify.com/v1/me/top/tracks?time_range=medium_term&limit=50',
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (!artistsResponse.ok || !tracksResponse.ok) {
        throw new Error('Failed to fetch Spotify top data');
      }

      const artistsData = await artistsResponse.json() as { items: any[] };
      const tracksData = await tracksResponse.json() as { items: any[] };

      // Extract unique genres from artists
      const genresSet = new Set<string>();
      artistsData.items.forEach(artist => {
        artist.genres?.forEach((genre: string) => genresSet.add(genre));
      });

      return {
        topArtists: artistsData.items.map(artist => ({
          id: artist.id,
          name: artist.name,
          genres: artist.genres,
          popularity: artist.popularity
        })),
        topTracks: tracksData.items.map(track => ({
          id: track.id,
          name: track.name,
          artist: track.artists[0]?.name,
          album: track.album?.name,
          popularity: track.popularity
        })),
        genres: Array.from(genresSet).slice(0, 30) // Limit to top 30 genres
      };
    } catch (error) {
      console.error('Error fetching Spotify top data:', error);
      throw error;
    }
  }

  // In-memory storage for code verifiers (replace with Redis in production)
  private verifiers = new Map<string, { codeVerifier: string; timestamp: number }>();

  private storeVerifier(userId: number, codeVerifier: string, state: string) {
    this.verifiers.set(`${userId}:${state}`, {
      codeVerifier,
      timestamp: Date.now()
    });
    
    // Clean up old verifiers (older than 10 minutes)
    for (const [key, value] of this.verifiers.entries()) {
      if (Date.now() - value.timestamp > 10 * 60 * 1000) {
        this.verifiers.delete(key);
      }
    }
  }

  private getVerifier(userId: number, state: string): { codeVerifier: string | null } {
    const stored = this.verifiers.get(`${userId}:${state}`);
    if (stored && Date.now() - stored.timestamp < 10 * 60 * 1000) {
      this.verifiers.delete(`${userId}:${state}`); // Use once
      return { codeVerifier: stored.codeVerifier };
    }
    return { codeVerifier: null };
  }

  private async storeTokens(userId: number, tokenData: any) {
    // Get user's role
    const [user] = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, userId));
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Get Spotify user ID
    const spotifyUserResponse = await fetch('https://api.spotify.com/v1/me', {
      headers: { 'Authorization': `Bearer ${tokenData.access_token}` }
    });
    
    const spotifyUser = await spotifyUserResponse.json();
    
    // Check if music profile exists
    const [existingProfile] = await db
      .select()
      .from(musicProfiles)
      .where(eq(musicProfiles.userId, userId));
    
    if (existingProfile) {
      // Update existing profile
      await db
        .update(musicProfiles)
        .set({
          spotifyConnected: true,
          spotifyUserId: spotifyUser.id,
          spotifyRefreshToken: tokenData.refresh_token,
          lastUpdated: new Date()
        })
        .where(eq(musicProfiles.userId, userId));
    } else {
      // Create new profile
      await db
        .insert(musicProfiles)
        .values({
          userId,
          role: user.role as UserRole,
          spotifyConnected: true,
          spotifyUserId: spotifyUser.id,
          spotifyRefreshToken: tokenData.refresh_token,
          allowDataCollection: true,
          shareMusicProfile: false
        });
    }
  }
}

export const spotifyOAuthService = new SpotifyOAuthService();
