import { Router } from 'express';
import { getPublicDirectorRecentSongs } from '../controllers/spotify-controller';

const router = Router();

// Get recent songs from a director's Spotify playlists (public route)
router.get('/directors/:directorId/spotify/recent-songs', getPublicDirectorRecentSongs);

export default router;