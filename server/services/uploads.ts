import multer from 'multer';
import path from 'path';
import { Request } from 'express';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Get the directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directory in project root for proper static serving
// Use environment-aware path resolution for different deployment environments
const getUploadsDir = () => {
  const potentialPaths = [
    path.join(__dirname, '../../public/uploads'),    // Development path (corrected to public/uploads)
    path.join(process.cwd(), 'public/uploads'),      // Production path (corrected to public/uploads)
    path.join('/app/public/uploads'),                // Docker/container path (corrected)
    path.join('/tmp/public/uploads')                 // Alternative deployment path (corrected)
  ];
  
  // Find existing uploads directory or use the first option for creation
  for (const uploadPath of potentialPaths) {
    if (fs.existsSync(uploadPath)) {
      console.log(`📂 Using existing uploads directory: ${uploadPath}`);
      return uploadPath;
    }
  }
  
  // If none exist, use process.cwd() for production compatibility
  const defaultPath = path.join(process.cwd(), 'public/uploads');
  console.log(`📂 Creating new uploads directory: ${defaultPath}`);
  return defaultPath;
};

const uploadsDir = getUploadsDir();
const photosDir = path.join(uploadsDir, 'photos');
const portfolioDir = path.join(uploadsDir, 'portfolio');

// Enhanced: Async directory creation with error handling
const ensureDirectoryExists = (dirPath: string): void => {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  } catch (error) {
    console.error(`Failed to create directory ${dirPath}:`, error);
    // Don't throw - let the app continue but log the error
  }
};

// Create directories
ensureDirectoryExists(uploadsDir);
ensureDirectoryExists(photosDir);
ensureDirectoryExists(portfolioDir);

// Enhanced: Allowed image extensions for additional validation
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];

// Enhanced: File size limits from environment or defaults
const PHOTO_SIZE_LIMIT = parseInt(process.env.PHOTO_SIZE_LIMIT || '5242880'); // 5MB default
const PORTFOLIO_SIZE_LIMIT = parseInt(process.env.PORTFOLIO_SIZE_LIMIT || '10485760'); // 10MB default

// Enhanced: Sanitize filename to prevent path traversal
const sanitizeFilename = (filename: string): string => {
  // Remove any directory components and dangerous characters, but preserve hyphens and dots
  return filename.replace(/[^a-zA-Z0-9.\-]/g, '_');
};

// Configure storage for profile photos
const photoStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    console.log(`📁 [MULTER] Step 1: Setting destination directory`);
    console.log(`📁 [MULTER] Target directory: ${photosDir}`);
    console.log(`📁 [MULTER] Directory exists: ${fs.existsSync(photosDir)}`);
    
    // Enhanced: Ensure directory exists before saving
    ensureDirectoryExists(photosDir);
    
    console.log(`📁 [MULTER] Directory created/verified: ${fs.existsSync(photosDir)}`);
    cb(null, photosDir);
  },
  filename: function (req, file, cb) {
    console.log(`📝 [MULTER] Step 2: Generating filename`);
    console.log(`📝 [MULTER] Original filename: ${file.originalname}`);
    console.log(`📝 [MULTER] Original size: ${file.size} bytes`);
    console.log(`📝 [MULTER] MIME type: ${file.mimetype}`);
    
    try {
      // Enhanced: Sanitize original filename and preserve extension
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const newFilename = 'director-' + uniqueSuffix + ext;
      
      console.log(`📝 [MULTER] Extension: ${ext}`);
      console.log(`📝 [MULTER] Timestamp: ${Date.now()}`);
      console.log(`📝 [MULTER] Random suffix: ${uniqueSuffix}`);
      console.log(`📝 [MULTER] Generated filename: ${newFilename}`);
      console.log(`📝 [MULTER] Full save path: ${path.join(photosDir, newFilename)}`);
      
      // Ensure the uploads directory exists before proceeding
      ensureDirectoryExists(photosDir);
      
      cb(null, newFilename);
    } catch (error) {
      console.error(`❌ [MULTER] Error generating filename:`, error);
      cb(error as Error, '');
    }
  }
});

// Configure storage for portfolio images
const portfolioStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Enhanced: Ensure directory exists before saving
    ensureDirectoryExists(portfolioDir);
    cb(null, portfolioDir);
  },
  filename: function (req, file, cb) {
    // Enhanced: Sanitize original filename and preserve extension
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'portfolio-' + uniqueSuffix + ext);
  }
});

// Enhanced: More robust file filter with better error handling
const imageFileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  
  // Check both MIME type and file extension
  const isValidMimeType = ALLOWED_MIME_TYPES.includes(file.mimetype);
  const isValidExtension = ALLOWED_IMAGE_EXTENSIONS.includes(ext);
  
  if (isValidMimeType && isValidExtension) {
    cb(null, true);
  } else {
    // Enhanced: Use proper multer error handling
    cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only image files (jpg, jpeg, png, gif, webp, bmp) are allowed'));
  }
};

// Create multer upload middleware for profile photos
export const photoUpload = multer({
  storage: photoStorage,
  limits: {
    fileSize: PHOTO_SIZE_LIMIT,
    files: 1 // Enhanced: Limit to single file upload
  },
  fileFilter: imageFileFilter
});

// Create multer upload middleware for portfolio images
export const portfolioImageUpload = multer({
  storage: portfolioStorage,
  limits: {
    fileSize: PORTFOLIO_SIZE_LIMIT,
    files: 10 // Enhanced: Allow multiple portfolio images but with a reasonable limit
  },
  fileFilter: imageFileFilter
});

// Helper function to get the URL for the uploaded profile photo
export function getPhotoUrl(filename: string): string {
  // Don't sanitize filename in URL - use the original filename as saved by multer
  return `/uploads/photos/${filename}`;
}

// Helper function to get the URL for the uploaded portfolio image
export function getPortfolioImageUrl(filename: string): string {
  // Don't sanitize filename in URL - use the original filename as saved by multer
  return `/uploads/portfolio/${filename}`;
}

// Enhanced: Helper function to delete a photo file
export async function deletePhotoFile(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(photosDir, filename);
    await fs.promises.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Error deleting photo file:', error);
    return false;
  }
}

// Enhanced: Helper function to delete a portfolio image
export async function deletePortfolioFile(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(portfolioDir, filename);
    await fs.promises.unlink(filePath);
    return true;
  } catch (error) {
    console.error('Error deleting portfolio file:', error);
    return false;
  }
}

// Enhanced: Check if file exists
export function fileExists(filepath: string): boolean {
  try {
    return fs.existsSync(path.join(uploadsDir, filepath));
  } catch {
    return false;
  }
}

// Enhanced: Get file stats
export async function getFileStats(filepath: string): Promise<fs.Stats | null> {
  try {
    const fullPath = path.join(uploadsDir, filepath);
    return await fs.promises.stat(fullPath);
  } catch {
    return null;
  }
}