import * as fs from 'fs';
import * as path from 'path';
import FormData from 'form-data';
import fetch from 'node-fetch';

// Test the brief extraction flow with projectId
async function testBriefUploadFlow() {
  try {
    console.log('🧪 Testing brief extraction flow with projectId...\n');
    
    // Create test PDF
    const pdfPath = path.join(process.cwd(), 'inspire-sleep-brief.pdf');
    if (!fs.existsSync(pdfPath)) {
      console.error('❌ Test PDF not found at:', pdfPath);
      return;
    }
    
    const pdfBuffer = fs.readFileSync(pdfPath);
    console.log('✅ PDF loaded, size:', pdfBuffer.length, 'bytes\n');
    
    // Create FormData
    const formData = new FormData();
    formData.append('file', pdfBuffer, {
      filename: 'inspire-sleep-brief.pdf',
      contentType: 'application/pdf'
    });
    formData.append('text', 'Inspire Sleep brand campaign');
    formData.append('projectId', '110'); // Test with project ID 110
    
    console.log('📤 Sending request with projectId: 110\n');
    
    // Send request to extract brief endpoint
    const response = await fetch('http://localhost:5000/api/ai/extract-brief', {
      method: 'POST',
      body: formData,
      headers: formData.getHeaders()
    });
    
    const responseText = await response.text();
    console.log('📥 Response status:', response.status);
    console.log('📥 Response headers:', response.headers.raw());
    
    if (response.ok) {
      try {
        const data = JSON.parse(responseText);
        console.log('\n✅ Brief extraction successful!');
        console.log('📊 Fields extracted:', Object.keys(data.fields || {}).length);
        console.log('🏷️ Tags extracted:', data.mapped_tags?.length || 0);
        
        // Check if documents were saved
        setTimeout(async () => {
          console.log('\n🔍 Checking if documents were saved to project 110...');
          const projectResponse = await fetch('http://localhost:5000/api/projects/110');
          if (projectResponse.ok) {
            const project = await projectResponse.json();
            console.log('📷 Thumbnail URL:', project.thumbnailImageUrl || 'Not generated yet');
            console.log('🖼️ Poster URL:', project.posterImageUrl || 'Not generated yet');
          }
        }, 5000); // Wait 5 seconds for thumbnail generation
        
      } catch (error) {
        console.error('❌ Failed to parse response:', responseText.substring(0, 500));
      }
    } else {
      console.error('❌ Request failed:', responseText);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run test
testBriefUploadFlow();