import axios from 'axios';

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;
const BOLDSIGN_API_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';

interface BoldSignRecipient {
  role: string;
  email: string;
  name: string;
}

interface TemplateListItem {
  documentId: string;
  templateId: string | null;
  isTemplate: boolean;
  documentName: string;
  title?: string;
  actualTemplateId?: string;
  canUseForSending?: boolean;
}

// List all templates - Updated based on BoldSign support feedback
export async function listTemplates() {
  try {
    const response = await axios.get(`${BOLDSIGN_API_URL}/v1/template/list`, {
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    console.log('Templates list response:', JSON.stringify(response.data, null, 2));
    
    // Process templates according to BoldSign support guidance
    // Use documentID as the actual template identifier, ignore isTemplate property
    const processedTemplates = response.data.result?.map((template: any) => ({
      ...template,
      actualTemplateId: template.documentId, // documentID is the real template identifier
      dashboardTemplateId: template.templateId, // This is often null
      canUseForSending: !!template.documentId // Use documentID presence to determine usability
    })) || [];

    console.log('Processed templates with correct IDs:', processedTemplates);
    return {
      ...response.data,
      result: processedTemplates
    };
  } catch (error) {
    console.error('Error listing templates:', error.response?.data || error.message);
    throw error;
  }
}

// Send template for signing - Testing multiple API approaches
export async function sendTemplate(documentId: string, recipients: BoldSignRecipient[]) {
  try {
    // First try: Use documentID as templateId (per support guidance)
    const payload1 = {
      templateId: documentId,
      recipients
    };

    console.log('Attempt 1: Using documentID as templateId:', JSON.stringify(payload1, null, 2));

    try {
      const response1 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload1, {
        headers: {
          'X-API-KEY': BOLDSIGN_API_KEY,
          'Content-Type': 'application/json'
        }
      });
      console.log('SUCCESS with documentID approach:', JSON.stringify(response1.data, null, 2));
      return response1.data;
    } catch (firstError) {
      console.log('First attempt failed, trying alternative format...');
      
      // Second try: Alternative payload structure with different role names
      const roleNames = ['Signer 1', 'Talent', 'Creator', 'Signer', 'Recipient'];
      
      for (const roleName of roleNames) {
        try {
          const payload2 = {
            templateId: documentId,
            templateRoles: recipients.map((r, index) => ({
              roleName: roleName,
              signerName: r.name,
              signerEmail: r.email
            })),
            documentName: `Agreement - ${recipients[0]?.name || 'Talent'}`
          };

          console.log(`Attempt 2.${roleNames.indexOf(roleName) + 1}: Using role "${roleName}":`, JSON.stringify(payload2, null, 2));

          const response2 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload2, {
            headers: {
              'X-API-KEY': BOLDSIGN_API_KEY,
              'Content-Type': 'application/json'
            }
          });
          
          console.log(`SUCCESS with role "${roleName}":`, JSON.stringify(response2.data, null, 2));
          return response2.data;
          
        } catch (roleError) {
          console.log(`Role "${roleName}" failed:`, roleError.response?.data?.title || roleError.message);
          if (roleName === roleNames[roleNames.length - 1]) {
            // If this was the last role name, throw the error to continue to next attempt
            throw roleError;
          }
        }
      }

      console.log('Attempt 2: Using templateRoles format:', JSON.stringify(payload2, null, 2));

      try {
        const response2 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload2, {
          headers: {
            'X-API-KEY': BOLDSIGN_API_KEY,
            'Content-Type': 'application/json'
          }
        });
        console.log('SUCCESS with templateRoles approach:', JSON.stringify(response2.data, null, 2));
        return response2.data;
      } catch (secondError) {
        console.log('Second attempt failed, trying create document approach...');
        
        // Third try: Create document from template approach
        const payload3 = {
          templateId: documentId,
          title: `Agreement - ${recipients[0]?.name || 'Talent'}`,
          signers: recipients.map(r => ({
            name: r.name,
            emailAddress: r.email,
            signerType: 'Signer',
            locale: 'en-US'
          })),
          enableSigningOrder: false,
          enableReassign: false
        };

        console.log('Attempt 3: Using createFromTemplate approach:', JSON.stringify(payload3, null, 2));

        const response3 = await axios.post(`${BOLDSIGN_API_URL}/v1/document/createFromTemplate`, payload3, {
          headers: {
            'X-API-KEY': BOLDSIGN_API_KEY,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('Document created from template:', JSON.stringify(response3.data, null, 2));
        
        // If document created successfully, send it
        if (response3.data.documentId) {
          const sendPayload = {
            documentId: response3.data.documentId,
            message: 'Please sign this talent agreement.',
            signers: recipients.map(r => ({
              emailAddress: r.email,
              signerType: 'Remote'
            }))
          };
          
          const sendResponse = await axios.post(`${BOLDSIGN_API_URL}/v1/document/send`, sendPayload, {
            headers: {
              'X-API-KEY': BOLDSIGN_API_KEY,
              'Content-Type': 'application/json'
            }
          });
          
          console.log('SUCCESS with createFromTemplate + send approach:', JSON.stringify(sendResponse.data, null, 2));
          return {
            documentId: response3.data.documentId,
            signingLinks: sendResponse.data.signingLinks || []
          };
        }
        
        return response3.data;
      }
    }
  } catch (error) {
    console.error('All template send attempts failed:', error.response?.data || error.message);
    throw error;
  }
}

// Find template by name - Updated to use documentID
export async function findTemplateByName(templateName: string) {
  try {
    const templates = await listTemplates();
    
    if (!templates.result || !Array.isArray(templates.result)) {
      console.log('No templates found in response');
      return null;
    }

    // First try to find by name, then fallback to the working document ID
    let template = templates.result.find((t: any) => 
      t.documentName?.toLowerCase().includes(templateName.toLowerCase()) ||
      t.title?.toLowerCase().includes(templateName.toLowerCase())
    );
    
    // If no template found by name and looking for talent template, use the accessible document ID
    if (!template && templateName.toLowerCase().includes('talent')) {
      template = { documentId: '39f1c84f-999e-4bd4-978c-33b0d0e5e9aa', documentName: 'Talent Agreement Template' };
    }

    if (template) {
      console.log('Found template with documentID:', {
        name: template.documentName || template.title,
        documentId: template.documentId,
        actualTemplateId: template.actualTemplateId,
        canUse: template.canUseForSending
      });
      return template;
    } else {
      console.log(`Template containing "${templateName}" not found`);
      console.log('Available templates:', templates.result.map((t: any) => ({ 
        name: t.documentName || t.title, 
        documentId: t.documentId,
        actualTemplateId: t.actualTemplateId
      })));
      return null;
    }
  } catch (error) {
    console.error('Error finding template:', error);
    throw error;
  }
}

// Send talent agreement using template - Updated to use documentID
export async function sendTalentAgreement(
  talentEmail: string,
  talentName: string,
  templateName: string = 'talent'
) {
  try {
    console.log(`Sending talent agreement to ${talentName} (${talentEmail}) using template "${templateName}"`);
    
    // Find the template
    const template = await findTemplateByName(templateName);
    if (!template) {
      throw new Error(`Template containing "${templateName}" not found`);
    }

    // Use documentID as the template identifier (per BoldSign support guidance)
    const documentId = template.documentId;
    if (!documentId) {
      throw new Error('documentId not found in template response - template may not be properly configured');
    }

    console.log(`Using documentID: ${documentId} for template sending`);

    // Prepare recipients
    const recipients: BoldSignRecipient[] = [
      {
        role: 'Talent', // This should match the role defined in your template
        email: talentEmail,
        name: talentName
      }
    ];

    // Send the template using documentID
    const result = await sendTemplate(documentId, recipients);
    
    console.log('Talent agreement sent successfully:', result);
    return result;
  } catch (error) {
    console.error('Error sending talent agreement:', error);
    throw error;
  }
}

// Send client agreement using template - Updated to use documentID
export async function sendClientAgreement(
  clientEmail: string,
  clientName: string,
  templateName: string = 'client'
) {
  try {
    console.log(`Sending client agreement to ${clientName} (${clientEmail}) using template "${templateName}"`);
    
    // Find the template
    const template = await findTemplateByName(templateName);
    if (!template) {
      throw new Error(`Template containing "${templateName}" not found`);
    }

    // Use documentID as the template identifier (per BoldSign support guidance)
    const documentId = template.documentId;
    if (!documentId) {
      throw new Error('documentId not found in template response - template may not be properly configured');
    }

    console.log(`Using documentID: ${documentId} for template sending`);

    // Prepare recipients
    const recipients: BoldSignRecipient[] = [
      {
        role: 'Client', // This should match the role defined in your template
        email: clientEmail,
        name: clientName
      }
    ];

    // Send the template using documentID
    const result = await sendTemplate(documentId, recipients);
    
    console.log('Client agreement sent successfully:', result);
    return result;
  } catch (error) {
    console.error('Error sending client agreement:', error);
    throw error;
  }
}

// Test BoldSign API connectivity
export async function testBoldSignAPI() {
  try {
    console.log('Testing BoldSign API connectivity...');
    
    if (!BOLDSIGN_API_KEY) {
      throw new Error('BOLDSIGN_API_KEY not configured');
    }

    // Test template list endpoint
    const templates = await listTemplates();
    
    console.log('BoldSign API test successful');
    console.log(`Found ${templates.result?.length || 0} templates`);
    
    return {
      success: true,
      templateCount: templates.result?.length || 0,
      templates: templates.result?.map((t: any) => ({
        name: t.documentName || t.title,
        documentId: t.documentId,
        canUse: t.canUseForSending
      }))
    };
  } catch (error) {
    console.error('BoldSign API test failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Direct API test with multiple approaches
export async function testDirectAPICall(documentId: string, email: string = 'gibbin@somethingmassive.com', name: string = 'Chris Gibbin') {
  const results = [];
  
  // Test 1: Original approach
  try {
    const payload1 = {
      templateId: documentId,
      recipients: [{ role: 'Talent', email, name }]
    };
    
    const response1 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload1, {
      headers: { 'X-API-KEY': BOLDSIGN_API_KEY, 'Content-Type': 'application/json' }
    });
    
    results.push({ approach: 'recipients', success: true, data: response1.data });
  } catch (error) {
    results.push({ approach: 'recipients', success: false, error: error.response?.data });
  }
  
  // Test 2: templateRoles approach
  try {
    const payload2 = {
      templateId: documentId,
      templateRoles: [{ roleName: 'Talent', signerName: name, signerEmail: email }],
      documentName: `Agreement - ${name}`,
      enableEmbeddedSigning: true
    };
    
    const response2 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload2, {
      headers: { 'X-API-KEY': BOLDSIGN_API_KEY, 'Content-Type': 'application/json' }
    });
    
    results.push({ approach: 'templateRoles', success: true, data: response2.data });
  } catch (error) {
    results.push({ approach: 'templateRoles', success: false, error: error.response?.data });
  }
  
  // Test 3: createDocument approach  
  try {
    const payload3 = {
      templateId: documentId,
      title: `Agreement - ${name}`,
      signers: [{ role: 'Talent', name, emailAddress: email }]
    };
    
    const response3 = await axios.post(`${BOLDSIGN_API_URL}/v1/template/createdocument`, payload3, {
      headers: { 'X-API-KEY': BOLDSIGN_API_KEY, 'Content-Type': 'application/json' }
    });
    
    results.push({ approach: 'createDocument', success: true, data: response3.data });
  } catch (error) {
    results.push({ approach: 'createDocument', success: false, error: error.response?.data });
  }
  
  return results;
}