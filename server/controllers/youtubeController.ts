import { Request, Response } from 'express';
import { db } from '../db.js';
import { creatorProfiles, platformSyncedContent } from '../../shared/schema.js';
import { getYouTubeChannel, getYouTubeVideos, refreshYouTubeConnection } from '../services/youtube-api.js';
import { eq, and } from 'drizzle-orm';

/**
 * Get YouTube channel info for authenticated creator
 */
export async function getYouTubeProfile(req: Request, res: Response) {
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

    const channel = await getYouTubeChannel();
    
    if (!channel) {
      return res.status(404).json({ error: 'YouTube channel not found' });
    }

    return res.json(channel);
  } catch (error: any) {
    console.error('YouTube profile fetch error:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch YouTube profile',
      message: error.message 
    });
  }
}

/**
 * Get YouTube videos for authenticated creator and sync to platform_synced_content
 */
export async function getYouTubeVideos_Controller(req: Request, res: Response) {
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
    const maxResults = parseInt(req.query.maxResults as string) || 50;

    // Fetch videos from YouTube API
    const videos = await getYouTubeVideos(maxResults);

    // Sync to platform_synced_content table
    for (const video of videos) {
      // Parse duration from ISO 8601 to seconds
      const durationMatch = video.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
      const hours = parseInt(durationMatch?.[1] || '0', 10);
      const minutes = parseInt(durationMatch?.[2] || '0', 10);
      const seconds = parseInt(durationMatch?.[3] || '0', 10);
      const durationInSeconds = hours * 3600 + minutes * 60 + seconds;

      // Check if video already exists
      const existing = await db.select().from(platformSyncedContent)
        .where(and(
          eq(platformSyncedContent.creatorId, creatorId),
          eq(platformSyncedContent.platform, 'youtube'),
          eq(platformSyncedContent.platformContentId, video.id)
        ))
        .limit(1);

      if (existing.length > 0) {
        // Update existing record
        await db.update(platformSyncedContent)
          .set({
            title: video.title,
            description: video.description,
            thumbnailUrl: video.thumbnailUrl,
            contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
            embedUrl: video.embedUrl,
            views: video.viewCount,
            likes: video.likeCount,
            comments: video.commentCount,
            duration: durationInSeconds,
            publishedAt: new Date(video.publishedAt),
            platformData: video as any,
            lastSyncedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(platformSyncedContent.id, existing[0].id));
      } else {
        // Insert new record
        await db.insert(platformSyncedContent).values({
          creatorId,
          platform: 'youtube',
          platformContentId: video.id,
          title: video.title,
          description: video.description,
          contentType: 'video',
          contentUrl: `https://www.youtube.com/watch?v=${video.id}`,
          embedUrl: video.embedUrl,
          thumbnailUrl: video.thumbnailUrl,
          views: video.viewCount,
          likes: video.likeCount,
          comments: video.commentCount,
          duration: durationInSeconds,
          publishedAt: new Date(video.publishedAt),
          platformData: video as any,
        });
      }
    }

    return res.json({ videos, syncedCount: videos.length });
  } catch (error: any) {
    console.error('YouTube videos fetch error:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch YouTube videos',
      message: error.message 
    });
  }
}

/**
 * Refresh YouTube connection
 */
export async function refreshYouTube(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    await refreshYouTubeConnection();

    return res.json({ message: 'YouTube connection refreshed' });
  } catch (error: any) {
    console.error('YouTube refresh error:', error);
    return res.status(500).json({ 
      error: 'Failed to refresh YouTube connection',
      message: error.message 
    });
  }
}

/**
 * Disconnect YouTube (clear synced content)
 */
export async function disconnectYouTube(req: Request, res: Response) {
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

    // Delete all YouTube synced content for this creator
    await db.delete(platformSyncedContent)
      .where(and(
        eq(platformSyncedContent.creatorId, creatorId),
        eq(platformSyncedContent.platform, 'youtube')
      ));

    return res.json({ message: 'YouTube disconnected successfully' });
  } catch (error: any) {
    console.error('YouTube disconnect error:', error);
    return res.status(500).json({ 
      error: 'Failed to disconnect YouTube',
      message: error.message 
    });
  }
}
