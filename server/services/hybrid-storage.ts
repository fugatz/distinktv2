import fs from 'fs';
import path from 'path';
import { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } from './object-storage.js';

/**
 * Hybrid storage service that uses filesystem in development and Object Storage in production
 * Provides fallback when Object Storage URLs aren't accessible yet
 */

/**
 * Save file using the appropriate storage method based on environment
 * @param buffer - File buffer to save
 * @param filename - Original filename with extension
 * @param subfolder - Subfolder within uploads (e.g., 'photos', 'documents')
 * @returns Promise with the public URL
 */
export async function saveFileHybrid(
  buffer: Buffer,
  filename: string,
  subfolder: string,
  contentType: string
): Promise<string> {
  const isProduction = isProductionEnvironment();
  const objectStorageReady = isObjectStorageConfigured();

  console.log(`📁 [HYBRID STORAGE] Environment: ${isProduction ? 'Production' : 'Development'}`);
  console.log(`📁 [HYBRID STORAGE] Object Storage: ${objectStorageReady ? 'Available' : 'Not configured'}`);

  // In production with Object Storage, use cloud storage
  if (isProduction && objectStorageReady) {
    try {
      const objectStorageUrl = await uploadFileToStorage(filename, buffer, contentType);
      console.log(`☁️ [HYBRID STORAGE] Using Object Storage: ${objectStorageUrl}`);
      
      // Also save locally as immediate fallback
      const localUrl = await saveFileToFilesystem(buffer, filename, subfolder);
      console.log(`💾 [HYBRID STORAGE] Fallback saved locally: ${localUrl}`);
      
      return objectStorageUrl;
    } catch (error) {
      console.error('❌ [HYBRID STORAGE] Object Storage failed, falling back to filesystem:', error);
      return await saveFileToFilesystem(buffer, filename, subfolder);
    }
  }

  // In development or when Object Storage isn't available, use filesystem
  console.log(`💾 [HYBRID STORAGE] Using filesystem storage`);
  return await saveFileToFilesystem(buffer, filename, subfolder);
}

/**
 * Save file to filesystem
 */
async function saveFileToFilesystem(
  buffer: Buffer,
  filename: string,
  subfolder: string
): Promise<string> {
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads', subfolder);
  
  // Ensure directory exists
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const filePath = path.join(uploadsDir, filename);
  
  // Save file
  fs.writeFileSync(filePath, buffer);
  
  const publicUrl = `/uploads/${subfolder}/${filename}`;
  console.log(`💾 [FILESYSTEM] File saved: ${publicUrl}`);
  
  return publicUrl;
}

/**
 * Check if a URL is accessible (for fallback logic)
 */
export async function isUrlAccessible(url: string): Promise<boolean> {
  try {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    return false;
  }
}