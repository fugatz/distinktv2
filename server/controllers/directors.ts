import { Request, Response } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import { insertDirectorProfileSchema } from "@shared/schema";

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
  } catch (error) {
    console.error('Error creating director:', error);
    if (error.name === 'ZodError') {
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
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Get the director profile
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Allow the user to accept if they are:
    // 1. The director themselves (owner of the profile)
    // 2. An admin user (can accept on behalf of any director)
    const isProfileOwner = req.user?.id === director.userId;
    const isAdmin = req.user?.role === 'admin';
    
    if (!isProfileOwner && !isAdmin) {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Record who accepted the agreement (the director or an admin)
    const acceptedByAdmin = isAdmin && !isProfileOwner;
    
    // Update the director profile to mark the agreement as accepted
    const updatedDirector = await storage.updateDirectorProfile(directorId, {
      agreementAccepted: true,
      agreementAcceptedDate: new Date(),
      agreementAcceptedByAdmin: acceptedByAdmin,
    });
    
    return res.status(200).json({
      ...updatedDirector,
      message: acceptedByAdmin 
        ? "Agreement accepted by admin on behalf of director" 
        : "Agreement accepted successfully"
    });
  } catch (error) {
    console.error("Error accepting director agreement:", error);
    return res.status(500).json({ message: "An error occurred while accepting the agreement" });
  }
}

export async function getDirectorAgreementStatus(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    // Get the director profile
    const director = await storage.getDirectorProfile(directorId);
    
    if (!director) {
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Return the agreement status
    return res.status(200).json({
      agreementAccepted: director.agreementAccepted,
      agreementAcceptedDate: director.agreementAcceptedDate,
      agreementAcceptedByAdmin: director.agreementAcceptedByAdmin || false,
    });
  } catch (error) {
    console.error("Error getting director agreement status:", error);
    return res.status(500).json({ message: "An error occurred while fetching agreement status" });
  }
}