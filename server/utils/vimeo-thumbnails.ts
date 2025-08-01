import fetch from 'node-fetch';

/**
 * Extract Vimeo video ID from URL
 */
function extractVimeoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

/**
 * Fetch thumbnail URL from Vimeo oEmbed API
 */
export async function fetchVimeoThumbnail(videoUrl: string): Promise<string | null> {
  try {
    const vimeoId = extractVimeoId(videoUrl);
    if (!vimeoId) return null;

    const oembedUrl = `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${vimeoId}&maxwidth=1280&maxheight=720`;
    console.log(`🎬 Fetching thumbnail for Vimeo ID: ${vimeoId}`);
    
    const response = await fetch(oembedUrl);
    
    if (!response.ok) {
      console.warn(`⚠️  Failed to fetch oEmbed for Vimeo ID ${vimeoId}: ${response.status}`);
      return null;
    }

    const data = await response.json() as any;
    const thumbnailUrl = data.thumbnail_url;
    
    if (thumbnailUrl) {
      console.log(`✅ Found thumbnail for Vimeo ID ${vimeoId}: ${thumbnailUrl}`);
      return thumbnailUrl;
    }
    
    return null;
  } catch (error) {
    console.error(`❌ Error fetching Vimeo thumbnail for ${videoUrl}:`, error);
    return null;
  }
}

/**
 * Check if a URL is a Vimeo video URL
 */
export function isVimeoUrl(url: string): boolean {
  return /vimeo\.com\/(?:video\/)?(\d+)/.test(url);
}