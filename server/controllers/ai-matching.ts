import { Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { 
  calculateTagMatchScore,
  calculateAIMatchScore,
  getDetailedAIMatchAnalysis,
  findBestDirectorMatches 
} from "../services/ai-matching";
import { directorProfiles, shortlists, projects } from "@shared/schema";

/**
 * Calculate match score between a project and director
 * Can use different matching algorithms based on query params
 */
export async function calculateMatchScore(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;
    const { method = "ai" } = req.query;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Check if director exists
    const [director] = await db
      .select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, parseInt(directorId)));

    if (!director) {
      return res.status(404).json({ error: "Director not found" });
    }

    // Calculate match score based on requested method
    let matchScore: number;
    
    if (method === "tag") {
      matchScore = await calculateTagMatchScore(
        parseInt(projectId), 
        parseInt(directorId)
      );
    } else {
      matchScore = await calculateAIMatchScore(
        parseInt(projectId), 
        parseInt(directorId)
      );
    }

    res.status(200).json({ matchScore });
  } catch (error) {
    console.error("Error calculating match score:", error);
    res.status(500).json({ 
      error: "An error occurred while calculating match score",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get detailed analysis of match between project and director
 */
export async function getMatchAnalysis(req: Request, res: Response) {
  try {
    const { projectId, directorId } = req.params;

    // Validate parameters
    if (!projectId || !directorId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and directorId" 
      });
    }

    // Get detailed match analysis
    const analysis = await getDetailedAIMatchAnalysis(
      parseInt(projectId), 
      parseInt(directorId)
    );

    res.status(200).json(analysis);
  } catch (error) {
    console.error("Error getting match analysis:", error);
    res.status(500).json({ 
      error: "An error occurred while analyzing match",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Find top matching directors for a project
 */
export async function findTopMatches(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = "10" } = req.query;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Find best director matches
    const topMatches = await findBestDirectorMatches(
      parseInt(projectId),
      parseInt(limit as string)
    );

    // Get director details for each match
    const matchesWithDetails = await Promise.all(
      topMatches.map(async (match) => {
        const directorProfile = await storage.getDirectorProfile(match.userId);
        return {
          ...match,
          profile: directorProfile,
        };
      })
    );

    res.status(200).json(matchesWithDetails);
  } catch (error) {
    console.error("Error finding top matches:", error);
    res.status(500).json({ 
      error: "An error occurred while finding top matches",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Create or update shortlist based on AI matching
 */
export async function generateShortlist(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { limit = "5" } = req.body;

    // Validate parameters
    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Find top matching directors
    const topMatches = await findBestDirectorMatches(
      parseInt(projectId),
      parseInt(limit as string)
    );

    // Create shortlist entries
    const shortlistResults = await Promise.all(
      topMatches.map(async (match) => {
        // Check if shortlist entry already exists
        const [existingShortlist] = await db
          .select()
          .from(shortlists)
          .where(
            eq(shortlists.projectId, parseInt(projectId))
          )
          .where(
            eq(shortlists.directorId, match.directorId)
          );

        if (existingShortlist) {
          // Update existing shortlist entry
          const updatedShortlist = await storage.updateShortlist(
            existingShortlist.id,
            {
              matchScore: match.matchScore,
            }
          );
          return updatedShortlist;
        } else {
          // Create new shortlist entry
          const newShortlist = await storage.createShortlist({
            projectId: parseInt(projectId),
            directorId: match.directorId,
            matchScore: match.matchScore,
            selected: false,
          });
          return newShortlist;
        }
      })
    );

    // Update project status to shortlisting if not already
    if (project.status === "matching") {
      await storage.updateProject(parseInt(projectId), {
        status: "shortlisting",
      });
    }

    res.status(200).json({
      message: "Shortlist generated successfully",
      shortlist: shortlistResults,
    });
  } catch (error) {
    console.error("Error generating shortlist:", error);
    res.status(500).json({ 
      error: "An error occurred while generating shortlist",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}