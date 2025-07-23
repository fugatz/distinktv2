import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../controllers/auth.js";
import { insertEditorUnavailableDateSchema } from "../../shared/schema";

// Utility functions
const sendError = (res: any, status: number, message: string) => {
  res.status(status).json({ error: message });
};

const sendSuccess = (res: any, data: any) => {
  res.json(data);
};

const router = Router();

// Editor unavailable dates routes
router.get("/:id/unavailable-dates", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    const unavailableDates = await storage.getEditorUnavailableDates(editorId);
    res.json(unavailableDates);
  } catch (error) {
    console.error('Error fetching editor unavailable dates:', error);
    sendError(res, 500, "Failed to fetch unavailable dates");
  }
});

router.post("/:id/unavailable-dates", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    // Validate request body
    const validatedData = insertEditorUnavailableDateSchema.parse({
      ...req.body,
      editorId
    });

    const unavailableDate = await storage.createEditorUnavailableDate(validatedData);
    res.status(201).json(unavailableDate);
  } catch (error) {
    console.error('Error creating editor unavailable date:', error);
    if (error.name === 'ZodError') {
      return sendError(res, 400, "Invalid request data");
    }
    sendError(res, 500, "Failed to create unavailable date");
  }
});

router.delete("/:id/unavailable-dates/:dateId", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    const dateId = parseInt(req.params.dateId);
    
    if (isNaN(editorId) || isNaN(dateId)) {
      return sendError(res, 400, "Invalid editor ID or date ID");
    }

    await storage.deleteEditorUnavailableDate(editorId, dateId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting editor unavailable date:', error);
    sendError(res, 500, "Failed to delete unavailable date");
  }
});

// Editor recent projects endpoint
router.get("/:id/projects/recent", requireAuth, async (req, res) => {
  try {
    // For now, return empty array since we don't have project assignment system yet
    res.json([]);
  } catch (error) {
    console.error("Error fetching editor recent projects:", error);
    sendError(res, 500, "Failed to fetch recent projects");
  }
});

// Editor project invitations endpoint
router.get("/:id/project-invitations", requireAuth, async (req, res) => {
  try {
    // For now, return empty array since we don't have project invitation system yet
    res.json([]);
  } catch (error) {
    console.error("Error fetching editor project invitations:", error);
    sendError(res, 500, "Failed to fetch project invitations");
  }
});

// Editor job opportunities endpoint
router.get("/:id/opportunities", requireAuth, async (req, res) => {
  try {
    // For now, return empty array since we don't have matching system integration yet
    res.json([]);
  } catch (error) {
    console.error("Error fetching editor opportunities:", error);
    sendError(res, 500, "Failed to fetch opportunities");
  }
});

// Editor logout route
router.post("/logout", requireAuth, (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error('Editor logout error:', err);
      return sendError(res, 500, "Logout failed");
    }
    
    req.session.destroy((err) => {
      if (err) {
        console.error('Session destroy error:', err);
        return sendError(res, 500, "Session cleanup failed");
      }
      
      res.clearCookie('connect.sid');
      sendSuccess(res, { message: "Logged out successfully" });
    });
  });
});

export default router;