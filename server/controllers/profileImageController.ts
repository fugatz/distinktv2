import { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { storage } from '../storage';

// Configure multer for profile image uploads
const profileImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profile-images';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const talentType = req.params.talentType || 'talent';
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

    if (!talentId || isNaN(talentId)) {
      return res.status(400).json({ message: 'Invalid talent ID' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided' });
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
      // Clean up uploaded file if unauthorized
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Remove old profile image if it exists
    if (profile.photoUrl) {
      const oldImagePath = path.join(process.cwd(), profile.photoUrl.replace('/uploads/', 'uploads/'));
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Generate public URL for the uploaded file
    const photoUrl = `/uploads/profile-images/${req.file.filename}`;

    // Update profile with new image URL
    let updatedProfile;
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

    res.json({
      message: 'Profile image uploaded successfully',
      photoUrl,
      profile: updatedProfile
    });

  } catch (error) {
    console.error('Profile image upload error:', error);
    
    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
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

    res.json({
      message: 'Profile image removed successfully',
      profile: updatedProfile
    });

  } catch (error) {
    console.error('Profile image removal error:', error);
    res.status(500).json({ message: 'Failed to remove profile image' });
  }
}