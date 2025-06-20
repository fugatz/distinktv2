// BoldSign Authentication Debug Test
import fetch from 'node-fetch';

const apiKey = process.env.BOLDSIGN_API_KEY;
const apiUrl = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
const creatorTemplateId = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID;

console.log('🔍 BoldSign Authentication Debug');
console.log('================================');
console.log('API URL:', apiUrl);
console.log('API Key exists:', !!apiKey);
console.log('API Key prefix:', apiKey ? apiKey.substring(0, 10) + '...' : 'none');
console.log('Creator Template ID:', creatorTemplateId);
console.log('');

// Test 1: Basic API connectivity
console.log('📡 Test 1: Basic API connectivity');
try {
  const response = await fetch(`${apiUrl}/v1/template/list`, {
    method: 'GET',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json'
    }
  });
  
  console.log('Status:', response.status);
  console.log('Status Text:', response.statusText);
  
  if (response.ok) {
    const data = await response.json();
    console.log('✅ API connection successful');
    console.log('Templates found:', data.result?.length || 0);
    if (data.result?.length > 0) {
      console.log('Available templates:');
      data.result.forEach(template => {
        console.log(`  - ${template.templateId}: ${template.templateTitle}`);
      });
    }
  } else {
    const errorText = await response.text();
    console.log('❌ API connection failed');
    console.log('Error response:', errorText);
  }
} catch (error) {
  console.log('❌ API connection error:', error.message);
}

console.log('');

// Test 2: Template access check
console.log('📋 Test 2: Template access check');
try {
  const response = await fetch(`${apiUrl}/v1/template/${creatorTemplateId}`, {
    method: 'GET',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json'
    }
  });
  
  console.log('Status:', response.status);
  
  if (response.ok) {
    const data = await response.json();
    console.log('✅ Template access successful');
    console.log('Template title:', data.templateTitle);
    console.log('Template roles:', data.roles?.map(r => r.name).join(', '));
  } else {
    const errorText = await response.text();
    console.log('❌ Template access failed');
    console.log('Error response:', errorText);
  }
} catch (error) {
  console.log('❌ Template access error:', error.message);
}

console.log('');

// Test 3: Alternative auth headers
console.log('🔑 Test 3: Alternative auth headers');
const authHeaders = [
  { name: 'Authorization', value: `Bearer ${apiKey}` },
  { name: 'Authorization', value: `Basic ${Buffer.from(apiKey + ':').toString('base64')}` },
  { name: 'X-AUTH-TOKEN', value: apiKey }
];

for (const authHeader of authHeaders) {
  try {
    console.log(`Testing ${authHeader.name} header...`);
    
    const response = await fetch(`${apiUrl}/v1/template/list`, {
      method: 'GET',
      headers: {
        [authHeader.name]: authHeader.value,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`  Status: ${response.status} (${response.statusText})`);
    
    if (response.ok) {
      console.log('  ✅ Alternative auth successful!');
      break;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error.message}`);
  }
}

console.log('');
console.log('🎯 Debug Summary:');
console.log('The tests above will help identify the correct authentication method for BoldSign API.');