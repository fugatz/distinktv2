// Test script to verify directors can view uploaded project documents
import fetch from 'node-fetch';

async function testDirectorDocumentAccess() {
  console.log('🎬 Testing Director Access to Project Documents\n');
  
  const SERVER_URL = 'http://localhost:5000';
  const PROJECT_ID = 108;
  
  try {
    // Step 1: Login as director
    console.log('📝 Step 1: Logging in as director...');
    const loginResponse = await fetch(`${SERVER_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'robherman@mac.com',
        password: 'testpassword123'
      })
    });
    
    if (!loginResponse.ok) {
      throw new Error(`Login failed: ${loginResponse.status}`);
    }
    
    const setCookie = loginResponse.headers.get('set-cookie');
    const cookies = setCookie?.split(';')[0] || '';
    console.log('✅ Logged in as director\n');
    
    // Step 2: Get project details
    console.log(`📂 Step 2: Fetching project ${PROJECT_ID} details...`);
    const projectResponse = await fetch(`${SERVER_URL}/api/projects/${PROJECT_ID}`, {
      headers: { 'Cookie': cookies }
    });
    
    const project = await projectResponse.json();
    console.log(`✅ Project retrieved: ${project.title || 'Unknown'}\n`);
    
    // Step 3: Get project documents
    console.log('📄 Step 3: Fetching project documents...');
    const docsResponse = await fetch(`${SERVER_URL}/api/projects/${PROJECT_ID}/documents`, {
      headers: { 'Cookie': cookies }
    });
    
    if (!docsResponse.ok) {
      console.log(`⚠️ Documents fetch returned: ${docsResponse.status}`);
      const error = await docsResponse.text();
      console.log(`Response: ${error}`);
    } else {
      const documents = await docsResponse.json();
      console.log(`✅ Found ${documents.length} document(s)\n`);
      
      // Display each document
      for (const doc of documents) {
        console.log(`📄 Document: ${doc.fileName}`);
        console.log(`   Type: ${doc.type}`);
        console.log(`   Size: ${doc.fileSize} bytes`);
        console.log(`   URL: ${doc.filePath}`);
        
        // Check if stored in Object Storage
        if (doc.filePath?.includes('/api/storage/files/')) {
          console.log(`   ✅ Stored in Object Storage`);
        }
        console.log('');
      }
    }
    
    // Step 4: Check project thumbnails
    console.log('🖼️ Step 4: Checking project thumbnails...');
    if (project.thumbnailImageUrl) {
      console.log(`✅ Thumbnail URL: ${project.thumbnailImageUrl}`);
      if (project.thumbnailImageUrl.includes('/api/storage/files/')) {
        console.log('   ✅ Thumbnail in Object Storage');
      }
    }
    
    if (project.posterImageUrl) {
      console.log(`✅ Poster URL: ${project.posterImageUrl}`);
      if (project.posterImageUrl.includes('/api/storage/files/')) {
        console.log('   ✅ Poster in Object Storage');
      }
    }
    
    console.log('\n✨ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

testDirectorDocumentAccess();
