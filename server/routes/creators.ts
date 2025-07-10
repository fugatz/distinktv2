import express from "express";
import { db } from "../db";
import {
  creatorProfiles,
  creatorPortfolioItems,
} from "../../shared/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth";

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

export default router;