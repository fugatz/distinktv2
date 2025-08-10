import { Request, Response } from 'express';
import { storage } from '../storage';
import { getPhotoUrl, getPortfolioImageUrl } from '../services/uploads';
import { uploadFileToStorage, isObjectStorageConfigured } from '../services/object-storage';
import fs from 'fs';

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
    console.log(`🚀 [UPLOAD] === STARTING PHOTO UPLOAD DEBUG ===`);
    console.log(`🚀 [UPLOAD] Request URL: ${req.url}`);
    console.log(`🚀 [UPLOAD] Request method: ${req.method}`);
    console.log(`🚀 [UPLOAD] User agent: ${req.get('User-Agent')}`);
    console.log(`🚀 [UPLOAD] Content-Type: ${req.get('Content-Type')}`);
    
    const directorId = parseInt(req.params.id);
    console.log(`🎯 [UPLOAD] Step 3: Extracted director ID: ${directorId}`);
    
    if (!directorId) {
      console.error(`❌ [UPLOAD] Invalid director ID: ${req.params.id}`);
      return res.status(400).json({ message: 'Director ID is required' });
    }
    
    // Check if the file exists in the request
    console.log(`📋 [UPLOAD] Step 4: Checking uploaded file`);
    console.log(`📋 [UPLOAD] req.file exists: ${!!req.file}`);
    
    if (!req.file) {
      console.error(`❌ [UPLOAD] No file in request object`);
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    console.log(`📋 [UPLOAD] File details from multer:`);
    console.log(`📋 [UPLOAD] - fieldname: ${req.file.fieldname}`);
    console.log(`📋 [UPLOAD] - originalname: ${req.file.originalname}`);
    console.log(`📋 [UPLOAD] - encoding: ${req.file.encoding}`);
    console.log(`📋 [UPLOAD] - mimetype: ${req.file.mimetype}`);
    console.log(`📋 [UPLOAD] - size: ${req.file.size} bytes`);
    console.log(`📋 [UPLOAD] - destination: ${req.file.destination}`);
    console.log(`📋 [UPLOAD] - filename: ${req.file.filename}`);
    console.log(`📋 [UPLOAD] - path: ${req.file.path}`);
    
    // Verify the file was actually saved to disk using environment-aware path resolution
    const fs = await import('fs');
    const path = await import('path');
    const __dirname = path.dirname(new URL(import.meta.url).pathname);
    
    // Use the same path resolution logic as multer storage and dynamic serving
    const potentialPaths = [
      path.join(__dirname, '../../public/uploads/photos', req.file.filename),  // Development path (corrected)
      path.join(process.cwd(), 'public/uploads/photos', req.file.filename),     // Production path (corrected)
      path.join('/app/public/uploads/photos', req.file.filename),               // Docker/container path (corrected)
      path.join('/tmp/public/uploads/photos', req.file.filename)                // Alternative deployment path (corrected)
    ];
    
    console.log(`💾 [UPLOAD] Step 5: Verifying file on disk with environment-aware paths`);
    console.log(`💾 [UPLOAD] Multer saved file to: ${req.file.path}`);
    console.log(`💾 [UPLOAD] Current working directory: ${process.cwd()}`);
    console.log(`💾 [UPLOAD] __dirname: ${__dirname}`);
    
    let filePath = null;
    let pathIndex = -1;
    
    // Find the first path where the file exists
    for (let i = 0; i < potentialPaths.length; i++) {
      console.log(`💾 [UPLOAD] Checking path ${i + 1}: ${potentialPaths[i]}`);
      if (fs.existsSync(potentialPaths[i])) {
        filePath = potentialPaths[i];
        pathIndex = i + 1;
        break;
      }
    }
    
    if (filePath) {
      const stats = fs.statSync(filePath);
      console.log(`✅ [UPLOAD] File found at path ${pathIndex}: ${filePath}`);
      console.log(`💾 [UPLOAD] File size on disk: ${stats.size} bytes`);
      console.log(`💾 [UPLOAD] File created: ${stats.birthtime}`);
      console.log(`💾 [UPLOAD] File modified: ${stats.mtime}`);
    } else {
      console.error(`❌ [UPLOAD] File upload failed - file not found in any checked paths:`);
      potentialPaths.forEach((p, i) => console.error(`   ${i + 1}. ${p}`));
      console.error(`❌ [UPLOAD] Multer path was: ${req.file.path}`);
      
      // Also check if the file exists at the exact multer path
      if (fs.existsSync(req.file.path)) {
        console.log(`✅ [UPLOAD] File found at exact multer path: ${req.file.path}`);
        filePath = req.file.path;
      } else {
        console.error(`❌ [UPLOAD] File not found at multer path either`);
        console.error(`❌ [UPLOAD] CRITICAL: File upload failed - this prevents database corruption`);
        return res.status(500).json({ 
          message: 'File upload failed - file not saved to disk',
          error: 'UPLOAD_FILE_NOT_FOUND',
          filename: req.file.filename,
          checkedPaths: potentialPaths
        });
      }
    }
    
    console.log(`✅ [UPLOAD] File successfully verified on disk`);
    
    // Additional file integrity check
    try {
      const stats = fs.statSync(filePath);
      if (stats.size === 0) {
        console.error(`❌ [UPLOAD] File has zero size - corrupted upload`);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        return res.status(500).json({ message: 'File upload corrupted - zero size file' });
      }
      
      if (stats.size !== req.file.size) {
        console.error(`❌ [UPLOAD] File size mismatch: expected ${req.file.size}, got ${stats.size}`);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        return res.status(500).json({ message: 'File upload corrupted - size mismatch' });
      }
      
      console.log(`✅ [UPLOAD] File integrity verified: ${stats.size} bytes`);
    } catch (integrityError) {
      console.error(`❌ [UPLOAD] File integrity check failed:`, integrityError);
      return res.status(500).json({ message: 'File upload corrupted - integrity check failed' });
    }
    
    // Get the director profile
    console.log(`👤 [UPLOAD] Step 6: Fetching director profile`);
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      console.error(`❌ [UPLOAD] Director profile not found for ID: ${directorId}`);
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    console.log(`👤 [UPLOAD] Director profile found: ${directorProfile.userId}`);
    console.log(`👤 [UPLOAD] Current photo URL: ${directorProfile.photoUrl || 'none'}`);
    
    // Generate the URL for the uploaded file
    console.log(`🔗 [UPLOAD] Step 7: Generating photo URL`);
    const photoUrl = getPhotoUrl(req.file.filename);
    console.log(`🔗 [UPLOAD] Generated photo URL: ${photoUrl}`);
    
    // Log upload details for debugging
    console.log(`📊 [UPLOAD] Step 8: Upload processing complete:`);
    console.log(`📊 [UPLOAD] - Director ID: ${directorId}`);
    console.log(`📊 [UPLOAD] - Original filename: ${req.file.originalname}`);
    console.log(`📊 [UPLOAD] - Saved filename: ${req.file.filename}`);
    console.log(`📊 [UPLOAD] - Generated URL: ${photoUrl}`);
    console.log(`📊 [UPLOAD] - File size: ${req.file.size} bytes`);
    
    // ATOMIC UPLOAD: Ensure consistent updates to both database tables with rollback on failure
    console.log(`💽 [UPLOAD] Step 9: Starting atomic database transaction`);
    console.log(`💽 [UPLOAD] - Director profile ID: ${directorId}`);
    console.log(`💽 [UPLOAD] - User ID: ${directorProfile.userId}`);
    console.log(`💽 [UPLOAD] - Photo URL to save: ${photoUrl}`);
    
    let updatedProfile;
    let transactionSuccessful = false;
    
    try {
      // Step 1: Update director profile
      console.log(`💽 [UPLOAD] Step 9a: Updating director_profiles table`);
      let retries = 3;
      
      while (retries > 0) {
        try {
          updatedProfile = await storage.updateDirectorProfile(directorId, {
            photoUrl: photoUrl
          });
          console.log(`💽 [UPLOAD] Director profile updated successfully`);
          break;
        } catch (dbError: any) {
          retries--;
          console.error(`❌ [UPLOAD] Database update failed (${3 - retries}/3):`, dbError.message);
          
          if (retries > 0 && (dbError.message.includes('terminating connection') || dbError.code === '57P01')) {
            console.log(`⏳ [UPLOAD] Retrying database update in 2 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
          } else {
            throw dbError;
          }
        }
      }
      
      // Step 2: Update user record for consistency
      if (directorProfile.userId) {
        console.log(`💽 [UPLOAD] Step 9b: Updating users table`);
        retries = 3;
        
        while (retries > 0) {
          try {
            await storage.updateUser(directorProfile.userId, {
              profileImageUrl: photoUrl
            });
            console.log(`✅ [UPLOAD] Updated both director_profiles.photo_url and users.profile_image_url for user ${directorProfile.userId}`);
            transactionSuccessful = true;
            break;
          } catch (dbError: any) {
            retries--;
            console.error(`❌ [UPLOAD] User table update failed (${3 - retries}/3):`, dbError.message);
            
            if (retries > 0 && (dbError.message.includes('terminating connection') || dbError.code === '57P01')) {
              console.log(`⏳ [UPLOAD] Retrying user update in 2 seconds...`);
              await new Promise(resolve => setTimeout(resolve, 2000));
            } else {
              throw dbError;
            }
          }
        }
      } else {
        transactionSuccessful = true; // No user update needed
      }
      
    } catch (dbError: any) {
      console.error(`🚨 [UPLOAD] CRITICAL: Database transaction failed, rolling back...`);
      console.error(`🚨 [UPLOAD] Error details:`, dbError.message);
      
      // ROLLBACK: Remove uploaded file if database operations failed
      try {
        if (filePath && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`🗑️ [UPLOAD] Rollback complete: Removed uploaded file ${req.file.filename}`);
        }
      } catch (cleanupError) {
        console.error(`❌ [UPLOAD] Rollback failed: Could not remove file ${req.file.filename}:`, cleanupError);
      }
      
      // Try to restore old photo URL if we partially updated
      if (directorProfile.photoUrl && updatedProfile) {
        try {
          await storage.updateDirectorProfile(directorId, {
            photoUrl: directorProfile.photoUrl
          });
          console.log(`🔄 [UPLOAD] Restored original photo URL: ${directorProfile.photoUrl}`);
        } catch (restoreError) {
          console.error(`❌ [UPLOAD] Could not restore original photo URL:`, restoreError);
        }
      }
      
      throw new Error(`Upload failed: ${dbError.message}`);
    }
    
    if (!transactionSuccessful) {
      throw new Error('Upload transaction incomplete - file may be orphaned');
    }
    
    console.log(`🎉 [UPLOAD] Step 10: Re-fetching updated profile with new photoUrl`);
    // CRITICAL FIX: Re-fetch the profile to ensure photoUrl is included
    const freshProfile = await storage.getDirectorProfile(directorId);
    
    console.log(`🎉 [UPLOAD] Step 11: Preparing response`);
    const responseData = { 
      success: true,
      photoUrl,
      directorProfile: {
        ...freshProfile,
        photoUrl: photoUrl // Ensure photoUrl is explicitly included
      },
      debug: {
        originalFilename: req.file.originalname,
        savedFilename: req.file.filename,
        filePath: req.file.path,
        fileSize: req.file.size,
        timestamp: new Date().toISOString()
      }
    };
    console.log(`🎉 [UPLOAD] Response data:`, responseData);
    console.log(`🚀 [UPLOAD] === PHOTO UPLOAD DEBUG COMPLETE ===`);
    
    return res.status(200).json(responseData);
  } catch (error: any) {
    console.error('Error uploading director photo:', error);
    return res.status(500).json({ 
      message: 'Failed to upload director photo',
      error: error.message 
    });
  }
};