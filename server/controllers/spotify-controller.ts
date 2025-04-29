import { Request, Response } from 'express';
import { spotifyService } from '../services/spotify-service';
import { db } from '../db';
import { directorProfiles } from '@shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Get the recent songs from a director's Spotify playlists
 */
export async function getDirectorRecentSongs(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    // Check if director has allowed playlist analysis
    const [profile] = await db
      .select({
        allowPlaylistAnalysis: directorProfiles.allowPlaylistAnalysis,
        spotifyUsername: directorProfiles.spotifyUsername
      })
      .from(directorProfiles)
      .where(eq(directorProfiles.id, directorId));

    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    if (!profile.allowPlaylistAnalysis) {
      return res.status(403).json({ 
        message: "This director has not enabled Spotify playlist analysis" 
      });
    }

    if (!profile.spotifyUsername) {
      return res.status(404).json({ 
        message: "This director has not connected their Spotify account" 
      });
    }

    // Verify the Spotify account exists
    const spotifyProfile = await spotifyService.getSpotifyProfile(profile.spotifyUsername);
    if (!spotifyProfile) {
      return res.status(404).json({ 
        message: "Spotify account not found. Please verify the username." 
      });
    }

    // Get recent songs
    const recentSongs = await spotifyService.getDirectorRecentSongs(directorId);
    
    return res.status(200).json({
      songs: recentSongs,
      spotifyProfile: {
        id: spotifyProfile.id,
        displayName: spotifyProfile.display_name,
        followers: spotifyProfile.followers?.total,
        images: spotifyProfile.images,
        externalUrl: spotifyProfile.external_urls?.spotify
      }
    });
  } catch (error) {
    console.error("Error fetching Spotify data:", error);
    return res.status(500).json({ 
      message: "Failed to get Spotify data", 
      error: error instanceof Error ? error.message : "Unknown error" 
    });
  }
}

/**
 * Check if a Spotify username is valid
 */
export async function checkSpotifyUsername(req: Request, res: Response) {
  try {
    const { username } = req.params;
    
    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }

    const profile = await spotifyService.getSpotifyProfile(username);
    
    if (!profile) {
      return res.status(200).json({ exists: false, message: "Spotify username not found" });
    }

    return res.status(200).json({ 
      exists: true,
      profile: {
        id: profile.id,
        displayName: profile.display_name,
        followers: profile.followers?.total,
        images: profile.images,
        externalUrl: profile.external_urls?.spotify
      }
    });
  } catch (error) {
    console.error("Error checking Spotify username:", error);
    return res.status(500).json({ 
      exists: false, 
      message: "Failed to verify Spotify username",
      error: error instanceof Error ? error.message : "Unknown error" 
    });
  }
}