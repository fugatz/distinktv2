import express from "express";
import { db } from "../db";
import {
  editorProfiles,
  editorPortfolioItems,
} from "../../shared/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireRole } from "../middleware/auth";

const router = express.Router();

// Reorder portfolio items
router.post('/:editorId/portfolio/reorder', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    const { items } = req.body;
    const userId = req.user!.id;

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

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update display order for each item
    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx
          .update(editorPortfolioItems)
          .set({ displayOrder: item.displayOrder })
          .where(
            and(
              eq(editorPortfolioItems.id, item.id),
              eq(editorPortfolioItems.editorId, editorId)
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
router.patch('/:editorId/portfolio/:itemId/featured', requireAuth, requireRole(['editor', 'admin']), async (req, res) => {
  try {
    const editorId = parseInt(req.params.editorId);
    const itemId = parseInt(req.params.itemId);
    const { featured } = req.body;
    const userId = req.user!.id;

    if (isNaN(editorId) || isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid ID' });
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

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update featured status
    const result = await db
      .update(editorPortfolioItems)
      .set({ featured })
      .where(
        and(
          eq(editorPortfolioItems.id, itemId),
          eq(editorPortfolioItems.editorId, editorId)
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