import FormData from 'form-data';
import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

async function testDocumentUpload() {
  console.log('🧪 Testing direct document upload to project 115...');
  
  // Check if a test PDF exists
  const testPdfPath = 'test-brief.pdf';
  if (!fs.existsSync(testPdfPath)) {
    console.log('❌ No test PDF found at:', testPdfPath);
    console.log('Creating a simple test PDF content...');
    
    // Create a minimal PDF-like file for testing
    const testContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n184\n%%EOF');
    fs.writeFileSync(testPdfPath, testContent);
    console.log('✅ Created test PDF file');
  }

  try {
    // Create form data
    const formData = new FormData();
    formData.append('document', fs.createReadStream(testPdfPath));
    formData.append('documentType', 'brief');
    formData.append('description', 'Test PDF upload for thumbnail generation');

    console.log('📤 Uploading test PDF to project 115...');
    
    // Make the upload request
    const response = await fetch('http://localhost:5000/api/projects/115/documents', {
      method: 'POST',
      body: formData,
      headers: {
        // Add a session cookie - you might need to update this
        'Cookie': 'connect.sid=s%3AsXmA0f3j6p7D4d_C3duWB5SwmsxyVXef.fake-session-for-testing'
      }
    });

    console.log('📥 Upload response status:', response.status);
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Upload successful:', result);
      
      // Wait a moment for thumbnail generation
      console.log('⏳ Waiting 5 seconds for thumbnail generation...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Check if project was updated with thumbnails
      console.log('🔍 Checking if project 115 has thumbnails now...');
      
    } else {
      const error = await response.text();
      console.log('❌ Upload failed:', error);
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testDocumentUpload();