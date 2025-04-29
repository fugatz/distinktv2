import express from 'express';
import { musicMatchingController } from '../controllers/music-matching-controller';
import { checkFeatureEnabled } from '../middleware/feature-flags';

const router = express.Router();

// Apply feature flag middleware to all music matching routes
router.use(checkFeatureEnabled('ENABLE_MUSIC_MATCHING'));

// Calculate music compatibility between a director and a project
router.get('/compatibility/:directorId/:projectId', musicMatchingController.calculateCompatibility);

// Find directors with similar music taste to a given project
router.get('/similar-directors/:projectId', musicMatchingController.findSimilarDirectors);

export default router;