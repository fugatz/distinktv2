// CommonJS module for testing PandaDoc integration
const axios = require('axios');

// PandaDoc API settings
const API_URL = 'https://api.pandadoc.com/public/v1';
const API_KEY = process.env.PANDADOC_API_KEY;

if (!API_KEY) {
  console.error('Error: PANDADOC_API_KEY environment variable is not set');
  process.exit(1);
}

// Helper for API calls
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Authorization': `API-Key ${API_KEY}`,
    'Content-Type': 'application/json'
  }
});

async function testPandaDocConnection() {
  try {
    console.log('\n🔍 Testing PandaDoc API connection...');
    
    // Test 1: Check API credentials by listing templates
    console.log('\n📋 Test 1: Listing available templates...');
    const templatesResponse = await api.get('/templates');
    
    if (templatesResponse.status === 200) {
      console.log('✅ Successfully connected to PandaDoc API');
      console.log(`Found ${templatesResponse.data.results.length} templates:`);
      
      // Log available templates
      templatesResponse.data.results.forEach((template, index) => {
        console.log(`${index+1}. ${template.name} (ID: ${template.id})`);
      });
      
      // Find a template for testing
      const templateId = templatesResponse.data.results[0]?.id;
      
      if (templateId) {
        // Test 2: Create a document from template
        console.log(`\n📄 Test 2: Creating a test document from template ID: ${templateId}...`);
        
        const createDocData = {
          name: 'Test Document ' + new Date().toISOString(),
          template_uuid: templateId,
          recipients: [
            {
              email: 'test@example.com',
              first_name: 'Test',
              last_name: 'User',
              role: 'Client'
            }
          ],
          tokens: [
            {
              name: 'Client.FirstName',
              value: 'Test'
            },
            {
              name: 'Client.LastName',
              value: 'User'
            }
          ]
        };
        
        const docResponse = await api.post('/documents', createDocData);
        
        if (docResponse.status === 201 || docResponse.status === 200) {
          console.log('✅ Successfully created document');
          console.log('Document ID:', docResponse.data.id);
          console.log('Status:', docResponse.data.status);
          
          const documentId = docResponse.data.id;
          
          // Test 3: Create a document session
          console.log(`\n🔑 Test 3: Creating a document session for document ID: ${documentId}...`);
          
          try {
            const sessionResponse = await api.post(`/documents/${documentId}/session`, {
              recipient: 'test@example.com',
              lifetime: 3600
            });
            
            console.log('✅ Successfully created document session');
            console.log('Session ID:', sessionResponse.data.id);
            console.log('Expires at:', sessionResponse.data.expires_at);
          } catch (sessionError) {
            console.log('⚠️ Could not create session (may be due to document status)');
            console.log('Error details:', sessionError.response?.data || sessionError.message);
            
            // Try share link as alternative
            console.log('\nTrying share link as alternative...');
            
            try {
              const shareResponse = await api.post(`/documents/${documentId}/share`, {
                recipient: 'test@example.com',
                lifetime: 3600
              });
              
              console.log('✅ Successfully created share link');
              console.log('Share ID:', shareResponse.data.id);
              console.log('Link:', shareResponse.data.link);
            } catch (shareError) {
              console.log('❌ Failed to create share link');
              console.log('Error details:', shareError.response?.data || shareError.message);
            }
          }
        } else {
          console.log('❌ Failed to create document');
          console.log('Response:', docResponse.data);
        }
      } else {
        console.log('❌ No templates found to test document creation');
      }
    } else {
      console.log('❌ Failed to list templates');
      console.log('Response:', templatesResponse.data);
    }
  } catch (error) {
    console.error('❌ Error testing PandaDoc connection:', error.message);
    
    if (error.response) {
      console.error('Status code:', error.response.status);
      console.error('Error details:', error.response.data);
    }
  }
}

// Run the test
testPandaDocConnection().catch(err => {
  console.error('Fatal error:', err);
});
