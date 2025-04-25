import { Request, Response } from "express";
import { storage } from "../storage";
import { insertDirectorProfileSchema, insertTagSchema } from "@shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

// Get all directors with filtering
export async function getDirectors(req: Request, res: Response) {
  try {
    // Parse query parameters for filtering
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 9;
    const style = req.query.style ? (Array.isArray(req.query.style) ? req.query.style : [req.query.style]) : [];
    const industry = req.query.industry ? (Array.isArray(req.query.industry) ? req.query.industry : [req.query.industry]) : [];
    const experience = req.query.experience as string || "any";
    const budgetMin = parseInt(req.query.budgetMin as string) || 0;
    const budgetMax = req.query.budgetMax ? parseInt(req.query.budgetMax as string) : null;
    
    // Get directors
    const result = await storage.getDirectors({
      page,
      limit,
      style: style as string[],
      industry: industry as string[],
      experience,
      budgetMin,
      budgetMax,
    });
    
    // Calculate match scores based on filter criteria
    const directors = result.directors.map(director => {
      return {
        ...director,
        // Simple mock match score based on tag matching
        // In a real implementation, this would use more sophisticated algorithms
        matchScore: Math.random() * 0.3 + 0.7, // Random score between 0.7 and 1.0
      };
    });
    
    return res.status(200).json({
      directors,
      totalPages: result.totalPages,
      currentPage: page,
    });
  } catch (error) {
    console.error("Error getting directors:", error);
    return res.status(500).json({ message: "Failed to get directors" });
  }
}

// Get a single director by ID
export async function getDirectorById(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Get director's user profile for name, etc.
    const user = await storage.getUser(director.userId);
    if (!user) {
      return res.status(404).json({ message: "Director user not found" });
    }
    
    // Get director's tags
    const tags = await storage.getDirectorTags(directorId);
    
    // Get director's portfolio
    const portfolio = await storage.getDirectorPortfolio(directorId);
    
    // Mock data for clients and awards
    // In a real implementation, this would come from the database
    const clients = ["Nike", "Apple", "Coca-Cola", "Samsung", "Adidas"];
    const awards = [
      { name: "Cannes Lions Award", year: 2022 },
      { name: "D&AD Pencil", year: 2021 },
      { name: "One Show Award", year: 2020 }
    ];
    
    // Combine all data
    const directorProfile = {
      id: director.id,
      name: user.name,
      bio: director.bio || "",
      location: director.location || "",
      website: director.website,
      profileImageUrl: user.profileImageUrl,
      availableForWork: director.availableForWork,
      experienceLevel: director.experienceLevel || "Established",
      tags,
      reelUrl: director.reelUrl,
      reelThumbnail: "https://images.unsplash.com/photo-1536240478700-b869070f9279?ixlib=rb-1.2.1&auto=format&fit=crop&w=600&q=80",
      portfolio,
      clients,
      awards,
    };
    
    return res.status(200).json(directorProfile);
  } catch (error) {
    console.error("Error getting director:", error);
    return res.status(500).json({ message: "Failed to get director" });
  }
}

// Create a director profile
export async function createDirector(req: Request, res: Response) {
  try {
    const userId = req.session.userId!; // Already checked in requireAuth middleware
    
    // Check if user already has a director profile
    const existingProfile = await storage.getDirectorProfileByUserId(userId);
    if (existingProfile) {
      return res.status(400).json({ message: "Director profile already exists for this user" });
    }
    
    // Validate director profile data
    const profileData = insertDirectorProfileSchema.parse({
      ...req.body,
      userId,
    });
    
    // Create director profile
    const profile = await storage.createDirectorProfile(profileData);
    
    return res.status(201).json(profile);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating director:", error);
    return res.status(500).json({ message: "Failed to create director profile" });
  }
}

// Update a director profile
export async function updateDirector(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Get existing profile
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the profile belongs to the user
    if (profile.userId !== userId) {
      // Check if the user is an admin
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Not authorized to update this profile" });
      }
    }
    
    // Update profile
    const updatedProfile = await storage.updateDirectorProfile(directorId, req.body);
    
    return res.status(200).json(updatedProfile);
  } catch (error) {
    console.error("Error updating director:", error);
    return res.status(500).json({ message: "Failed to update director profile" });
  }
}

// Update a director's photo
export async function updateDirectorPhoto(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Validate photo URL data
    const photoSchema = z.object({
      photoUrl: z.string().url("Invalid photo URL").or(z.string().length(0))
    });
    
    const { photoUrl } = photoSchema.parse(req.body);
    
    // Get existing profile
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the profile belongs to the user
    if (profile.userId !== userId) {
      // Check if the user is an admin
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Not authorized to update this profile photo" });
      }
    }
    
    // Update profile photo
    const updatedProfile = await storage.updateDirectorProfile(directorId, { photoUrl });
    
    // Also update the user record with the same photo URL for consistency
    if (profile.userId) {
      await storage.updateUser(profile.userId, {
        profileImageUrl: photoUrl
      });
    }
    
    return res.status(200).json({ 
      id: updatedProfile.id,
      photoUrl: updatedProfile.photoUrl 
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error updating director photo:", error);
    return res.status(500).json({ message: "Failed to update director photo" });
  }
}

// Add portfolio item to director
export async function addPortfolioItem(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Check if the profile belongs to the user
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    if (profile.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to add portfolio items to this profile" });
    }
    
    // Validate portfolio item data
    const portfolioSchema = z.object({
      title: z.string().min(1, "Title is required"),
      description: z.string().optional(),
      thumbnailUrl: z.string().min(1, "Thumbnail URL is required"),
      videoUrl: z.string().optional(),
      clientName: z.string().optional(),
      year: z.number().optional(),
    });
    
    const itemData = portfolioSchema.parse(req.body);
    
    // Add portfolio item
    const item = await storage.addDirectorPortfolioItem(directorId, itemData);
    
    return res.status(201).json(item);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error adding portfolio item:", error);
    return res.status(500).json({ message: "Failed to add portfolio item" });
  }
}

// Remove portfolio item from director
export async function removePortfolioItem(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const directorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(directorId) || isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Check if the profile belongs to the user
    const profile = await storage.getDirectorProfile(directorId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    if (profile.userId !== userId) {
      // Check if the user is an admin
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Not authorized to remove portfolio items from this profile" });
      }
    }
    
    // Check if the item exists
    const item = await storage.getPortfolioItem(itemId);
    if (!item || item.directorId !== directorId) {
      return res.status(404).json({ message: "Portfolio item not found" });
    }
    
    // Remove portfolio item
    await storage.removeDirectorPortfolioItem(itemId);
    
    return res.status(200).json({ message: "Portfolio item removed successfully" });
  } catch (error) {
    console.error("Error removing portfolio item:", error);
    return res.status(500).json({ message: "Failed to remove portfolio item" });
  }
}

// Get all tags
export async function getTags(req: Request, res: Response) {
  try {
    const tags = await storage.getTags();
    return res.status(200).json(tags);
  } catch (error) {
    console.error("Error getting tags:", error);
    return res.status(500).json({ message: "Failed to get tags" });
  }
}

// Create a new tag (admin only)
export async function createTag(req: Request, res: Response) {
  try {
    // Validate tag data
    const tagData = insertTagSchema.parse(req.body);
    
    // Create tag
    const tag = await storage.createTag(tagData);
    
    return res.status(201).json(tag);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error creating tag:", error);
    return res.status(500).json({ message: "Failed to create tag" });
  }
}

// Get director profile by user ID
export async function getDirectorProfileByUserId(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    
    const profile = await storage.getDirectorProfileByUserId(userId);
    if (!profile) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    return res.status(200).json(profile);
  } catch (error) {
    console.error("Error getting director profile by user ID:", error);
    return res.status(500).json({ message: "Failed to get director profile" });
  }
}
