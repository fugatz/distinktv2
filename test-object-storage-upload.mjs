import { Client } from '@replit/object-storage';

async function testUpload() {
  try {
    const storage = new Client();
    
    // Create a simple test text file
    const testContent = 'Test file uploaded at ' + new Date().toISOString();
    const testKey = 'test-ping-' + Date.now() + '.txt';
    
    console.log('Uploading test file with key:', testKey);
    
    // Upload to Object Storage
    const uploadResult = await storage.uploadFromText(testKey, testContent, {
      type: 'text/plain'
    });
    
    if (uploadResult.ok) {
      console.log('✅ Upload successful!');
      console.log('Expected URL:', `https://${process.env.REPLIT_BUCKET_ID}.replit.app/${testKey}`);
    } else {
      console.log('❌ Upload failed:', uploadResult.error);
    }
    
    // Also try with a photos/ prefix
    const photosKey = 'photos/test-ping-' + Date.now() + '.txt';
    const photosResult = await storage.uploadFromText(photosKey, testContent, {
      type: 'text/plain'
    });
    
    if (photosResult.ok) {
      console.log('✅ Upload with photos/ prefix successful!');
      console.log('Expected URL:', `https://${process.env.REPLIT_BUCKET_ID}.replit.app/${photosKey}`);
    } else {
      console.log('❌ Upload with photos/ prefix failed:', photosResult.error);
    }
    
    // List objects to verify
    const listResult = await storage.list();
    if (listResult.ok) {
      console.log('\nRecent objects in bucket:');
      listResult.value.slice(0, 5).forEach(obj => {
        console.log(' -', obj.key);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

testUpload();