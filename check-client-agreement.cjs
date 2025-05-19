// Check for client agreement templates in PandaDoc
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

async function checkClientAgreement() {
  console.log("Checking for client agreement templates in PandaDoc...");
  
  try {
    // Get list of templates
    const templatesResponse = await api.get('/templates');
    
    console.log(`Found ${templatesResponse.data.results.length} templates:`);
    
    // Look for templates that might be client agreements
    const possibleClientTemplates = templatesResponse.data.results.filter(template => 
      template.name.toLowerCase().includes('client') || 
      template.name.toLowerCase().includes('service') ||
      template.name.toLowerCase().includes('contract') ||
      template.name.toLowerCase().includes('agreement')
    );
    
    console.log("\nPossible client agreement templates:");
    possibleClientTemplates.forEach((template, index) => {
      console.log(`${index + 1}. ${template.name} (ID: ${template.id})`);
    });
    
    // If we found potential client templates, create a preview document
    if (possibleClientTemplates.length > 0) {
      const clientTemplate = possibleClientTemplates[0]; // Use the first one
      
      console.log(`\nCreating preview document from template: ${clientTemplate.name}...`);
      
      // Create a document from the client template
      const documentPayload = {
        name: `Client Agreement Preview ${new Date().toISOString()}`,
        template_uuid: clientTemplate.id,
        recipients: [
          {
            email: "client@example.com",
            first_name: "Sample",
            last_name: "Client",
            role: "Client" // Using Client role
          }
        ],
        metadata: {
          preview: "true"
        }
      };
      
      const documentResponse = await api.post('/documents', documentPayload);
      const documentId = documentResponse.data.id;
      
      console.log(`\nPreview document created with ID: ${documentId}`);
      console.log(`Status: ${documentResponse.data.status}`);
      console.log(`Preview URL: https://app.pandadoc.com/doc/${documentId}`);
      
      return {
        success: true,
        templateName: clientTemplate.name,
        templateId: clientTemplate.id,
        documentId: documentId,
        previewUrl: `https://app.pandadoc.com/doc/${documentId}`
      };
    } else {
      console.log("\nNo client agreement templates found.");
      return {
        success: false,
        message: "No client agreement templates found"
      };
    }
  } catch (error) {
    console.error("Error checking for client agreements:", error.message);
    if (error.response?.data) {
      console.error("API Error details:", JSON.stringify(error.response.data, null, 2));
    }
    return {
      success: false,
      error: error.message
    };
  }
}

// Run the check
checkClientAgreement().then(result => {
  console.log("\nCheck complete.");
  if (result.success) {
    console.log(`Client agreement template found: ${result.templateName}`);
    console.log(`Preview document created: ${result.documentId}`);
    console.log(`Direct URL for preview: ${result.previewUrl}`);
  }
}).catch(err => {
  console.error("Unexpected error:", err);
});
