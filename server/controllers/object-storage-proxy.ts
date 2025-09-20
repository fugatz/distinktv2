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
    
    // Try to download metadata first to check if it's a base64-encoded file
    const metadataKey = `${key}.meta`;
    const metadataResult = await storage.downloadAsText(metadataKey);
    
    let buffer: Buffer;
    let contentType = getContentType(key);
    
    if (metadataResult.ok && metadataResult.value) {
      // File was stored as base64-encoded text (workaround for binary upload bug)
      try {
        const metadata = JSON.parse(metadataResult.value);
        contentType = metadata.contentType || contentType;
        
        // Download the base64-encoded content
        const result = await storage.downloadAsText(key);
        
        if (!result.ok || !result.value) {
          console.error(`[Object Storage Proxy] File not found: ${key}`);
          return res.status(404).json({ error: 'File not found' });
        }
        
        // Decode from base64
        buffer = Buffer.from(result.value, 'base64');
        console.log(`[Object Storage Proxy] Decoded base64 file: ${key} (${buffer.length} bytes)`);
      } catch (e) {
        console.error(`[Object Storage Proxy] Error parsing metadata: ${e}`);
        // Fall back to legacy method
        const downloadResult = await storage.downloadAsBytes(key);
        if (!downloadResult.ok) {
          return res.status(404).json({ error: 'File not found' });
        }
        buffer = Buffer.from(downloadResult.value as Uint8Array);
      }
    } else {
      // Try legacy method for old files (might only be 1 byte due to bug)
      const downloadResult = await storage.downloadAsBytes(key);
      
      if (!downloadResult.ok) {
        console.error(`[Object Storage Proxy] File not found: ${key}`);
        return res.status(404).json({ error: 'File not found' });
      }
      
      // Convert the Uint8Array to a Buffer
      buffer = Buffer.from(downloadResult.value as Uint8Array);
      
      // Warn if file is suspiciously small (likely corrupted)
      if (buffer.length === 1) {
        console.warn(`[Object Storage Proxy] WARNING: File ${key} is only 1 byte - likely corrupted from upload bug`);
      }
    }
    
    // Set appropriate headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // Cache for 1 year
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow cross-origin requests
    
    // Send the file data
    res.send(buffer);
    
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