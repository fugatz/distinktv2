import express from "express";
import { musicMatchingController } from "../controllers/music-matching-controller";
import { isFeatureEnabled } from "../middleware/feature-flags";

export const musicMatchingRouter = express.Router();

// Apply feature flag middleware to all music matching routes
// Only allow access to these routes if the music matching feature is enabled
musicMatchingRouter.use((req, res, next) => {
  if (isFeatureEnabled("ENABLE_MUSIC_MATCHING")) {
    next();
  } else {
    res.status(404).json({
      error: 'Feature not available',
      message: 'The music matching feature is currently not available.'
    });
  }
});

/**
 * DIRECTOR MUSIC PREFERENCES ROUTES
 */
musicMatchingRouter.get(
  "/director/:directorId/preferences",
  musicMatchingController.getDirectorMusicPreferences.bind(musicMatchingController)
);

musicMatchingRouter.post(
  "/director/:directorId/preferences",
  musicMatchingController.saveDirectorMusicPreferences.bind(musicMatchingController)
);

/**
 * DIRECTOR MUSIC ANALYSIS ROUTES
 */
musicMatchingRouter.get(
  "/director/:directorId/analysis",
  musicMatchingController.getDirectorMusicAnalysis.bind(musicMatchingController)
);

musicMatchingRouter.post(
  "/director/:directorId/analyze",
  musicMatchingController.analyzeDirectorMusic.bind(musicMatchingController)
);

/**
 * PROJECT MUSIC REFERENCES ROUTES
 */
musicMatchingRouter.get(
  "/project/:projectId/references",
  musicMatchingController.getProjectMusicReferences.bind(musicMatchingController)
);

musicMatchingRouter.post(
  "/project/:projectId/references",
  musicMatchingController.saveProjectMusicReferences.bind(musicMatchingController)
);

/**
 * MUSIC COMPATIBILITY SCORING ROUTES
 */
musicMatchingRouter.get(
  "/compatibility/:projectId/:directorId",
  musicMatchingController.getMusicCompatibility.bind(musicMatchingController)
);

musicMatchingRouter.post(
  "/compatibility/:projectId/:directorId/calculate",
  musicMatchingController.calculateMusicCompatibility.bind(musicMatchingController)
);