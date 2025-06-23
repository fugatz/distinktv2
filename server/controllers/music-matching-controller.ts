import { Request, Response } from "express";
import { musicMatchingService } from "../services/music-matching-service";
import { 
  insertDirectorMusicPreferenceSchema,
  insertProjectMusicReferenceSchema
} from "../../shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

/**
 * Controller for handling music-related matching functionality
 */
export class MusicMatchingController {
  /**
   * DIRECTOR MUSIC PREFERENCES
   */
  
  // GET /api/music/director/:directorId/preferences
  async getDirectorMusicPreferences(req: Request, res: Response) {
    try {
      const directorId = parseInt(req.params.directorId);
      if (isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid director ID" });
      }

      const preferences = await musicMatchingService.getDirectorMusicPreferences(directorId);
      if (!preferences) {
        return res.status(404).json({ error: "Music preferences not found for this director" });
      }

      return res.status(200).json(preferences);
    } catch (error) {
      console.error("Error fetching director music preferences:", error);
      return res.status(500).json({ error: "Failed to fetch music preferences" });
    }
  }

  // POST /api/music/director/:directorId/preferences
  async saveDirectorMusicPreferences(req: Request, res: Response) {
    try {
      const directorId = parseInt(req.params.directorId);
      if (isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid director ID" });
      }

      // Validate request body
      const validatedData = insertDirectorMusicPreferenceSchema.parse({
        ...req.body,
        directorId,
      });

      const result = await musicMatchingService.saveDirectorMusicPreferences(validatedData);
      return res.status(200).json(result);
    } catch (error) {
      console.error("Error saving director music preferences:", error);
      
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      
      return res.status(500).json({ error: "Failed to save music preferences" });
    }
  }

  /**
   * DIRECTOR MUSIC ANALYSIS
   */
  
  // GET /api/music/director/:directorId/analysis
  async getDirectorMusicAnalysis(req: Request, res: Response) {
    try {
      const directorId = parseInt(req.params.directorId);
      if (isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid director ID" });
      }

      const analysis = await musicMatchingService.getDirectorMusicAnalysis(directorId);
      if (!analysis) {
        return res.status(404).json({ error: "Music analysis not found for this director" });
      }

      return res.status(200).json(analysis);
    } catch (error) {
      console.error("Error fetching director music analysis:", error);
      return res.status(500).json({ error: "Failed to fetch music analysis" });
    }
  }

  // POST /api/music/director/:directorId/analyze
  async analyzeDirectorMusic(req: Request, res: Response) {
    try {
      const directorId = parseInt(req.params.directorId);
      if (isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid director ID" });
      }

      // Check if director has music preferences
      const preferences = await musicMatchingService.getDirectorMusicPreferences(directorId);
      if (!preferences) {
        return res.status(404).json({ error: "Director must save music preferences before analysis" });
      }

      // Perform analysis
      const result = await musicMatchingService.analyzeDirectorMusicPreferences(directorId);
      return res.status(200).json(result);
    } catch (error) {
      console.error("Error analyzing director music:", error);
      return res.status(500).json({ error: "Failed to analyze music preferences" });
    }
  }

  /**
   * PROJECT MUSIC REFERENCES
   */
  
  // GET /api/music/project/:projectId/references
  async getProjectMusicReferences(req: Request, res: Response) {
    try {
      const projectId = parseInt(req.params.projectId);
      if (isNaN(projectId)) {
        return res.status(400).json({ error: "Invalid project ID" });
      }

      const references = await musicMatchingService.getProjectMusicReferences(projectId);
      if (!references) {
        return res.status(404).json({ error: "Music references not found for this project" });
      }

      return res.status(200).json(references);
    } catch (error) {
      console.error("Error fetching project music references:", error);
      return res.status(500).json({ error: "Failed to fetch music references" });
    }
  }

  // POST /api/music/project/:projectId/references
  async saveProjectMusicReferences(req: Request, res: Response) {
    try {
      const projectId = parseInt(req.params.projectId);
      if (isNaN(projectId)) {
        return res.status(400).json({ error: "Invalid project ID" });
      }

      // Validate request body
      const validatedData = insertProjectMusicReferenceSchema.parse({
        ...req.body,
        projectId,
      });

      const result = await musicMatchingService.saveProjectMusicReferences(validatedData);
      return res.status(200).json(result);
    } catch (error) {
      console.error("Error saving project music references:", error);
      
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ error: validationError.message });
      }
      
      return res.status(500).json({ error: "Failed to save music references" });
    }
  }

  /**
   * MUSIC COMPATIBILITY SCORING
   */
  
  // GET /api/music/compatibility/:projectId/:directorId
  async getMusicCompatibility(req: Request, res: Response) {
    try {
      const projectId = parseInt(req.params.projectId);
      const directorId = parseInt(req.params.directorId);
      
      if (isNaN(projectId) || isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid project or director ID" });
      }

      const score = await musicMatchingService.getMusicCompatibilityScore(directorId, projectId);
      
      if (!score) {
        return res.status(404).json({ error: "Compatibility score not found" });
      }

      return res.status(200).json(score);
    } catch (error) {
      console.error("Error fetching music compatibility score:", error);
      return res.status(500).json({ error: "Failed to fetch compatibility score" });
    }
  }

  // POST /api/music/compatibility/:projectId/:directorId/calculate
  async calculateMusicCompatibility(req: Request, res: Response) {
    try {
      const projectId = parseInt(req.params.projectId);
      const directorId = parseInt(req.params.directorId);
      
      if (isNaN(projectId) || isNaN(directorId)) {
        return res.status(400).json({ error: "Invalid project or director ID" });
      }

      // Calculate compatibility score
      const result = await musicMatchingService.calculateMusicCompatibility(directorId, projectId);
      
      return res.status(200).json(result);
    } catch (error) {
      console.error("Error calculating music compatibility:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to calculate compatibility";
      return res.status(500).json({ error: errorMessage });
    }
  }
}

export const musicMatchingController = new MusicMatchingController();