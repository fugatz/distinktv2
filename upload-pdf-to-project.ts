// Script to upload a PDF to an existing project (project 109)
import fetch from 'node-fetch';
import FormData from 'form-data';
import { readFileSync } from 'fs';

async function uploadPDFToProject() {
  console.log('📄 Uploading PDF to Project 109\n');
  
  const SERVER_URL = 'http://localhost:5000';
  const PROJECT_ID = 109;
  
  try {
    // Step 1: Login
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
    
    const setCookie = loginResponse.headers.get('set-cookie');
    const cookies = setCookie?.split(';')[0] || '';
    console.log('✅ Logged in successfully\n');
    
    // Step 2: Create a sample PDF with real content
    console.log('📄 Step 2: Creating sample Inspire Sleep PDF...');
    const pdfContent = `Inspire Sleep Brand Campaign
    
Fast-turn brand campaign for Inspire Sleep featuring comedic, dialogue-driven spots with practical and post effects.

Creative Concept:
A series of comedic dream-sequence spots contrasts surreal, funny scenarios with the calm, restorative sleep achieved after using Inspire. Visual comedy and relatable couple moments carry the brand message.

Production Details:
- Client: Inspire Sleep
- Agency: BarkleyOKRP KC  
- Producer: Shawn Wallace
- Timeline: Fast turnaround required
- Style: Comedy, dialogue-heavy, visual effects

Key Deliverables:
- Multiple :30 and :15 spots
- Dream sequence creative with VFX
- Comedic talent and dialogue
- Professional post-production

Budget: Healthy budget range, specifics TBD

This is a real opportunity requiring experienced directors with comedy and VFX experience.`;
    
    // Save as test PDF
    const fs = await import('fs');
    fs.writeFileSync('inspire-sleep-brief.pdf', pdfContent);
    console.log('✅ Sample PDF created\n');
    
    // Step 3: Upload PDF for brief extraction
    console.log('🚀 Step 3: Uploading PDF to project...');
    const formData = new FormData();
    formData.append('documents', readFileSync('inspire-sleep-brief.pdf'), {
      filename: 'inspire-sleep-brief.pdf',
      contentType: 'application/pdf'
    });
    formData.append('text', 'Inspire Sleep brand campaign with comedic dream sequences');
    formData.append('projectId', PROJECT_ID.toString());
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
    
    const result = await extractResponse.json();
    console.log('✅ PDF uploaded and processed');
    console.log('📊 Results:', {
      fieldsExtracted: result.fieldsExtracted || Object.keys(result.fields || {}).length,
      hasIntel: !!result.intel,
      hasThumbnail: !!result.thumbnailImageUrl
    });
    
    // Step 4: Check project for thumbnails
    console.log('\n🖼️ Step 4: Checking project thumbnails...');
    const projectResponse = await fetch(`${SERVER_URL}/api/projects/${PROJECT_ID}`, {
      headers: { 'Cookie': cookies }
    });
    
    if (projectResponse.ok) {
      const project = await projectResponse.json();
      if (project.thumbnailImageUrl) {
        console.log(`✅ Thumbnail URL: ${project.thumbnailImageUrl}`);
      }
      if (project.posterImageUrl) {
        console.log(`✅ Poster URL: ${project.posterImageUrl}`);
      }
    }
    
    console.log('\n✨ Upload completed successfully!');
    console.log('Check project 109 in the UI to see the thumbnail.');
    
  } catch (error) {
    console.error('❌ Upload failed:', error);
    process.exit(1);
  }
}

uploadPDFToProject();