import { Router } from "express";
import { 
  calculateMatchScore, 
  getMatchAnalysis, 
  findTopMatches,
  generateShortlist 
} from "../controllers/ai-matching";
import { requireAuth, requireAdmin } from "../controllers/auth";

const router = Router();

// Calculate match score between a project and director
router.get("/match/:projectId/:directorId", requireAuth, calculateMatchScore);

// Get detailed analysis of match between project and director
router.get("/analysis/:projectId/:directorId", requireAuth, getMatchAnalysis);

// Find top matching directors for a project
router.get("/top-matches/:projectId", requireAuth, findTopMatches);

// Generate shortlist based on AI matching (admin only)
router.post("/generate-shortlist/:projectId", requireAuth, requireAdmin, generateShortlist);

export default router;