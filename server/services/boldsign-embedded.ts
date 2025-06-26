import {
  TemplateApi,
  DocumentApi,
  SendForSignFromTemplateForm,
  Role,
} from 'boldsign';

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;

if (!BOLDSIGN_API_KEY) {
  throw new Error('BOLDSIGN_API_KEY environment variable is required');
}

// Initialize the BoldSign APIs
const templateApi = new TemplateApi();
templateApi.setApiKey(BOLDSIGN_API_KEY);

const documentApi = new DocumentApi();
documentApi.setApiKey(BOLDSIGN_API_KEY);

// Template IDs for different agreement types
const TEMPLATE_IDS = {
  TALENT: '6225f0b2-01c8-45a0-9721-4165cc700011', // For directors, editors, photographers
  CREATOR: 'cdba9b15-5141-4a47-8bbc-cfe7d4fc3c38', // For creators/content creators
  CLIENT: 'f7755aff-c142-48df-b639-52fa01d5670d'  // For clients
};

interface EmbeddedSigningRequest {
  templateId: string;
  signerName: string;
  signerEmail: string;
  signerRole: string;
  redirectUrl?: string;
}

interface MultiRoleEmbeddedSigningRequest {
  templateId: string;
  roles: {
    signerName: string;
    signerEmail: string;
    signerRole: string;
    roleIndex: number;
  }[];
  redirectUrl?: string;
}

interface EmbeddedSigningResponse {
  success: boolean;
  sendUrl?: string;
  documentId?: string;
  error?: string;
}

// Multi-role signing function for future Agency/Manager roles
export async function createMultiRoleEmbeddedSigningUrl(request: MultiRoleEmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log('Creating multi-role embedded signing URL with BoldSign SDK...');
    console.log('Template ID:', request.templateId);
    console.log('Number of roles:', request.roles.length);

    // Create roles for all signers
    const roles = request.roles.map(roleData => {
      const role = new Role();
      role.roleIndex = roleData.roleIndex;
      role.signerName = roleData.signerName;
      role.signerEmail = roleData.signerEmail;
      role.signerRole = roleData.signerRole;
      return role;
    });

    // Create the form using the correct SDK approach
    const form = new SendForSignFromTemplateForm();
    form.templateId = request.templateId;
    form.roles = roles;
    form.messageTitle = 'Please Sign Your Agreement';
    form.messageBody = 'Please review and sign this agreement.';
    form.redirectUrl = request.redirectUrl || 'https://distinkt.co/agreement-complete';

    console.log('Sending multi-role request to BoldSign document API...');
    
    // Send using template API
    const result = await templateApi.sendUsingTemplate(form);
    
    console.log('BoldSign API response received');
    
    if (result && result.sendUrl) {
      return {
        success: true,
        sendUrl: result.sendUrl,
        documentId: result.documentId || `embedded-${Date.now()}`
      };
    } else {
      throw new Error('Invalid response from BoldSign API - missing sendUrl');
    }
    
  } catch (error) {
    console.error('BoldSign multi-role embedded signing error:', error);
    return {
      success: false,
      error: error.message || 'Failed to create multi-role embedded signing URL'
    };
  }
}

// Main function implementing the correct two-step process for iframe signing
export async function createAndGetEmbeddedSignLink({
  templateId,
  signerName,
  signerEmail,
  signerRole,
  redirectUrl = 'https://distinkt.co/agreement-complete'
}: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log('Creating embedded iframe signing URL with BoldSign SDK...');
    console.log('Template ID:', templateId);
    console.log('Signer:', signerName, signerEmail);

    // Step 1: Create and send document from template using correct SDK approach
    console.log('Step 1: Creating document from template...');
    
    const form = new SendForSignFromTemplateForm();
    form.templateId = templateId;
    
    const role = new Role();
    role.roleIndex = 1;
    role.signerName = signerName;
    role.signerEmail = signerEmail;
    role.signerRole = signerRole;
    
    form.roles = [role];
    form.redirectUrl = redirectUrl;
    form.messageTitle = 'Sign your agreement';
    form.messageBody = `Hi ${signerName}, please review and sign this agreement.`;
    
    const result = await templateApi.sendUsingTemplate(form);
    console.log('✅ Step 1 complete - Document created:', result);

    if (!result.documentId) {
      throw new Error('No documentId returned from BoldSign after creating document');
    }

    console.log('Document created successfully, ID:', result.documentId);

    // Step 2: Get the embedded signing link for the iframe
    console.log('Step 2: Getting embedded signing link...');
    const linkResult = await documentApi.getEmbeddedSignLink(result.documentId, signerEmail);
    console.log('✅ Step 2 complete - Embedded link retrieved:', linkResult);
    
    if (!linkResult.signLink) {
      throw new Error('No signLink returned from BoldSign getEmbeddedSignLink');
    }

    console.log('✅ Embedded iframe signing URL created successfully');
    
    return {
      success: true,
      sendUrl: linkResult.signLink, // This is the iframe-ready signing URL
      documentId: result.documentId
    };
    
  } catch (error) {
    console.error('BoldSign embedded iframe signing error:', error);
    return {
      success: false,
      error: error.message || 'Failed to create embedded iframe signing link'
    };
  }
}

// Legacy function for backward compatibility - now calls the new implementation
export async function createEmbeddedSigningUrl(request: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  return createAndGetEmbeddedSignLink(request);
}

// Convenience functions for different agreement types
export async function createTalentAgreementSigningUrl(name: string, email: string): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.TALENT,
    signerName: name,
    signerEmail: email,
    signerRole: 'Talent',
    redirectUrl: 'https://distinkt.co/agreement-complete'
  });
}

export async function createCreatorAgreementSigningUrl(name: string, email: string): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CREATOR,
    signerName: name,
    signerEmail: email,
    signerRole: 'Creator',
    redirectUrl: 'https://distinkt.co/agreement-complete'
  });
}

export async function createClientAgreementSigningUrl(name: string, email: string): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CLIENT,
    signerName: name,
    signerEmail: email,
    signerRole: 'Client',
    redirectUrl: 'https://distinkt.co/agreement-complete'
  });
}

export { TEMPLATE_IDS };