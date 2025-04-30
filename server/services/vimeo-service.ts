import fetch from 'node-fetch';

interface VimeoOEmbedResponse {
  type: string;
  version: string;
  provider_name: string;
  provider_url: string;
  title: string;
  author_name: string;
  author_url: string;
  html: string;
  width: number;
  height: number;
  duration: number;
  description: string;
  thumbnail_url: string;
  thumbnail_width: number;
  thumbnail_height: number;
  thumbnail_url_with_play_button: string;
  upload_date: string;
  video_id: number;
  uri: string;
}

/**
 * Extracts the Vimeo ID from a Vimeo URL
 * @param url Vimeo URL (e.g., https://vimeo.com/12345678)
 * @returns Vimeo ID or null if not a valid Vimeo URL
 */
export function extractVimeoId(url: string): string | null {
  if (!url) return null;
  
  // Match patterns like:
  // https://vimeo.com/12345678
  // https://player.vimeo.com/video/12345678
  // https://vimeo.com/channels/staffpicks/12345678
  // https://vimeo.com/groups/name/videos/12345678
  const regex = /(?:vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)(?:$|\/|\?))|(?:player\.vimeo\.com\/video\/(\d+)(?:$|\/))/;
  const match = url.match(regex);
  
  if (match) {
    return match[1] || match[2];
  }
  
  return null;
}

/**
 * Fetches video information from Vimeo using their oEmbed API
 * @param url Vimeo URL
 * @returns Promise with video information or null if unsuccessful
 */
export async function getVimeoVideoInfo(url: string): Promise<VimeoOEmbedResponse | null> {
  const vimeoId = extractVimeoId(url);
  if (!vimeoId) {
    console.error('Failed to extract Vimeo ID from URL:', url);
    return null;
  }
  
  try {
    // Use a more reliable oEmbed URL with maxwidth and maxheight parameters
    const oembedUrl = `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${vimeoId}&maxwidth=1280&maxheight=720`;
    console.log('Requesting Vimeo oEmbed data from:', oembedUrl);
    
    const response = await fetch(oembedUrl);
    
    if (!response.ok) {
      console.error(`Error fetching Vimeo oEmbed data: ${response.statusText}`, 
        `Status code: ${response.status}`);
      return null;
    }
    
    const data = await response.json() as VimeoOEmbedResponse;
    console.log('Successfully received Vimeo data for video ID:', vimeoId);
    return data;
  } catch (error) {
    console.error('Error fetching Vimeo video info:', error);
    return null;
  }
}

/**
 * Gets the thumbnail URL for a Vimeo video
 * @param url Vimeo URL
 * @returns Promise with thumbnail URL or null if unsuccessful
 */
export async function getVimeoThumbnail(url: string): Promise<string | null> {
  const videoInfo = await getVimeoVideoInfo(url);
  return videoInfo?.thumbnail_url || null;
}