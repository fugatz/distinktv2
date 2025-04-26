import { Request, Response } from "express";
import { storage } from "../storage";
import { insertTreatmentSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

// Create a new treatment
export const createTreatment = async (req: Request, res: Response) => {
  try {
    // Check user authentication
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Only directors can submit treatments
    if (req.user?.role !== "director") {
      return res.status(403).json({ message: "Only directors can submit treatments" });
    }
    
    // Validate treatment data
    const treatmentData = insertTreatmentSchema.safeParse(req.body);
    if (!treatmentData.success) {
      const validationError = fromZodError(treatmentData.error);
      return res.status(400).json({ message: validationError.message });
    }
    
    // Check if the director is part of the shortlist
    const shortlistId = treatmentData.data.shortlistId;
    const shortlist = await storage.getShortlistById(shortlistId);
    
    if (!shortlist) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    // Check if this director is authorized to submit treatment for this shortlist
    const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
    if (!directorProfile || shortlist.directorId !== directorProfile.id) {
      return res.status(403).json({ message: "Not authorized to submit a treatment for this shortlist" });
    }
    
    // Add submission date and status
    const dataWithTimestamps = {
      ...treatmentData.data,
      submittedAt: new Date(),
      updatedAt: new Date(),
    };
    
    // Create the treatment
    const treatment = await storage.createTreatment(dataWithTimestamps);
    
    // Return the created treatment
    return res.status(201).json(treatment);
  } catch (error: any) {
    console.error("Error creating treatment:", error);
    return res.status(500).json({ message: error.message || "An error occurred while creating the treatment" });
  }
};

// Get a treatment by ID
export const getTreatmentById = async (req: Request, res: Response) => {
  try {
    // Check user authentication
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    // Get the treatment
    const treatment = await storage.getTreatmentById(treatmentId);
    if (!treatment) {
      return res.status(404).json({ message: "Treatment not found" });
    }
    
    // Get the shortlist to check permissions
    const shortlist = await storage.getShortlistById(treatment.shortlistId);
    if (!shortlist) {
      return res.status(404).json({ message: "Shortlist not found" });
    }
    
    // Check if this user is authorized to view the treatment
    // Admins, associated client, or the director who submitted it
    const userRole = req.user?.role;
    const userId = req.user?.id;
    
    if (userRole === "admin") {
      // Admins can see all treatments
    } else if (userRole === "director") {
      // Directors can only see their own treatments
      const directorProfile = await storage.getDirectorProfileByUserId(userId);
      if (!directorProfile || shortlist.directorId !== directorProfile.id) {
        return res.status(403).json({ message: "Not authorized to view this treatment" });
      }
    } else if (userRole === "client") {
      // Clients can only see treatments for projects they own
      const project = await storage.getProject(shortlist.projectId);
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (!project || !clientProfile || project.clientId !== clientProfile.id) {
        return res.status(403).json({ message: "Not authorized to view this treatment" });
      }
    } else {
      return res.status(403).json({ message: "Not authorized to view this treatment" });
    }
    
    return res.status(200).json(treatment);
  } catch (error: any) {
    console.error("Error getting treatment:", error);
    return res.status(500).json({ message: error.message || "An error occurred while retrieving the treatment" });
  }
};

// Update a treatment
export const updateTreatment = async (req: Request, res: Response) => {
  try {
    // Check user authentication
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    // Get the existing treatment
    const existingTreatment = await storage.getTreatmentById(treatmentId);
    if (!existingTreatment) {
      return res.status(404).json({ message: "Treatment not found" });
    }
    
    // Check if the user is authorized to update this treatment
    if (req.user?.role !== "director" && req.user?.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update this treatment" });
    }
    
    if (req.user.role === "director") {
      // Directors can only update their own treatments
      const directorProfile = await storage.getDirectorProfileByUserId(req.user.id);
      if (!directorProfile) {
        return res.status(403).json({ message: "Director profile not found" });
      }
      
      const shortlist = await storage.getShortlistById(existingTreatment.shortlistId);
      if (!shortlist || shortlist.directorId !== directorProfile.id) {
        return res.status(403).json({ message: "Not authorized to update this treatment" });
      }
      
      // Check if the project is in a state where treatments can be updated
      const project = await storage.getProject(shortlist.projectId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      const allowedStatuses = ["shortlisting", "selection"];
      if (!allowedStatuses.includes(project.status)) {
        return res.status(403).json({ message: `Treatments can only be updated during the ${allowedStatuses.join(' or ')} phase` });
      }
    }
    
    // Validate and update the treatment data
    const updateData = {
      ...req.body,
      updatedAt: new Date(),
    };
    
    // Update the treatment
    const updatedTreatment = await storage.updateTreatment(treatmentId, updateData);
    
    return res.status(200).json(updatedTreatment);
  } catch (error: any) {
    console.error("Error updating treatment:", error);
    return res.status(500).json({ message: error.message || "An error occurred while updating the treatment" });
  }
};

// Rate or evaluate a treatment (client or admin only)
export const evaluateTreatment = async (req: Request, res: Response) => {
  try {
    // Check user authentication
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Only clients and admins can evaluate treatments
    if (req.user?.role !== "client" && req.user?.role !== "admin") {
      return res.status(403).json({ message: "Only clients and admins can evaluate treatments" });
    }
    
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({ message: "Invalid treatment ID" });
    }
    
    // Get the existing treatment
    const existingTreatment = await storage.getTreatmentById(treatmentId);
    if (!existingTreatment) {
      return res.status(404).json({ message: "Treatment not found" });
    }
    
    // Check if the client owns the project associated with this treatment
    if (req.user.role === "client") {
      const shortlist = await storage.getShortlistById(existingTreatment.shortlistId);
      if (!shortlist) {
        return res.status(404).json({ message: "Shortlist not found" });
      }
      
      const project = await storage.getProject(shortlist.projectId);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      
      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile || project.clientId !== clientProfile.id) {
        return res.status(403).json({ message: "Not authorized to evaluate this treatment" });
      }
    }
    
    // Validate evaluation data
    const { creativityScore, technicalScore, fitScore, comments } = req.body;
    
    if (
      typeof creativityScore !== 'number' || 
      typeof technicalScore !== 'number' || 
      typeof fitScore !== 'number' ||
      creativityScore < 1 || creativityScore > 10 ||
      technicalScore < 1 || technicalScore > 10 ||
      fitScore < 1 || fitScore > 10
    ) {
      return res.status(400).json({ message: "Invalid scores. All scores must be numbers between 1 and 10." });
    }
    
    // Create the evaluation
    const evaluationData = {
      treatmentId,
      creativityScore,
      technicalScore,
      fitScore,
      overallScore: Math.round((creativityScore + technicalScore + fitScore) / 3),
      comments: comments || null,
      evaluatedBy: req.user.id,
      evaluatedAt: new Date(),
    };
    
    const evaluation = await storage.createTreatmentEvaluation(evaluationData);
    
    // Mark the treatment as reviewed by client
    await storage.updateTreatment(treatmentId, { 
      reviewedByClient: true, 
      reviewDate: new Date(),
      clientNotes: comments || null
    });
    
    return res.status(201).json(evaluation);
  } catch (error: any) {
    console.error("Error evaluating treatment:", error);
    return res.status(500).json({ message: error.message || "An error occurred while evaluating the treatment" });
  }
};