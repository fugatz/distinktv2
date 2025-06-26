import { TemplateApi, EmbeddedSendTemplateFormRequest, Role } from 'boldsign';

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;

if (!BOLDSIGN_API_KEY) {
  throw new Error('BOLDSIGN_API_KEY environment variable is required');
}

// Initialize the BoldSign Template API
const templateApi = new TemplateApi();
templateApi.setApiKey(BOLDSIGN_API_KEY);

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

    // Create the embedded request
    const embeddedRequest = new EmbeddedSendTemplateFormRequest();
    embeddedRequest.roles = roles;
    embeddedRequest.redirectUrl = request.redirectUrl || 'https://distinkt.co/agreement-complete';
    embeddedRequest.showToolbar = true;
    embeddedRequest.sendViewOption = EmbeddedSendTemplateFormRequest.SendViewOptionEnum.FillingPage;

    console.log('Sending multi-role request to BoldSign template API...');
    
    // Send the embedded template request
    const result = await templateApi.createEmbeddedRequestUrlTemplate(request.templateId, embeddedRequest);
    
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

export async function createEmbeddedSigningUrl(request: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log('Creating embedded signing URL with BoldSign SDK...');
    console.log('Template ID:', request.templateId);
    console.log('Signer Name:', request.signerName);
    console.log('Signer Email:', request.signerEmail);
    console.log('Signer Role:', request.signerRole);

    // Create the role for the signer
    const role = new Role();
    role.roleIndex = 1;
    role.signerName = request.signerName;
    role.signerEmail = request.signerEmail;
    role.signerRole = request.signerRole; // Must match the template role exactly

    // Create the embedded request
    const embeddedRequest = new EmbeddedSendTemplateFormRequest();
    embeddedRequest.roles = [role];
    embeddedRequest.redirectUrl = request.redirectUrl || 'https://distinkt.co/agreement-complete';
    embeddedRequest.showToolbar = true;
    embeddedRequest.sendViewOption = EmbeddedSendTemplateFormRequest.SendViewOptionEnum.FillingPage;

    console.log('Sending request to BoldSign template API...');
    
    // Send the embedded template request
    const result = await templateApi.createEmbeddedRequestUrlTemplate(request.templateId, embeddedRequest);
    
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
    console.error('BoldSign embedded signing error:', error);
    return {
      success: false,
      error: error.message || 'Failed to create embedded signing URL'
    };
  }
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