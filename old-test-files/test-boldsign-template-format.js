const fetch = require('node-fetch');

async function testBoldsignTemplateFormat() {
  console.log('🧪 Testing Boldsign Template API Format\n');

  const apiKey = process.env.BOLDSIGN_API_KEY;
  const baseUrl = 'https://api.boldsign.com/v1';
  
  if (!apiKey) {
    console.log('❌ BOLDSIGN_API_KEY not found');
    return;
  }

  // Test 1: Verify template exists and get its structure
  console.log('1️⃣ Checking template details...');
  
  const clientTemplateId = '9aecd49e-d9f3-40dd-bd5f-542396f62d0d';
  const directorTemplateId = 'f7755aff-c142-48df-b639-52fa01d5670d';

  try {
    // Check client template
    const clientTemplateResponse = await fetch(`${baseUrl}/template/properties/${clientTemplateId}`, {
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (clientTemplateResponse.ok) {
      const clientTemplate = await clientTemplateResponse.json();
      console.log('✅ Client template found:', {
        id: clientTemplate.templateId,
        title: clientTemplate.title,
        roles: clientTemplate.roles?.length || 0
      });
    } else {
      console.log('⚠️ Client template check failed:', clientTemplateResponse.status);
    }

    // Check director template
    const directorTemplateResponse = await fetch(`${baseUrl}/template/properties/${directorTemplateId}`, {
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (directorTemplateResponse.ok) {
      const directorTemplate = await directorTemplateResponse.json();
      console.log('✅ Director template found:', {
        id: directorTemplate.templateId,
        title: directorTemplate.title,
        roles: directorTemplate.roles?.length || 0
      });
    } else {
      console.log('⚠️ Director template check failed:', directorTemplateResponse.status);
    }

  } catch (error) {
    console.log('❌ Template check failed:', error.message);
  }

  // Test 2: Try the simplest possible template send
  console.log('\n2️⃣ Testing minimal template send...');
  
  const minimalRequest = {
    templateId: clientTemplateId,
    title: 'Test Client Agreement',
    roles: [{
      roleIndex: 1,
      signerName: 'Test Signer',
      signerEmail: 'test@example.com'
    }]
  };

  console.log('Request payload:', JSON.stringify(minimalRequest, null, 2));

  try {
    const response = await fetch(`${baseUrl}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(minimalRequest)
    });

    console.log('Response status:', response.status);
    const result = await response.text();
    console.log('Response body:', result);

    if (response.ok) {
      console.log('✅ Template send successful!');
    } else {
      console.log('⚠️ Template send failed');
    }

  } catch (error) {
    console.log('❌ Template send error:', error.message);
  }

  // Test 3: Try alternative endpoint formats
  console.log('\n3️⃣ Testing alternative endpoints...');
  
  const alternatives = [
    { endpoint: '/document/sendUsingTemplate', method: 'POST' },
    { endpoint: '/template/createDocument', method: 'POST' },
    { endpoint: '/document/send', method: 'POST' }
  ];

  for (const alt of alternatives) {
    try {
      console.log(`Testing ${alt.endpoint}...`);
      const response = await fetch(`${baseUrl}${alt.endpoint}`, {
        method: alt.method,
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(minimalRequest)
      });

      console.log(`${alt.endpoint}: ${response.status}`);
      if (response.status !== 404) {
        const result = await response.text();
        console.log(`Response: ${result.substring(0, 200)}...`);
      }
    } catch (error) {
      console.log(`${alt.endpoint}: Error - ${error.message}`);
    }
  }
}

testBoldsignTemplateFormat().catch(console.error);