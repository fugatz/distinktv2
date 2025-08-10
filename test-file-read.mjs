import fs from 'fs';
import { Client } from '@replit/object-storage';

async function testFileRead() {
  console.log('🔍 Testing File Read and Upload\n');
  
  // First, create a test file with known content
  const testContent = Buffer.from('This is a test file with actual content!');
  const testFilePath = './test-upload-file.txt';
  
  console.log(`📝 Creating test file with ${testContent.length} bytes`);
  fs.writeFileSync(testFilePath, testContent);
  
  // Read it back using fs.readFileSync (like profileImageController does)
  const fileBuffer = fs.readFileSync(testFilePath);
  console.log(`📖 Read file buffer: ${fileBuffer.length} bytes`);
  console.log(`📊 Buffer type: ${fileBuffer.constructor.name}`);
  console.log(`📊 Is Buffer: ${Buffer.isBuffer(fileBuffer)}`);
  
  // Now try to upload it to Object Storage
  const client = new Client();
  const testKey = `test-file-${Date.now()}.txt`;
  
  console.log('\n📤 Method 1: Direct Buffer upload');
  try {
    const result1 = await client.uploadFromBytes(testKey + '-buffer', fileBuffer);
    console.log('Upload result:', result1);
    
    const download1 = await client.downloadAsBytes(testKey + '-buffer');
    if (download1.ok && download1.value) {
      console.log(`Downloaded size: ${download1.value.length} bytes`);
      if (download1.value.length === fileBuffer.length) {
        console.log('✅ SUCCESS with Buffer!');
      } else {
        console.log(`❌ FAILED: Expected ${fileBuffer.length}, got ${download1.value.length}`);
      }
    }
  } catch (error) {
    console.log('Error:', error);
  }
  
  console.log('\n📤 Method 2: Convert to Uint8Array');
  try {
    const uint8Array = new Uint8Array(fileBuffer);
    console.log(`Uint8Array size: ${uint8Array.length} bytes`);
    
    const result2 = await client.uploadFromBytes(testKey + '-uint8', uint8Array);
    console.log('Upload result:', result2);
    
    const download2 = await client.downloadAsBytes(testKey + '-uint8');
    if (download2.ok && download2.value) {
      console.log(`Downloaded size: ${download2.value.length} bytes`);
      if (download2.value.length === uint8Array.length) {
        console.log('✅ SUCCESS with Uint8Array!');
      } else {
        console.log(`❌ FAILED: Expected ${uint8Array.length}, got ${download2.value.length}`);
      }
    }
  } catch (error) {
    console.log('Error:', error);
  }
  
  console.log('\n📤 Method 3: Using uploadFromText for text content');
  try {
    const textContent = 'This is plain text content for testing';
    const result3 = await client.uploadFromText(testKey + '-text', textContent);
    console.log('Upload result:', result3);
    
    const download3 = await client.downloadAsText(testKey + '-text');
    if (download3.ok && download3.value) {
      console.log(`Downloaded text length: ${download3.value.length} characters`);
      if (download3.value === textContent) {
        console.log('✅ SUCCESS with uploadFromText!');
      } else {
        console.log(`❌ Content mismatch`);
      }
    }
  } catch (error) {
    console.log('Error:', error);
  }
  
  // Clean up
  fs.unlinkSync(testFilePath);
}

testFileRead().catch(console.error);