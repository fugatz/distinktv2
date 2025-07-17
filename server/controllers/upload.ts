import { Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure storage for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Create a unique filename with timestamp
    const uniquePrefix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    const fileExtension = path.extname(file.originalname);
    cb(null, uniquePrefix + fileExtension);
  }
});

// Create multer instance with file size limits
const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
  fileFilter: (req, file, cb) => {
    // Accept common document and media file types
    const allowedTypes = [
      // Images
      ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg",
      // Documents
      ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt",
      // Video files
      ".mp4", ".webm", ".mov", ".avi", ".mkv",
      // Archives
      ".zip",
      // Code files
      ".ts", ".tsx", ".js", ".jsx", ".json", ".md", ".css", ".html", ".xml", ".yaml", ".yml"
    ];
    
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("File type not allowed"), false);
    }
  }
});

// For handling the file upload
export const handleFileUpload = (req: Request, res: Response) => {
  // Use multer's single middleware directly
  const uploadMiddleware = upload.single("file");
  
  uploadMiddleware(req, res, (err) => {
    if (err) {
      console.error("File upload error:", err);
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({
            message: "File too large. Maximum file size is 50MB."
          });
        }
      }
      return res.status(400).json({
        message: err.message || "An error occurred during file upload"
      });
    }
    
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        message: "No file uploaded"
      });
    }
    
    // Create a publicly accessible URL for the file
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const fileUrl = `${baseUrl}/uploads/${req.file.filename}`;
    
    return res.status(200).json({
      message: "File uploaded successfully",
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: fileUrl
    });
  });
};

// For getting an uploaded file
export const getFile = (req: Request, res: Response) => {
  const filename = req.params.filename;
  const filePath = path.join(uploadDir, filename);
  
  // Check if file exists
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      message: "File not found"
    });
  }
  
  // Send the file
  res.sendFile(filePath);
};