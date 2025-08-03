import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response } from "express";
import { storage } from '../storage.js';

const uploadsDir = path.resolve(__dirname, "../../uploads/photos");

// Ensure upload directory exists
fs.mkdirSync(uploadsDir, { recursive: true });

console.log(`📁 [UPLOAD INIT] Upload directory resolved to: ${uploadsDir}`);

const multerStorage = multer.diskStorage({
  destination: (req, _file, cb) => {
    console.log("📂 [DESTINATION] Uploading to:", uploadsDir);
    cb(null, uploadsDir);
  },

  filename: (req: Request, file, cb) => {
    const talentType = req.path.split("/")[2] || "talent"; // e.g. 'directors'
    const talentId = req.params.id;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, "");

    const imageType =
      typeof req.query.type === "string" && req.query.type === "thumbnail"
        ? "thumbnail"
        : "profile";

    const filename = `${talentType}-${talentId}-${imageType}-${timestamp}${ext}`;

    console.log("🧠 [FILENAME DEBUG]", {
      originalName: file.originalname,
      ext,
      talentType,
      talentId,
      imageType,
      filename,
    });

    cb(null, filename);
  },
});

// Create multer upload middleware
export const profileImageUpload = multer({ 
  storage: multerStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Legacy export for backward compatibility
export const uploadProfilePhoto = [
  profileImageUpload.single("photo"),
  (req: Request, res: Response) => {
    if (!req.file) {
      console.error("❌ [UPLOAD FAIL] No file received in request");
      return res.status(400).json({ message: "No file uploaded" });
    }

    const filePath = path.resolve(uploadsDir, req.file.filename);
    console.log("✅ [UPLOAD SUCCESS]", {
      savedAs: filePath,
      size: req.file.size,
      mimeType: req.file.mimetype,
    });

    const photoUrl = `/uploads/photos/${req.file.filename}`;
    res.json({ photoUrl });
  },
];

// Upload profile image function
export const uploadProfileImage = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      console.error("❌ [UPLOAD FAIL] No file received in request");
      return res.status(400).json({ message: "No file uploaded" });
    }

    const userId = req.user?.id || req.session?.userId;
    const talentId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const filePath = path.resolve(uploadsDir, req.file.filename);
    console.log("✅ [UPLOAD SUCCESS]", {
      savedAs: filePath,
      size: req.file.size,
      mimeType: req.file.mimetype,
      userId,
      talentId
    });

    const photoUrl = `/uploads/photos/${req.file.filename}`;
    
    // Update the profile with the new photo URL
    const talentType = req.path.split("/")[2]; // e.g. 'directors', 'photographers', etc.
    
    try {
      switch (talentType) {
        case 'directors':
          await storage.updateDirectorProfile(talentId, { photoUrl });
          break;
        case 'photographers':
          await storage.updatePhotographerProfile(talentId, { photoUrl });
          break;
        case 'editors':
          await storage.updateEditorProfile(talentId, { photoUrl });
          break;
        case 'creators':
          await storage.updateCreatorProfile(talentId, { photoUrl });
          break;
        default:
          console.warn(`Unknown talent type: ${talentType}`);
      }
    } catch (dbError) {
      console.error("Failed to update profile with photo URL:", dbError);
      // Don't fail the request if DB update fails - the file was still uploaded
    }
    
    res.json({ photoUrl, message: "Profile image uploaded successfully" });
  } catch (error) {
    console.error("Error uploading profile image:", error);
    res.status(500).json({ message: "Internal server error during upload" });
  }
};

// Remove profile image function
export const removeProfileImage = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id || req.session?.userId;
    const talentId = parseInt(req.params.id);
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const talentType = req.path.split("/")[2]; // e.g. 'directors', 'photographers', etc.
    
    // Get current profile to find existing photo URL
    let currentProfile: any = null;
    
    try {
      switch (talentType) {
        case 'directors':
          currentProfile = await storage.getDirectorProfile(talentId);
          break;
        case 'photographers':
          currentProfile = await storage.getPhotographerProfile(talentId);
          break;
        case 'editors':
          currentProfile = await storage.getEditorProfile(talentId);
          break;
        case 'creators':
          currentProfile = await storage.getCreatorProfile(talentId);
          break;
        default:
          return res.status(400).json({ message: `Unknown talent type: ${talentType}` });
      }
    } catch (error) {
      console.error("Error getting current profile:", error);
      return res.status(500).json({ message: "Error accessing profile" });
    }

    if (!currentProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    // Delete the physical file if it exists
    if (currentProfile.photoUrl) {
      const filename = path.basename(currentProfile.photoUrl);
      const filePath = path.join(uploadsDir, filename);
      
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`🗑️ Deleted file: ${filePath}`);
        }
      } catch (error) {
        console.error("Error deleting file:", error);
        // Continue anyway - we still want to clear the DB reference
      }
    }

    // Update the profile to remove the photo URL
    try {
      switch (talentType) {
        case 'directors':
          await storage.updateDirectorProfile(talentId, { photoUrl: null });
          break;
        case 'photographers':
          await storage.updatePhotographerProfile(talentId, { photoUrl: null });
          break;
        case 'editors':
          await storage.updateEditorProfile(talentId, { photoUrl: null });
          break;
        case 'creators':
          await storage.updateCreatorProfile(talentId, { photoUrl: null });
          break;
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      return res.status(500).json({ message: "Error updating profile" });
    }
    
    res.json({ message: "Profile image removed successfully" });
  } catch (error) {
    console.error("Error removing profile image:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
