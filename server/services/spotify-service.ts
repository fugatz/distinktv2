import fetch from 'node-fetch';
import { db } from '../db';
import { directorProfiles } from '@shared/schema';
import { eq } from 'drizzle-orm';

export class SpotifyService {
  private clientId: string;
  private clientSecret: string;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor() {
    this.clientId = process.env.SPOTIFY_CLIENT_ID || '';
    this.clientSecret = process.env.SPOTIFY_CLIENT_SECRET || '';
    
    if (!this.clientId || !this.clientSecret) {
      console.warn('Spotify credentials not found. Spotify integration will not work.');
    }
  }

  /**
   * Get Spotify access token using client credentials flow
   */
  private async getAccessToken(): Promise<string> {
    // Check if we have a valid token
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    // Get a new token
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64')}`
      },
      body: 'grant_type=client_credentials'
    });

    if (!response.ok) {
      const errorData = await response.json() as { error: string };
      throw new Error(`Failed to get Spotify access token: ${errorData.error}`);
    }

    const data = await response.json() as { access_token: string, expires_in: number };
    this.accessToken = data.access_token;
    this.tokenExpiresAt = Date.now() + ((data.expires_in - 60) * 1000); // Subtract 1 minute for safety
    
    return this.accessToken;
  }

  /**
   * Check if a Spotify username exists
   */
  async checkUserExists(username: string): Promise<boolean> {
    try {
      const token = await this.getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/users/${username}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      return response.ok;
    } catch (error) {
      console.error('Error checking Spotify user:', error);
      return false;
    }
  }

  /**
   * Get a user's public playlists
   */
  async getUserPlaylists(username: string): Promise<any[]> {
    try {
      const token = await this.getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/users/${username}/playlists?limit=50`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json() as { error?: { message: string } };
        throw new Error(`Failed to get user playlists: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json() as { items: any[] };
      return data.items;
    } catch (error) {
      console.error('Error fetching Spotify playlists:', error);
      return [];
    }
  }

  /**
   * Get tracks from a playlist
   */
  async getPlaylistTracks(playlistId: string): Promise<any[]> {
    try {
      const token = await this.getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json() as { error?: { message: string } };
        throw new Error(`Failed to get playlist tracks: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json() as { items: any[] };
      return data.items.map(item => item.track);
    } catch (error) {
      console.error('Error fetching playlist tracks:', error);
      return [];
    }
  }

  /**
   * Gets recently played tracks for a user - requires OAuth token with user-read-recently-played scope
   * Currently not implemented since we're using client credentials flow
   * This would be used with a proper user OAuth authorization flow
   */
  async getRecentlyPlayedTracks(accessToken: string, limit: number = 20): Promise<any[]> {
    try {
      const response = await fetch(`https://api.spotify.com/v1/me/player/recently-played?limit=${limit}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json() as { error?: { message: string } };
        throw new Error(`Failed to get recently played tracks: ${errorData.error?.message || 'Unknown error'}`);
      }

      const data = await response.json() as { items: any[] };
      return data.items.map(item => item.track);
    } catch (error) {
      console.error('Error fetching recently played tracks:', error);
      return [];
    }
  }

  /**
   * Get a director's recent songs based on their playlists
   * This is a simplified version that gets tracks from their most recent playlist
   * Note: In a future version, we could implement OAuth to get their recently played tracks directly
   */
  async getDirectorRecentSongs(directorId: number): Promise<any[]> {
    try {
      // Fetch the director profile to get Spotify username
      const [profile] = await db
        .select({
          spotifyUsername: directorProfiles.spotifyUsername,
          allowPlaylistAnalysis: directorProfiles.allowPlaylistAnalysis
        })
        .from(directorProfiles)
        .where(eq(directorProfiles.id, directorId));

      if (!profile?.spotifyUsername || !profile.allowPlaylistAnalysis) {
        return [];
      }

      // Get user's playlists
      const playlists = await this.getUserPlaylists(profile.spotifyUsername);
      
      if (playlists.length === 0) {
        return [];
      }

      // Get the most recent playlist
      const mostRecentPlaylist = playlists[0];
      
      // Get tracks from the playlist
      const tracks = await this.getPlaylistTracks(mostRecentPlaylist.id);
      
      // Return formatted track data
      return tracks.map(track => ({
        id: track.id,
        name: track.name,
        artist: track.artists.map((a: any) => a.name).join(', '),
        album: track.album.name,
        popularity: track.popularity,
        playlistName: mostRecentPlaylist.name
      })).slice(0, 20); // Limit to 20 tracks
    } catch (error) {
      console.error('Error getting director recent songs:', error);
      return [];
    }
  }

  /**
   * Get director's Spotify profile information
   */
  async getSpotifyProfile(username: string): Promise<any> {
    try {
      const token = await this.getAccessToken();
      const response = await fetch(`https://api.spotify.com/v1/users/${username}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null; // User not found
        }
        const errorData = await response.json() as { error?: { message: string } };
        throw new Error(`Failed to get Spotify profile: ${errorData.error?.message || 'Unknown error'}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching Spotify profile:', error);
      return null;
    }
  }
}

// Export singleton instance
export const spotifyService = new SpotifyService();