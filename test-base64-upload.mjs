import { Client } from '@replit/object-storage';
import fs from 'fs';

async function testBase64Upload() {
  console.log('🔍 Testing Base64 Workaround for Binary Upload\n');
  
  const client = new Client();
  
  // Create a real test image (1x1 red pixel PNG)
  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk start
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1 dimensions
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, // 8-bit RGB
    0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41, // IDAT chunk
    0x54, 0x08, 0x99, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
    0x00, 0x00, 0x03, 0x00, 0x01, 0x7E, 0x2F, 0xA9,
    0xA1, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, // IEND chunk
    0x44, 0xAE, 0x42, 0x60, 0x82
  ]);
  
  const testKey = `test-base64-${Date.now()}.png`;
  const metadataKey = `${testKey}.meta`;
  
  console.log(`📁 Original file size: ${pngBytes.length} bytes`);
  console.log(`🔑 Test key: ${testKey}`);
  
  // Convert to base64
  const base64Data = pngBytes.toString('base64');
  console.log(`📄 Base64 string length: ${base64Data.length} characters`);
  
  console.log('\n📤 Uploading as base64 text...');
  try {
    // Upload as text
    const uploadResult = await client.uploadFromText(testKey, base64Data);
    console.log('Upload result:', uploadResult);
    
    // Upload metadata
    const metadata = JSON.stringify({
      contentType: 'image/png',
      originalSize: pngBytes.length,
      encoding: 'base64',
      uploadedAt: new Date().toISOString()
    });
    const metaResult = await client.uploadFromText(metadataKey, metadata);
    console.log('Metadata upload result:', metaResult);
    
    // Verify by downloading
    console.log('\n📥 Downloading and verifying...');
    const downloadResult = await client.downloadAsText(testKey);
    
    if (downloadResult.ok && downloadResult.value) {
      console.log(`✅ Downloaded base64 string length: ${downloadResult.value.length} characters`);
      
      // Decode from base64
      const decodedBuffer = Buffer.from(downloadResult.value, 'base64');
      console.log(`✅ Decoded buffer size: ${decodedBuffer.length} bytes`);
      
      if (decodedBuffer.length === pngBytes.length) {
        console.log('✅ SUCCESS! File size matches original!');
        
        // Verify content matches
        let contentMatches = true;
        for (let i = 0; i < pngBytes.length; i++) {
          if (pngBytes[i] !== decodedBuffer[i]) {
            contentMatches = false;
            break;
          }
        }
        console.log(`✅ Content verification: ${contentMatches ? 'PASSED' : 'FAILED'}`);
        
        // Test the proxy endpoint
        const baseUrl = process.env.REPLIT_DOMAINS 
          ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}`
          : `http://localhost:${process.env.PORT || 5000}`;
        
        const proxyUrl = `${baseUrl}/api/storage/files/${testKey}`;
        console.log(`\n🔗 Testing proxy URL: ${proxyUrl}`);
        
        const response = await fetch(proxyUrl);
        console.log(`Proxy response status: ${response.status}`);
        console.log(`Content-Type: ${response.headers.get('content-type')}`);
        
        if (response.ok) {
          const arrayBuffer = await response.arrayBuffer();
          console.log(`✅ Proxy returned ${arrayBuffer.byteLength} bytes`);
          
          if (arrayBuffer.byteLength === pngBytes.length) {
            console.log('✅ PROXY WORKS! Image served correctly through API!');
          }
        }
      } else {
        console.log(`❌ FAILED! Expected ${pngBytes.length} bytes, got ${decodedBuffer.length} bytes`);
      }
    } else {
      console.log('❌ Failed to download uploaded file');
    }
  } catch (error) {
    console.log('❌ Error:', error);
  }
}

testBase64Upload().catch(console.error);