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
  
  try {
    const vimeoId = extractVimeoId(url);
    
    if (!vimeoId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Not a valid Vimeo URL'
      });
    }
    
    const thumbnailUrl = await getVimeoThumbnail(url);
    
    if (!thumbnailUrl) {
      return res.status(404).json({ 
        success: false, 
        message: 'Thumbnail not found'
      });
    }
    
    return res.json({ 
      success: true, 
      thumbnailUrl,
      vimeoId
    });
  } catch (error) {
    console.error('Error fetching video thumbnail:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'An error occurred while fetching the thumbnail'
    });
  }
}