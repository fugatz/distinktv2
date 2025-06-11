const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

async function validateTemplates() {
  const apiKey = process.env.BOLDSIGN_API_KEY;
  const baseUrl = 'https://api.boldsign.com/v1';
  
  const clientTemplateId = '9aecd49e-d9f3-40dd-bd5f-542396f62d0d';
  const directorTemplateId = 'f7755aff-c142-48df-b639-52fa01d5670d';
  
  console.log('🔍 Validating Boldsign templates...\n');
  
  // Test 1: List templates to see what's available
  console.log('1️⃣ Fetching available templates...');
  try {
    const response = await fetch(`${baseUrl}/templates`, {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Available templates:');
      if (data.result && data.result.length > 0) {
        data.result.forEach(template => {
          console.log(`   - ${template.templateId}: ${template.title}`);
        });
      } else {
        console.log('   No templates found');
      }
    } else {
      const error = await response.text();
      console.log('❌ Failed to fetch templates:', error);
    }
  } catch (error) {
    console.log('❌ Error fetching templates:', error.message);
  }
  
  // Test 2: Check specific template
  console.log('\n2️⃣ Checking client template...');
  try {
    const response = await fetch(`${baseUrl}/template/${clientTemplateId}`, {
      method: 'GET',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Client template found: ${data.title}`);
    } else {
      const error = await response.text();
      console.log('❌ Client template not found:', error);
    }
  } catch (error) {
    console.log('❌ Error checking client template:', error.message);
  }
  
  // Test 3: Try a simple template send with minimal payload
  console.log('\n3️⃣ Testing template send with minimal payload...');
  try {
    const testPayload = {
      templateId: clientTemplateId,
      title: 'Test Document',
      roles: [{
        roleIndex: 1,
        signerName: 'Test User',
        signerEmail: 'test@example.com'
      }]
    };
    
    console.log('Sending payload:', JSON.stringify(testPayload, null, 2));
    
    const response = await fetch(`${baseUrl}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(testPayload)
    });
    
    const result = await response.text();
    console.log(`Response status: ${response.status}`);
    console.log(`Response body: ${result}`);
    
    if (response.ok) {
      console.log('✅ Template send successful');
    } else {
      console.log('❌ Template send failed');
    }
  } catch (error) {
    console.log('❌ Error testing template send:', error.message);
  }
}

validateTemplates().catch(console.error);