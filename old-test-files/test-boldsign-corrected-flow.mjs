#!/usr/bin/env node

/**
 * Test BoldSign Corrected Two-Step API Flow
 * Following the exact instructions from the provided documentation
 */

import fetch from 'node-fetch';

// Configuration from environment
const API_KEY = process.env.BOLDSIGN_API_KEY;
const API_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
const TEMPLATE_ID = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3';

const TEST_EMAIL = 'sarah.chen@creativepro.com'; // Test creator email
const TEST_NAME = 'Sarah Chen'; // Test creator name

console.log('🧪 Testing BoldSign Corrected Two-Step API Flow');
console.log('=====================================');

if (!API_KEY) {
  console.error('❌ BOLDSIGN_API_KEY environment variable is not set');
  process.exit(1);
}

console.log(`📋 Template ID: ${TEMPLATE_ID}`);
console.log(`👤 Test Creator: ${TEST_NAME} (${TEST_EMAIL})`);
console.log(`🔗 API URL: ${API_URL}`);
console.log('');

async function testCorrectedBoldSignFlow() {
  try {
    // ========================================
    // Step 1: Create Document from Template
    // ========================================
    console.log('📝 Step 1: Creating document from template...');
    
    const createDocumentPayload = {
      templateId: TEMPLATE_ID,
      title: "Creator Agreement",
      signers: [
        {
          role: "Creator",
          name: TEST_NAME,
          emailAddress: TEST_EMAIL
        },
        {
          role: "Agency", 
          name: "Distinkt Admin",
          emailAddress: "admin@distinkt.co"
        }
      ]
    };

    console.log('📤 Create Document Request:');
    console.log(JSON.stringify(createDocumentPayload, null, 2));

    const createResponse = await fetch(`${API_URL}/v1/template/createdocument`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(createDocumentPayload)
    });

    console.log(`🌐 Create Response Status: ${createResponse.status}`);
    
    if (!createResponse.ok) {
      const errorText = await createResponse.text();
      console.error(`❌ Create Document Failed: ${createResponse.status} - ${errorText}`);
      return;
    }

    const createResult = await createResponse.json();
    console.log('✅ Create Document Success:');
    console.log(JSON.stringify(createResult, null, 2));

    if (!createResult.documentId) {
      console.error('❌ No document ID returned from create step');
      return;
    }

    const documentId = createResult.documentId;
    console.log(`📄 Document ID: ${documentId}`);
    console.log('');

    // ========================================
    // Step 2: Send Document with Embedded Signing
    // ========================================
    console.log('📤 Step 2: Sending document with embedded signing...');

    const sendDocumentPayload = {
      documentId: documentId,
      signers: [
        {
          emailAddress: TEST_EMAIL,
          signerType: "Embedded",
          redirectUrl: "https://distinkt.co/creator/agreement/complete"
        },
        {
          emailAddress: "admin@distinkt.co",
          signerType: "Remote"
        }
      ],
      isEmbeddedSigning: true,
      sendViewOption: "Send"
    };

    console.log('📤 Send Document Request:');
    console.log(JSON.stringify(sendDocumentPayload, null, 2));

    const sendResponse = await fetch(`${API_URL}/v1/document/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(sendDocumentPayload)
    });

    console.log(`🌐 Send Response Status: ${sendResponse.status}`);

    if (!sendResponse.ok) {
      const errorText = await sendResponse.text();
      console.error(`❌ Send Document Failed: ${sendResponse.status} - ${errorText}`);
      return;
    }

    const sendResult = await sendResponse.json();
    console.log('✅ Send Document Success:');
    console.log(JSON.stringify(sendResult, null, 2));

    // Extract embedded signing URL
    if (sendResult.signingLinks && Array.isArray(sendResult.signingLinks)) {
      const creatorSigningLink = sendResult.signingLinks.find(link => 
        link.signerEmail === TEST_EMAIL
      );

      if (creatorSigningLink && creatorSigningLink.signingUrl) {
        console.log('');
        console.log('🎉 SUCCESS: BoldSign Two-Step Flow Complete!');
        console.log('============================================');
        console.log(`📄 Document ID: ${documentId}`);
        console.log(`🔗 Creator Embedded Signing URL: ${creatorSigningLink.signingUrl}`);
        console.log(`📧 Admin will receive email notification at: admin@distinkt.co`);
        console.log('');
        console.log('✅ Implementation verified - ready for production use!');
      } else {
        console.error('❌ No embedded signing URL found for creator');
      }
    } else {
      console.error('❌ No signing links returned in send response');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testCorrectedBoldSignFlow().catch(console.error);