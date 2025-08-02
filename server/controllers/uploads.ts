import { Request, Response } from 'express';
import { storage } from '../storage';
import { getPhotoUrl, getPortfolioImageUrl } from '../services/uploads';

/**
 * Upload an image for a director's portfolio item
 * This endpoint handles file uploads for portfolio item images
 */
export const uploadPortfolioImage = async (req: Request, res: Response) => {
  try {
    const directorId = parseInt(req.params.id);
    
    if (!directorId) {
      return res.status(400).json({ message: 'Director ID is required' });
    }
    
    // Check if the file exists in the request
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' });
    }
    
    // Get the director profile
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Check if the current user owns this profile or is an admin
    if (directorProfile.userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    
    // Generate the URL for the uploaded file
    const imageUrl = getPortfolioImageUrl(req.file.filename);
    
    return res.status(200).json({ 
      success: true,
      imageUrl
    });
  } catch (error: any) {
    console.error('Error uploading portfolio image:', error);
    return res.status(500).json({ 
      message: 'Failed to upload portfolio image',
      error: error.message 
    });
  }
};

/**
 * Upload a photo for a director profile
 * This endpoint handles file uploads for director profile photos
 */
export const uploadDirectorPhoto = async (req: Request, res: Response) => {
  try {
    const directorId = parseInt(req.params.id);
    
    if (!directorId) {
      return res.status(400).json({ message: 'Director ID is required' });
    }
    
    // Check if the file exists in the request
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    // Verify the file was actually saved to disk
    const fs = await import('fs');
    const path = await import('path');
    const __dirname = path.dirname(new URL(import.meta.url).pathname);
    const filePath = path.join(__dirname, '../../uploads/photos', req.file.filename);
    
    if (!fs.existsSync(filePath)) {
      console.error(`❌ File upload failed - file not found at: ${filePath}`);
      return res.status(500).json({ message: 'File upload failed - file not saved to disk' });
    }
    
    console.log(`✅ File successfully saved to disk: ${filePath} (${req.file.size} bytes)`);
    
    // Get the director profile
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Generate the URL for the uploaded file
    const photoUrl = getPhotoUrl(req.file.filename);
    
    // Log upload details for debugging
    console.log(`Director photo upload successful:`, {
      directorId,
      originalFilename: req.file.originalname,
      savedFilename: req.file.filename,
      photoUrl,
      fileSize: req.file.size
    });
    
    // FIXED: Ensure consistent updates to both database tables
    console.log(`Updating director photo for profile ${directorId}:`, {
      directorId,
      userId: directorProfile.userId,
      photoUrl
    });
    
    // Update the director profile with the new photo URL
    const updatedProfile = await storage.updateDirectorProfile(directorId, {
      photoUrl: photoUrl
    });
    
    // Also update the user record with the same photo URL for consistency
    if (directorProfile.userId) {
      await storage.updateUser(directorProfile.userId, {
        profileImageUrl: photoUrl
      });
      console.log(`✅ Updated both director_profiles.photo_url and users.profile_image_url for user ${directorProfile.userId}`);
    }
    
    return res.status(200).json({ 
      success: true,
      photoUrl,
      directorProfile: updatedProfile
    });
  } catch (error: any) {
    console.error('Error uploading director photo:', error);
    return res.status(500).json({ 
      message: 'Failed to upload director photo',
      error: error.message 
    });
  }
};