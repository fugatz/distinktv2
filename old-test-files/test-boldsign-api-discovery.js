const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function discoverBoldsignAPI() {
  const apiKey = process.env.BOLDSIGN_API_KEY;
  const baseUrl = 'https://api.boldsign.com/v1';
  
  console.log('🔍 Discovering Boldsign API endpoints...\n');
  
  // Test different possible endpoints
  const endpoints = [
    { path: '/document', method: 'GET', description: 'List documents' },
    { path: '/documents', method: 'GET', description: 'List documents (plural)' },
    { path: '/template', method: 'GET', description: 'List templates' },
    { path: '/templates', method: 'GET', description: 'List templates (plural)' },
    { path: '/account', method: 'GET', description: 'Account info' },
    { path: '/user', method: 'GET', description: 'User info' },
    { path: '/users', method: 'GET', description: 'Users info' },
    { path: '/health', method: 'GET', description: 'Health check' },
    { path: '/status', method: 'GET', description: 'Status check' }
  ];
  
  for (const endpoint of endpoints) {
    console.log(`Testing ${endpoint.method} ${endpoint.path} (${endpoint.description})`);
    
    try {
      const response = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: {
          'X-API-KEY': apiKey,
          'Content-Type': 'application/json'
        }
      });
      
      const responseText = await response.text();
      
      if (response.ok) {
        console.log(`✅ SUCCESS: ${response.status}`);
        try {
          const data = JSON.parse(responseText);
          console.log(`   Data: ${JSON.stringify(data, null, 2).substring(0, 200)}...`);
        } catch {
          console.log(`   Response: ${responseText.substring(0, 100)}...`);
        }
      } else if (response.status === 401) {
        console.log(`🔑 UNAUTHORIZED: Check API key`);
      } else if (response.status === 404) {
        console.log(`❌ NOT FOUND: Endpoint doesn't exist`);
      } else {
        console.log(`⚠️ ERROR ${response.status}: ${responseText.substring(0, 100)}...`);
      }
    } catch (error) {
      console.log(`💥 FAILED: ${error.message}`);
    }
    
    console.log('');
  }
  
  // Try creating a simple document without templates
  console.log('🧪 Testing document creation without templates...');
  try {
    const simpleDoc = {
      title: 'Test Document',
      message: 'Please sign this test document',
      signers: [{
        name: 'Test Signer',
        emailAddress: 'test@example.com',
        signerType: 'Signer',
        signerOrder: 1
      }],
      files: [{
        fileName: 'test.pdf',
        fileContent: 'JVBERi0xLjQKJcOkw7zDtsO' // Basic PDF header in base64
      }]
    };
    
    console.log('Payload:', JSON.stringify(simpleDoc, null, 2));
    
    const response = await fetch(`${baseUrl}/document/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(simpleDoc)
    });
    
    const result = await response.text();
    console.log(`Status: ${response.status}`);
    console.log(`Response: ${result}`);
    
  } catch (error) {
    console.log(`Error: ${error.message}`);
  }
}

discoverBoldsignAPI().catch(console.error);