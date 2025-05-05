import { Router } from "express";
import { 
  addCurationNote,
  getProjectCurationNotes,
  updateDirectorCurationStatus,
  updateTeamNotes,
  getTeamNotes,
  getProjectCurationData
} from "../controllers/curation";
import { requireAuth, requireAdmin } from "../controllers/auth";

const router = Router();

// Get project curation data (all directors with curation status)
router.get("/projects/:id/curation", requireAuth, requireAdmin, getProjectCurationData);

// Get all curation notes for a project
router.get("/projects/:id/curation-notes", requireAuth, requireAdmin, getProjectCurationNotes);

// Add a curation note to a director for a project
router.post("/projects/:id/curation-notes", requireAuth, requireAdmin, addCurationNote);

// Update director curation status
router.patch("/projects/:id/director-status/:directorId", requireAuth, requireAdmin, updateDirectorCurationStatus);

// Update team notes for project curation
router.patch("/projects/:id/team-notes", requireAuth, requireAdmin, updateTeamNotes);

// Get team notes for project curation
router.get("/projects/:id/team-notes", requireAuth, requireAdmin, getTeamNotes);

export default router;