// Script to check PandaDoc template roles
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

async function checkTemplateRoles() {
  try {
    console.log('Checking PandaDoc templates and available roles...');
    
    // Get list of templates
    const templatesResponse = await api.get('/templates');
    
    if (templatesResponse.data.results.length === 0) {
      console.log('No templates found in PandaDoc account');
      return;
    }
    
    console.log(`Found ${templatesResponse.data.results.length} templates:`);
    
    // Examine each template for roles
    for (const template of templatesResponse.data.results) {
      console.log(`\n- Template: ${template.name} (ID: ${template.id})`);
      
      try {
        // Get template details
        const templateDetailResponse = await api.get(`/templates/${template.id}/details`);
        const templateDetail = templateDetailResponse.data;
        
        // Extract roles if available
        const roles = templateDetail.roles || [];
        
        if (roles.length > 0) {
          console.log('  Available roles:');
          roles.forEach(role => {
            console.log(`  - ${role.name}`);
          });
        } else {
          console.log('  No roles defined in this template');
        }
        
        // Get template content to look for roles
        try {
          const contentResponse = await api.get(`/templates/${template.id}`);
          const content = contentResponse.data;
          
          // Try to extract recipient roles from another location
          const recipients = content.recipients || [];
          
          if (recipients.length > 0) {
            console.log('  Recipients:');
            recipients.forEach(recipient => {
              console.log(`  - ${recipient.role || 'No role'}`);
            });
          }
        } catch (contentError) {
          console.log(`  Could not get full template content: ${contentError.message}`);
        }
      } catch (detailError) {
        console.log(`  Error getting template details: ${detailError.message}`);
        if (detailError.response) {
          console.log(`  Response: ${JSON.stringify(detailError.response.data)}`);
        }
      }
    }
    
    // Also check document API settings/features
    console.log('\nChecking if silent delivery is supported...');
    
    try {
      // Try to get API features
      const featuresResponse = await api.get('/');
      console.log('API features or configuration:');
      console.log(JSON.stringify(featuresResponse.data, null, 2));
    } catch (featuresError) {
      console.log(`Could not check API features: ${featuresError.message}`);
    }
    
  } catch (error) {
    console.error('Error checking templates:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
}

// Run the check
checkTemplateRoles().catch(err => {
  console.error('Fatal error:', err);
});
