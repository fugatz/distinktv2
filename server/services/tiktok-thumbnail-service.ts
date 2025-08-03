import fetch from 'node-fetch';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

/**
 * TikTok Thumbnail Service
 * Handles fetching and caching TikTok thumbnails to bypass CDN restrictions
 */

interface TikTokThumbnailCache {
  url: string;
  localPath: string;
  cachedAt: Date;
  expiresAt: Date;
}

const THUMBNAIL_CACHE_DIR = 'uploads/thumbnails/tiktok';
const CACHE_DURATION_HOURS = 24; // Cache for 24 hours

/**
 * Ensures the thumbnail cache directory exists
 */
async function ensureCacheDirectory(): Promise<void> {
  try {
    await fs.mkdir(THUMBNAIL_CACHE_DIR, { recursive: true });
  } catch (error) {
    console.error('Error creating thumbnail cache directory:', error);
  }
}

/**
 * Generates a cache filename from a TikTok URL
 */
function generateCacheFilename(url: string): string {
  const hash = crypto.createHash('md5').update(url).digest('hex');
  const ext = url.includes('.webp') ? '.webp' : '.jpg';
  return `${hash}${ext}`;
}

/**
 * Checks if a cached thumbnail exists and is still valid
 */
async function getCachedThumbnail(url: string): Promise<string | null> {
  const filename = generateCacheFilename(url);
  const filePath = path.join(THUMBNAIL_CACHE_DIR, filename);
  
  try {
    const stats = await fs.stat(filePath);
    const cacheAge = Date.now() - stats.mtime.getTime();
    const maxAge = CACHE_DURATION_HOURS * 60 * 60 * 1000;
    
    if (cacheAge < maxAge) {
      console.log(`✅ Using cached TikTok thumbnail: ${filename}`);
      return `/uploads/thumbnails/tiktok/${filename}`;
    } else {
      console.log(`🕰️ Cached thumbnail expired: ${filename}`);
      // Delete expired cache
      await fs.unlink(filePath);
    }
  } catch (error) {
    // File doesn't exist or other error
  }
  
  return null;
}

/**
 * Fetches and caches a TikTok thumbnail
 */
export async function fetchAndCacheTikTokThumbnail(url: string): Promise<string | null> {
  if (!url || !url.includes('tiktokcdn')) {
    return null;
  }
  
  await ensureCacheDirectory();
  
  // Check cache first
  const cachedPath = await getCachedThumbnail(url);
  if (cachedPath) {
    return cachedPath;
  }
  
  try {
    console.log(`🎬 Fetching TikTok thumbnail: ${url}`);
    
    // Fetch with proper headers to mimic a real browser request
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Referer': 'https://www.tiktok.com/',
        'Origin': 'https://www.tiktok.com',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      },
      timeout: 10000 // 10 second timeout
    });
    
    if (!response.ok) {
      console.log(`❌ Failed to fetch TikTok thumbnail: ${response.status} ${response.statusText}`);
      return null;
    }
    
    const buffer = await response.buffer();
    const filename = generateCacheFilename(url);
    const filePath = path.join(THUMBNAIL_CACHE_DIR, filename);
    
    await fs.writeFile(filePath, buffer);
    
    console.log(`✅ Cached TikTok thumbnail: ${filename} (${buffer.length} bytes)`);
    return `/uploads/thumbnails/tiktok/${filename}`;
    
  } catch (error) {
    console.error('Error fetching TikTok thumbnail:', error);
    return null;
  }
}

/**
 * Proxy endpoint for TikTok thumbnails
 */
export async function proxyTikTokThumbnail(originalUrl: string): Promise<Buffer | null> {
  try {
    console.log(`🔗 Proxying TikTok thumbnail: ${originalUrl}`);
    
    const response = await fetch(originalUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://www.tiktok.com/',
        'Origin': 'https://www.tiktok.com'
      },
      timeout: 5000
    });
    
    if (response.ok) {
      return await response.buffer();
    }
    
    console.log(`❌ Proxy failed: ${response.status} ${response.statusText}`);
    return null;
    
  } catch (error) {
    console.error('Error proxying TikTok thumbnail:', error);
    return null;
  }
}

/**
 * Cleans up expired cache files
 */
export async function cleanupExpiredThumbnails(): Promise<void> {
  try {
    await ensureCacheDirectory();
    const files = await fs.readdir(THUMBNAIL_CACHE_DIR);
    const maxAge = CACHE_DURATION_HOURS * 60 * 60 * 1000;
    
    for (const file of files) {
      const filePath = path.join(THUMBNAIL_CACHE_DIR, file);
      const stats = await fs.stat(filePath);
      const age = Date.now() - stats.mtime.getTime();
      
      if (age > maxAge) {
        await fs.unlink(filePath);
        console.log(`🗑️ Cleaned up expired thumbnail: ${file}`);
      }
    }
  } catch (error) {
    console.error('Error cleaning up thumbnails:', error);
  }
}