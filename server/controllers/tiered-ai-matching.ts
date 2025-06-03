import { Request, Response } from "express";
import { tieredAIMatchingService } from "../services/tiered-ai-matching";
import { storage } from "../storage";
import { z } from "zod";

// Request validation schemas
const startMatchingSchema = z.object({
  projectId: z.number(),
  batchSize: z.number().min(5).max(50).optional(),
  minMatchScore: z.number().min(0).max(1).optional(),
  dayRateVariance: z.number().min(0).max(1).optional(),
  maxBatches: z.number().min(1).optional(),
});

const continueMatchingSchema = z.object({
  configurationId: z.number(),
});

/**
 * Start a new tiered AI matching process
 */
export async function startTieredMatching(req: Request, res: Response) {
  try {
    const validation = startMatchingSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    const { projectId, ...options } = validation.data;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    const progress = await tieredAIMatchingService.startTieredMatching(
      projectId,
      userId,
      options
    );

    res.json({
      success: true,
      data: progress
    });
  } catch (error) {
    console.error("Error starting tiered matching:", error);
    res.status(500).json({
      error: "Failed to start matching process",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Continue processing the next batch
 */
export async function continueMatching(req: Request, res: Response) {
  try {
    const validation = continueMatchingSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    const { configurationId } = validation.data;

    const progress = await tieredAIMatchingService.continueMatching(configurationId);

    res.json({
      success: true,
      data: progress
    });
  } catch (error) {
    console.error("Error continuing matching:", error);
    res.status(500).json({
      error: "Failed to continue matching process",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Get current progress for a matching configuration
 */
export async function getMatchingProgress(req: Request, res: Response) {
  try {
    const configurationId = parseInt(req.params.configurationId);
    
    if (isNaN(configurationId)) {
      return res.status(400).json({ error: "Invalid configuration ID" });
    }

    const progress = await tieredAIMatchingService.getMatchingProgress(configurationId);

    res.json({
      success: true,
      data: progress
    });
  } catch (error) {
    console.error("Error getting matching progress:", error);
    res.status(500).json({
      error: "Failed to get matching progress",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Get matching results for a project
 */
export async function getProjectMatchingResults(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    try {
      // Get the latest configuration for this project
      const configurations = await storage.getAiMatchingConfigurations(projectId);
      
      if (configurations.length === 0) {
        return res.json({
          success: true,
          data: {
            hasResults: false,
            message: "No matching process has been run for this project"
          }
        });
      }

      const latestConfig = configurations[configurations.length - 1];
      const results = await storage.getAiMatchingResults(latestConfig.id);

      res.json({
        success: true,
        data: {
          hasResults: true,
          configuration: latestConfig,
          results: results.map(result => ({
            directorId: result.directorId,
            matchScore: parseFloat(result.matchScore),
            confidence: result.confidenceLevel,
            reasoning: result.reasoning,
            matchFactors: result.matchFactors,
            batchNumber: result.batchNumber
          }))
        }
      });
    } catch (error) {
      console.error("Error getting project matching results:", error);
      res.status(500).json({
        error: "Failed to get matching results",
        message: error instanceof Error ? error.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("Error getting project matching results:", error);
    res.status(500).json({
      error: "Failed to get matching results",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}