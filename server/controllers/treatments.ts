import { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { insertTreatmentSchema } from "../../shared/schema";

// Schema for treatment creation
const createTreatmentSchema = insertTreatmentSchema.extend({
  attachments: z.array(z.string()).optional(),
});

// Schema for treatment updates
const updateTreatmentSchema = createTreatmentSchema.partial();

// Schema for treatment evaluation
const evaluationSchema = z.object({
  score: z.number().min(1).max(10),
  feedback: z.string().min(1),
  selected: z.boolean().optional(),
});

// Create a new treatment
export const createTreatment = async (req: Request, res: Response) => {
  try {
    // Check if user is authenticated and has director role
    if (!req.isAuthenticated() || req.user.role !== "director") {
      return res.status(403).json({ 
        message: "Only directors can submit treatments"
      });
    }
    
    // Validate input data
    const validationResult = createTreatmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid treatment data",
        errors: validationResult.error.format()
      });
    }
    
    // Get the validated data
    const treatmentData = validationResult.data;
    
    // Get the shortlist to verify the director is allowed to submit a treatment
    const shortlist = await storage.getShortlistById(treatmentData.shortlistId);
    if (!shortlist) {
      return res.status(404).json({
        message: "Shortlist not found"
      });
    }
    
    // Verify the director is on the shortlist
    if (shortlist.directorId !== req.user.directorProfileId) {
      return res.status(403).json({
        message: "You are not authorized to submit a treatment for this project"
      });
    }
    
    // Create the treatment
    const treatment = await storage.createTreatment(treatmentData);
    
    return res.status(201).json(treatment);
  } catch (error: any) {
    console.error("Error creating treatment:", error);
    return res.status(500).json({
      message: "Failed to create treatment",
      error: error.message
    });
  }
};

// Get a treatment by ID
export const getTreatmentById = async (req: Request, res: Response) => {
  try {
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({
        message: "Invalid treatment ID"
      });
    }
    
    const treatment = await storage.getTreatmentById(treatmentId);
    if (!treatment) {
      return res.status(404).json({
        message: "Treatment not found"
      });
    }
    
    // Check authorization:
    // - The treatment author (director) can view their own treatments
    // - The client who owns the project can view all treatments for their projects
    // - Admins can view all treatments
    const isDirector = req.user.role === "director" && req.user.directorProfileId === treatment.directorId;
    
    // Get the project info to check if client owns it
    const shortlist = await storage.getShortlistById(treatment.shortlistId);
    if (!shortlist) {
      return res.status(404).json({
        message: "Associated shortlist not found"
      });
    }
    
    const project = await storage.getProjectById(shortlist.projectId);
    if (!project) {
      return res.status(404).json({
        message: "Associated project not found"
      });
    }
    
    const isProjectOwner = req.user.role === "client" && req.user.clientProfileId === project.clientId;
    const isAdmin = req.user.role === "admin";
    
    if (!isDirector && !isProjectOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorized to view this treatment"
      });
    }
    
    return res.json(treatment);
  } catch (error: any) {
    console.error("Error getting treatment:", error);
    return res.status(500).json({
      message: "Failed to get treatment",
      error: error.message
    });
  }
};

// Update a treatment
export const updateTreatment = async (req: Request, res: Response) => {
  try {
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({
        message: "Invalid treatment ID"
      });
    }
    
    // Get the existing treatment
    const existingTreatment = await storage.getTreatmentById(treatmentId);
    if (!existingTreatment) {
      return res.status(404).json({
        message: "Treatment not found"
      });
    }
    
    // Check authorization - only the director who created the treatment can update it
    // and only if it hasn't been evaluated yet
    if (req.user.role !== "director" || req.user.directorProfileId !== existingTreatment.directorId) {
      return res.status(403).json({
        message: "You are not authorized to update this treatment"
      });
    }
    
    // Check if treatment has been evaluated
    if (existingTreatment.evaluated) {
      return res.status(403).json({
        message: "Cannot update a treatment that has already been evaluated"
      });
    }
    
    // Validate update data
    const validationResult = updateTreatmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid treatment data",
        errors: validationResult.error.format()
      });
    }
    
    // Update the treatment
    const updatedTreatment = await storage.updateTreatment(treatmentId, validationResult.data);
    
    return res.json(updatedTreatment);
  } catch (error: any) {
    console.error("Error updating treatment:", error);
    return res.status(500).json({
      message: "Failed to update treatment",
      error: error.message
    });
  }
};

// Evaluate a treatment
export const evaluateTreatment = async (req: Request, res: Response) => {
  try {
    const treatmentId = parseInt(req.params.id);
    if (isNaN(treatmentId)) {
      return res.status(400).json({
        message: "Invalid treatment ID"
      });
    }
    
    // Get the existing treatment
    const treatment = await storage.getTreatmentById(treatmentId);
    if (!treatment) {
      return res.status(404).json({
        message: "Treatment not found"
      });
    }
    
    // Get the project info to check authorization
    const shortlist = await storage.getShortlistById(treatment.shortlistId);
    if (!shortlist) {
      return res.status(404).json({
        message: "Associated shortlist not found"
      });
    }
    
    const project = await storage.getProjectById(shortlist.projectId);
    if (!project) {
      return res.status(404).json({
        message: "Associated project not found"
      });
    }
    
    // Check authorization - only the client who owns the project or an admin can evaluate
    const isProjectOwner = req.user.role === "client" && req.user.clientProfileId === project.clientId;
    const isAdmin = req.user.role === "admin";
    
    if (!isProjectOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorized to evaluate this treatment"
      });
    }
    
    // Validate evaluation data
    const validationResult = evaluationSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message: "Invalid evaluation data",
        errors: validationResult.error.format()
      });
    }
    
    const evaluationData = validationResult.data;
    
    // Create the evaluation record
    const evaluation = await storage.createTreatmentEvaluation({
      treatmentId,
      score: evaluationData.score,
      feedback: evaluationData.feedback,
      evaluatorId: req.user.id,
      createdAt: new Date()
    });
    
    // Update the treatment to mark it as evaluated
    const updatedTreatment = await storage.updateTreatment(treatmentId, {
      evaluated: true,
      selectedForProject: evaluationData.selected || false
    });
    
    // If this treatment was selected, update the project status
    if (evaluationData.selected) {
      await storage.updateProject(project.id, {
        status: "selection"
      });
      
      // Record metrics for the selection
      const existingMetrics = await storage.getProjectMetrics(project.id);
      if (existingMetrics) {
        await storage.updateProjectMetrics(existingMetrics.id, {
          selectedDirectorId: treatment.directorId,
          treatmentSelectionDate: new Date()
        });
      } else {
        await storage.createProjectMetrics({
          projectId: project.id,
          selectedDirectorId: treatment.directorId,
          treatmentSelectionDate: new Date(),
          createdAt: new Date()
        });
      }
    }
    
    return res.json({
      treatment: updatedTreatment,
      evaluation
    });
  } catch (error: any) {
    console.error("Error evaluating treatment:", error);
    return res.status(500).json({
      message: "Failed to evaluate treatment",
      error: error.message
    });
  }
};