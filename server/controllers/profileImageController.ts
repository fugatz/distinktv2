import multer from "multer";
import path from "path";
import fs from "fs";
import { Request, Response } from "express";

const uploadsDir = path.resolve(__dirname, "../../uploads/photos");

// Ensure upload directory exists
fs.mkdirSync(uploadsDir, { recursive: true });

console.log(`📁 [UPLOAD INIT] Upload directory resolved to: ${uploadsDir}`);

const storage = multer.diskStorage({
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

const upload = multer({ storage });

export const uploadProfilePhoto = [
  upload.single("photo"),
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
