import { Request, Response } from 'express';
import { spotifyOAuthService } from '../services/spotify-oauth-service';
import { db } from '../db';
import { directorProfiles, directorMusicPreferences } from '@shared/schema';
import { eq } from 'drizzle-orm';

/**
 * Initiate Spotify OAuth flow
 */
export async function initiateSpotifyAuth(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const userId = req.user.id;
    
    // Find director profile
    const [profile] = await db
      .select({ id: directorProfiles.id })
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId));

    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Generate authorization URL
    const authUrl = spotifyOAuthService.generateAuthUrl(userId);
    
    res.json({
      success: true,
      authUrl
    });
  } catch (error) {
    console.error('Error initiating Spotify auth:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to initiate Spotify authorization' 
    });
  }
}

/**
 * Handle Spotify OAuth callback
 */
export async function handleSpotifyCallback(req: Request, res: Response) {
  try {
    const { code, state, error } = req.query;
    
    if (error) {
      console.error('Spotify OAuth error:', error);
      return res.redirect('/director/dashboard?spotify_error=access_denied');
    }

    if (!code || !state) {
      return res.redirect('/director/dashboard?spotify_error=missing_params');
    }

    // Parse state to get director ID
    const [directorId, stateToken] = (state as string).split(':');
    const userId = parseInt(directorId);

    if (!userId || isNaN(userId)) {
      return res.redirect('/director/dashboard?spotify_error=invalid_state');
    }

    try {
      // Exchange code for token
      const tokenData = await spotifyOAuthService.exchangeCodeForToken(
        code as string, 
        userId, 
        stateToken
      );

      // Fetch user's Spotify profile to get username
      const spotifyProfile = await fetchSpotifyUserProfile(tokenData.access_token);
      
      if (spotifyProfile) {
        // Update director profile with Spotify username
        await db
          .update(directorProfiles)
          .set({
            spotifyUsername: spotifyProfile.id,
            allowPlaylistAnalysis: true,
            spotifyConnected: true
          })
          .where(eq(directorProfiles.userId, userId));

        // Fetch top artists and tracks
        try {
          const topData = await spotifyOAuthService.fetchUserTopData(tokenData.access_token);
          
          // Get director profile ID
          const [directorProfile] = await db
            .select({ id: directorProfiles.id })
            .from(directorProfiles)
            .where(eq(directorProfiles.userId, userId));

          if (directorProfile) {
            // Store music preferences
            const [existing] = await db
              .select()
              .from(directorMusicPreferences)
              .where(eq(directorMusicPreferences.directorId, directorProfile.id));

            const musicData = {
              directorId: directorProfile.id,
              spotifyConnected: true,
              spotifyUserId: spotifyProfile.id,
              genres: topData.genres,
              artists: topData.topArtists.map(a => a.name),
              tracks: topData.topTracks.map(t => t.name),
              shareMusicProfile: true,
              allowDataCollection: true,
              lastUpdated: new Date()
            };

            if (existing) {
              await db
                .update(directorMusicPreferences)
                .set(musicData)
                .where(eq(directorMusicPreferences.id, existing.id));
            } else {
              await db
                .insert(directorMusicPreferences)
                .values(musicData);
            }

            console.log(`✅ Stored Spotify data: ${topData.genres.length} genres, ${topData.topArtists.length} artists, ${topData.topTracks.length} tracks`);
          }
        } catch (error) {
          console.error('Error fetching/storing Spotify top data:', error);
          // Continue anyway - user is still connected
        }
      }

      // Redirect back to dashboard with success
      return res.redirect('/director/dashboard?spotify_success=true');
      
    } catch (tokenError) {
      console.error('Token exchange error:', tokenError);
      return res.redirect('/director/dashboard?spotify_error=token_exchange_failed');
    }
  } catch (error) {
    console.error('Spotify callback error:', error);
    return res.redirect('/director/dashboard?spotify_error=callback_failed');
  }
}

/**
 * Check Spotify connection status
 */
export async function checkSpotifyConnectionStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const userId = req.user.id;
    
    const [profile] = await db
      .select({
        spotifyConnected: directorProfiles.spotifyConnected,
        spotifyUsername: directorProfiles.spotifyUsername,
        spotifyTokenExpiry: directorProfiles.spotifyTokenExpiry
      })
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId));

    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    const isTokenValid = profile.spotifyTokenExpiry && 
      new Date() < new Date(profile.spotifyTokenExpiry.getTime() - 5 * 60 * 1000);

    // Get the director profile to access the ID
    const [directorProfile] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.userId, userId))
      .limit(1);

    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Check if we have stored music preferences (from director_music_preferences table)
    const [musicPrefs] = await db
      .select()
      .from(directorMusicPreferences)
      .where(eq(directorMusicPreferences.directorId, directorProfile.id))
      .limit(1);

    const hasStoredProfile = !!(musicPrefs?.genres && musicPrefs.genres.length > 0);
    
    // Determine connection status based on policy:
    // - "connected" = active token for fresh data
    // - "stored" = we have profile data but connection expired  
    // - "never" = never connected
    let connectionStatus = 'never';
    if (profile.spotifyConnected && isTokenValid) {
      connectionStatus = 'connected';
    } else if (profile.spotifyConnected && hasStoredProfile) {
      connectionStatus = 'stored';
    }

    res.json({
      success: true,
      connected: profile.spotifyConnected && isTokenValid,
      connectionStatus,
      hasStoredProfile,
      username: profile.spotifyUsername,
      tokenExpiry: profile.spotifyTokenExpiry
    });
  } catch (error) {
    console.error('Error checking Spotify connection:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to check Spotify connection' 
    });
  }
}

/**
 * Disconnect Spotify account
 */
export async function disconnectSpotify(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const userId = req.user.id;
    
    await db
      .update(directorProfiles)
      .set({
        spotifyConnected: false,
        spotifyAccessToken: null,
        spotifyRefreshToken: null,
        spotifyTokenExpiry: null,
        spotifyUsername: null,
        allowPlaylistAnalysis: false
      })
      .where(eq(directorProfiles.userId, userId));

    res.json({
      success: true,
      message: 'Spotify account disconnected successfully'
    });
  } catch (error) {
    console.error('Error disconnecting Spotify:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to disconnect Spotify account' 
    });
  }
}

/**
 * Helper function to fetch Spotify user profile
 */
async function fetchSpotifyUserProfile(accessToken: string) {
  try {
    const response = await fetch('https://api.spotify.com/v1/me', {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch user profile: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching Spotify user profile:', error);
    return null;
  }
}