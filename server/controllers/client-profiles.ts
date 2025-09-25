import { Request, Response } from "express";
import { storage } from "../storage";
import { insertClientProfileSchema } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

// Create a client profile
export async function createClientProfile(req: Request, res: Response) {
  try {
    // Get the user ID from session and add detailed logging
    const userId = req.session.userId as number;
    console.log("Create client profile request - Session userId:", userId);
    console.log("Request body:", req.body);
    
    if (!userId) {
      console.error("No userId in session during client profile creation");
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Check if user exists and is a client
    const user = await storage.getUser(userId);
    if (!user) {
      console.error(`User with ID ${userId} not found during client profile creation`);
      return res.status(404).json({ message: "User not found" });
    }
    
    console.log(`Found user: ${user.id} (${user.email}) with role: ${user.role}`);
    
    if (user.role !== "client") {
      console.error(`User with ID ${userId} has role ${user.role}, not client`);
      return res.status(403).json({ message: "Only clients can create client profiles" });
    }
    
    // Check if client profile already exists
    const existingProfile = await storage.getClientProfileByUserId(userId);
    if (existingProfile) {
      console.log(`Client profile already exists for user ${userId}:`, existingProfile);
      return res.status(400).json({ 
        message: "Client profile already exists",
        profile: existingProfile
      });
    }
    
    // Validate and create profile
    console.log("Validating client profile data");
    
    // Sanitize the request body for optional fields
    const sanitizedData = {
      ...req.body,
      userId: userId, // userId already properly typed as number
      // Make sure optional string fields are explicitly null when empty
      website: req.body.website?.trim ? (req.body.website.trim() || null) : null,
      industry: req.body.industry?.trim ? (req.body.industry.trim() || null) : null,
      companySize: req.body.companySize?.trim ? (req.body.companySize.trim() || null) : null,
    };
    
    console.log("Sanitized request data:", sanitizedData);
    const clientProfileData = insertClientProfileSchema.parse(sanitizedData);
    
    console.log("Creating client profile with data:", clientProfileData);
    try {
      const clientProfile = await storage.createClientProfile(clientProfileData as any);
      console.log("Client profile created successfully:", clientProfile);
      return res.status(201).json(clientProfile);
    } catch (dbError) {
      console.error("Database error creating client profile:", dbError);
      
      if (dbError instanceof Error) {
        console.error("Error name:", dbError.name);
        console.error("Error message:", dbError.message);
        console.error("Error stack:", dbError.stack);
      }
      
      // Return detailed error for debugging
      return res.status(500).json({
        message: "Database error creating client profile",
        error: dbError instanceof Error ? {
          name: dbError.name,
          message: dbError.message,
        } : String(dbError),
      });
    }
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      console.error("Validation error creating client profile:", validationError.message);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating client profile:", error);
    // Return more detailed error message to help debugging
    return res.status(500).json({ 
      message: "Failed to create client profile", 
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Get a client profile by user ID
export async function getClientProfile(req: Request, res: Response) {
  try {
    const userId = req.session.userId as number;
    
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
    
    // Include user name and email in response for avatar and display
    const enrichedProfile = {
      ...clientProfile,
      name: user.name,
      email: user.email,
      profileImageUrl: user.profileImageUrl
    };
    
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json(enrichedProfile);
  } catch (error) {
    console.error("Error getting client profile:", error);
    return res.status(500).json({ message: "Failed to get client profile" });
  }
}

// Update a client profile
export async function updateClientProfile(req: Request, res: Response) {
  try {
    const userId = req.session.userId as number;
    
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
      name: z.string().min(1).optional(), // Name goes to users table
      companyName: z.string().min(2).optional(),
      jobTitle: z.string().optional().nullable(),
      projectDescription: z.string().optional().nullable(),
      industry: z.string().optional().nullable(),
      website: z.string().url().optional().nullable().or(z.literal('')),
      companySize: z.string().optional().nullable(),
      cellPhone: z.string().optional().nullable(),
      businessPhone: z.string().optional().nullable(),
      bio: z.string().optional().nullable(),
    });
    
    const validatedData = updateSchema.parse(req.body);
    
    // Sanitize the validated data for optional fields
    const sanitizedData = {
      ...validatedData,
      // Make sure optional string fields are explicitly null when empty
      website: validatedData.website?.trim ? (validatedData.website.trim() || null) : null,
      industry: validatedData.industry?.trim ? (validatedData.industry.trim() || null) : null,
      companySize: validatedData.companySize?.trim ? (validatedData.companySize.trim() || null) : null,
      bio: validatedData.bio?.trim ? (validatedData.bio.trim() || null) : null,
    };
    
    console.log("Sanitized update data:", sanitizedData);
    
    // Update user name if provided
    if (sanitizedData.name) {
      await storage.updateUser(userId, { name: sanitizedData.name });
    }
    
    // Extract client profile fields (exclude name as it goes to users table)
    const { name: _, ...clientProfileData } = sanitizedData;
    
    // Update profile
    const updatedProfile = await storage.updateClientProfile(clientProfile.id, clientProfileData);
    
    // Get updated user data if name was changed
    const updatedUser = await storage.getUser(userId);
    
    // Create enriched profile with user data for consistency  
    const enrichedProfile = {
      ...updatedProfile,
      name: updatedUser?.name,
      email: updatedUser?.email,
      profileImageUrl: updatedUser?.profileImageUrl
    };
    
    console.log("Update successful, sending response with profile:", enrichedProfile);
    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      profile: enrichedProfile
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error updating client profile:", error);
    return res.status(500).json({ message: "Failed to update client profile" });
  }
}