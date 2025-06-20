#!/usr/bin/env node

/**
 * BoldSign Template Document Creation with File Parameter
 * Test creating a document from template with required file parameter
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function testBoldSignWithFile() {
  const API_KEY = process.env.BOLDSIGN_API_KEY;
  const API_URL = process.env.BOLDSIGN_API_URL;
  
  if (!API_KEY || !API_URL) {
    console.error('❌ Missing BOLDSIGN_API_KEY or BOLDSIGN_API_URL');
    return;
  }

  console.log('🔥 Testing BoldSign document creation with file parameter...\n');

  // Create a simple PDF file content as buffer
  const dummyPdfContent = Buffer.from(`
%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Test Document) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000205 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
299
%%EOF
  `);

  try {
    // Test 1: Create embedded request with file
    console.log('📋 Test 1: Creating embedded document request with file...');
    
    const formData = new FormData();
    
    // Add the PDF file as a blob
    const pdfBlob = new Blob([dummyPdfContent], { type: 'application/pdf' });
    formData.append('Files', pdfBlob, 'test-document.pdf');
    
    // Add template configuration
    formData.append('TemplateId', 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3');
    formData.append('Title', 'Creator Agreement - File Test');
    formData.append('RedirectUrl', 'https://distinkt.co/agreement-complete');
    formData.append('ShowToolbar', 'true');
    formData.append('ShowSaveButton', 'true');
    formData.append('ShowSendButton', 'true');
    
    // Add signers as JSON string
    const signers = [
      {
        name: "Test Creator",
        emailAddress: "test.creator@example.com",
        signerRole: "Creator"
      },
      {
        name: "Distinkt Agency",
        emailAddress: "gibbin@somethingmassive.com", 
        signerRole: "Agency"
      }
    ];
    formData.append('Signers', JSON.stringify(signers));

    const response1 = await fetch(`${API_URL}/v1/document/createEmbeddedRequestUrl`, {
      method: 'POST',
      headers: {
        'X-API-KEY': API_KEY
      },
      body: formData
    });

    const result1 = await response1.text();
    console.log('Response Status:', response1.status);
    console.log('Response Body:', result1);

    if (response1.ok) {
      const data = JSON.parse(result1);
      console.log('✅ Success! Embedded URL created');
      console.log('📄 Document ID:', data.documentId || 'Not provided');
      console.log('🔗 Signing URL:', data.signUrl || 'Not provided');
    } else {
      console.log('❌ Request failed');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }

  console.log('\n' + '='.repeat(50));

  try {
    // Test 2: Try alternative approach with simple document send
    console.log('📋 Test 2: Creating simple document send...');
    
    const formData2 = new FormData();
    
    // Add the PDF file
    const pdfBlob2 = new Blob([dummyPdfContent], { type: 'application/pdf' });
    formData2.append('Files', pdfBlob2, 'creator-agreement.pdf');
    
    formData2.append('Title', 'Creator Agreement - Simple Send');
    formData2.append('Message', 'Please review and sign the creator agreement.');
    
    // Add signers
    const signers2 = [
      {
        name: "Test Creator",
        emailAddress: "test.creator@example.com",
        order: 1
      },
      {
        name: "Distinkt Agency",
        emailAddress: "gibbin@somethingmassive.com",
        order: 2
      }
    ];
    formData2.append('Signers', JSON.stringify(signers2));

    const response2 = await fetch(`${API_URL}/v1/document/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': API_KEY
      },
      body: formData2
    });

    const result2 = await response2.text();
    console.log('Response Status:', response2.status);
    console.log('Response Body:', result2);

    if (response2.ok) {
      const data = JSON.parse(result2);
      console.log('✅ Success! Document sent');
      console.log('📄 Document ID:', data.documentId || 'Not provided');
    } else {
      console.log('❌ Request failed');
    }

  } catch (error) {
    console.error('❌ Test 2 failed:', error.message);
  }
}

testBoldSignWithFile().catch(console.error);