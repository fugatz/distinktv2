import { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { insertTreatmentSchema } from "@shared/schema";

export async function getDirectorProjects(req: Request, res: Response) {
  try {
    const userId = req.session.user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Get director profile by user ID
    const directorProfile = await storage.getDirectorProfileByUserId(userId);
    
    if (!directorProfile) {
      return res.status(400).json({ message: "Director profile not found" });
    }
    
    // Get all projects this director is shortlisted for
    const shortlistedProjects = await storage.getDirectorShortlistProjects(directorProfile.id);
    
    return res.status(200).json(shortlistedProjects);
  } catch (error) {
    console.error("Error fetching director projects:", error);
    return res.status(500).json({ message: "Failed to fetch director projects" });
  }
}

export async function getTreatments(req: Request, res: Response) {
  try {
    const shortlistId = Number(req.params.shortlistId);
    
    if (isNaN(shortlistId)) {
      return res.status(400).json({ message: "Invalid shortlist ID" });
    }
    
    // Get treatments for this shortlist
    const treatments = await storage.getTreatmentsByShortlistId(shortlistId);
    
    return res.status(200).json(treatments);
  } catch (error) {
    console.error("Error fetching treatments:", error);
    return res.status(500).json({ message: "Failed to fetch treatments" });
  }
}

export async function submitTreatment(req: Request, res: Response) {
  try {
    const userId = req.session.user?.id;
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Validate the request body
    const validatedData = insertTreatmentSchema.parse(req.body);
    
    // Create the treatment
    const treatment = await storage.createTreatment(validatedData);
    
    return res.status(201).json(treatment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ message: "Invalid treatment data", errors: error.errors });
    }
    
    console.error("Error submitting treatment:", error);
    return res.status(500).json({ message: "Failed to submit treatment" });
  }
}

export async function updateTreatment(req: Request, res: Response) {
  try {
    const userId = req.session.user?.id;
    const treatmentId = Number(req.params.id);
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    // Update the treatment
    const treatment = await storage.updateTreatment(treatmentId, req.body);
    
    return res.status(200).json(treatment);
  } catch (error) {
    console.error("Error updating treatment:", error);
    return res.status(500).json({ message: "Failed to update treatment" });
  }
}