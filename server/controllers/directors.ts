import { Request, Response } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import { insertDirectorProfileSchema, User } from "@shared/schema";
import { filterDirectorProfileForViewer } from '../utils/profile-visibility';
import { fetchVimeoThumbnail, isVimeoUrl } from '../utils/vimeo-thumbnails';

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
    // Disable caching to ensure fresh profile data (especially for photo updates)
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    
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
    
    // Filter the profile data based on viewer permissions using our utility
    // Cast req.user to the User type for proper handling
    const currentUser = req.user ? {
      id: req.user.id,
      role: req.user.role
    } : null;
    
    const visibleProfile = filterDirectorProfileForViewer(director, currentUser);
    
    // Log who's viewing the profile
    const viewerRole = req.user ? (req.user.id === director.userId ? 'self' : req.user.role) : 'public';
    console.log(`Director profile ${id} viewed by ${viewerRole} (user ID: ${req.user?.id || 'guest'})`);
    
    // Return the visible profile data along with related information
    return res.json({
      ...visibleProfile,
      name: user.name,
      email: req.user?.role === 'admin' ? user.email : undefined, // Only admins can see email
      tags,
      portfolio,
      // Include a flag indicating whether the user is viewing their own profile
      isOwnProfile: req.user && req.user.id === director.userId,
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
    
    // Debug logging for location preferences
    console.log('🔍 Director profile update request body:', JSON.stringify(req.body, null, 2));
    console.log('🔍 Location preference fields in request:', {
      locationStrategy: req.body.locationStrategy,
      preferredCountries: req.body.preferredCountries,
      excludedCountries: req.body.excludedCountries,
      homeBaseCountry: req.body.homeBaseCountry,
      homeBaseCity: req.body.homeBaseCity,
      homeBaseLat: req.body.homeBaseLat,
      homeBaseLng: req.body.homeBaseLng,
      maxTravelDistance: req.body.maxTravelDistance,
      remoteWorkAvailable: req.body.remoteWorkAvailable,
      locationNotes: req.body.locationNotes,
    });
    
    // Update the director profile
    const updatedDirector = await storage.updateDirectorProfile(id, req.body);
    
    console.log('✅ Director profile updated successfully, location fields:', {
      locationStrategy: updatedDirector?.locationStrategy,
      preferredCountries: updatedDirector?.preferredCountries,
      excludedCountries: updatedDirector?.excludedCountries,
      homeBaseCountry: updatedDirector?.homeBaseCountry,
      homeBaseCity: updatedDirector?.homeBaseCity,
      homeBaseLat: updatedDirector?.homeBaseLat,
      homeBaseLng: updatedDirector?.homeBaseLng,
      maxTravelDistance: updatedDirector?.maxTravelDistance,
      remoteWorkAvailable: updatedDirector?.remoteWorkAvailable,
      locationNotes: updatedDirector?.locationNotes,
    });
    
    return res.json(updatedDirector);
  } catch (error) {
    console.error('Error updating director:', error);
    return res.status(500).json({ message: 'An error occurred while updating director profile' });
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

export async function getPortfolioItems(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }

    const portfolioItems = await storage.getDirectorPortfolioItems(directorId);
    return res.status(200).json(portfolioItems);
  } catch (error) {
    console.error('Error fetching portfolio items:', error);
    return res.status(500).json({ message: 'An error occurred while fetching portfolio items' });
  }
}

export async function addPortfolioItem(req: Request, res: Response) {
  console.log('🔍 Server - Portfolio submission received:', {
    directorId: req.params.id,
    body: req.body,
    userId: req.user?.id,
    userRole: req.user?.role
  });
  
  try {
    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      console.log('🔴 Server - Invalid director ID:', req.params.id);
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    // Get the director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    console.log('🔍 Server - Director profile found:', director ? `ID ${director.id}, userId ${director.userId}` : 'null');
    
    if (!director) {
      console.log('🔴 Server - Director not found for ID:', directorId);
      return res.status(404).json({ message: 'Director not found' });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      console.log('🔴 Server - Access denied. Director userId:', director.userId, 'Current user ID:', req.user!.id, 'Role:', req.user!.role);
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    console.log('🔍 Server - About to create portfolio item with data:', req.body);
    
    // Prepare portfolio item data
    let portfolioData = { ...req.body };
    
    // Auto-fetch Vimeo thumbnail if video URL is provided and no thumbnail exists
    if (portfolioData.videoUrl && isVimeoUrl(portfolioData.videoUrl)) {
      if (!portfolioData.thumbnailUrl) {
        console.log('🎬 Auto-fetching thumbnail for Vimeo URL:', portfolioData.videoUrl);
        const thumbnailUrl = await fetchVimeoThumbnail(portfolioData.videoUrl);
        
        if (thumbnailUrl) {
          portfolioData.thumbnailUrl = thumbnailUrl;
          console.log('✅ Auto-fetched thumbnail:', thumbnailUrl);
        } else {
          console.log('⚠️  Could not auto-fetch thumbnail for:', portfolioData.videoUrl);
        }
      }
    }
    
    // Add the portfolio item
    const portfolioItem = await storage.addDirectorPortfolioItem(directorId, portfolioData);
    console.log('🟢 Server - Portfolio item created successfully:', portfolioItem);
    
    return res.status(201).json(portfolioItem);
  } catch (error) {
    console.error('🔴 Server - Error adding portfolio item:', error);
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

export async function updatePortfolioItem(req: Request, res: Response) {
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
    const existingItem = await storage.getPortfolioItem(itemId);
    
    if (!existingItem) {
      return res.status(404).json({ message: 'Portfolio item not found' });
    }
    
    if (existingItem.directorId !== directorId) {
      return res.status(403).json({ message: 'This portfolio item does not belong to the specified director' });
    }
    
    // Prepare update data
    let updateData = { ...req.body };
    
    // Auto-fetch Vimeo thumbnail if video URL has changed (unless user provided custom thumbnail)
    if (updateData.videoUrl && isVimeoUrl(updateData.videoUrl)) {
      const videoUrlChanged = updateData.videoUrl !== existingItem.videoUrl;
      const userProvidedThumbnail = updateData.thumbnailUrl && updateData.thumbnailUrl.trim() !== '';
      
      // Fetch new thumbnail if: video URL changed AND user didn't provide a custom thumbnail
      if (videoUrlChanged && !userProvidedThumbnail) {
        console.log('🎬 Video URL changed, auto-fetching new thumbnail for:', updateData.videoUrl);
        const thumbnailUrl = await fetchVimeoThumbnail(updateData.videoUrl);
        
        if (thumbnailUrl) {
          updateData.thumbnailUrl = thumbnailUrl;
          console.log('✅ Auto-fetched new thumbnail:', thumbnailUrl);
        } else {
          console.log('⚠️  Could not auto-fetch thumbnail for:', updateData.videoUrl);
        }
      } else if (userProvidedThumbnail) {
        console.log('ℹ️  Using user-provided custom thumbnail');
      }
    }
    
    // Update the portfolio item
    const updatedItem = await storage.updatePortfolioItem(itemId, updateData);
    
    return res.json(updatedItem);
  } catch (error) {
    console.error('Error updating portfolio item:', error);
    return res.status(500).json({ message: 'An error occurred while updating portfolio item' });
  }
}

export async function reorderPortfolioItems(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    const { items } = req.body;
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }
    
    if (!Array.isArray(items)) {
      return res.status(400).json({ message: "Items must be an array" });
    }
    
    // Get director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Update display order for each item
    await storage.reorderPortfolioItems(items);
    
    return res.status(200).json({ message: "Portfolio items reordered successfully" });
  } catch (error) {
    console.error('Error reordering portfolio items:', error);
    return res.status(500).json({ message: 'An error occurred while reordering portfolio items' });
  }
}

export async function togglePortfolioItemVisibility(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(directorId) || isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid ID parameters" });
    }
    
    // Get director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Toggle visibility
    const newVisibility = await storage.togglePortfolioItemVisibility(itemId);
    
    if (newVisibility === null) {
      return res.status(404).json({ message: "Portfolio item not found" });
    }
    
    return res.status(200).json({ isPublic: newVisibility });
  } catch (error) {
    console.error('Error toggling portfolio item visibility:', error);
    return res.status(500).json({ message: 'An error occurred while toggling portfolio item visibility' });
  }
}

export async function togglePortfolioItemFeatured(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(directorId) || isNaN(itemId)) {
      return res.status(400).json({ message: "Invalid ID parameters" });
    }
    
    // Get director profile to check ownership
    const director = await storage.getDirectorProfile(directorId);
    if (!director) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    // Toggle featured status
    const newFeatured = await storage.togglePortfolioItemFeatured(itemId);
    
    if (newFeatured === null) {
      return res.status(404).json({ message: "Portfolio item not found" });
    }
    
    return res.status(200).json({ featured: newFeatured });
  } catch (error) {
    console.error('Error toggling portfolio item featured status:', error);
    return res.status(500).json({ message: 'An error occurred while toggling portfolio item featured status' });
  }
}

export async function getDirectorProfileByUserId(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    
    if (isNaN(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    
    // Get user data first to verify they exist
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is actually a director
    if (user.role !== 'director') {
      return res.status(400).json({ message: 'User is not a director' });
    }

    let directorProfile = await storage.getDirectorProfileByUserId(userId);
    
    // If no profile exists, create a minimal one automatically
    if (!directorProfile) {
      console.log(`No director profile found for user ${userId}, creating automatically...`);
      try {
        directorProfile = await storage.createDirectorProfile({
          userId: userId,
          bio: "",
          location: "",
          experienceLevel: "junior", // Default value
          availableForWork: true,
          // Add other required fields with defaults
          dayRate: null,
          website: null,
          reelUrl: null,
          instagramUrl: null,
          phoneNumber: null,
          travelWillingness: null,
          clients: [],
          awards: [],
          agreementAccepted: false,
          agreementAcceptedDate: null,
          musicPreferences: [],
          visualReferences: []
        });
        console.log(`Auto-created director profile with ID: ${directorProfile.id}`);
      } catch (createError) {
        console.error('Error auto-creating director profile:', createError);
        return res.status(500).json({ message: 'Failed to create director profile' });
      }
    }

    // Combine director profile with user data (including personaStatus)
    const completeProfile = {
      ...directorProfile,
      userName: user.name,
      userEmail: user.email,
      photoUrl: directorProfile.photoUrl || user.profileImageUrl,
      personaStatus: user.personaVerificationStatus || null,
      personaVerifiedAt: user.personaVerifiedAt || null
    };
    
    return res.json(completeProfile);
  } catch (error) {
    console.error('Error fetching director profile by user ID:', error);
    return res.status(500).json({ message: 'An error occurred while fetching director profile' });
  }
}

/**
 * Get the director profile for the currently logged-in user
 */
export async function getCurrentUserDirectorProfile(req: Request, res: Response) {
  try {
    // Disable caching to ensure fresh profile data (especially for photo updates)
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }
    
    // Check if user is a director
    if (req.user.role !== 'director') {
      return res.status(403).json({ message: 'Only directors can access their profile' });
    }
    
    const userId = req.user.id;
    console.log(`Fetching director profile for current user ID: ${userId}`);
    
    // Get user data to include personaStatus
    const user = await storage.getUser(userId);
    
    // Get director profile by user ID
    const directorProfile = await storage.getDirectorProfileByUserId(userId);
    
    if (!directorProfile) {
      console.log(`No director profile found for user ID ${userId}`);
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // TEST #5: Log both profile image fields for debugging
    console.log('[AVATAR-FIELDS]', {
      users_profileImageUrl: user?.profileImageUrl || null,
      director_profiles_photoUrl: directorProfile?.photoUrl || null,
      whichIsUsed: 'Currently returning directorProfile as-is'
    });
    
    // Combine director profile with user data (including personaStatus)
    const completeProfile = {
      ...directorProfile,
      personaStatus: user?.personaVerificationStatus || null,
      personaVerifiedAt: user?.personaVerifiedAt || null
    };
    
    console.log(`Found director profile with ID=${directorProfile.id} for user ID=${userId}`);
    return res.json(completeProfile);
  } catch (error) {
    console.error('Error fetching current user director profile:', error);
    return res.status(500).json({ message: 'An error occurred while fetching director profile' });
  }
}

export async function acceptDirectorAgreement(req: Request, res: Response) {
  try {
    console.log("Starting acceptDirectorAgreement with params:", req.params);
    const idParam = parseInt(req.params.id);
    
    if (isNaN(idParam)) {
      console.log("Invalid ID parameter:", req.params.id);
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Try different strategies to find the correct director profile
    let director = null;
    let idType = "unknown";
    
    // Strategy 1: Treat as a profile ID (most common case)
    director = await storage.getDirectorProfile(idParam);
    if (director) {
      idType = "profile_id";
      console.log(`Found director profile with ID=${idParam}`);
    } else {
      // Strategy 2: Check if this might be a user ID
      const profileByUserId = await storage.getDirectorProfileByUserId(idParam);
      if (profileByUserId) {
        director = profileByUserId;
        idType = "user_id";
        console.log(`Found director profile (ID=${profileByUserId.id}) for user ID=${idParam}`);
      }
    }
    
    // Handle case where no profile is found
    if (!director) {
      console.log("No director profile found for ID:", idParam);
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    console.log("Found director profile:", { id: director.id, userId: director.userId, idType });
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
    // Always use the actual profile ID from the director object
    console.log(`Updating agreement status for director profile ID=${director.id}`);
    const updatedDirector = await storage.updateDirectorProfile(director.id, {
      agreementAccepted: true,
      agreementAcceptedDate: new Date(),
      agreementAcceptedByAdmin: acceptedByAdmin,
    });
    
    console.log(`Agreement successfully accepted for director profile ID=${director.id}`);
    return res.status(200).json({
      ...updatedDirector,
      message: acceptedByAdmin 
        ? "Agreement accepted by admin on behalf of director" 
        : "Agreement accepted successfully",
      _debug: {
        profileId: updatedDirector.id,
        userId: updatedDirector.userId,
        idType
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
    console.log("🔍 getDirectorAgreementStatus called with params:", req.params);
    console.log("🔍 getDirectorAgreementStatus authenticated user:", req.user);
    const idParam = parseInt(req.params.id);
    
    if (isNaN(idParam)) {
      console.log("Invalid ID parameter:", req.params.id);
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Try different strategies to find the correct director profile
    let director = null;
    let idType = "unknown";
    
    // Strategy 1: Treat as a profile ID (most common case)
    director = await storage.getDirectorProfile(idParam);
    if (director) {
      idType = "profile_id";
      console.log(`Found director profile with ID=${idParam}`);
    } else {
      // Strategy 2: Check if this might be a user ID
      const profileByUserId = await storage.getDirectorProfileByUserId(idParam);
      if (profileByUserId) {
        director = profileByUserId;
        idType = "user_id";
        console.log(`Found director profile (ID=${profileByUserId.id}) for user ID=${idParam}`);
      }
    }
    
    // Handle case where no profile is found
    if (!director) {
      console.log("No director profile found for ID:", idParam);
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Return the agreement status with helpful debug info
    console.log("Returning agreement status for director profile:", { 
      profileId: director.id, 
      userId: director.userId,
      agreementAccepted: director.agreementAccepted,
      idType
    });
    
    const responseData = {
      agreementAccepted: director.agreementAccepted,
      agreementAcceptedDate: director.agreementAcceptedDate,
      agreementAcceptedByAdmin: director.agreementAcceptedByAdmin || false,
      _debug: {
        profileId: director.id,
        userId: director.userId,
        idType
      }
    };
    
    console.log("🔍 getDirectorAgreementStatus returning response:", responseData);
    return res.status(200).json(responseData);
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
    console.log("Starting getMusicPreferences with params:", req.params);
    const idParam = parseInt(req.params.id);
    
    if (isNaN(idParam)) {
      console.log("Invalid ID parameter:", req.params.id);
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Try different strategies to find the correct director profile
    let director = null;
    let directorId = idParam;
    
    // Strategy 1: Treat as a profile ID (most common case)
    director = await storage.getDirectorProfile(idParam);
    if (director) {
      console.log(`Found director profile with ID=${idParam}`);
    } else {
      // Strategy 2: Check if this might be a user ID
      const profileByUserId = await storage.getDirectorProfileByUserId(idParam);
      if (profileByUserId) {
        director = profileByUserId;
        directorId = profileByUserId.id; // Use the actual profile ID going forward
        console.log(`Found director profile (ID=${profileByUserId.id}) for user ID=${idParam}`);
      }
    }
    
    if (!director) {
      console.log(`Could not find a director profile with either profile ID or user ID=${idParam}`);
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Forward the request to the music matching service with the correct ID
    console.log(`Redirecting to /api/music/director/${directorId}/preferences`);
    res.redirect(`/api/music/director/${directorId}/preferences`);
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
    console.log("Starting saveMusicPreferences with params:", req.params);
    console.log("Request body:", req.body);
    console.log("Content-Type:", req.headers['content-type']);
    
    // Extract Spotify-specific form data from request
    let spotifyUsername = req.body.spotifyUsername || '';
    // Handle different formats for checkbox values from HTML forms
    let allowPlaylistAnalysis = false;
    
    // Log the exact value we received for debugging
    console.log("Raw allowPlaylistAnalysis value:", req.body.allowPlaylistAnalysis);
    console.log("allowPlaylistAnalysis type:", typeof req.body.allowPlaylistAnalysis);
    
    // Look for any format that indicates "true"
    if (
      req.body.allowPlaylistAnalysis === 'true' || 
      req.body.allowPlaylistAnalysis === true || 
      req.body.allowPlaylistAnalysis === 'on' ||
      req.body.allowPlaylistAnalysis === '1' ||
      (Array.isArray(req.body.allowPlaylistAnalysis) && req.body.allowPlaylistAnalysis.includes('true'))
    ) {
      allowPlaylistAnalysis = true;
    }
    
    console.log("Processed values:", { spotifyUsername, allowPlaylistAnalysis });
    
    const idParam = parseInt(req.params.id);
    
    if (isNaN(idParam)) {
      console.log("Invalid ID parameter:", req.params.id);
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Try different strategies to find the correct director profile
    let director = null;
    let directorId = idParam;
    
    // Strategy 1: Treat as a profile ID (most common case)
    director = await storage.getDirectorProfile(idParam);
    if (director) {
      console.log(`Found director profile with ID=${idParam}`);
    } else {
      // Strategy 2: Check if this might be a user ID
      const profileByUserId = await storage.getDirectorProfileByUserId(idParam);
      if (profileByUserId) {
        director = profileByUserId;
        directorId = profileByUserId.id; // Use the actual profile ID going forward
        console.log(`Found director profile (ID=${profileByUserId.id}) for user ID=${idParam}`);
      }
    }
    
    if (!director) {
      console.log(`Could not find a director profile with either profile ID or user ID=${idParam}`);
      return res.status(404).json({ message: "Director profile not found" });
    }
    
    // Check if the current user is the owner of this profile or an admin
    if (director.userId !== req.user!.id && req.user!.role !== 'admin') {
      console.log(`Unauthorized attempt: user ${req.user!.id} is not owner of profile (owner is ${director.userId})`);
      return res.status(403).json({ message: "Unauthorized" });
    }
    
    console.log(`Successfully authorized, saving music preferences directly for director ID=${directorId}`);
    
    // SIMPLIFIED APPROACH: Update the director profile directly instead of going through music matching API
    try {
      console.log("Current DB values:", {
        directorId,
        spotify_username: director.spotifyUsername,
        allow_playlist_analysis: director.allowPlaylistAnalysis
      });
      
      console.log("Attempting to update to new values:", {
        spotifyUsername,
        allowPlaylistAnalysis
      });
      
      let updatedDirector = director; // Default to existing director
      
      // Only update if values are actually different
      if (director.spotifyUsername !== spotifyUsername || 
          director.allowPlaylistAnalysis !== allowPlaylistAnalysis) {
        console.log("Values are different, updating database");
        updatedDirector = await storage.updateDirectorProfile(directorId, {
          spotifyUsername,
          allowPlaylistAnalysis
        });
        console.log("Database update successful");
      } else {
        console.log("Values are the same, no update needed");
      }
      
      console.log("Successfully handled director profile Spotify info:", {
        directorId,
        spotifyUsername,
        allowPlaylistAnalysis,
        updated: director.spotifyUsername !== spotifyUsername || director.allowPlaylistAnalysis !== allowPlaylistAnalysis
      });
      
      // Attempt to also update the music preferences in the dedicated table if it exists
      // But don't fail if this doesn't work
      try {
        // Prepare data to send to music matching API
        const data = {
          spotifyUserId: spotifyUsername,
          spotifyConnected: Boolean(spotifyUsername && spotifyUsername.length > 0),
          allowDataCollection: allowPlaylistAnalysis,
          directorId
        };
        
        // Forward to the music matching API as a background operation
        fetch(`${req.protocol}://${req.get('host')}/api/music/director/${directorId}/preferences`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Cookie': req.headers.cookie || '' // Forward authentication cookie
          },
          body: JSON.stringify(data),
        }).then(musicResponse => {
          if (musicResponse.ok) {
            console.log("Successfully updated music preferences in dedicated table");
          } else {
            console.log("Failed to update music preferences in dedicated table, but profile was updated");
          }
        }).catch(err => {
          console.error("Error in background update to music preferences:", err);
        });
      } catch (musicErr) {
        console.error("Error in background update to music preferences, continuing:", musicErr);
        // Continue with the response since we already handled the director profile
      }
      
      // For form submissions, redirect back to the dashboard
      if (req.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
        console.log("Form submission detected, redirecting to director dashboard");
        return res.redirect(`/director-dashboard`);
      }
      
      // For API requests, return JSON
      return res.status(200).json({
        success: true,
        message: "Spotify preferences handled successfully",
        director: updatedDirector
      });
      
    } catch (updateError) {
      console.error("Error updating director profile with Spotify info:", updateError);
      
      // For form submissions, redirect with error
      if (req.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
        console.log("Form submission error, redirecting to profile edit page");
        return res.redirect(`/director/profile/${directorId}/edit?error=Failed+to+save+Spotify+preferences`);
      }
      
      return res.status(500).json({ 
        message: "Failed to update profile with Spotify information",
        error: updateError instanceof Error ? updateError.message : "Unknown error"
      });
    }
  } catch (error) {
    console.error("Error saving director music preferences:", error);
    
    // For form submissions, redirect with generic error
    if (req.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
      console.log("Form submission fatal error, redirecting to director dashboard");
      return res.redirect(`/director?error=Failed+to+save+Spotify+preferences`);
    }
    
    res.status(500).json({ message: "Failed to save music preferences" });
  }
}