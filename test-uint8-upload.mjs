import { Client } from '@replit/object-storage';

async function testUint8Upload() {
  console.log('🔍 Testing Uint8Array Upload\n');
  
  const client = new Client();
  
  // Create a real test image (1x1 red pixel PNG)
  const pngBytes = [
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk start
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 dimensions
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, // 8-bit RGB
    0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41, // IDAT chunk
    0x54, 0x08, 0x99, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
    0x00, 0x00, 0x03, 0x00, 0x01, 0x7E, 0x2F, 0xA9,
    0xA1, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, // IEND chunk
    0x44, 0xAE, 0x42, 0x60, 0x82
  ];
  
  // Test with Uint8Array
  const uint8Array = new Uint8Array(pngBytes);
  const testKey = `test-uint8-${Date.now()}.png`;
  
  console.log(`📁 Test file size: ${uint8Array.length} bytes`);
  console.log(`🔑 Test key: ${testKey}`);
  console.log(`📊 Data type: ${uint8Array.constructor.name}`);
  
  console.log('\n📤 Uploading with Uint8Array...');
  try {
    const uploadResult = await client.uploadFromBytes(testKey, uint8Array);
    console.log('Upload result:', uploadResult);
    
    // Verify the upload
    const downloadResult = await client.downloadAsBytes(testKey);
    if (downloadResult.ok && downloadResult.value) {
      console.log(`✅ File size after upload: ${downloadResult.value.length} bytes`);
      
      if (downloadResult.value.length === uint8Array.length) {
        console.log('✅ SUCCESS! File uploaded with correct size!');
        
        // Verify content matches
        const downloadArray = new Uint8Array(downloadResult.value);
        let contentMatches = true;
        for (let i = 0; i < uint8Array.length; i++) {
          if (uint8Array[i] !== downloadArray[i]) {
            contentMatches = false;
            break;
          }
        }
        console.log(`✅ Content verification: ${contentMatches ? 'PASSED' : 'FAILED'}`);
      } else {
        console.log(`❌ FAILED! Expected ${uint8Array.length} bytes, got ${downloadResult.value.length} bytes`);
      }
    } else {
      console.log('❌ Failed to download uploaded file');
    }
  } catch (error) {
    console.log('❌ Upload error:', error);
  }
  
  // Also test with Buffer for comparison
  console.log('\n📤 Testing with Node.js Buffer...');
  const buffer = Buffer.from(pngBytes);
  const testKey2 = `test-buffer-${Date.now()}.png`;
  
  try {
    const uploadResult = await client.uploadFromBytes(testKey2, buffer);
    console.log('Upload result:', uploadResult);
    
    const downloadResult = await client.downloadAsBytes(testKey2);
    if (downloadResult.ok && downloadResult.value) {
      console.log(`File size after Buffer upload: ${downloadResult.value.length} bytes`);
      console.log(`Result: ${downloadResult.value.length === buffer.length ? 'SUCCESS' : 'FAILED'}`);
    }
  } catch (error) {
    console.log('Error with Buffer upload:', error);
  }
}

testUint8Upload().catch(console.error);