import { Request, Response } from "express";
import { storage } from "../storage";
import { insertTreatmentSchema, shortlists } from "../../shared/schema";
import { db } from "../db";
import { eq } from "drizzle-orm";

/**
 * Helper function to get the project ID from a shortlist ID
 */
async function getProjectIdFromShortlistId(shortlistId: number): Promise<number | null> {
  const result = await db.select({ projectId: shortlists.projectId })
    .from(shortlists)
    .where(eq(shortlists.id, shortlistId));
  
  if (result.length === 0) {
    return null;
  }
  
  return result[0].projectId;
}

/**
 * Get projects where the director is shortlisted
 */
export async function getDirectorProjects(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (req.user.role !== "director") {
      return res.status(403).json({ message: "Only directors can access this endpoint" });
    }
    
    console.log("Getting projects for director with user ID:", req.user.id);
    
    // Get the director profile for the logged-in user
    const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
    
    if (!directorProfile) {
      console.log("Director profile not found for user ID:", req.user.id);
      return res.status(200).json([]); // Return empty array instead of error
    }
    
    console.log("Found director profile with ID:", directorProfile.id);
    
    // Get all projects where the director is shortlisted
    const projects = await storage.getDirectorShortlistProjects(directorProfile.id);
    
    console.log("Retrieved projects:", JSON.stringify(projects, null, 2));
    
    return res.status(200).json(projects);
  } catch (error) {
    console.error("Error getting director projects:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * Submit a treatment for a shortlisted project
 */
export async function submitTreatment(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (req.user.role !== "director") {
      return res.status(403).json({ message: "Only directors can submit treatments" });
    }
    
    // Get the director profile for the logged-in user
    const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
    
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Validate the treatment data
    const treatmentData = req.body;
    
    const parsedData = insertTreatmentSchema.safeParse(treatmentData);
    
    if (!parsedData.success) {
      return res.status(400).json({ 
        message: "Invalid treatment data", 
        errors: parsedData.error.format() 
      });
    }
    
    // Verify that the director is shortlisted for this project
    const shortlist = await storage.getShortlistItem(treatmentData.projectId, directorProfile.id);
    
    if (!shortlist) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    if (shortlist.directorId !== directorProfile.id) {
      return res.status(403).json({ message: "You are not allowed to submit a treatment for this shortlist" });
    }
    
    // Create the treatment
    const treatment = await storage.createTreatment({
      ...parsedData.data,
      submittedAt: new Date(),
      updatedAt: new Date(),
    });
    
    return res.status(201).json(treatment);
  } catch (error) {
    console.error("Error submitting treatment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * Update an existing treatment
 */
export async function updateTreatment(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (req.user.role !== "director") {
      return res.status(403).json({ message: "Only directors can update treatments" });
    }
    
    const treatmentId = parseInt(req.params.id);
    
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    // Get the director profile for the logged-in user
    const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
    
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Get the treatment
    const treatments = await storage.getTreatmentsByShortlistId(req.body.shortlistId);
    const treatment = treatments.find(t => t.id === treatmentId);
    
    if (!treatment) {
      return res.status(404).json({ message: "Treatment not found" });
    }
    
    // Get the shortlist
    // Since we don't have projectId, we need to query by ID and then verify
    const shortlists = await storage.getProjectShortlist(treatment.shortlistId);
    const shortlist = shortlists.find(s => s.id === treatment.shortlistId);
    
    if (!shortlist) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    // Verify that the director owns this treatment
    if (shortlist.directorId !== directorProfile.id) {
      return res.status(403).json({ message: "You are not allowed to update this treatment" });
    }
    
    // Update the treatment
    const updatedTreatment = await storage.updateTreatment(treatmentId, {
      ...req.body,
      updatedAt: new Date(),
    });
    
    return res.status(200).json(updatedTreatment);
  } catch (error) {
    console.error("Error updating treatment:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

/**
 * Get treatments for a specific shortlist
 */
export async function getTreatments(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    const shortlistId = parseInt(req.params.shortlistId);
    
    if (isNaN(shortlistId)) {
      return res.status(400).json({ message: "Invalid shortlist ID" });
    }
    
    // Get the shortlist items for the project
    const projectId = await getProjectIdFromShortlistId(shortlistId);
    if (!projectId) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    const shortlistItems = await storage.getProjectShortlist(projectId);
    const shortlist = shortlistItems.find(s => s.id === shortlistId);
    
    if (!shortlist) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    // Check if the user is authorized to access this shortlist
    // Admin can access any shortlist
    // Client can access if they own the project
    // Director can access if they are the shortlisted director
    if (req.user.role !== "admin") {
      if (req.user.role === "director") {
        const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
        
        if (!directorProfile || directorProfile.id !== shortlist.directorId) {
          return res.status(403).json({ message: "You are not authorized to access this shortlist" });
        }
      } else if (req.user.role === "client") {
        const clientProfile = await storage.getClientProfileByUserId(req.user.id);
        
        if (!clientProfile) {
          return res.status(403).json({ message: "Client profile not found" });
        }
        
        const project = await storage.getProject(shortlist.projectId);
        
        if (!project || project.clientId !== clientProfile.id) {
          return res.status(403).json({ message: "You are not authorized to access this shortlist" });
        }
      }
    }
    
    // Get treatments for this shortlist
    const treatments = await storage.getTreatmentsByShortlistId(shortlistId);
    
    return res.status(200).json(treatments);
  } catch (error) {
    console.error("Error getting treatments:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}