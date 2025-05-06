import { Request, Response } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import { insertDirectorProfileSchema, User } from "@shared/schema";

// Extend the Express.User interface
declare global {
  namespace Express {
    interface User {
      id: number;
      role: string;
    }
  }
}

export async function getDirectors(req: Request, res: Response) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const style = req.query.style as string[] || [];
    const industry = req.query.industry as string[] || [];
    const experience = req.query.experience as string;
    const budgetMin = req.query.budgetMin ? parseInt(req.query.budgetMin as string) : undefined;
    const budgetMax = req.query.budgetMax ? parseInt(req.query.budgetMax as string) : undefined;
    
    const result = await storage.getDirectors({
      page,
      limit,
      style,
      industry,
      experience,
      budgetMin,
      budgetMax
    });
    
    return res.json(result);
  } catch (error) {
    console.error('Error fetching directors:', error);
    return res.status(500).json({ message: 'An error occurred while fetching directors' });
  }
}

/**
 * Get all directors for search/dropdown purposes (no pagination/filtering)
 */
export async function searchDirectors(req: Request, res: Response) {
  try {
    console.log("searchDirectors endpoint called");
    
    // Get all director profiles with basic info
    const directorProfiles = await storage.getAllDirectorProfiles();
    console.log(`Found ${directorProfiles.length} director profiles`);
    
    // For each director profile, get the user information
    const directorsWithDetails = await Promise.all(
      directorProfiles.map(async (profile) => {
        console.log(`Processing director profile ID: ${profile.id}, User ID: ${profile.userId}`);
        const user = await storage.getUserById(profile.userId);
        
        if (!user) {
          console.log(`No user found for userId: ${profile.userId}`);
          return null;
        }
        
        // Important: Return the director profile ID, not the user ID
        // This is required because the curation API expects director profile IDs
        return {
          id: profile.id, // This is the directorProfile.id
          userId: profile.userId, // Also include the userId for reference
          name: user.name || 'Unknown',
          email: user.email,
          profileImageUrl: user.profileImageUrl,
        };
      })
    );
    
    // Filter out any null entries
    const validDirectors = directorsWithDetails.filter(Boolean);
    
    console.log(`Returning ${validDirectors.length} directors for dropdown`);
    if (validDirectors.length === 0) {
      console.log("Warning: No directors found. Check database connections and data.");
    }
    
    return res.json(validDirectors);
  } catch (error) {
    console.error('Error searching directors:', error);
    return res.status(500).json({ message: 'An error occurred while searching directors' });
  }
}

export async function getDirectorById(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    const director = await storage.getDirectorProfile(id);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Get the user data to include name
    const user = await storage.getUser(director.userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Get tags for this director
    const tags = await storage.getDirectorTags(id);
    
    // Get portfolio items
    const portfolio = await storage.getDirectorPortfolio(id);
    
    return res.json({
      ...director,
      name: user.name,
      email: user.email,
      tags,
      portfolio,
    });
  } catch (error) {
    console.error('Error fetching director:', error);
    return res.status(500).json({ message: 'An error occurred while fetching director data' });
  }
}

export async function createDirector(req: Request, res: Response) {
  try {
    // Make sure the user is not already a director
    const existingDirector = await storage.getDirectorProfileByUserId(req.user!.id);
    
    if (existingDirector) {
      return res.status(400).json({ message: 'You already have a director profile' });
    }
    
    // Validate the request body
    const validatedData = insertDirectorProfileSchema.parse({
      ...req.body,
      userId: req.user!.id,
    });
    
    const director = await storage.createDirectorProfile(validatedData);
    
    return res.status(201).json(director);
  } catch (error: any) {
    console.error('Error creating director:', error);
    if (error && error.name === 'ZodError') {
      return res.status(400).json({ message: 'Invalid director data', errors: error.errors });
    }
    return res.status(500).json({ message: 'An error occurred while creating director profile' });
  }
}

export async function updateDirector(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(id);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Update the director profile
    const updatedDirector = await storage.updateDirectorProfile(id, req.body);
    
    return res.json(updatedDirector);
  } catch (error) {
    console.error('Error updating director:', error);
    return res.status(500).json({ message: 'An error occurred while updating director profile' });
  }
}

export async function updateDirectorPhoto(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(id);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Update the director photo
    const { photoUrl } = req.body;
    
    if (!photoUrl) {
      return res.status(400).json({ message: 'Photo URL is required' });
    }
    
    const updatedDirector = await storage.updateDirectorProfile(id, { photoUrl });
    
    return res.json(updatedDirector);
  } catch (error) {
    console.error('Error updating director photo:', error);
    return res.status(500).json({ message: 'An error occurred while updating director photo' });
  }
}

/**
 * Update reel thumbnail URL for a director
 */
export async function updateReelThumbnail(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(id);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Update the reel thumbnail
    const { reelThumbnailUrl } = req.body;
    
    if (!reelThumbnailUrl) {
      return res.status(400).json({ message: 'Thumbnail URL is required' });
    }
    
    const updatedDirector = await storage.updateDirectorProfile(id, { reelThumbnailUrl });
    
    return res.json(updatedDirector);
  } catch (error) {
    console.error('Error updating reel thumbnail:', error);
    return res.status(500).json({ message: 'An error occurred while updating reel thumbnail' });
  }
}

export async function addPortfolioItem(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Add the portfolio item
    const portfolioItem = await storage.addDirectorPortfolioItem(directorId, req.body);
    
    return res.status(201).json(portfolioItem);
  } catch (error) {
    console.error('Error adding portfolio item:', error);
    return res.status(500).json({ message: 'An error occurred while adding portfolio item' });
  }
}

export async function removePortfolioItem(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(directorId) || isNaN(itemId)) {
      return res.status(400).json({ message: 'Invalid IDs' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Get the portfolio item to make sure it belongs to this director
    const portfolioItem = await storage.getPortfolioItem(itemId);
    
    if (!portfolioItem) {
      return res.status(404).json({ message: 'Portfolio item not found' });
    }
    
    if (portfolioItem.directorId !== directorId) {
      return res.status(403).json({ message: 'This portfolio item does not belong to the specified director' });
    }
    
    // Remove the portfolio item
    await storage.removeDirectorPortfolioItem(itemId);
    
    return res.status(204).send();
  } catch (error) {
    console.error('Error removing portfolio item:', error);
    return res.status(500).json({ message: 'An error occurred while removing portfolio item' });
  }
}

export async function getDirectorProfileByUserId(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    
    const directorProfile = await storage.getDirectorProfileByUserId(userId);
    
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    return res.json(directorProfile);
  } catch (error) {
    console.error('Error fetching director profile by user ID:', error);
    return res.status(500).json({ message: 'An error occurred while fetching director profile' });
  }
}

export async function acceptDirectorAgreement(req: Request, res: Response) {
  try {
    console.log("Starting acceptDirectorAgreement with params:", req.params);
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      console.log("Invalid director ID:", req.params.id);
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Get the director profile
    console.log("Fetching director profile for ID:", directorId);
    const director = await storage.getDirectorProfile(directorId);
    
    // DEBUGGING: Also check if there's a director profile with userId matching this ID
    // This helps detect confusion between profile ID and user ID
    const profileByUserId = await storage.getDirectorProfileByUserId(directorId);
    if (profileByUserId) {
      console.log("WARNING: Found a director profile where userId matches provided directorId:", {
        providedId: directorId,
        profileFoundByUserId: profileByUserId.id,
        userId: profileByUserId.userId
      });
    }
    
    if (!director) {
      console.log("Director profile not found for ID:", directorId);
      
      // If we found a profile by userId, provide helpful info in the error
      if (profileByUserId) {
        return res.status(404).json({ 
          message: "Director profile not found with the provided ID. You may be using a user ID instead of a profile ID.",
          hint: `Try using profile ID: ${profileByUserId.id} instead of user ID: ${directorId}`,
          correctProfileId: profileByUserId.id
        });
      }
      
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    console.log("Found director profile:", { id: director.id, userId: director.userId });
    console.log("Current user:", { id: req.user?.id, role: req.user?.role });
    
    // Allow the user to accept if they are:
    // 1. The director themselves (owner of the profile)
    // 2. An admin user (can accept on behalf of any director)
    const isProfileOwner = req.user?.id === director.userId;
    const isAdmin = req.user?.role === 'admin';
    
    console.log("Authorization check:", { isProfileOwner, isAdmin });
    
    if (!isProfileOwner && !isAdmin) {
      console.log("Unauthorized access attempt");
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Record who accepted the agreement (the director or an admin)
    const acceptedByAdmin = isAdmin && !isProfileOwner;
    
    // Update the director profile to mark the agreement as accepted
    console.log("Updating director profile with agreement acceptance");
    const updatedDirector = await storage.updateDirectorProfile(directorId, {
      agreementAccepted: true,
      agreementAcceptedDate: new Date(),
      agreementAcceptedByAdmin: acceptedByAdmin,
    });
    
    console.log("Agreement successfully accepted for director:", directorId);
    return res.status(200).json({
      ...updatedDirector,
      message: acceptedByAdmin 
        ? "Agreement accepted by admin on behalf of director" 
        : "Agreement accepted successfully",
      _debug: {
        profileId: updatedDirector.id,
        userId: updatedDirector.userId
      }
    });
  } catch (error) {
    console.error("Error accepting director agreement:", error);
    // Log more detailed error information
    if (error instanceof Error) {
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
    }
    return res.status(500).json({ message: "An error occurred while accepting the agreement" });
  }
}

export async function getDirectorAgreementStatus(req: Request, res: Response) {
  try {
    console.log("Getting agreement status with params:", req.params);
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      console.log("Invalid director ID:", req.params.id);
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // First try getting the director profile directly
    console.log("Fetching director profile for ID:", directorId);
    let director = await storage.getDirectorProfile(directorId);
    
    // Also check if this is a user ID being passed (common confusion case)
    const profileByUserId = await storage.getDirectorProfileByUserId(directorId);
    if (profileByUserId) {
      console.log("WARNING: Found a director profile where userId matches provided directorId:", {
        providedId: directorId,
        profileFoundByUserId: profileByUserId.id,
        userId: profileByUserId.userId
      });
      
      // If we found a profile by userID AND didn't find one by the direct profile ID, use the one by userID
      if (!director) {
        console.log("Using director profile found by userId instead");
        director = profileByUserId;
      }
    }
    
    if (!director) {
      console.log("Director profile not found for ID:", directorId);
      
      // If we had found one by userID (but now we don't?), provide that info
      if (profileByUserId) {
        return res.status(404).json({ 
          message: "Director profile not found with the provided ID. You may be using a user ID instead of a profile ID.",
          hint: `Try using profile ID: ${profileByUserId.id} instead of user ID: ${directorId}`,
          correctProfileId: profileByUserId.id
        });
      }
      
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    console.log("Found director profile:", { 
      profileId: director.id, 
      userId: director.userId,
      agreementAccepted: director.agreementAccepted,
      agreementAcceptedDate: director.agreementAcceptedDate
    });
    
    // Return the agreement status
    return res.status(200).json({
      agreementAccepted: director.agreementAccepted,
      agreementAcceptedDate: director.agreementAcceptedDate,
      agreementAcceptedByAdmin: director.agreementAcceptedByAdmin || false,
      _debug: {
        profileId: director.id,
        userId: director.userId
      }
    });
  } catch (error) {
    console.error("Error getting director agreement status:", error);
    return res.status(500).json({ message: "An error occurred while fetching agreement status" });
  }
}

/**
 * Get music preferences for a director
 * Acts as a bridge to the music matching service
 */
export async function getMusicPreferences(req: Request, res: Response) {
  try {
    // Forward the request to the music matching service
    res.redirect(`/api/music/director/${req.params.id}/preferences`);
  } catch (error) {
    console.error("Error getting director music preferences:", error);
    res.status(500).json({ message: "Failed to get music preferences" });
  }
}

/**
 * Save Spotify music preferences for a director
 * Processes form data from the Spotify form and forwards to the music matching service
 */
export async function uploadPortfolioImage(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' });
    }
    
    // Create a publicly accessible URL for the file
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const imageUrl = `${baseUrl}/uploads/${req.file.filename}`;
    
    return res.status(200).json({
      message: 'Portfolio image uploaded successfully',
      imageUrl: imageUrl
    });
  } catch (error) {
    console.error('Error uploading portfolio image:', error);
    return res.status(500).json({ message: 'An error occurred while uploading the image' });
  }
}

export async function saveMusicPreferences(req: Request, res: Response) {
  try {
    // Extract Spotify-specific form data from request
    const { spotifyUsername, allowPlaylistAnalysis } = req.body;
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Prepare data to send to music matching API
    const data = {
      spotifyUserId: spotifyUsername,
      spotifyConnected: Boolean(spotifyUsername && spotifyUsername.length > 0),
      allowDataCollection: allowPlaylistAnalysis,
      directorId
    };
    
    // Forward to the music matching API
    const apiUrl = `${req.protocol}://${req.get('host')}/api/music/director/${directorId}/preferences`;
    
    // Use node-fetch to forward the request
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': req.headers.cookie || '' // Forward authentication cookie
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      return res.status(response.status).json(errorData);
    }
    
    const result = await response.json();
    return res.status(200).json(result);
  } catch (error) {
    console.error("Error saving director music preferences:", error);
    res.status(500).json({ message: "Failed to save music preferences" });
  }
}