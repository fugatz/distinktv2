#!/usr/bin/env tsx
// Debug Object Storage upload
import { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } from './server/services/object-storage.js';

async function debugObjectStorage() {
  console.log('🔍 Debugging Object Storage configuration...');
  
  console.log('Environment:');
  console.log(`  REPLIT_BUCKET_ID: ${process.env.REPLIT_BUCKET_ID ? 'configured' : 'not set'}`);
  console.log(`  NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
  console.log(`  REPLIT_DOMAINS: ${process.env.REPLIT_DOMAINS || 'not set'}`);
  
  console.log('\nConfiguration checks:');
  console.log(`  Object Storage configured: ${isObjectStorageConfigured()}`);
  console.log(`  Production environment: ${isProductionEnvironment()}`);
  
  if (!isObjectStorageConfigured()) {
    console.log('❌ Object Storage not configured');
    return;
  }
  
  // Test upload
  console.log('\n🧪 Testing Object Storage upload...');
  try {
    const testData = Buffer.from('Test image data');
    const testFileName = `test-debug-${Date.now()}.txt`;
    
    console.log(`Uploading test file: ${testFileName}`);
    const url = await uploadFileToStorage(testFileName, testData, 'text/plain');
    
    console.log(`✅ Upload successful!`);
    console.log(`URL: ${url}`);
    
    // Test if the URL is accessible
    console.log('\n🌐 Testing URL accessibility...');
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url);
    console.log(`HTTP Status: ${response.status}`);
    
    if (response.status === 200) {
      const content = await response.text();
      console.log(`Content: ${content}`);
      console.log('✅ Object Storage is working correctly!');
    } else {
      console.log('❌ Object Storage upload succeeded but file not accessible');
    }
    
  } catch (error) {
    console.error('❌ Object Storage test failed:', error);
  }
}

debugObjectStorage().catch(console.error);