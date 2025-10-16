import { getUncachableYouTubeClient } from '../lib/youtube-client';

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  duration: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  embedUrl: string;
}

export interface YouTubeChannel {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

/**
 * Parse ISO 8601 duration (PT1H2M10S) to seconds
 */
function parseDuration(duration: string): number {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Get authenticated user's YouTube channel info
 */
export async function getYouTubeChannel(): Promise<YouTubeChannel | null> {
  try {
    const youtube = await getUncachableYouTubeClient();
    
    const response = await youtube.channels.list({
      part: ['snippet', 'statistics'],
      mine: true,
    });

    const channel = response.data.items?.[0];
    if (!channel) return null;

    return {
      id: channel.id!,
      title: channel.snippet?.title || '',
      description: channel.snippet?.description || '',
      thumbnailUrl: channel.snippet?.thumbnails?.high?.url || channel.snippet?.thumbnails?.default?.url || '',
      subscriberCount: parseInt(channel.statistics?.subscriberCount || '0', 10),
      videoCount: parseInt(channel.statistics?.videoCount || '0', 10),
      viewCount: parseInt(channel.statistics?.viewCount || '0', 10),
    };
  } catch (error: any) {
    console.error('YouTube channel fetch error:', error.message);
    throw new Error(`Failed to fetch YouTube channel: ${error.message}`);
  }
}

/**
 * Get videos from authenticated user's YouTube channel
 */
export async function getYouTubeVideos(maxResults: number = 50): Promise<YouTubeVideo[]> {
  try {
    const youtube = await getUncachableYouTubeClient();
    
    // First, get the channel to find uploads playlist
    const channelResponse = await youtube.channels.list({
      part: ['contentDetails'],
      mine: true,
    });

    const uploadsPlaylistId = channelResponse.data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsPlaylistId) {
      throw new Error('No uploads playlist found');
    }

    // Get videos from uploads playlist
    const playlistResponse = await youtube.playlistItems.list({
      part: ['snippet', 'contentDetails'],
      playlistId: uploadsPlaylistId,
      maxResults,
    });

    const videoIds = playlistResponse.data.items?.map(item => item.contentDetails?.videoId).filter(Boolean) || [];
    
    if (videoIds.length === 0) {
      return [];
    }

    // Get detailed video statistics and content details
    const videosResponse = await youtube.videos.list({
      part: ['snippet', 'statistics', 'contentDetails'],
      id: videoIds as string[],
    });

    const videos: YouTubeVideo[] = videosResponse.data.items?.map(video => ({
      id: video.id!,
      title: video.snippet?.title || '',
      description: video.snippet?.description || '',
      thumbnailUrl: video.snippet?.thumbnails?.high?.url || video.snippet?.thumbnails?.default?.url || '',
      publishedAt: video.snippet?.publishedAt || '',
      duration: video.contentDetails?.duration || 'PT0S',
      viewCount: parseInt(video.statistics?.viewCount || '0', 10),
      likeCount: parseInt(video.statistics?.likeCount || '0', 10),
      commentCount: parseInt(video.statistics?.commentCount || '0', 10),
      embedUrl: `https://www.youtube.com/embed/${video.id}`,
    })) || [];

    return videos;
  } catch (error: any) {
    console.error('YouTube videos fetch error:', error.message);
    throw new Error(`Failed to fetch YouTube videos: ${error.message}`);
  }
}

/**
 * Refresh YouTube connection (for token refresh)
 */
export async function refreshYouTubeConnection(): Promise<void> {
  try {
    // Simply calling getUncachableYouTubeClient will refresh the token if needed
    await getUncachableYouTubeClient();
  } catch (error: any) {
    console.error('YouTube refresh error:', error.message);
    throw new Error(`Failed to refresh YouTube connection: ${error.message}`);
  }
}
