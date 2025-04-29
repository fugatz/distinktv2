import { Router } from 'express';
import { getDirectorRecentSongs, checkSpotifyUsername } from '../controllers/spotify-controller';
import { checkFeatureEnabled } from '../middleware/feature-flags';
import { spotifyService } from '../services/spotify-service';

const router = Router();

// Apply feature flag middleware to all Spotify routes
router.use(checkFeatureEnabled('ENABLE_SPOTIFY_INTEGRATION'));

// Get recent songs from a director's Spotify playlists
router.get('/directors/:directorId/spotify/recent-songs', getDirectorRecentSongs);

// Verify if a Spotify username is valid (auth protected)
router.get('/spotify/check-username/:username', checkSpotifyUsername);

// Test route to verify Spotify API connection
router.get('/test-connection', async (req, res) => {
  try {
    // Try to get a test Spotify user profile to verify credentials
    const testUsername = 'spotify'; // The official Spotify user account
    const profile = await spotifyService.getSpotifyProfile(testUsername);
    
    if (profile) {
      res.status(200).json({
        success: true,
        message: 'Successfully connected to Spotify API',
        profile: {
          id: profile.id,
          displayName: profile.display_name,
          followers: profile.followers?.total,
          images: profile.images
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Failed to get Spotify profile'
      });
    }
  } catch (error) {
    console.error('Spotify test connection error:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;