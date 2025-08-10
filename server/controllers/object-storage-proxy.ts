import { Request, Response } from 'express';
import { Client } from '@replit/object-storage';

const storage = new Client();

/**
 * Proxy endpoint to serve files from Object Storage
 * Since Object Storage doesn't provide public URLs, we need to proxy the files through our API
 */
export async function serveObjectStorageFile(req: Request, res: Response) {
  try {
    // Get the file key from the URL path
    // Format: /api/storage/files/{key}
    const key = req.params[0]; // Catch-all parameter
    
    if (!key) {
      return res.status(400).json({ error: 'File key is required' });
    }
    
    console.log(`[Object Storage Proxy] Serving file: ${key}`);
    
    // Download the file from Object Storage
    const downloadResult = await storage.downloadAsBytes(key);
    
    if (!downloadResult.ok) {
      console.error(`[Object Storage Proxy] File not found: ${key}`);
      return res.status(404).json({ error: 'File not found' });
    }
    
    // Determine content type based on file extension
    const contentType = getContentType(key);
    
    // Set appropriate headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // Cache for 1 year
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow cross-origin requests
    
    // Send the file data
    res.send(Buffer.from(downloadResult.value));
    
    console.log(`[Object Storage Proxy] Successfully served: ${key}`);
  } catch (error) {
    console.error('[Object Storage Proxy] Error serving file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Helper function to determine content type based on file extension
 */
function getContentType(filename: string): string {
  const ext = filename.toLowerCase().split('.').pop();
  
  const mimeTypes: Record<string, string> = {
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'svg': 'image/svg+xml',
    'pdf': 'application/pdf',
    'txt': 'text/plain',
    'json': 'application/json',
    'mp4': 'video/mp4',
    'webm': 'video/webm',
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav',
  };
  
  return mimeTypes[ext || ''] || 'application/octet-stream';
}