import { Request, Response } from 'express';
import { getVimeoThumbnail, extractVimeoId } from '../services/vimeo-service';

/**
 * Gets thumbnail URL for a Vimeo video via API
 */
export async function getVideoThumbnail(req: Request, res: Response) {
  const { url } = req.query;
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ 
      success: false, 
      message: 'Missing or invalid video URL'
    });
  }
  
  console.log('Vimeo thumbnail request for URL:', url);
  
  try {
    const vimeoId = extractVimeoId(url);
    
    if (!vimeoId) {
      console.log('Invalid Vimeo URL format:', url);
      return res.status(400).json({ 
        success: false, 
        message: 'Not a valid Vimeo URL'
      });
    }
    
    console.log('Valid Vimeo ID extracted:', vimeoId);
    
    // For reel thumbnails, we want the play button version
    // For portfolio items, we don't want the play button
    const withPlayButton = req.query.type !== 'portfolio';
    const thumbnailUrl = await getVimeoThumbnail(url, withPlayButton);
    
    if (!thumbnailUrl) {
      console.log('No thumbnail found for Vimeo ID:', vimeoId);
      return res.status(404).json({ 
        success: false, 
        message: 'Thumbnail not found'
      });
    }
    
    console.log('Successfully fetched thumbnail for Vimeo ID:', vimeoId);
    
    return res.json({ 
      success: true, 
      thumbnailUrl,
      vimeoId
    });
  } catch (error) {
    console.error('Error fetching video thumbnail:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'An error occurred while fetching the thumbnail',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}