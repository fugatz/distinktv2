import crypto from 'crypto';
import { db } from '../db';
import { directorProfiles } from '@shared/schema';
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
  generateAuthUrl(directorId: number): string {
    const state = crypto.randomBytes(16).toString('hex');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    
    // Store state and code verifier for this director (in production, use Redis or similar)
    // For now, we'll store in memory - this should be replaced with proper storage
    this.storeVerifier(directorId, codeVerifier, state);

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
      state: `${directorId}:${state}`,
      code_challenge_method: 'S256',
      code_challenge: codeChallenge
    });

    return `https://accounts.spotify.com/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, directorId: number, state: string): Promise<any> {
    const { codeVerifier } = this.getVerifier(directorId, state);
    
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
    await this.storeTokens(directorId, tokenData);
    
    return tokenData;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(directorId: number): Promise<string> {
    const [profile] = await db
      .select({
        spotifyRefreshToken: directorProfiles.spotifyRefreshToken
      })
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, directorId));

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
    
    // Update access token in database
    await db
      .update(directorProfiles)
      .set({
        spotifyAccessToken: tokenData.access_token,
        spotifyTokenExpiry: new Date(Date.now() + tokenData.expires_in * 1000),
        spotifyConnected: true
      })
      .where(eq(directorProfiles.userId, directorId));

    return tokenData.access_token;
  }

  /**
   * Get valid access token (refresh if needed)
   */
  async getValidAccessToken(directorId: number): Promise<string | null> {
    const [profile] = await db
      .select({
        spotifyAccessToken: directorProfiles.spotifyAccessToken,
        spotifyTokenExpiry: directorProfiles.spotifyTokenExpiry
      })
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, directorId));

    if (!profile?.spotifyAccessToken) {
      return null;
    }

    // Check if token is expired (with 5 minute buffer)
    const now = new Date();
    const expiry = profile.spotifyTokenExpiry;
    
    if (expiry && now >= new Date(expiry.getTime() - 5 * 60 * 1000)) {
      // Token is expired or will expire soon, refresh it
      try {
        return await this.refreshAccessToken(directorId);
      } catch (error) {
        console.error('Failed to refresh Spotify token:', error);
        return null;
      }
    }

    return profile.spotifyAccessToken;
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

  private storeVerifier(directorId: number, codeVerifier: string, state: string) {
    this.verifiers.set(`${directorId}:${state}`, {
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

  private getVerifier(directorId: number, state: string): { codeVerifier: string | null } {
    const stored = this.verifiers.get(`${directorId}:${state}`);
    if (stored && Date.now() - stored.timestamp < 10 * 60 * 1000) {
      this.verifiers.delete(`${directorId}:${state}`); // Use once
      return { codeVerifier: stored.codeVerifier };
    }
    return { codeVerifier: null };
  }

  private async storeTokens(directorId: number, tokenData: any) {
    const expiryDate = new Date(Date.now() + tokenData.expires_in * 1000);
    
    await db
      .update(directorProfiles)
      .set({
        spotifyAccessToken: tokenData.access_token,
        spotifyRefreshToken: tokenData.refresh_token,
        spotifyTokenExpiry: expiryDate,
        spotifyConnected: true
      })
      .where(eq(directorProfiles.userId, directorId));
  }
}

export const spotifyOAuthService = new SpotifyOAuthService();