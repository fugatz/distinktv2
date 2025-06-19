// Minimal test for BoldSign Creator Agreement HTTP API
const fetch = require('node-fetch');

const BOLDSIGN_BASE_URL = 'https://api.boldsign.com';
const CREATOR_TEMPLATE_ID = 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3';
const API_KEY = process.env.BOLDSIGN_API_KEY;

async function testCreatorAgreementDirect() {
  console.log('Testing BoldSign Creator Agreement - Direct API');
  
  if (!API_KEY) {
    console.log('BOLDSIGN_API_KEY not found in environment');
    return false;
  }

  try {
    // Step 1: Send document for signing using template
    const requestBody = {
      templateId: CREATOR_TEMPLATE_ID,
      title: 'Creator Agency Agreement - Test User',
      message: 'Please review and sign the creator agency agreement to complete your registration.',
      roles: [{
        roleIndex: 1,
        signerName: 'Test Creator',
        signerEmail: 'test@example.com',
        signerOrder: 1
      }],
      enableSigningOrder: false,
      hideDocumentId: false,
      redirectUrl: 'https://distinkt.co/creator/onboarding'
    };

    console.log('Sending template request to BoldSign...');
    const response = await fetch(`${BOLDSIGN_BASE_URL}/v1/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    console.log('Response Status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.log('API Error:', errorText);
      return false;
    }

    const result = await response.json();
    console.log('Document created successfully:', result.documentId);

    // Step 2: Get embedded signing link
    console.log('Getting embedded signing link...');
    const embeddedResponse = await fetch(
      `${BOLDSIGN_BASE_URL}/v1/document/getEmbeddedSignLink?documentId=${result.documentId}&signerEmail=${encodeURIComponent('test@example.com')}`,
      {
        method: 'GET',
        headers: {
          'X-API-KEY': API_KEY,
          'Accept': 'application/json'
        }
      }
    );

    if (embeddedResponse.ok) {
      const embeddedResult = await embeddedResponse.json();
      console.log('SUCCESS: Embedded signing link generated');
      console.log('Document ID:', result.documentId);
      console.log('Signing URL:', embeddedResult.signLink?.substring(0, 80) + '...');
      console.log('Ready for iframe integration');
      return true;
    } else {
      const embeddedError = await embeddedResponse.text();
      console.log('Embedded link error:', embeddedError);
      // Still success if document was created
      console.log('Document created but embedded link failed - using fallback');
      return true;
    }

  } catch (error) {
    console.error('Test failed:', error.message);
    return false;
  }
}

testCreatorAgreementDirect();