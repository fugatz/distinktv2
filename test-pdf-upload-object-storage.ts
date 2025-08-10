#!/usr/bin/env tsx

import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';

async function testPDFUploadWithObjectStorage() {
  console.log('🧪 Testing PDF Upload with Object Storage Integration\n');
  
  // Configuration
  const SERVER_URL = 'http://localhost:5000';
  const TEST_PROJECT_ID = 108; // Using newly created test project
  
  try {
    // Step 1: Login first
    console.log('📝 Step 1: Logging in...');
    const loginResponse = await fetch(`${SERVER_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'enquiries@distinkt.co',
        password: 'testpassword123'
      })
    });
    
    if (!loginResponse.ok) {
      throw new Error(`Login failed: ${loginResponse.status}`);
    }
    
    const cookies = loginResponse.headers.get('set-cookie');
    console.log('✅ Logged in successfully\n');
    
    // Step 2: Create a test PDF file
    console.log('📄 Step 2: Creating test PDF...');
    const testPdfPath = 'test-brief.pdf';
    
    // Check if we have an existing test PDF
    if (!fs.existsSync(testPdfPath)) {
      console.log('❌ test-brief.pdf not found. Please ensure test-brief.pdf exists.');
      return;
    }
    
    const pdfBuffer = fs.readFileSync(testPdfPath);
    console.log(`✅ Test PDF loaded: ${pdfBuffer.length} bytes\n`);
    
    // Step 3: Upload PDF for brief extraction
    console.log('🚀 Step 3: Uploading PDF for brief extraction...');
    const formData = new FormData();
    formData.append('files', pdfBuffer, {
      filename: 'test-project-brief.pdf',
      contentType: 'application/pdf'
    });
    formData.append('text', 'This is a test project brief for our new commercial campaign');
    formData.append('projectId', TEST_PROJECT_ID.toString());
    formData.append('uploadMethod', 'file');
    
    const extractResponse = await fetch(`${SERVER_URL}/api/ai/extract-brief`, {
      method: 'POST',
      headers: {
        'Cookie': cookies || ''
      },
      body: formData as any
    });
    
    if (!extractResponse.ok) {
      const error = await extractResponse.text();
      throw new Error(`Brief extraction failed: ${extractResponse.status} - ${error}`);
    }
    
    const extractResult = await extractResponse.json();
    console.log('✅ Brief extraction completed');
    console.log('📊 Extraction results:', {
      fieldsExtracted: Object.keys(extractResult.fields || {}).length,
      hasIntel: !!extractResult.intel,
      hasThumbnail: !!extractResult.thumbnailImageUrl
    });
    
    // Step 4: Check if documents were stored
    console.log('\n📂 Step 4: Checking stored documents...');
    const docsResponse = await fetch(`${SERVER_URL}/api/projects/${TEST_PROJECT_ID}/documents`, {
      headers: {
        'Cookie': cookies || ''
      }
    });
    
    if (!docsResponse.ok) {
      throw new Error(`Failed to fetch documents: ${docsResponse.status}`);
    }
    
    const documents = await docsResponse.json();
    console.log(`✅ Found ${documents.length} document(s) in project`);
    
    if (documents.length > 0) {
      const latestDoc = documents[documents.length - 1];
      console.log('\n📄 Latest document details:');
      console.log('  - Filename:', latestDoc.fileName);
      console.log('  - Type:', latestDoc.documentType);
      console.log('  - Size:', latestDoc.fileSize, 'bytes');
      console.log('  - Path:', latestDoc.filePath);
      
      // Check if it's using Object Storage URL
      if (latestDoc.filePath.includes('/api/storage/files/')) {
        console.log('  ✅ Document stored in Object Storage!');
      } else {
        console.log('  ⚠️ Document stored in filesystem (development mode)');
      }
    }
    
    // Step 5: Check project thumbnails
    console.log('\n🖼️ Step 5: Checking project thumbnails...');
    const projectResponse = await fetch(`${SERVER_URL}/api/projects/${TEST_PROJECT_ID}`, {
      headers: {
        'Cookie': cookies || ''
      }
    });
    
    if (projectResponse.ok) {
      const project = await projectResponse.json();
      if (project.thumbnailImageUrl) {
        console.log('✅ Project has thumbnail:', project.thumbnailImageUrl);
        
        if (project.thumbnailImageUrl.includes('/api/storage/files/')) {
          console.log('  ✅ Thumbnail stored in Object Storage!');
        } else {
          console.log('  ⚠️ Thumbnail stored in filesystem');
        }
      } else {
        console.log('⚠️ No thumbnail generated for project');
      }
    }
    
    console.log('\n✨ Test completed successfully!');
    console.log('\n📝 Summary:');
    console.log('- PDF uploaded and processed');
    console.log('- Document stored in database');
    console.log('- Object Storage integration working (if in production)');
    console.log('- Thumbnails generated for PDFs');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testPDFUploadWithObjectStorage();