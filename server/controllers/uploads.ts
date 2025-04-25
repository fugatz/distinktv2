import { Request, Response } from 'express';
import { storage } from '../storage';
import { getPhotoUrl } from '../services/uploads';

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
    
    // Get the director profile
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Generate the URL for the uploaded file
    const photoUrl = getPhotoUrl(req.file.filename);
    
    // Update the director profile with the new photo URL
    const updatedProfile = await storage.updateDirectorProfile(directorId, {
      photoUrl: photoUrl
    });
    
    // Also update the user record with the same photo URL for consistency
    if (directorProfile.userId) {
      await storage.updateUser(directorProfile.userId, {
        profileImageUrl: photoUrl
      });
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