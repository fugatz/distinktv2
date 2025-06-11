import('node-fetch').then(({ default: fetch }) => {

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;
const BASE_URL = 'https://api.boldsign.com/v1';

async function debugBoldsignAPI() {
  console.log('🔍 Debugging Boldsign API Integration...\n');

  if (!BOLDSIGN_API_KEY) {
    console.error('❌ BOLDSIGN_API_KEY environment variable not found');
    return;
  }

  try {
    // Test 1: Check API authentication
    console.log('1️⃣ Testing API authentication...');
    const authResponse = await fetch(`${BASE_URL}/template/list?Page=1&PageSize=10`, {
      method: 'GET',
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!authResponse.ok) {
      console.error(`❌ Authentication failed: ${authResponse.status}`);
      const errorText = await authResponse.text();
      console.error('Auth error details:', errorText);
      return;
    }

    const templates = await authResponse.json();
    console.log('✅ Authentication successful');
    console.log('Templates response:', JSON.stringify(templates, null, 2));

    // Test 2: Try different template creation approach
    console.log('\n2️⃣ Testing template document creation...');
    
    const templateRequest = {
      templateId: '9aecd49e-d9f3-40dd-bd5f-542396f62d0d',
      title: 'Test Client Agreement',
      message: 'Please sign this agreement',
      roles: [{
        roleIndex: 1,
        signerName: 'Test Client',
        signerEmail: 'test@example.com'
      }]
    };

    console.log('Request payload:', JSON.stringify(templateRequest, null, 2));

    const createResponse = await fetch(`${BASE_URL}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(templateRequest)
    });

    console.log(`Response status: ${createResponse.status}`);
    const responseText = await createResponse.text();
    console.log('Response body:', responseText);

    if (createResponse.ok) {
      const result = JSON.parse(responseText);
      console.log('✅ Document created successfully');
      console.log('Document ID:', result.documentId);
    } else {
      console.log('❌ Document creation failed');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

debugBoldsignAPI().catch(console.error);