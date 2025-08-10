#!/usr/bin/env node
/**
 * Test Object Storage upload functionality
 */
import fs from 'fs';
import path from 'path';
import { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } from './server/services/object-storage.js';

async function testObjectStorageUpload() {
  console.log('🧪 Testing Object Storage Upload...');
  console.log(`📍 Object Storage Configured: ${isObjectStorageConfigured()}`);
  console.log(`🚀 Production Environment: ${isProductionEnvironment()}`);
  
  if (!isObjectStorageConfigured()) {
    console.log('❌ Object Storage not configured');
    return;
  }

  try {
    // Create a test image buffer
    const testImageData = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    
    // Generate a unique filename
    const filename = `test-upload-${Date.now()}.png`;
    
    console.log('📤 Uploading test file...');
    const url = await uploadFileToStorage(filename, testImageData, 'image/png');
    
    console.log(`✅ Upload successful: ${url}`);
    
    // Test if the file is immediately accessible
    const fetch = (await import('node-fetch')).default;
    console.log('🔍 Testing URL accessibility...');
    
    const response = await fetch(url);
    console.log(`📊 Response status: ${response.status}`);
    
    if (response.status === 200) {
      console.log('✅ File accessible immediately!');
    } else if (response.status === 404) {
      console.log('⏳ File not yet accessible (CDN provisioning needed)');
      console.log('💡 This is normal for new Object Storage buckets');
    } else {
      console.log(`⚠️  Unexpected status: ${response.status}`);
    }
    
    return url;
  } catch (error) {
    console.error('❌ Upload failed:', error);
  }
}

testObjectStorageUpload().catch(console.error);