import { Client } from '@replit/object-storage';

let client: Client | null = null;

/**
 * Initialize Object Storage client
 * Bucket will be created automatically when first used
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
 * @param contentType - MIME type of the file
 * @returns Promise with the public URL of the uploaded file
 */
export async function uploadFileToStorage(
  filename: string, 
  buffer: Buffer, 
  contentType: string
): Promise<string> {
  const client = getClient();
  
  try {
    // Upload the file to Object Storage
    await client.uploadFromBytes(filename, buffer);
    
    // Generate the public URL for the uploaded file
    // Object Storage files are accessible via: https://<bucket-id>.replit.app/<filename>
    const publicUrl = `https://${process.env.REPLIT_BUCKET_ID || 'default'}.replit.app/${filename}`;
    
    console.log(`✅ [OBJECT STORAGE] File uploaded successfully: ${publicUrl}`);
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
    console.log(`✅ [OBJECT STORAGE] File deleted successfully: ${filename}`);
  } catch (error) {
    console.error('❌ [OBJECT STORAGE] Delete failed:', error);
    throw new Error(`Failed to delete file from Object Storage: ${error}`);
  }
}

/**
 * Check if Object Storage is properly configured
 */
export function isObjectStorageConfigured(): boolean {
  return !!process.env.REPLIT_BUCKET_ID;
}

/**
 * Check if running in a production environment (Replit deployment)
 * @returns true if in production mode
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
  
  // Check if running on a .replit.app domain (deployment URL pattern)
  const hostname = process.env.REPLIT_URL || process.env.HOST || '';
  if (hostname.includes('.replit.app')) {
    console.log('🚀 [PROD DETECT] Production via .replit.app domain');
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
 * Extract filename from a full Object Storage URL
 * @param url - Full Object Storage URL
 * @returns filename only
 */
export function extractFilenameFromUrl(url: string): string {
  return url.split('/').pop() || '';
}