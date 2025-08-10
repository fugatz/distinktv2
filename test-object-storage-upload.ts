import { Client } from '@replit/object-storage';
import fs from 'fs';
import path from 'path';

async function testUpload() {
  console.log('🔍 Testing Object Storage Upload\n');
  
  const client = new Client();
  
  // Create a real test image (1x1 red pixel PNG)
  const pngData = Buffer.from([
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
  
  const testKey = `test-upload-${Date.now()}.png`;
  
  console.log(`📁 Test file size: ${pngData.length} bytes`);
  console.log(`🔑 Test key: ${testKey}`);
  
  // Test 1: Upload using uploadFromBytes
  console.log('\n📤 Test 1: uploadFromBytes()');
  try {
    const result = await client.uploadFromBytes(testKey, pngData);
    console.log('Upload result:', result);
    
    // Verify the upload
    const downloadResult = await client.downloadAsBytes(testKey);
    if (downloadResult.ok && downloadResult.value) {
      console.log(`✅ File uploaded successfully! Size: ${downloadResult.value.length} bytes`);
      
      // Check if content matches
      const match = Buffer.compare(pngData, Buffer.from(downloadResult.value)) === 0;
      console.log(`✅ Content verification: ${match ? 'PASSED' : 'FAILED'}`);
    } else {
      console.log('❌ Failed to download uploaded file');
    }
  } catch (error) {
    console.log('❌ Upload error:', error);
  }
  
  // Test 2: Try different upload approach
  const testKey2 = `test-buffer-${Date.now()}.png`;
  console.log(`\n📤 Test 2: Upload with explicit buffer conversion`);
  
  try {
    // Ensure it's a proper Buffer
    const bufferToUpload = Buffer.isBuffer(pngData) ? pngData : Buffer.from(pngData);
    console.log(`Buffer info: isBuffer=${Buffer.isBuffer(bufferToUpload)}, length=${bufferToUpload.length}`);
    
    const result = await client.uploadFromBytes(testKey2, bufferToUpload);
    console.log('Upload result:', result);
    
    // Download and verify
    const downloadResult = await client.downloadAsBytes(testKey2);
    if (downloadResult.ok && downloadResult.value) {
      console.log(`✅ File size after upload: ${downloadResult.value.length} bytes`);
      
      // Log first few bytes to verify content
      const firstBytes = Array.from(downloadResult.value.slice(0, 10))
        .map(b => b.toString(16).padStart(2, '0'))
        .join(' ');
      console.log(`First 10 bytes: ${firstBytes}`);
    }
  } catch (error) {
    console.log('❌ Error:', error);
  }
  
  // Test 3: Check existing files that appear broken
  console.log('\n📥 Test 3: Checking existing "broken" files');
  const existingFiles = [
    'directors-60-1754839452074.jpg',
    'directors-60-1754790986051.jpg'
  ];
  
  for (const file of existingFiles) {
    try {
      const result = await client.downloadAsBytes(file);
      if (result.ok && result.value) {
        console.log(`${file}: ${result.value.length} bytes`);
        
        // Try to understand what's in the file
        if (result.value.length === 1) {
          console.log(`  Content (hex): 0x${result.value[0].toString(16).padStart(2, '0')}`);
          console.log(`  Content (char): "${String.fromCharCode(result.value[0])}"`);
        }
      } else {
        console.log(`${file}: Not found or error`);
      }
    } catch (error) {
      console.log(`${file}: Error - ${error.message}`);
    }
  }
}

testUpload().catch(console.error);