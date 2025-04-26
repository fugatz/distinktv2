import { Router } from "express";
import { handleFileUpload, getFile } from "../controllers/upload";

const router = Router();

// Route for uploading files
router.post("/", handleFileUpload);

// Route for retrieving uploaded files
router.get("/:filename", getFile);

export default router;