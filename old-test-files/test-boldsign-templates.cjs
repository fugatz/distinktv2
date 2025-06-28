// Use built-in fetch in Node.js 18+

async function testBoldsignTemplates() {
  console.log('🧪 Testing Boldsign Template Integration...\n');

  const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;
  const BASE_URL = 'https://api.boldsign.com/v1';

  if (!BOLDSIGN_API_KEY) {
    console.error('❌ BOLDSIGN_API_KEY not found in environment variables');
    return;
  }

  try {
    // Test 1: Check API connection
    console.log('1️⃣ Testing API connection...');
    const healthResponse = await fetch(`${BASE_URL}/template/list`, {
      method: 'GET',
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!healthResponse.ok) {
      console.error(`❌ API connection failed: ${healthResponse.status}`);
      const errorText = await healthResponse.text();
      console.error('Error details:', errorText);
      return;
    }

    const templates = await healthResponse.json();
    console.log('✅ API connection successful');
    console.log(`📝 Found ${templates.result?.length || 0} templates`);

    if (templates.result && templates.result.length > 0) {
      console.log('\n📋 Available templates:');
      templates.result.forEach((template, index) => {
        console.log(`   ${index + 1}. ${template.templateName} (ID: ${template.templateId})`);
      });
    }

    // Test 2: Create document from template using your client template ID
    console.log(`\n2️⃣ Testing document creation with your client template...`);

    const createRequest = {
      templateId: '9aecd49e-d9f3-40dd-bd5f-542396f62d0d',
      title: `Test Client Agreement - ${new Date().getTime()}`,
      message: 'Please review and sign this client agreement to proceed.',
      roles: [{
        roleIndex: 1,
        signerName: 'Test Client',
        signerEmail: 'test@example.com'
      }],
      brandId: '',
      enableSigningOrder: false,
      hideDocumentId: false
    };

    const createResponse = await fetch(`${BASE_URL}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(createRequest)
    });

    if (createResponse.ok) {
      const createResult = await createResponse.json();
      console.log('✅ Document created successfully');
      console.log(`📄 Document ID: ${createResult.documentId}`);

      // Test 3: Get embedded signing URL
      if (createResult.documentId) {
        console.log('\n3️⃣ Testing embedded signing URL generation...');
        
        const embeddedRequest = {
          documentId: createResult.documentId,
          signerEmail: 'test@example.com',
          redirectUrl: 'https://distinkt.co/signature-complete',
          showToolbar: true,
          showNavigationButtons: true,
          showSaveButton: true
        };

        const embeddedResponse = await fetch(`${BASE_URL}/document/getEmbeddedSignLink`, {
          method: 'POST',
          headers: {
            'X-API-KEY': BOLDSIGN_API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(embeddedRequest)
        });

        if (embeddedResponse.ok) {
          const embeddedResult = await embeddedResponse.json();
          console.log('✅ Embedded signing URL generated');
          console.log(`🔗 Signing URL: ${embeddedResult.signLink?.substring(0, 50)}...`);
        } else {
          console.error('❌ Failed to generate embedded signing URL');
          const errorText = await embeddedResponse.text();
          console.error('Error details:', errorText);
        }
      }
    } else {
      console.error('❌ Document creation failed');
      const errorText = await createResponse.text();
      console.error('Error details:', errorText);
    }

    console.log('\n🎉 Boldsign template integration test completed!');

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Run the test
testBoldsignTemplates().catch(console.error);