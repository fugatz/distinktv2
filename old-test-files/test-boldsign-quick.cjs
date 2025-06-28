// Use built-in fetch for Node 18+

async function testBoldsignQuick() {
  console.log('🔍 Quick Boldsign Integration Test');
  
  try {
    // Test 1: Check if API key is configured
    const apiKey = process.env.BOLDSIGN_API_KEY;
    if (!apiKey) {
      console.log('❌ BOLDSIGN_API_KEY not found in environment');
      return;
    }
    console.log('✅ API key configured');

    // Test 2: Test API connectivity with a simple request
    console.log('🌐 Testing API connectivity...');
    const response = await fetch('https://api.boldsign.com/v1/document/list?Page=1&PageSize=1', {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    if (response.ok) {
      console.log('✅ API connection successful');
      const data = await response.json();
      console.log(`📄 Total documents: ${data.totalCount || 0}`);
    } else {
      console.log(`❌ API connection failed: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.log('Error details:', errorText);
    }

    // Test 3: Check template IDs
    const clientTemplateId = process.env.BOLDSIGN_CLIENT_TEMPLATE_ID || '9aecd49e-d9f3-40dd-bd5f-542396f62d0d';
    const talentTemplateId = process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d';
    
    console.log(`📋 Client template ID: ${clientTemplateId}`);
    console.log(`📋 Talent template ID: ${talentTemplateId}`);

    // Test 4: Test server endpoints
    console.log('🔗 Testing server endpoints...');
    const serverResponse = await fetch('http://localhost:5000/api/boldsign/test', {
      method: 'GET',
      timeout: 5000
    });

    if (serverResponse.ok) {
      const serverData = await serverResponse.json();
      console.log('✅ Server endpoint working:', serverData);
    } else {
      console.log(`❌ Server endpoint failed: ${serverResponse.status}`);
    }

  } catch (error) {
    console.log('❌ Test failed:', error.message);
  }
}

testBoldsignQuick();