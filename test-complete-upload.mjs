import { Client } from '@replit/object-storage';

async function testCompleteUpload() {
  console.log('🚀 Testing Complete Upload Solution with Base64 Workaround\n');
  
  const client = new Client();
  
  // Create a realistic test JPEG (small but valid)
  const jpegData = Buffer.from([
    0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
    0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
    0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
    0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
    0xFF, 0xD9
  ]);
  
  const testFilename = `directors-60-${Date.now()}.jpg`;
  const metadataKey = `${testFilename}.meta`;
  
  console.log(`📸 Uploading profile image: ${testFilename}`);
  console.log(`📁 Original size: ${jpegData.length} bytes`);
  
  try {
    // Step 1: Convert to base64 (workaround for binary upload bug)
    const base64Data = jpegData.toString('base64');
    console.log(`📄 Base64 encoded: ${base64Data.length} characters`);
    
    // Step 2: Upload as text
    const uploadResult = await client.uploadFromText(testFilename, base64Data);
    if (!uploadResult.ok) {
      throw new Error(`Upload failed: ${uploadResult.error}`);
    }
    console.log('✅ Base64 data uploaded successfully');
    
    // Step 3: Upload metadata
    const metadata = JSON.stringify({
      contentType: 'image/jpeg',
      originalSize: jpegData.length,
      encoding: 'base64',
      uploadedAt: new Date().toISOString()
    });
    await client.uploadFromText(metadataKey, metadata);
    console.log('✅ Metadata uploaded successfully');
    
    // Step 4: Verify upload
    const verifyResult = await client.downloadAsText(testFilename);
    if (verifyResult.ok && verifyResult.value) {
      const decodedBuffer = Buffer.from(verifyResult.value, 'base64');
      console.log(`✅ Verification: Decoded size = ${decodedBuffer.length} bytes (original: ${jpegData.length})`);
    }
    
    // Step 5: Test proxy URL
    const baseUrl = process.env.REPLIT_DOMAINS 
      ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
      : `http://localhost:${process.env.PORT || 5000}`;
    
    const proxyUrl = `${baseUrl}/api/storage/files/${testFilename}`;
    console.log(`\n🔗 Proxy URL: ${proxyUrl}`);
    
    const response = await fetch(proxyUrl);
    console.log(`📥 Proxy response: ${response.status} ${response.statusText}`);
    console.log(`📥 Content-Type: ${response.headers.get('content-type')}`);
    
    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      console.log(`📥 Downloaded size: ${arrayBuffer.byteLength} bytes`);
      
      if (arrayBuffer.byteLength === jpegData.length) {
        console.log('\n🎉 SUCCESS! Profile image upload and serving works perfectly!');
        console.log('✅ Images will now persist across all deployments');
        console.log('✅ The fix is complete and verified');
      } else {
        console.log(`❌ Size mismatch: Expected ${jpegData.length}, got ${arrayBuffer.byteLength}`);
      }
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

testCompleteUpload().catch(console.error);