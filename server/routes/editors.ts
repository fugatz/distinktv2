import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db';
import { editorProfiles, editorPortfolioItems, editorTags, users, tags } from '@shared/schema';
import { eq, and, ilike, gte, lte, count, desc, sql } from 'drizzle-orm';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

// Get editor profile by user ID
router.get('/profile/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const profile = await db
      .select({
        ...editorProfiles,
        userName: users.name,
        userEmail: users.email,
      })
      .from(editorProfiles)
      .innerJoin(users, eq(editorProfiles.userId, users.id))
      .where(eq(editorProfiles.userId, userId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Editor profile not found' });
    }

    res.json(profile[0]);
  } catch (error) {
    console.error('Error fetching editor profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create or update editor profile
router.post('/profile', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const profileData = req.body;
    const userId = req.user!.id;

    // Check if profile exists
    const existingProfile = await db
      .select({ id: editorProfiles.id })
      .from(editorProfiles)
      .where(eq(editorProfiles.userId, userId))
      .limit(1);

    if (existingProfile[0]) {
      // Update existing profile
      const [updatedProfile] = await db
        .update(editorProfiles)
        .set({
          ...profileData,
          updatedAt: new Date(),
        })
        .where(eq(editorProfiles.userId, userId))
        .returning();

      res.json(updatedProfile);
    } else {
      // Create new profile
      const [newProfile] = await db
        .insert(editorProfiles)
        .values({
          userId,
          ...profileData,
        })
        .returning();

      res.status(201).json(newProfile);
    }
  } catch (error) {
    console.error('Error saving editor profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get editor portfolio
router.get('/portfolio/:editorId', async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ error: 'Invalid editor ID' });
    }

    const portfolio = await db
      .select()
      .from(editorPortfolioItems)
      .where(eq(editorPortfolioItems.editorId, editorId))
      .orderBy(desc(editorPortfolioItems.displayOrder), desc(editorPortfolioItems.createdAt));

    res.json(portfolio);
  } catch (error) {
    console.error('Error fetching editor portfolio:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add portfolio item
router.post('/portfolio', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const portfolioData = req.body;
    const userId = req.user!.id;

    // Get editor profile
    const profile = await db
      .select({ id: editorProfiles.id })
      .from(editorProfiles)
      .where(eq(editorProfiles.userId, userId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Editor profile not found' });
    }

    const [portfolioItem] = await db
      .insert(editorPortfolioItems)
      .values({
        editorId: profile[0].id,
        ...portfolioData,
      })
      .returning();

    res.status(201).json(portfolioItem);
  } catch (error) {
    console.error('Error adding editor portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update portfolio item
router.put('/portfolio/:itemId', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    const portfolioData = req.body;
    const userId = req.user!.id;

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid portfolio item ID' });
    }

    // Verify ownership
    const item = await db
      .select({
        editorId: editorPortfolioItems.editorId,
        userId: editorProfiles.userId,
      })
      .from(editorPortfolioItems)
      .innerJoin(editorProfiles, eq(editorPortfolioItems.editorId, editorProfiles.id))
      .where(eq(editorPortfolioItems.id, itemId))
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    if (item[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [updatedItem] = await db
      .update(editorPortfolioItems)
      .set({
        ...portfolioData,
        updatedAt: new Date(),
      })
      .where(eq(editorPortfolioItems.id, itemId))
      .returning();

    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating editor portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete portfolio item
router.delete('/portfolio/:itemId', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    const userId = req.user!.id;

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid portfolio item ID' });
    }

    // Verify ownership
    const item = await db
      .select({
        editorId: editorPortfolioItems.editorId,
        userId: editorProfiles.userId,
      })
      .from(editorPortfolioItems)
      .innerJoin(editorProfiles, eq(editorPortfolioItems.editorId, editorProfiles.id))
      .where(eq(editorPortfolioItems.id, itemId))
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    if (item[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db
      .delete(editorPortfolioItems)
      .where(eq(editorPortfolioItems.id, itemId));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting editor portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search editors
router.get('/search', async (req, res) => {
  try {
    const {
      location,
      specialty,
      available,
      minRate,
      maxRate,
      experienceLevel,
      software,
      tagNames,
      page = '1',
      limit = '20'
    } = req.query;

    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    let query = db
      .select({
        ...editorProfiles,
        userName: users.name,
        userEmail: users.email,
        portfolioCount: count(editorPortfolioItems.id),
      })
      .from(editorProfiles)
      .innerJoin(users, eq(editorProfiles.userId, users.id))
      .leftJoin(editorPortfolioItems, eq(editorPortfolioItems.editorId, editorProfiles.id));

    // Apply filters
    const conditions = [];

    if (location) {
      conditions.push(ilike(editorProfiles.location, `%${location}%`));
    }

    if (specialty) {
      conditions.push(sql`${specialty} = ANY(${editorProfiles.specialties})`);
    }

    if (available === 'true') {
      conditions.push(eq(editorProfiles.availableForWork, true));
    }

    if (minRate) {
      conditions.push(gte(editorProfiles.dayRate, parseInt(minRate as string)));
    }

    if (maxRate) {
      conditions.push(lte(editorProfiles.dayRate, parseInt(maxRate as string)));
    }

    if (experienceLevel) {
      conditions.push(eq(editorProfiles.experienceLevel, experienceLevel as string));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query
      .groupBy(editorProfiles.id, users.id)
      .orderBy(desc(editorProfiles.createdAt))
      .limit(limitNum)
      .offset(offset);

    // Get total count for pagination
    let countQuery = db
      .select({ count: count() })
      .from(editorProfiles)
      .innerJoin(users, eq(editorProfiles.userId, users.id));

    if (conditions.length > 0) {
      countQuery = countQuery.where(and(...conditions));
    }

    const [{ count: totalCount }] = await countQuery;

    res.json({
      editors: results,
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error('Error searching editors:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add/remove tags for editor
router.post('/tags/:editorId', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    const { tagIds } = req.body;

    if (isNaN(editorId)) {
      return res.status(400).json({ error: 'Invalid editor ID' });
    }

    // Verify ownership
    const profile = await db
      .select({ userId: editorProfiles.userId })
      .from(editorProfiles)
      .where(eq(editorProfiles.id, editorId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Editor not found' });
    }

    if (profile[0].userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Remove existing tags
    await db
      .delete(editorTags)
      .where(eq(editorTags.editorId, editorId));

    // Add new tags
    if (tagIds && tagIds.length > 0) {
      const tagData = tagIds.map((tagId: number) => ({
        editorId,
        tagId,
      }));

      await db.insert(editorTags).values(tagData);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating editor tags:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;