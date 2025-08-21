import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../controllers/auth.js";
import { insertEditorUnavailableDateSchema, insertEditorPortfolioItemSchema } from "../../shared/schema";
import { z } from "zod";
import { 
  saveEditorBasicInfo, 
  saveEditorCreativeStyle, 
  saveEditorProjectPreferences, 
  saveEditorWorkingStyle, 
  saveEditorAvailability, 
  saveEditorOpenEndedResponses,
  saveEditorProfessionalLinks
} from "../controllers/questionnaire.js";

// Utility functions
const sendError = (res: any, status: number, message: string) => {
  res.status(status).json({ error: message });
};

const sendSuccess = (res: any, data: any) => {
  res.json(data);
};

const router = Router();

// Get editor profile by user ID - for dashboard usage
router.get('/user/:userId', requireAuth, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return sendError(res, 400, 'Invalid user ID');
    }

    const profile = await storage.getEditorProfileByUserId(userId);
    if (!profile) {
      return sendError(res, 404, 'Editor profile not found');
    }

    // Transform snake_case fields to camelCase for frontend compatibility
    const transformedProfile = {
      ...profile,
      experienceLevel: profile.experience_level,
      editingStyle: profile.editing_style,
      availableForWork: profile.available_for_work,
      dayRate: profile.day_rate,
      softwareProficiency: profile.software_proficiency,
      colorGradingCapable: profile.color_grading_capable,
      motionGraphicsCapable: profile.motion_graphics_capable,
      soundDesignCapable: profile.sound_design_capable,
      remoteCapable: profile.remote_capable,
      hardwareSetup: profile.hardware_setup,
      portfolioUrls: profile.portfolio_urls
    };

    sendSuccess(res, transformedProfile);
  } catch (error) {
    console.error('Error fetching editor profile by user ID:', error);
    sendError(res, 500, 'Failed to fetch editor profile');
  }
});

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
  softwareProficiency: z.record(z.string(), z.union([z.number(), z.string()]).transform((value) => {
    // Handle both numbers (new entries) and strings (existing entries)
    if (typeof value === 'number') {
      // Convert proficiency numbers to descriptive strings
      const proficiencyMap: { [key: number]: string } = {
        1: 'beginner',
        2: 'novice', 
        3: 'intermediate',
        4: 'advanced',
        5: 'expert'
      };
      return proficiencyMap[value] || 'intermediate';
    }
    // Return existing string values as-is
    return value;
  })).optional(),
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

    // Log incoming request body for debugging
    console.log('🔍 Raw request body:', JSON.stringify(req.body, null, 2));
    
    // Validate request body
    const validatedData = editorUpdateSchema.parse(req.body);
    console.log('🔍 Validated editor profile update data:', validatedData);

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

// ========================================
// PORTFOLIO ENDPOINTS
// ========================================

// Get editor portfolio items
router.get("/:id/portfolio", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    const portfolioItems = await storage.getEditorPortfolioItems(editorId);
    sendSuccess(res, portfolioItems || []);
  } catch (error) {
    console.error('Error fetching editor portfolio:', error);
    sendError(res, 500, "Failed to fetch portfolio");
  }
});

// Add editor portfolio item
router.post("/:id/portfolio", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    // Verify editor ownership
    const editor = await storage.getEditorById(editorId);
    if (!editor) {
      return sendError(res, 404, "Editor not found");
    }

    if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to add portfolio items");
    }

    // Validate portfolio item data
    const portfolioData = insertEditorPortfolioItemSchema.parse({
      ...req.body,
      editorId
    });

    const portfolioItem = await storage.createEditorPortfolioItem(portfolioData);
    sendSuccess(res, portfolioItem);
  } catch (error) {
    console.error('Error creating editor portfolio item:', error);
    if (error instanceof z.ZodError) {
      return sendError(res, 400, `Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    sendError(res, 500, "Failed to create portfolio item");
  }
});

// Get single editor portfolio item
router.get("/:id/portfolio/:itemId", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(editorId) || isNaN(itemId)) {
      return sendError(res, 400, "Invalid ID");
    }

    const portfolioItem = await storage.getEditorPortfolioItem(itemId);
    if (!portfolioItem) {
      return sendError(res, 404, "Portfolio item not found");
    }

    // Verify ownership
    if (portfolioItem.editorId !== editorId) {
      return sendError(res, 403, "Portfolio item doesn't belong to this editor");
    }

    sendSuccess(res, portfolioItem);
  } catch (error) {
    console.error('Error fetching editor portfolio item:', error);
    sendError(res, 500, "Failed to fetch portfolio item");
  }
});

// Update editor portfolio item
router.put("/:id/portfolio/:itemId", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(editorId) || isNaN(itemId)) {
      return sendError(res, 400, "Invalid ID");
    }

    // Verify editor ownership
    const editor = await storage.getEditorById(editorId);
    if (!editor) {
      return sendError(res, 404, "Editor not found");
    }

    if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to update portfolio items");
    }

    const portfolioItem = await storage.getEditorPortfolioItem(itemId);
    if (!portfolioItem || portfolioItem.editorId !== editorId) {
      return sendError(res, 404, "Portfolio item not found");
    }

    // Validate update data
    const updateData = insertEditorPortfolioItemSchema.partial().parse(req.body);
    
    const updatedItem = await storage.updateEditorPortfolioItem(itemId, updateData);
    sendSuccess(res, updatedItem);
  } catch (error) {
    console.error('Error updating editor portfolio item:', error);
    if (error instanceof z.ZodError) {
      return sendError(res, 400, `Validation error: ${error.errors.map(e => e.message).join(', ')}`);
    }
    sendError(res, 500, "Failed to update portfolio item");
  }
});

// Delete editor portfolio item
router.delete("/:id/portfolio/:itemId", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(editorId) || isNaN(itemId)) {
      return sendError(res, 400, "Invalid ID");
    }

    // Verify editor ownership
    const editor = await storage.getEditorById(editorId);
    if (!editor) {
      return sendError(res, 404, "Editor not found");
    }

    if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to delete portfolio items");
    }

    const portfolioItem = await storage.getEditorPortfolioItem(itemId);
    if (!portfolioItem || portfolioItem.editorId !== editorId) {
      return sendError(res, 404, "Portfolio item not found");
    }

    await storage.deleteEditorPortfolioItem(itemId);
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting editor portfolio item:', error);
    sendError(res, 500, "Failed to delete portfolio item");
  }
});

// Reorder portfolio items
router.post("/:id/portfolio/reorder", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    if (isNaN(editorId)) {
      return sendError(res, 400, "Invalid editor ID");
    }

    // Verify editor ownership
    const editor = await storage.getEditorById(editorId);
    if (!editor) {
      return sendError(res, 404, "Editor not found");
    }

    if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to reorder portfolio items");
    }

    const { items } = req.body;
    if (!Array.isArray(items)) {
      return sendError(res, 400, "Items must be an array");
    }

    await storage.reorderEditorPortfolioItems(editorId, items);
    sendSuccess(res, { message: "Portfolio items reordered successfully" });
  } catch (error) {
    console.error('Error reordering editor portfolio items:', error);
    sendError(res, 500, "Failed to reorder portfolio items");
  }
});

// Toggle featured status
router.patch("/:id/portfolio/:itemId/featured", requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.id);
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(editorId) || isNaN(itemId)) {
      return sendError(res, 400, "Invalid ID");
    }

    // Verify editor ownership
    const editor = await storage.getEditorById(editorId);
    if (!editor) {
      return sendError(res, 404, "Editor not found");
    }

    if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
      return sendError(res, 403, "Not authorized to update portfolio items");
    }

    const portfolioItem = await storage.getEditorPortfolioItem(itemId);
    if (!portfolioItem || portfolioItem.editorId !== editorId) {
      return sendError(res, 404, "Portfolio item not found");
    }

    const { featured } = req.body;
    const updatedItem = await storage.updateEditorPortfolioItem(itemId, { featured });
    sendSuccess(res, updatedItem);
  } catch (error) {
    console.error('Error toggling editor portfolio item featured status:', error);
    sendError(res, 500, "Failed to update featured status");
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

// === EDITOR QUESTIONNAIRE ROUTES ===

// Get complete questionnaire data for editor
router.get('/:editorId/questionnaire', requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return sendError(res, 400, 'Invalid editor ID');
    }

    const questionnaire = await storage.getCompleteEditorQuestionnaireData(req.user!.id);
    sendSuccess(res, questionnaire);
  } catch (error) {
    console.error('Error fetching editor questionnaire:', error);
    sendError(res, 500, 'Internal server error');
  }
});

// Save basic info
router.post('/:editorId/questionnaire/basic-info', requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return sendError(res, 400, 'Invalid editor ID');
    }

    const existingBasicInfo = await storage.getEditorBasicInfo(editorId);
    
    if (existingBasicInfo) {
      const updated = await storage.updateEditorBasicInfo(existingBasicInfo.id, req.body);
      sendSuccess(res, updated);
    } else {
      const created = await storage.createEditorBasicInfo({ ...req.body, editorId });
      sendSuccess(res, created);
    }
  } catch (error) {
    console.error('Error saving editor basic info:', error);
    sendError(res, 500, 'Internal server error');
  }
});

// Save creative style
router.post('/:editorId/questionnaire/creative-style', requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return sendError(res, 400, 'Invalid editor ID');
    }

    const existingStyle = await storage.getEditorCreativeStyle(editorId);
    
    if (existingStyle) {
      const updated = await storage.updateEditorCreativeStyle(existingStyle.id, req.body);
      sendSuccess(res, updated);
    } else {
      const created = await storage.createEditorCreativeStyle({ ...req.body, editorId });
      sendSuccess(res, created);
    }
  } catch (error) {
    console.error('Error saving editor creative style:', error);
    sendError(res, 500, 'Internal server error');
  }
});

// Professional links route
router.post('/:editorId/questionnaire/professional-links', requireAuth, saveEditorProfessionalLinks);

// Update questionnaire with JSONB data
router.put('/:editorId/questionnaire', requireAuth, async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return sendError(res, 400, 'Invalid editor ID');
    }

    const updated = await storage.updateEditorQuestionnaire(editorId, req.body);
    sendSuccess(res, updated);
  } catch (error) {
    console.error('Error updating editor questionnaire:', error);
    sendError(res, 500, 'Internal server error');
  }
});

export default router;