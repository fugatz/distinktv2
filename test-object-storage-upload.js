const { Storage } = require('@replit/object-storage');
const fs = require('fs');
const path = require('path');

async function testUpload() {
  try {
    const storage = new Storage();
    
    // Create a simple test text file
    const testContent = 'Test file uploaded at ' + new Date().toISOString();
    const testKey = 'test-ping-' + Date.now() + '.txt';
    
    console.log('Uploading test file with key:', testKey);
    
    // Upload to Object Storage
    await storage.upload(testKey, testContent, {
      type: 'text/plain'
    });
    
    console.log('✅ Upload successful!');
    console.log('Expected URL:', `https://${process.env.REPLIT_BUCKET_ID}.replit.app/${testKey}`);
    
    // Also try with a photos/ prefix
    const photosKey = 'photos/test-ping-' + Date.now() + '.txt';
    await storage.upload(photosKey, testContent, {
      type: 'text/plain'
    });
    
    console.log('✅ Upload with photos/ prefix successful!');
    console.log('Expected URL:', `https://${process.env.REPLIT_BUCKET_ID}.replit.app/${photosKey}`);
    
    // List objects to verify
    const objects = await storage.list();
    console.log('\nRecent objects in bucket:');
    objects.slice(0, 5).forEach(obj => {
      console.log(' -', obj.key);
    });
    
  } catch (error) {
    console.error('❌ Upload failed:', error);
  }
}

testUpload();