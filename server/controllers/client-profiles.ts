import { Request, Response } from "express";
import { storage } from "../storage";
import { insertClientProfileSchema } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

// Create a client profile
export async function createClientProfile(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    
    // Check if user exists and is a client
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "client") {
      return res.status(403).json({ message: "Only clients can create client profiles" });
    }
    
    // Check if client profile already exists
    const existingProfile = await storage.getClientProfileByUserId(userId);
    if (existingProfile) {
      return res.status(400).json({ message: "Client profile already exists" });
    }
    
    // Validate and create profile
    const clientProfileData = insertClientProfileSchema.parse({
      ...req.body,
      userId,
    });
    
    const clientProfile = await storage.createClientProfile(clientProfileData);
    
    return res.status(201).json(clientProfile);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating client profile:", error);
    return res.status(500).json({ message: "Failed to create client profile" });
  }
}

// Get a client profile by user ID
export async function getClientProfile(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Get client profile
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile) {
      return res.status(404).json({ message: "Client profile not found" });
    }
    
    return res.status(200).json(clientProfile);
  } catch (error) {
    console.error("Error getting client profile:", error);
    return res.status(500).json({ message: "Failed to get client profile" });
  }
}

// Update a client profile
export async function updateClientProfile(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    
    // Check if user exists
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    // Get client profile
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile) {
      return res.status(404).json({ message: "Client profile not found" });
    }
    
    // Validate input data
    const updateSchema = z.object({
      companyName: z.string().min(2).optional(),
      industry: z.string().optional(),
      website: z.string().url().optional().or(z.literal('')),
      companySize: z.string().optional(),
    });
    
    const validatedData = updateSchema.parse(req.body);
    
    // Update profile
    const updatedProfile = await storage.updateClientProfile(clientProfile.id, validatedData);
    
    return res.status(200).json(updatedProfile);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error updating client profile:", error);
    return res.status(500).json({ message: "Failed to update client profile" });
  }
}