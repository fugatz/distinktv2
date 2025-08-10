import { Client } from '@replit/object-storage';
import fs from 'fs';
import path from 'path';

async function testNewUpload() {
  try {
    const storage = new Client();
    
    // Create a test image file
    const testImageData = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG header
      0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 pixel
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, // 32-bit RGBA
      0x89, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x44, 0x41, // IDAT chunk
      0x54, 0x78, 0x9C, 0x62, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x00, 0x00, // IEND chunk
      0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60,
      0x82
    ]);
    
    const testKey = `test-director-${Date.now()}.png`;
    
    console.log('📤 Uploading test image with key:', testKey);
    
    // Upload to Object Storage
    const uploadResult = await storage.uploadFromBytes(testKey, testImageData);
    
    if (uploadResult.ok) {
      console.log('✅ Upload successful!');
      
      // Get the base URL
      const baseUrl = process.env.REPLIT_DOMAINS 
        ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
        : `http://localhost:${process.env.PORT || 5000}`;
      
      const proxyUrl = `${baseUrl}/api/storage/files/${testKey}`;
      console.log('🔗 Proxy URL:', proxyUrl);
      
      // Test the proxy URL
      console.log('\n📥 Testing proxy endpoint...');
      const response = await fetch(proxyUrl);
      console.log('Response status:', response.status);
      console.log('Content-Type:', response.headers.get('content-type'));
      
      if (response.ok) {
        console.log('✅ Proxy endpoint working! Image is accessible.');
      } else {
        console.log('❌ Proxy endpoint returned:', response.status);
      }
    } else {
      console.log('❌ Upload failed:', uploadResult.error);
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

testNewUpload();