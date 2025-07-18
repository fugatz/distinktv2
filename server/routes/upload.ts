import { Router } from "express";
import { handleFileUpload, getFile } from "../controllers/upload";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

// Route for uploading files - admin only
router.post("/", requireAuth, requireRole('admin'), handleFileUpload);

// Route for retrieving uploaded files
router.get("/:filename", getFile);

export default router;