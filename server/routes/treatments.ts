import { Router } from "express";
import { createTreatment, getTreatmentById, updateTreatment, evaluateTreatment } from "../controllers/treatments";

const router = Router();

// Create a new treatment
router.post("/", createTreatment);

// Get a treatment by ID
router.get("/:id", getTreatmentById);

// Update a treatment
router.patch("/:id", updateTreatment);

// Evaluate a treatment
router.post("/:id/evaluate", evaluateTreatment);

export default router;