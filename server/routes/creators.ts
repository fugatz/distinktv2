import express from "express";
import { db } from "../db";
import {
  creatorProfiles,
  creatorPortfolioItems,
  creatorUnavailableDates,
  insertCreatorUnavailableDateSchema,
} from "../../shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth";
import { storage } from "../storage";

const router = express.Router();

// Reorder portfolio items
router.post('/:creatorId/portfolio/reorder', requireAuth, requireRole(['creator', 'admin']), async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    const { items } = req.body;
    const userId = req.user!.id;

    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    // Verify ownership
    const profile = await db
      .select({ userId: creatorProfiles.userId })
      .from(creatorProfiles)
      .where(eq(creatorProfiles.id, creatorId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update display order for each item
    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx
          .update(creatorPortfolioItems)
          .set({ displayOrder: item.displayOrder })
          .where(
            and(
              eq(creatorPortfolioItems.id, item.id),
              eq(creatorPortfolioItems.creatorId, creatorId)
            )
          );
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error reordering portfolio items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update portfolio item featured status
router.patch('/:creatorId/portfolio/:itemId/featured', requireAuth, requireRole(['creator', 'admin']), async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    const itemId = parseInt(req.params.itemId);
    const { featured } = req.body;
    const userId = req.user!.id;

    if (isNaN(creatorId) || isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Verify ownership
    const profile = await db
      .select({ userId: creatorProfiles.userId })
      .from(creatorProfiles)
      .where(eq(creatorProfiles.id, creatorId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update featured status
    const result = await db
      .update(creatorPortfolioItems)
      .set({ featured })
      .where(
        and(
          eq(creatorPortfolioItems.id, itemId),
          eq(creatorPortfolioItems.creatorId, creatorId)
        )
      )
      .returning();

    if (result.length === 0) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    res.json({ success: true, item: result[0] });
  } catch (error) {
    console.error('Error updating featured status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// === CREATOR QUESTIONNAIRE ROUTES ===

// Get complete questionnaire data for creator
router.get('/:creatorId/questionnaire', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    const questionnaire = await storage.getCompleteCreatorQuestionnaireData(req.user!.id);
    res.json(questionnaire);
  } catch (error) {
    console.error('Error fetching creator questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save basic info
router.post('/:creatorId/questionnaire/basic-info', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    const existingBasicInfo = await storage.getCreatorBasicInfo(creatorId);
    
    if (existingBasicInfo) {
      const updated = await storage.updateCreatorBasicInfo(existingBasicInfo.id, req.body);
      res.json(updated);
    } else {
      const created = await storage.createCreatorBasicInfo({ ...req.body, creatorId });
      res.json(created);
    }
  } catch (error) {
    console.error('Error saving creator basic info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save creative style
router.post('/:creatorId/questionnaire/creative-style', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator creative style for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      creativeStyleData: req.body
    });

    console.log('✅ Creative style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Creative style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator creative style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save professional links
router.post('/:creatorId/questionnaire/professional-links', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator professional links for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      professionalLinksData: req.body
    });

    console.log('✅ Professional links saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Professional links saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator professional links:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save project preferences
router.post('/:creatorId/questionnaire/project-preferences', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator project preferences for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      projectPreferencesData: req.body
    });

    console.log('✅ Project preferences saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Project preferences saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator project preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save working style
router.post('/:creatorId/questionnaire/working-style', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator working style for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      workingStyleData: req.body
    });

    console.log('✅ Working style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Working style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator working style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save career development
router.post('/:creatorId/questionnaire/career-development', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator career development for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      careerFocusData: req.body
    });

    console.log('✅ Career development saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Career development saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator career development:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save availability
router.post('/:creatorId/questionnaire/availability', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator availability for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      availabilityData: req.body
    });

    console.log('✅ Availability saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Availability saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator availability:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save open-ended responses
router.post('/:creatorId/questionnaire/open-ended', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator open-ended responses for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      openEndedData: req.body
    });

    console.log('✅ Open-ended responses saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Open-ended responses saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator open-ended responses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update questionnaire with JSONB data
router.put('/:creatorId/questionnaire', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    const updated = await storage.updateCreatorQuestionnaire(creatorId, req.body);
    res.json(updated);
  } catch (error) {
    console.error('Error updating creator questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// === CREATOR UNAVAILABLE DATES ROUTES ===

// Get unavailable dates for a creator
router.get("/:id/unavailable-dates", async (req, res) => {
  try {
    const creatorId = parseInt(req.params.id);
    
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: "Invalid creator ID" });
    }

    const unavailableDates = await storage.getCreatorUnavailableDates(creatorId);
    res.json(unavailableDates);
  } catch (error) {
    console.error('Error fetching creator unavailable dates:', error);
    res.status(500).json({ error: "Failed to fetch unavailable dates" });
  }
});

// Create unavailable date for a creator
router.post("/:id/unavailable-dates", requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.id);
    
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: "Invalid creator ID" });
    }

    // Validate request data
    const validatedData = insertCreatorUnavailableDateSchema.parse({
      ...req.body,
      creatorId,
    });

    const unavailableDate = await storage.createCreatorUnavailableDate(validatedData);
    res.status(201).json(unavailableDate);
  } catch (error) {
    console.error('Error creating creator unavailable date:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: "Invalid request data" });
    }
    res.status(500).json({ error: "Failed to create unavailable date" });
  }
});

router.delete("/:id/unavailable-dates/:dateId", requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.id);
    const dateId = parseInt(req.params.dateId);
    
    if (isNaN(creatorId) || isNaN(dateId)) {
      return res.status(400).json({ error: "Invalid creator ID or date ID" });
    }

    await storage.deleteCreatorUnavailableDate(creatorId, dateId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting creator unavailable date:', error);
    res.status(500).json({ error: "Failed to delete unavailable date" });
  }
});

// Creator recent projects endpoint
router.get("/:id/projects/recent", requireAuth, async (req, res) => {
  try {
    // For now, return empty array since we don't have project assignment system yet
    res.json([]);
  } catch (error) {
    console.error("Error fetching creator recent projects:", error);
    res.status(500).json({ error: "Failed to fetch recent projects" });
  }
});

// Creator opportunities endpoint
router.get("/:id/opportunities", requireAuth, async (req, res) => {
  try {
    // For now, return empty array since we don't have opportunities system yet
    res.json([]);
  } catch (error) {
    console.error("Error fetching creator opportunities:", error);
    res.status(500).json({ error: "Failed to fetch opportunities" });
  }
});

// === CREATOR QUESTIONNAIRE ROUTES ===

// Get complete questionnaire data for creator
router.get('/:creatorId/questionnaire', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    const questionnaire = await storage.getCompleteCreatorQuestionnaireData(req.user!.id);
    res.json(questionnaire);
  } catch (error) {
    console.error('Error fetching creator questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save project preferences
router.post('/:creatorId/questionnaire/project-preferences', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator project preferences for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      projectPreferencesData: req.body
    });

    console.log('✅ Project preferences saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Project preferences saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator project preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save working style
router.post('/:creatorId/questionnaire/working-style', requireAuth, async (req, res) => {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }

    console.log(`🔍 Saving creator working style for ID ${creatorId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updateCreatorQuestionnaire(creatorId, {
      workingStyleData: req.body
    });

    console.log('✅ Working style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Working style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving creator working style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;