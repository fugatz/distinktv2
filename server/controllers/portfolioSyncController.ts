import { Request, Response } from 'express';
import { db } from '../db.js';
import { creatorProfiles, platformSyncedContent, creatorPortfolioItems } from '../../shared/schema.js';
import { eq, and, or, inArray, sql } from 'drizzle-orm';
import { tikTokApi } from '../services/tiktok-api.js';
import { tikTokOAuthTokens } from '../../shared/schema.js';

/**
 * Get all synced content from all platforms for a creator
 */
export async function getSyncedContent(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;
    const platform = req.query.platform as string | undefined;

    // Build query
    let query = db.select().from(platformSyncedContent)
      .where(eq(platformSyncedContent.creatorId, creatorId));

    // Filter by platform if specified
    if (platform && ['tiktok', 'youtube', 'vimeo', 'instagram', 'snapchat'].includes(platform)) {
      const content = await db.select().from(platformSyncedContent)
        .where(and(
          eq(platformSyncedContent.creatorId, creatorId),
          eq(platformSyncedContent.platform, platform as any)
        ))
        .orderBy(platformSyncedContent.publishedAt);
      
      return res.json(content);
    }

    const content = await db.select().from(platformSyncedContent)
      .where(eq(platformSyncedContent.creatorId, creatorId))
      .orderBy(platformSyncedContent.platform, platformSyncedContent.publishedAt);

    return res.json(content);
  } catch (error: any) {
    console.error('Get synced content error:', error);
    return res.status(500).json({ 
      error: 'Failed to get synced content',
      message: error.message 
    });
  }
}

/**
 * Select/curate content from synced platforms to add to portfolio
 */
export async function selectContentForPortfolio(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;
    const { syncedContentIds, contentTags } = req.body; // Array of synced content IDs to select and optional niches

    if (!Array.isArray(syncedContentIds) || syncedContentIds.length === 0) {
      return res.status(400).json({ error: 'syncedContentIds array required' });
    }

    // Validate contentTags if provided
    if (contentTags !== undefined && !Array.isArray(contentTags)) {
      return res.status(400).json({ error: 'contentTags must be an array if provided' });
    }

    // Get synced content items
    const syncedItems = await db.select().from(platformSyncedContent)
      .where(and(
        eq(platformSyncedContent.creatorId, creatorId),
        inArray(platformSyncedContent.id, syncedContentIds)
      ));

    const portfolioItemsCreated = [];

    // Get max displayOrder for this creator to append new items at the end
    const maxOrderResult = await db.select({
      maxOrder: sql<number>`COALESCE(MAX(${creatorPortfolioItems.displayOrder}), -1)`
    }).from(creatorPortfolioItems)
      .where(eq(creatorPortfolioItems.creatorId, creatorId));
    
    let nextDisplayOrder = (maxOrderResult[0]?.maxOrder ?? -1) + 1;

    for (const item of syncedItems) {
      // Check if already in portfolio
      const existing = await db.select().from(creatorPortfolioItems)
        .where(and(
          eq(creatorPortfolioItems.creatorId, creatorId),
          eq(creatorPortfolioItems.platformContentId, item.platformContentId),
          eq(creatorPortfolioItems.platform, item.platform)
        ))
        .limit(1);

      if (existing.length > 0) {
        // Already in portfolio, skip
        continue;
      }

      // Add to portfolio with displayOrder and contentTags
      const [portfolioItem] = await db.insert(creatorPortfolioItems).values({
        creatorId,
        title: item.title,
        description: item.description,
        contentType: item.contentType as any,
        platform: item.platform as any,
        contentUrl: item.contentUrl,
        thumbnailUrl: item.thumbnailUrl,
        embedCode: item.embedUrl || undefined,
        views: item.views,
        likes: item.likes,
        comments: item.comments,
        shares: item.shares,
        saves: item.saves,
        duration: item.duration || undefined,
        publishedAt: item.publishedAt,
        contentSource: 'integration',
        platformContentId: item.platformContentId,
        isPublic: true,
        displayOrder: nextDisplayOrder++,
        contentTags: contentTags && contentTags.length > 0 ? contentTags : undefined,
      }).returning();

      // Update synced content to mark as curated
      await db.update(platformSyncedContent)
        .set({
          isCurated: true,
          curatedAt: new Date(),
          portfolioItemId: portfolioItem.id,
          updatedAt: new Date(),
        })
        .where(eq(platformSyncedContent.id, item.id));

      portfolioItemsCreated.push(portfolioItem);
    }

    return res.json({
      message: `${portfolioItemsCreated.length} items added to portfolio`,
      items: portfolioItemsCreated
    });
  } catch (error: any) {
    console.error('Select content error:', error);
    return res.status(500).json({ 
      error: 'Failed to select content',
      message: error.message 
    });
  }
}

/**
 * Deselect/remove content from portfolio
 */
export async function deselectContentFromPortfolio(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;
    const { syncedContentIds } = req.body; // Array of synced content IDs to deselect

    if (!Array.isArray(syncedContentIds) || syncedContentIds.length === 0) {
      return res.status(400).json({ error: 'syncedContentIds array required' });
    }

    // Get synced content items
    const syncedItems = await db.select().from(platformSyncedContent)
      .where(and(
        eq(platformSyncedContent.creatorId, creatorId),
        inArray(platformSyncedContent.id, syncedContentIds)
      ));

    for (const item of syncedItems) {
      // Find and delete from portfolio
      const portfolioItems = await db.select().from(creatorPortfolioItems)
        .where(and(
          eq(creatorPortfolioItems.creatorId, creatorId),
          eq(creatorPortfolioItems.platformContentId, item.platformContentId),
          eq(creatorPortfolioItems.platform, item.platform),
          eq(creatorPortfolioItems.contentSource, 'integration')
        ));

      if (portfolioItems.length > 0) {
        await db.delete(creatorPortfolioItems)
          .where(eq(creatorPortfolioItems.id, portfolioItems[0].id));
      }

      // Update synced content to mark as not curated
      await db.update(platformSyncedContent)
        .set({
          isCurated: false,
          curatedAt: null,
          portfolioItemId: null,
        })
        .where(eq(platformSyncedContent.id, item.id));
    }

    return res.json({
      message: `${syncedItems.length} items removed from portfolio`
    });
  } catch (error: any) {
    console.error('Deselect content error:', error);
    return res.status(500).json({ 
      error: 'Failed to deselect content',
      message: error.message 
    });
  }
}

/**
 * Sync TikTok videos to platform_synced_content
 */
export async function syncTikTokContent(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const creatorProfile = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, req.user.id))
      .limit(1);

    if (creatorProfile.length === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    const creatorId = creatorProfile[0].id;

    // Get TikTok token
    const tokenRecord = await db.select().from(tikTokOAuthTokens)
      .where(eq(tikTokOAuthTokens.creatorId, creatorId))
      .limit(1);

    if (tokenRecord.length === 0) {
      return res.status(404).json({ error: 'TikTok not connected' });
    }

    const token = tokenRecord[0];

    // Fetch TikTok videos
    const videoList = await tikTokApi.getUserVideos(token.accessToken);

    // Sync to platform_synced_content
    for (const video of videoList.videos) {
      // Check if video already exists
      const existing = await db.select().from(platformSyncedContent)
        .where(and(
          eq(platformSyncedContent.creatorId, creatorId),
          eq(platformSyncedContent.platform, 'tiktok'),
          eq(platformSyncedContent.platformContentId, video.id)
        ))
        .limit(1);

      if (existing.length > 0) {
        // Update existing record
        await db.update(platformSyncedContent)
          .set({
            title: video.title || 'Untitled',
            description: video.video_description,
            thumbnailUrl: video.cover_image_url,
            contentUrl: video.share_url,
            embedUrl: video.embed_link,
            views: video.view_count,
            likes: video.like_count,
            comments: video.comment_count,
            shares: video.share_count,
            duration: video.duration,
            platformData: video as any,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(platformSyncedContent.id, existing[0].id));
      } else {
        // Insert new record
        await db.insert(platformSyncedContent).values({
          creatorId,
          platform: 'tiktok',
          platformContentId: video.id,
          title: video.title || 'Untitled',
          description: video.video_description,
          contentType: 'video',
          contentUrl: video.share_url || '',
          embedUrl: video.embed_link,
          thumbnailUrl: video.cover_image_url,
          views: video.view_count,
          likes: video.like_count,
          comments: video.comment_count,
          shares: video.share_count,
          duration: video.duration,
          platformData: video as any,
        });
      }
    }

    return res.json({ 
      message: 'TikTok content synced',
      syncedCount: videoList.videos.length 
    });
  } catch (error: any) {
    console.error('Sync TikTok content error:', error);
    return res.status(500).json({ 
      error: 'Failed to sync TikTok content',
      message: error.message 
    });
  }
}
