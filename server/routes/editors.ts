import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../controllers/auth.js";
import { insertEditorUnavailableDateSchema } from "../../shared/schema";
import { z } from "zod";

// Utility functions
const sendError = (res: any, status: number, message: string) => {
  res.status(status).json({ error: message });
};

const sendSuccess = (res: any, data: any) => {
  res.json(data);
};

const router = Router();

// Editor profile update schema
const editorUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  bio: z.string().optional(),
  location: z.string().optional(),
  specialties: z.array(z.string()).optional(),
  experienceLevel: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  dayRate: z.number().optional(),
  availableForWork: z.boolean().optional(),
  editingStyle: z.string().optional(),
  softwareProficiency: z.object({}).optional(),
  colorGradingCapable: z.boolean().optional(),
  motionGraphicsCapable: z.boolean().optional(),
  soundDesignCapable: z.boolean().optional(),
  hardwareSetup: z.string().optional(),
  remoteCapable: z.boolean().optional(),
  // Location preference fields
  locationStrategy: z.enum(["anywhere", "inclusive", "exclusive", "home_base_only"]).optional(),
  preferredCountries: z.array(z.string()).optional(),
  excludedCountries: z.array(z.string()).optional(),
  homeBaseCountry: z.string().optional(),
  homeBaseCity: z.string().optional(),
  homeBaseLat: z.number().optional(),
  homeBaseLng: z.number().optional(),
  maxTravelDistance: z.number().optional(),
  remoteWorkAvailable: z.boolean().optional(),
  locationNotes: z.string().optional(),
});

// Editor profile update endpoint
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    // Validate request body
    const validatedData = editorUpdateSchema.parse(req.body);
    console.log('🔍 Editor profile update data:', validatedData);

    // Get current editor profile to verify ownership
    const currentEditor = await storage.getEditorById(editorId);
    if (!currentEditor) {
      return sendError(res, 404, "Editor profile not found");
    }

    // Verify user can update this profile (owns it or is admin)
    if (req.user!.id !== currentEditor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to update this profile");
    }

    // Update both user and editor profile data
    if (validatedData.name || validatedData.email) {
      await storage.updateUser(currentEditor.userId, {
        name: validatedData.name,
        email: validatedData.email
      });
    }

    // Update editor profile with all location preference fields
    const editorUpdateData = { ...validatedData };
    delete editorUpdateData.name;
    delete editorUpdateData.email;

    // Auto-update the general location field based on home base city and country
    if (editorUpdateData.homeBaseCity && editorUpdateData.homeBaseCountry) {
      const countryNames = {
        'US': 'USA',
        'GB': 'UK', 
        'FR': 'France',
        'DE': 'Germany',
        'ES': 'Spain',
        'IT': 'Italy',
        'CA': 'Canada',
        'AU': 'Australia',
        'JP': 'Japan',
        'CN': 'China',
        'IN': 'India',
        'BR': 'Brazil',
        'MX': 'Mexico',
        'AR': 'Argentina',
        'CL': 'Chile',
        'NL': 'Netherlands',
        'BE': 'Belgium',
        'CH': 'Switzerland',
        'AT': 'Austria',
        'SE': 'Sweden',
        'NO': 'Norway',
        'DK': 'Denmark',
        'FI': 'Finland',
        'PL': 'Poland',
        'CZ': 'Czech Republic',
        'SK': 'Slovakia',
        'HU': 'Hungary',
        'RO': 'Romania',
        'BG': 'Bulgaria',
        'GR': 'Greece',
        'PT': 'Portugal',
        'IE': 'Ireland',
        'IS': 'Iceland',
        'LU': 'Luxembourg'
      };
      
      const countryName = countryNames[editorUpdateData.homeBaseCountry] || editorUpdateData.homeBaseCountry;
      editorUpdateData.location = `${editorUpdateData.homeBaseCity}, ${countryName}`;
    }

    const updatedEditor = await storage.updateEditorProfile(editorId, editorUpdateData);
    
    if (!updatedEditor) {
      return sendError(res, 500, "Failed to update editor profile");
    }

    console.log('✅ Editor profile updated successfully:', editorId);
    sendSuccess(res, { 
      success: true, 
      message: "Profile updated successfully",
      profile: updatedEditor 
    });
  } catch (error) {
    console.error('Error updating editor profile:', error);
    if (error.name === 'ZodError') {
      return sendError(res, 400, "Invalid request data");
    }
    sendError(res, 500, "Failed to update editor profile");
  }
});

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