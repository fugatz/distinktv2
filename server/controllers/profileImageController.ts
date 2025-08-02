import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { storage } from '../storage';

// Configure multer for profile image uploads
const profileImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/photos';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Extract talent type from route path: /api/directors/:id/profile-image
    const talentType = req.path.split('/')[2] || 'talent'; // Get 'directors' from path
    const talentId = req.params.id;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const filename = `${talentType}-${talentId}-${timestamp}${ext}`;
    cb(null, filename);
  }
});

const fileFilter = (req: any, file: any, cb: any) => {
  // Accept images only
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

export const profileImageUpload = multer({
  storage: profileImageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter
});

// Upload profile image
export async function uploadProfileImage(req: Request, res: Response) {
  try {
    const talentType = req.path.split('/')[2]; // Extract from /api/directors/:id/profile-image
    const talentId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    console.log('🖼️ [SERVER] Profile image upload request:', {
      talentType,
      talentId,
      userId,
      hasFile: !!req.file,
      filePath: req.path,
      fileName: req.file?.filename,
      fileSize: req.file?.size,
      mimeType: req.file?.mimetype,
      sessionExists: !!(req as any).session,
      sessionUserId: (req as any).session?.userId
    });

    // 1. VALIDATE SESSION FIRST (before any file operations)
    const sessionUserId = (req as any).session?.userId;
    const authUserId = (req as any).user?.id;
    
    console.log('🔍 [SERVER] Authentication check:', {
      sessionUserId,
      authUserId,
      hasSession: !!(req as any).session,
      sessionData: (req as any).session
    });
    
    if (!sessionUserId && !authUserId) {
      console.error('❌ [SERVER] No valid authentication found - neither session nor user object');
      return res.status(401).json({ message: 'Unauthorized: Authentication required' });
    }
    
    // Use session user ID if available, otherwise fall back to auth user ID
    const authenticatedUserId = sessionUserId || authUserId;

    if (!talentId || isNaN(talentId)) {
      console.error('❌ [SERVER] Invalid talent ID:', talentId);
      return res.status(400).json({ message: 'Invalid talent ID' });
    }

    // 2. VALIDATE FILE UPLOAD SUCCESS
    if (!req.file) {
      console.error('❌ [SERVER] File upload failed or not attached');
      return res.status(400).json({ message: 'No file provided' });
    }

    console.log('✅ [SERVER] File uploaded successfully:', req.file.filename, 'for user', userId);

    // 3. VERIFY OWNERSHIP (validate before file operations)
    let profile;
    console.log('🔍 [SERVER] Looking up profile for:', { talentType, talentId });
    
    switch (talentType) {
      case 'directors':
        profile = await storage.getDirectorProfile(talentId);
        break;
      case 'photographers':
        profile = await storage.getPhotographerProfile(talentId);
        break;
      case 'editors':
        profile = await storage.getEditorProfile(talentId);
        break;
      case 'creators':
        profile = await storage.getCreatorProfile(talentId);
        break;
      default:
        console.error('❌ [SERVER] Invalid talent type:', talentType);
        return res.status(400).json({ message: 'Invalid talent type' });
    }

    console.log('📋 [SERVER] Profile found:', { 
      profileExists: !!profile, 
      profileUserId: profile?.userId, 
      requestUserId: userId,
      authorized: profile?.userId === userId 
    });

    if (!profile) {
      console.error('❌ [SERVER] Profile not found');
      return res.status(404).json({ message: 'Profile not found' });
    }

    if (profile.userId !== userId) {
      console.error('❌ [SERVER] Authorization failed:', {
        profileUserId: profile.userId,
        requestUserId: userId,
        userType: typeof profile.userId,
        requestType: typeof userId
      });
      return res.status(403).json({ message: 'Unauthorized - user ID mismatch' });
    }

    // 4. SAFELY REMOVE OLD PROFILE IMAGE (validate ownership before deletion)
    if (profile.photoUrl && profile.userId === userId) {
      const oldImagePath = path.join(process.cwd(), 'public', profile.photoUrl);
      console.log('🗑️ [SERVER] Removing old image:', oldImagePath);
      if (fs.existsSync(oldImagePath)) {
        try {
          fs.unlinkSync(oldImagePath);
          console.log('✅ [SERVER] Old image removed successfully');
        } catch (error) {
          console.warn('⚠️ [SERVER] Could not remove old image:', error);
          // Continue anyway - don't fail the upload for this
        }
      }
    }

    // Generate public URL for the uploaded file
    const photoUrl = `/uploads/photos/${req.file.filename}`;
    console.log('📷 [SERVER] Generated photo URL:', photoUrl);

    // Update profile with new image URL
    let updatedProfile;
    console.log('💾 [SERVER] Updating profile with new image...');
    
    switch (talentType) {
      case 'directors':
        updatedProfile = await storage.updateDirectorProfile(talentId, { photoUrl });
        break;
      case 'photographers':
        updatedProfile = await storage.updatePhotographerProfile(talentId, { photoUrl });
        break;
      case 'editors':
        updatedProfile = await storage.updateEditorProfile(talentId, { photoUrl });
        break;
      case 'creators':
        updatedProfile = await storage.updateCreatorProfile(talentId, { displayName: profile.displayName, photoUrl } as any);
        break;
    }

    // FIXED: Also update the user record with the same photo URL for consistency
    // This ensures users.profile_image_url stays in sync with talent-specific photo URLs
    if (profile.userId) {
      await storage.updateUser(profile.userId, {
        profileImageUrl: photoUrl
      });
      console.log(`✅ Updated both ${talentType}.photo_url and users.profile_image_url for user ${profile.userId}`);
    }

    console.log('✅ [SERVER] Profile updated successfully:', { photoUrl });

    res.json({
      message: 'Profile image uploaded successfully',
      photoUrl,
      profile: updatedProfile
    });

  } catch (error) {
    console.error('❌ [SERVER] Profile image upload error:', error);
    
    // Only clean up file if we have authorization and the file exists
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        console.log('🧹 [SERVER] Cleaning up uploaded file due to error');
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('❌ [SERVER] Failed to cleanup file:', cleanupError);
      }
    }

    res.status(500).json({ message: 'Failed to upload profile image' });
  }
}

// Remove profile image
export async function removeProfileImage(req: Request, res: Response) {
  try {
    const talentType = req.path.split('/')[2]; // Extract from /api/directors/:id/profile-image
    const talentId = parseInt(req.params.id);
    const userId = (req as any).user?.id;

    if (!talentId || isNaN(talentId)) {
      return res.status(400).json({ message: 'Invalid talent ID' });
    }

    // Verify ownership
    let profile;
    switch (talentType) {
      case 'directors':
        profile = await storage.getDirectorProfile(talentId);
        break;
      case 'photographers':
        profile = await storage.getPhotographerProfile(talentId);
        break;
      case 'editors':
        profile = await storage.getEditorProfile(talentId);
        break;
      case 'creators':
        profile = await storage.getCreatorProfile(talentId);
        break;
      default:
        return res.status(400).json({ message: 'Invalid talent type' });
    }

    if (!profile || profile.userId !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Remove image file if it exists
    if (profile.photoUrl) {
      const imagePath = path.join(process.cwd(), profile.photoUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    // Update profile to remove image URL
    let updatedProfile;
    switch (talentType) {
      case 'directors':
        updatedProfile = await storage.updateDirectorProfile(talentId, { photoUrl: null });
        break;
      case 'photographers':
        updatedProfile = await storage.updatePhotographerProfile(talentId, { photoUrl: null });
        break;
      case 'editors':
        updatedProfile = await storage.updateEditorProfile(talentId, { photoUrl: null });
        break;
      case 'creators':
        updatedProfile = await storage.updateCreatorProfile(talentId, { displayName: profile.displayName, photoUrl: null } as any);
        break;
    }

    // FIXED: Also update the user record to remove photo URL for consistency
    // This ensures users.profile_image_url stays in sync with talent-specific photo URLs
    if (profile.userId) {
      await storage.updateUser(profile.userId, {
        profileImageUrl: null
      });
      console.log(`✅ Removed photo from both ${talentType}.photo_url and users.profile_image_url for user ${profile.userId}`);
    }

    res.json({
      message: 'Profile image removed successfully',
      profile: updatedProfile
    });

  } catch (error) {
    console.error('Profile image removal error:', error);
    res.status(500).json({ message: 'Failed to remove profile image' });
  }
}