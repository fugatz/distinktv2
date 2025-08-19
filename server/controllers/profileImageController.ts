import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response } from "express";
import { storage as dbStorage } from '../storage.js';
import { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } from '../services/object-storage.js';

// Ensure the public/uploads/photos directory exists
const uploadDir = path.resolve("public/uploads/photos");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    try {
      const talentType = req.path.split("/")[2] || "talent"; // Extract 'directors', 'editors', etc.
      const talentId = req.params.id;
      const timestamp = Date.now();
      const ext = path.extname(file.originalname);
      const filename = `${talentType}-${talentId}-${timestamp}${ext}`;
      console.log(`📁 [FILENAME GENERATED]: ${filename}`);
      cb(null, filename);
    } catch (err) {
      console.error("❌ [FILENAME ERROR]", err);
      cb(err as Error, "");
    }
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      console.warn(
        `⚠️ [UPLOAD BLOCKED] Unsupported file type: ${file.mimetype}`,
      );
      return cb(new Error("Only JPG, PNG, and WebP images are allowed"));
    }
    cb(null, true);
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Export the multer middleware for use in routes  
// Accept both "profileImage" and "photo" field names for backward compatibility
export const profileImageUpload = upload.fields([
  { name: "profileImage", maxCount: 1 },
  { name: "photo", maxCount: 1 }
]);

// Main upload handler function
export const uploadProfileImage = async (req: Request, res: Response) => {
  try {
    // Handle both multer.single() and multer.fields() formats for backward compatibility
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const file = req.file || (files?.profileImage?.[0]) || (files?.photo?.[0]);
    
    if (!file) {
      console.error("❌ [UPLOAD FAIL] No file received");
      return res.status(400).json({ message: "No file uploaded" });
    }

    let photoUrl: string;
    let uploadSuccess = false;

    // Check if Object Storage is configured for production deployments
    if (isObjectStorageConfigured() && isProductionEnvironment()) {
      console.log(`☁️ [OBJECT STORAGE] Using Object Storage for persistent file upload`);
      
      try {
        // Read the uploaded file buffer
        const fileBuffer = fs.readFileSync(file.path);
        
        // Upload to Object Storage with the same filename format
        const objectKey = file.filename; // The key we're saving in Object Storage
        photoUrl = await uploadFileToStorage(objectKey, fileBuffer, file.mimetype);
        uploadSuccess = true;
        
        // TEST #1 LOGGING: Track exact key saved vs URL rendered
        console.log('[TEST #1 - UPLOAD] Saved profile image to Object Storage', {
          objectKey,                 // e.g., 'directors-60-1754838421198.jpg'
          publicUrl: photoUrl,       // e.g., 'https://replit-objstore-.../directors-60-1754...jpg'
          userId: req.user?.id || req.session?.userId,
          filename: file.filename,
          mimetype: file.mimetype,
          fileSize: fileBuffer.length
        });
        
        console.log(`✅ [OBJECT STORAGE SUCCESS] File uploaded to: ${photoUrl}`);
        
        // Clean up temporary local file
        fs.unlinkSync(file.path);
      } catch (storageError) {
        console.error("❌ [OBJECT STORAGE FAIL] Falling back to filesystem:", storageError);
        // Fall back to filesystem storage
        photoUrl = `/uploads/photos/${file.filename}`;
      }
    } else {
      console.log(`📁 [FILESYSTEM] Using filesystem storage (development mode)`);
      photoUrl = `/uploads/photos/${file.filename}`;
    }

    // For filesystem storage, verify file exists and is valid
    if (!uploadSuccess) {
      const filePath = path.join(process.cwd(), 'public/uploads/photos', file.filename);
      if (!fs.existsSync(filePath)) {
        console.error("❌ [UPLOAD FAIL] File not found on disk after upload");
        return res.status(500).json({ message: "File upload failed - file not saved" });
      }
      
      const fileStats = fs.statSync(filePath);
      if (fileStats.size === 0) {
        console.error("❌ [UPLOAD FAIL] Uploaded file is empty");
        fs.unlinkSync(filePath); // Clean up empty file
        return res.status(500).json({ message: "File upload failed - empty file" });
      }
      
      console.log(`✅ [FILE VERIFIED] Size: ${fileStats.size} bytes`);
      uploadSuccess = true;
    }
    
    // Update the user's profile image URL in the database
    // For admin routes, use the target user ID from params; otherwise use current user
    const isAdminRoute = req.path.includes('/admin/users/');
    const userId = isAdminRoute 
      ? (req.params.id || req.params.userId) 
      : (req.user?.id || req.session?.userId);
      
    if (userId && uploadSuccess) {
      // TEST #1 LOGGING: Track what we're writing to DB
      console.log('[TEST #1 - DB WRITE] About to update database', {
        userId,
        photoUrlToWrite: photoUrl,
        uploadSuccess,
        isAdminRoute,
        params: req.params,
        currentUser: req.user?.id || req.session?.userId
      });
      
      console.log(`🔄 [DB UPDATE] Updating profile image for user ${userId} to: ${photoUrl} (Admin route: ${isAdminRoute})`);
      await dbStorage.updateUser(parseInt(userId as string), { profileImageUrl: photoUrl });
      
      // Also update the talent-specific profile table's photoUrl field
      const talentType = req.path.split('/')[2]; // 'directors', 'photographers', 'editors', 'creators'
      const talentId = req.params.id;
      
      if (talentId && ['directors', 'photographers', 'editors', 'creators'].includes(talentType)) {
        console.log(`🔄 [TALENT UPDATE] Updating ${talentType} profile photoUrl for ID ${talentId}`);
        
        try {
          switch (talentType) {
            case 'directors':
              await dbStorage.updateDirectorById(parseInt(talentId), { photoUrl });
              break;
            case 'photographers':
              await dbStorage.updatePhotographerById(parseInt(talentId), { photoUrl });
              break;
            case 'editors':
              await dbStorage.updateEditorById(parseInt(talentId), { photoUrl });
              break;
            case 'creators':
              await dbStorage.updateCreatorById(parseInt(talentId), { photoUrl });
              break;
          }
          console.log(`✅ [TALENT UPDATE] Successfully updated ${talentType} profile photoUrl`);
        } catch (talentError) {
          console.error(`❌ [TALENT UPDATE FAILED] Error updating ${talentType} profile:`, talentError);
        }
      }
      
      // Verify what was actually written
      const updatedUser = await dbStorage.getUser(parseInt(userId as string));
      console.log('[TEST #1 - DB VERIFY] After database update', {
        userId,
        actualDbValue: updatedUser?.profileImageUrl,
        expectedValue: photoUrl,
        valuesMatch: updatedUser?.profileImageUrl === photoUrl
      });
      
      console.log(`✅ [DB UPDATE] Successfully updated profile image URL in database`);
    } else {
      console.warn("⚠️ [DB SKIP] No user ID found or upload failed - skipping database update");
    }
    
    res.json({ photoUrl, message: "Profile image uploaded successfully" });
  } catch (error) {
    console.error("❌ [UPLOAD ERROR]", error);
    res.status(500).json({ message: "Error uploading profile image" });
  }
};

// Function to remove profile image
export const removeProfileImage = async (req: Request, res: Response) => {
  try {
    // For admin routes, use the target user ID from params; otherwise use current user
    const isAdminRoute = req.path.includes('/admin/users/');
    const userId = isAdminRoute 
      ? (req.params.id || req.params.userId) 
      : (req.user?.id || req.session?.userId);
    
    console.log(`🗑️ [REMOVE REQUEST] Removing profile image for user ${userId} (Admin route: ${isAdminRoute})`);
    
    if (!userId) {
      return res.status(400).json({ message: "No user ID found" });
    }
    
    // Update the user's profile image URL to null
    await dbStorage.updateUser(parseInt(userId as string), { profileImageUrl: null });
    
    console.log(`✅ [REMOVE SUCCESS] Profile image removed for user ${userId}`);
    res.json({ message: "Profile image removed successfully" });
  } catch (error) {
    console.error("❌ [REMOVE ERROR]", error);
    res.status(500).json({ message: "Error removing profile image" });
  }
};

// Legacy export for backward compatibility
export const uploadProfilePhoto = [
  upload.single("photo"),
  uploadProfileImage
];
