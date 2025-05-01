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
 * Fetches video information from Vimeo using their API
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
    // First try the oEmbed endpoint (may require API key)
    const oembedUrl = `https://vimeo.com/api/oembed.json?url=https://vimeo.com/${vimeoId}&maxwidth=1280&maxheight=720`;
    console.log('Requesting Vimeo oEmbed data from:', oembedUrl);
    
    const response = await fetch(oembedUrl);
    
    if (response.ok) {
      const data = await response.json() as VimeoOEmbedResponse;
      console.log('Successfully received Vimeo data for video ID:', vimeoId);
      return data;
    }
    
    console.log(`oEmbed endpoint failed: ${response.statusText}. Trying alternative API...`);
    
    // If oEmbed fails, try the older public API
    const apiUrl = `https://vimeo.com/api/v2/video/${vimeoId}.json`;
    console.log('Requesting Vimeo data from legacy API:', apiUrl);
    
    const apiResponse = await fetch(apiUrl);
    
    if (!apiResponse.ok) {
      console.error(`Error fetching Vimeo data: ${apiResponse.statusText}`, 
        `Status code: ${apiResponse.status}`);
      return null;
    }
    
    const apiData = await apiResponse.json();
    
    if (Array.isArray(apiData) && apiData.length > 0) {
      // Convert legacy API response to oEmbed format
      const video = apiData[0];
      const oembedData: VimeoOEmbedResponse = {
        type: 'video',
        version: '1.0',
        provider_name: 'Vimeo',
        provider_url: 'https://vimeo.com',
        title: video.title,
        author_name: video.user_name,
        author_url: video.user_url,
        html: '',
        width: video.width,
        height: video.height,
        duration: video.duration,
        description: video.description,
        thumbnail_url: video.thumbnail_large || video.thumbnail_medium || video.thumbnail_small,
        thumbnail_width: 640,
        thumbnail_height: 360,
        thumbnail_url_with_play_button: video.thumbnail_large || video.thumbnail_medium || video.thumbnail_small,
        upload_date: video.upload_date,
        video_id: parseInt(vimeoId, 10),
        uri: `/videos/${vimeoId}`,
      };
      
      console.log('Successfully received Vimeo data from legacy API for video ID:', vimeoId);
      return oembedData;
    }
    
    console.error('No video data found in API response');
    return null;
  } catch (error) {
    console.error('Error fetching Vimeo video info:', error);
    return null;
  }
}

/**
 * Gets the thumbnail URL for a Vimeo video
 * @param url Vimeo URL
 * @param withPlayButton Whether to get the thumbnail with a play button overlay (preferred for reels)
 * @returns Promise with thumbnail URL or null if unsuccessful
 */
export async function getVimeoThumbnail(url: string, withPlayButton = true): Promise<string | null> {
  const videoInfo = await getVimeoVideoInfo(url);
  
  if (!videoInfo) {
    // If we can't get the video info, try a fallback method to construct a thumbnail URL
    const vimeoId = extractVimeoId(url);
    if (vimeoId) {
      try {
        // Attempt to fetch the image information via legacy API first
        console.log('Attempting to fetch video info from legacy Vimeo API');
        const legacyApiUrl = `https://vimeo.com/api/v2/video/${vimeoId}.json`;
        const response = await fetch(legacyApiUrl);
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            console.log('Successfully fetched legacy Vimeo data');
            const thumbnailUrl = data[0].thumbnail_large || data[0].thumbnail_medium || data[0].thumbnail_small;
            if (thumbnailUrl) {
              return thumbnailUrl;
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch from legacy Vimeo API:', error);
      }
      
      // Construct a thumbnail URL based on standard patterns
      console.log('Using constructed thumbnail URL as last resort');
      // Note: This is not the correct format for Vimeo thumbnails but keeping as last resort
      return `https://vumbnail.com/${vimeoId}.jpg`;
    }
    return null;
  }
  
  // For reels, we prefer the thumbnail with a play button
  if (withPlayButton && videoInfo.thumbnail_url_with_play_button) {
    console.log('Using thumbnail with play button');
    return videoInfo.thumbnail_url_with_play_button;
  }
  
  if (videoInfo.thumbnail_url) {
    return videoInfo.thumbnail_url;
  }
  
  // If no thumbnail URL in the response, try to construct one
  if (videoInfo.video_id) {
    console.log('Constructing thumbnail URL for video ID:', videoInfo.video_id);
    // Use vumbnail service which is more reliable for getting Vimeo thumbnails
    return `https://vumbnail.com/${videoInfo.video_id}.jpg`;
  }
  
  return null;
}