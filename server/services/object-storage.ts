import { Client } from '@replit/object-storage';

let client: Client | null = null;

/**
 * Initialize Object Storage client
 */
function getClient(): Client {
  if (!client) {
    client = new Client();
  }
  return client;
}

/**
 * Upload a file buffer to Object Storage
 * @param filename - The filename to store (e.g., "directors-60-123456789.jpg")
 * @param buffer - File buffer to upload
 * @param contentType - MIME type of the file (for logging only)
 * @returns Promise with the public URL of the uploaded file
 */
export async function uploadFileToStorage(
  filename: string, 
  buffer: Buffer, 
  contentType: string
): Promise<string> {
  const client = getClient();
  
  try {
    console.log(`📤 [OBJECT STORAGE] Uploading ${filename} - Size: ${buffer.length} bytes`);
    
    // WORKAROUND: Due to a bug in Replit Object Storage where uploadFromBytes only stores 1 byte,
    // we store binary files as base64-encoded text and decode them when serving
    const base64Data = buffer.toString('base64');
    const metadataKey = `${filename}.meta`;
    
    // Store the base64-encoded image as text
    const uploadResult = await client.uploadFromText(filename, base64Data);
    
    if (!uploadResult.ok) {
      throw new Error(`Upload failed: ${uploadResult.error || 'Unknown error'}`);
    }
    
    // Store metadata about the file
    const metadata = JSON.stringify({
      contentType,
      originalSize: buffer.length,
      encoding: 'base64',
      uploadedAt: new Date().toISOString()
    });
    await client.uploadFromText(metadataKey, metadata);
    
    // Verify the upload by downloading it back
    const verifyResult = await client.downloadAsText(filename);
    if (verifyResult.ok && verifyResult.value) {
      const decodedSize = Buffer.from(verifyResult.value, 'base64').length;
      console.log(`✅ [OBJECT STORAGE] Upload verified - Original size: ${buffer.length}, Decoded size: ${decodedSize}`);
      if (decodedSize !== buffer.length) {
        console.error(`⚠️ [OBJECT STORAGE] WARNING: Size mismatch after encoding/decoding!`);
      }
    }
    
    // Generate URL using our proxy endpoint since Object Storage doesn't provide public URLs
    // We need to determine the base URL based on environment
    let baseUrl = '';
    
    // Use environment variables or detect deployment
    if (process.env.REPLIT_DOMAINS) {
      // In production/deployment, use the first domain
      const domains = process.env.REPLIT_DOMAINS.split(',');
      baseUrl = `https://${domains[0]}`;
    } else {
      // In development, use localhost
      baseUrl = `http://localhost:${process.env.PORT || 5000}`;
    }
    
    // Generate the proxy URL that will serve the file from Object Storage
    const publicUrl = `${baseUrl}/api/storage/files/${filename}`;
    
    console.log(`✅ [OBJECT STORAGE] File uploaded: ${filename}`);
    console.log(`✅ [OBJECT STORAGE] Proxy URL: ${publicUrl}`);
    console.log(`✅ [OBJECT STORAGE] Content type: ${contentType}`);
    
    return publicUrl;
  } catch (error) {
    console.error('❌ [OBJECT STORAGE] Upload failed:', error);
    throw new Error(`Failed to upload file to Object Storage: ${error}`);
  }
}

/**
 * Delete a file from Object Storage
 * @param filename - The filename to delete
 */
export async function deleteFileFromStorage(filename: string): Promise<void> {
  const client = getClient();
  
  try {
    await client.delete(filename);
    console.log(`✅ [OBJECT STORAGE] File deleted: ${filename}`);
  } catch (error) {
    console.error('❌ [OBJECT STORAGE] Delete failed:', error);
    throw new Error(`Failed to delete file from Object Storage: ${error}`);
  }
}

/**
 * Check if Object Storage is configured
 */
export function isObjectStorageConfigured(): boolean {
  return !!process.env.REPLIT_BUCKET_ID;
}

/**
 * Check if running in production environment (Replit deployment)
 */
export function isProductionEnvironment(): boolean {
  // Check for explicit production flag
  if (process.env.NODE_ENV === 'production') {
    console.log('🚀 [PROD DETECT] Production via NODE_ENV');
    return true;
  }
  
  // Check for Replit deployment indicators
  if (process.env.REPL_DEPLOYMENT === 'true' || process.env.REPLIT_DEPLOYMENT) {
    console.log('🚀 [PROD DETECT] Production via REPL_DEPLOYMENT');
    return true;
  }
  
  // Check if running on Replit domains (indicates deployment)
  if (process.env.REPLIT_DOMAINS && process.env.REPLIT_DOMAINS.includes('.replit.dev')) {
    console.log('🚀 [PROD DETECT] Production via REPLIT_DOMAINS');
    return true;
  }
  
  // For Replit environment with Object Storage, assume production use
  if (isObjectStorageConfigured() && process.env.REPLIT_DOMAINS) {
    console.log('🚀 [PROD DETECT] Production via Object Storage + Replit environment');
    return true;
  }
  
  console.log('📍 [PROD DETECT] Development mode detected');
  return false;
}

/**
 * List all files in Object Storage
 * @returns Promise with array of file information
 */
export async function listFilesInStorage(): Promise<Array<{ key: string; size: number; lastModified: Date }>> {
  const client = getClient();
  
  try {
    console.log('📋 [OBJECT STORAGE] Listing all files...');
    const result = await client.list();
    
    if (!result.ok) {
      throw new Error(`List failed: ${result.error || 'Unknown error'}`);
    }
    
    const files = result.value || [];
    console.log(`📊 [OBJECT STORAGE] Found ${files.length} files`);
    
    return files.map(file => ({
      key: (file as any).key || (file as any).name || '',
      size: (file as any).size || 0,
      lastModified: (file as any).lastModified ? new Date((file as any).lastModified) : new Date()
    }));
  } catch (error) {
    console.error('❌ [OBJECT STORAGE] Error listing files:', error);
    throw error;
  }
}

/**
 * Extract filename from a full Object Storage URL
 * Handles both old format (https://bucket.replit.app/filename) and new proxy format (/api/storage/files/filename)
 */
export function extractFilenameFromUrl(url: string): string {
  // Handle proxy URLs
  if (url.includes('/api/storage/files/')) {
    return url.split('/api/storage/files/').pop() || '';
  }
  // Handle old bucket URLs
  return url.split('/').pop() || '';
}

export const objectStorage = {
  uploadFile: uploadFileToStorage,
  deleteFile: deleteFileFromStorage,
  listFiles: listFilesInStorage,
  extractFilename: extractFilenameFromUrl
};