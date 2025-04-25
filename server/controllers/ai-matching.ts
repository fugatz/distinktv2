import { Request, Response } from "express";
import { aiMatchingService } from "../services/ai";
import { storage } from "../storage";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

/**
 * Find matching directors for a project using AI
 */
export async function findMatchesForProject(req: Request, res: Response) {
  try {
    const schema = z.object({
      projectId: z.coerce.number(),
      limit: z.coerce.number().optional().default(5)
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { projectId, limit } = result.data;

    // Check if project exists and belongs to the current user
    const project = await storage.getProject(projectId);
    
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Get the current user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // For admins, allow access to any project
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    // For clients, check if they own the project
    if (user.role === 'client') {
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (!clientProfile || project.clientId !== clientProfile.id) {
        return res.status(403).json({ error: "Not authorized to access this project" });
      }
    }
    
    // Get matching directors
    const matches = await aiMatchingService.findMatchingDirectors(projectId, limit);
    
    // Return matches
    return res.json(matches);
  } catch (error) {
    console.error("Error finding matches:", error);
    return res.status(500).json({ error: "Failed to find matching directors" });
  }
}

/**
 * Get detailed match score for a specific director and project
 */
export async function getMatchDetails(req: Request, res: Response) {
  try {
    const schema = z.object({
      projectId: z.coerce.number(),
      directorId: z.coerce.number()
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { projectId, directorId } = result.data;

    // Check if project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Check if director exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ error: "Director not found" });
    }
    
    // Get director user data
    const directorUser = await storage.getUser(directorProfile.userId);
    if (!directorUser) {
      return res.status(404).json({ error: "Director user not found" });
    }
    
    // Get project tags
    const projectTags = await storage.getProjectTags(projectId);
    
    // Get director tags
    const directorTags = await storage.getDirectorTags(directorId);
    
    // Get director portfolio
    const portfolio = await storage.getDirectorPortfolio(directorId);
    
    // Calculate detailed match score
    const matchDetails = await aiMatchingService.calculateMatchScore(
      project,
      { 
        ...directorProfile, 
        name: directorUser.name,
        tags: directorTags
      },
      projectTags,
      directorTags,
      portfolio
    );
    
    // Return match details
    return res.json(matchDetails);
  } catch (error) {
    console.error("Error getting match details:", error);
    return res.status(500).json({ error: "Failed to get match details" });
  }
}

/**
 * Get AI-generated recommendations to improve a director's profile
 */
export async function getProfileRecommendations(req: Request, res: Response) {
  try {
    const schema = z.object({
      directorId: z.coerce.number()
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { directorId } = result.data;
    
    // Get the current user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // Verify director exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ error: "Director not found" });
    }
    
    // Get the user
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    // For security, only the director themselves or admins can access their recommendations
    if (user.role !== 'admin' && directorProfile.userId !== userId) {
      return res.status(403).json({ error: "Not authorized to access these recommendations" });
    }
    
    // Generate recommendations
    const recommendations = await aiMatchingService.generateProfileRecommendations(directorId);
    
    // Return recommendations
    return res.json({ recommendations });
  } catch (error) {
    console.error("Error generating profile recommendations:", error);
    return res.status(500).json({ error: "Failed to generate profile recommendations" });
  }
}

/**
 * Get AI-generated suggestions to improve a project brief
 */
export async function getProjectSuggestions(req: Request, res: Response) {
  try {
    const schema = z.object({
      projectId: z.coerce.number()
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { projectId } = result.data;
    
    // Get the current user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // Verify project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Get the user
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    // For security, only the project owner or admins can access suggestions
    if (user.role === 'admin') {
      // Admins have access to all projects
    } else if (user.role === 'client') {
      // Clients can only access their own projects
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (!clientProfile || project.clientId !== clientProfile.id) {
        return res.status(403).json({ error: "Not authorized to access this project" });
      }
    } else {
      return res.status(403).json({ error: "Not authorized to access project suggestions" });
    }
    
    // Generate suggestions
    const suggestions = await aiMatchingService.generateProjectSuggestions(projectId);
    
    // Return suggestions
    return res.json({ suggestions });
  } catch (error) {
    console.error("Error generating project suggestions:", error);
    return res.status(500).json({ error: "Failed to generate project suggestions" });
  }
}

/**
 * Auto-generate shortlist for a project using AI matching
 */
export async function generateShortlist(req: Request, res: Response) {
  try {
    const schema = z.object({
      projectId: z.coerce.number(),
      count: z.coerce.number().min(1).max(10).default(5)
    });
    
    const result = schema.safeParse({
      ...req.params,
      ...req.query
    });
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { projectId, count } = result.data;
    
    // Get the current user from session
    const userId = req.session.userId;
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    // Verify project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    // Ensure user has access to this project
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    
    if (user.role === 'client') {
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (!clientProfile || project.clientId !== clientProfile.id) {
        return res.status(403).json({ error: "Not authorized to access this project" });
      }
    } else if (user.role !== 'admin') {
      return res.status(403).json({ error: "Not authorized to generate shortlist" });
    }
    
    // Find matching directors
    const matches = await aiMatchingService.findMatchingDirectors(projectId, count);
    
    // Reset existing shortlist if any
    await storage.resetSelectedDirectors(projectId);
    
    // Add each match to the shortlist
    const shortlist = [];
    for (const match of matches) {
      try {
        const shortlistItem = await storage.addToShortlist({
          projectId,
          directorId: match.directorId,
          matchScore: match.matchScore,
          selected: false
        });
        shortlist.push(shortlistItem);
      } catch (error) {
        console.error(`Error adding director ${match.directorId} to shortlist:`, error);
      }
    }
    
    // Return the shortlist
    return res.json({
      message: `Generated shortlist with ${shortlist.length} directors`,
      shortlist
    });
  } catch (error) {
    console.error("Error generating shortlist:", error);
    return res.status(500).json({ error: "Failed to generate shortlist" });
  }
}