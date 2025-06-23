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

// Send template for signing - Updated to use documentID as templateId
export async function sendTemplate(documentId: string, recipients: BoldSignRecipient[]) {
  try {
    const payload = {
      templateId: documentId, // Use documentID from template list as templateId
      recipients
    };

    console.log('Sending template with documentID as templateId:', JSON.stringify(payload, null, 2));

    const response = await axios.post(`${BOLDSIGN_API_URL}/v1/template/send`, payload, {
      headers: {
        'X-API-KEY': BOLDSIGN_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    console.log('Template send response:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('Error sending template:', error.response?.data || error.message);
    console.error('Failed payload:', JSON.stringify(payload, null, 2));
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

    const template = templates.result.find((t: any) => 
      t.documentName?.toLowerCase().includes(templateName.toLowerCase()) ||
      t.title?.toLowerCase().includes(templateName.toLowerCase())
    );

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