import { Request, Response } from "express";
import { storage } from "../storage";
import { db } from "../db";
import { eq, and } from "drizzle-orm";
import { 
  generateAIMatches,
  generateDirectorMatchExplanation
} from "../services/ai-matching-service";
import { DirectorMatchResult } from "../services/openai";
import { directorProfiles, shortlists, projects, projectMetrics } from "@shared/schema";

/**
 * Calculate match score between a project and director
 * Use the new AI-powered matching service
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

    // Generate matches for just this director
    const matches = await generateAIMatches(parseInt(projectId), {
      useAI: method !== "tag",
      limit: 1
    });

    // Find the match for this specific director
    const directorMatch = matches.find(m => m.directorId === parseInt(directorId));

    // If not found, return default score
    if (!directorMatch) {
      return res.status(200).json({ matchScore: 0 });
    }

    res.status(200).json({ 
      matchScore: directorMatch.matchScore,
      matchDetails: {
        areas: directorMatch.matchAreas,
        strengths: directorMatch.matchStrengths,
        weaknesses: directorMatch.matchWeaknesses
      }
    });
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

    // Generate detailed explanation
    const explanation = await generateDirectorMatchExplanation(
      parseInt(projectId), 
      parseInt(directorId)
    );

    // Generate match details
    const matches = await generateAIMatches(parseInt(projectId), {
      useAI: true,
      limit: 10
    });

    // Find the specific director match
    const directorMatch = matches.find(m => m.directorId === parseInt(directorId));

    if (!directorMatch) {
      return res.status(404).json({ error: "Match data not found for this director" });
    }

    // Return match analysis
    res.status(200).json({
      explanation,
      score: directorMatch.matchScore,
      areas: directorMatch.matchAreas,
      strengths: directorMatch.matchStrengths,
      weaknesses: directorMatch.matchWeaknesses,
      reasons: directorMatch.matchReasons
    });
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
    const { limit = "10", algorithm = "ai" } = req.query;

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

    // Find best director matches using the new service
    const topMatches = await generateAIMatches(
      parseInt(projectId),
      {
        limit: parseInt(limit as string),
        useAI: algorithm === "ai"
      }
    );

    // Update the project metrics with matching data
    await updateMatchingMetrics(parseInt(projectId), topMatches.length);

    // Get director details for each match
    const matchesWithDetails = await Promise.all(
      topMatches.map(async (match) => {
        const [director] = await db
          .select()
          .from(directorProfiles)
          .where(eq(directorProfiles.id, match.directorId));

        if (!director) {
          console.warn(`Director with ID ${match.directorId} not found`);
          return null;
        }

        // Get user info
        const userData = await storage.getUser(director.userId);

        if (!userData) {
          console.warn(`User with ID ${director.userId} not found`);
          return null;
        }

        return {
          ...match,
          director: {
            id: director.id,
            name: userData.name,
            photoUrl: director.photoUrl || null,
            location: director.location || "Not specified",
            experienceLevel: director.experienceLevel || "Not specified"
          }
        };
      })
    );

    // Filter out any null results
    const validMatches = matchesWithDetails.filter(Boolean);

    res.status(200).json(validMatches);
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
    const { limit = 5, algorithm = "ai" } = req.body;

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

    // Find top matching directors using new service
    const topMatches = await generateAIMatches(
      parseInt(projectId),
      {
        limit: limit,
        useAI: algorithm === "ai"
      }
    );

    // Create shortlist entries
    const shortlistResults = await Promise.all(
      topMatches.map(async (match) => {
        // Check if shortlist entry already exists
        const [existingShortlist] = await db
          .select()
          .from(shortlists)
          .where(
            and(
              eq(shortlists.projectId, parseInt(projectId)),
              eq(shortlists.directorId, match.directorId)
            )
          );

        if (existingShortlist) {
          // Update existing shortlist entry
          await db.update(shortlists)
            .set({
              matchScore: match.matchScore
            })
            .where(eq(shortlists.id, existingShortlist.id));
            
          return {
            ...existingShortlist,
            matchScore: match.matchScore
          };
        } else {
          // Create new shortlist entry
          const [newShortlist] = await db.insert(shortlists)
            .values({
              projectId: parseInt(projectId),
              directorId: match.directorId,
              matchScore: match.matchScore,
              selected: false
            })
            .returning();
            
          return newShortlist;
        }
      })
    );

    // Update project status to shortlisting if currently in matching stage
    if (project.status === "matching") {
      await db.update(projects)
        .set({ status: "shortlisting" })
        .where(eq(projects.id, parseInt(projectId)));
    }

    // Update metrics
    await updateMatchingMetrics(parseInt(projectId), topMatches.length);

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

/**
 * Helper function to update project metrics after matching
 */
async function updateMatchingMetrics(projectId: number, totalDirectorsMatched: number) {
  try {
    // Check if metrics exist
    const [existingMetrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId));

    const now = new Date();

    if (existingMetrics) {
      // Update existing metrics
      await db
        .update(projectMetrics)
        .set({
          aiMatchingDate: now,
          totalDirectorsMatched: totalDirectorsMatched,
          updatedAt: now
        })
        .where(eq(projectMetrics.id, existingMetrics.id));
    } else {
      // Create new metrics entry
      await db
        .insert(projectMetrics)
        .values({
          projectId: projectId,
          aiMatchingDate: now,
          totalDirectorsMatched: totalDirectorsMatched,
          createdAt: now,
          updatedAt: now
        });
    }
  } catch (error) {
    console.error("Error updating matching metrics:", error);
    // Don't throw error as this is a background operation
  }
}