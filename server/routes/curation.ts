import express from "express";
import * as curationController from "../controllers/curation";
import * as authController from "../controllers/auth";

const router = express.Router();

// Project curation metrics
router.get(
  "/projects/:projectId/curation/metrics",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.getCurationMetrics
);

// Project curation notes
router.get(
  "/projects/:projectId/curation/notes",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.getCurationNotes
);

router.post(
  "/projects/:projectId/curation/notes",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.addCurationNote
);

router.patch(
  "/projects/:projectId/curation/notes/:noteId",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.updateCurationNote
);

router.delete(
  "/projects/:projectId/curation/notes/:noteId",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.deleteCurationNote
);

// Director curation status
router.get(
  "/projects/:projectId/curation/status",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.getCurationStatus
);

// Add/remove director from curation
router.post(
  "/projects/:projectId/curation/directors/:directorId",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.updateDirectorCurationStatus
);

// Reset director curation status
router.delete(
  "/projects/:projectId/curation/directors/:directorId",
  authController.requireAuth,
  authController.requireAdmin,
  curationController.resetDirectorCurationStatus
);

export default router;