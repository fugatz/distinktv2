import { Router } from 'express';
import { getDirectorRecentSongs, checkSpotifyUsername } from '../controllers/spotify-controller';
import { checkFeatureEnabled } from '../middleware/feature-flags';

const router = Router();

// Apply feature flag middleware to all Spotify routes
router.use(checkFeatureEnabled('ENABLE_SPOTIFY_INTEGRATION'));

// Get recent songs from a director's Spotify playlists
router.get('/directors/:directorId/spotify/recent-songs', getDirectorRecentSongs);

// Verify if a Spotify username is valid
router.get('/spotify/check-username/:username', checkSpotifyUsername);

export default router;