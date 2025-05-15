const https = require('https');
const url = require('url');

// PandaDoc API configuration
const API_BASE = 'api.pandadoc.com';
const API_KEY = process.env.PANDADOC_API_KEY || '2538d4ef29b7afa7e173df3dc84a655c4cae01fc';

// Helper function for making HTTPS requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: API_BASE,
      path: '/public/v1' + path,
      method: method,
      headers: {
        'Authorization': `API-Key ${API_KEY}`,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(responseData));
          } catch (e) {
            resolve(responseData);
          }
        } else {
          reject({
            statusCode: res.statusCode,
            statusMessage: res.statusMessage,
            data: responseData
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Create a document from template
async function createDocumentFromTemplate() {
  try {
    console.log('Creating document from template...');
    
    const documentData = {
      name: 'Test Director Agreement',
      template_uuid: 'MTCVZJbz9jmdHaSYZzW7fZ', // Director Agreement template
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
          name: 'Director.Name',
          value: 'Test Director'
        },
        {
          name: 'Director.Email',
          value: 'test@example.com'
        }
      ],
      metadata: {
        test: true,
        directorId: 12345
      }
    };
    
    const response = await makeRequest('POST', '/documents', documentData);
    
    console.log('Document created successfully!');
    console.log('Document ID:', response.id);
    console.log('Status:', response.status);
    
    // Generate direct URLs
    const documentId = response.id;
    const signingUrl = `https://app.pandadoc.com/document/${documentId}`;
    const viewUrl = `https://app.pandadoc.com/document/${documentId}/view`;
    const editUrl = `https://app.pandadoc.com/document/${documentId}/edit`;
    
    console.log('Direct URLs:');
    console.log('  Signing URL:', signingUrl);
    console.log('  View URL:', viewUrl);
    console.log('  Edit URL:', editUrl);
    
    return documentId;
  } catch (error) {
    console.error('Error creating document:', error.data || error.message);
    throw error;
  }
}

// Check document status
async function getDocumentStatus(documentId) {
  try {
    console.log(`Getting status for document ${documentId}...`);
    
    const response = await makeRequest('GET', `/documents/${documentId}`);
    
    console.log('Document status:', response.status);
    console.log('Document details:', JSON.stringify(response, null, 2));
    
    return response;
  } catch (error) {
    console.error('Error getting document status:', error.data || error.message);
    throw error;
  }
}

// Main function
async function main() {
  try {
    // Create a document
    const documentId = await createDocumentFromTemplate();
    
    // Check its status
    await getDocumentStatus(documentId);
    
    console.log('\nSuccess! Document created and ready to access via direct URLs');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

// Run the test
main();