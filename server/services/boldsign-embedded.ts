import { TemplateApi, EmbeddedCreateTemplateRequest, Role, EmbeddedTemplateCreated } from 'boldsign';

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

interface EmbeddedSigningResponse {
  success: boolean;
  sendUrl?: string;
  documentId?: string;
  error?: string;
}

export async function createEmbeddedSigningUrl(request: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log('🔍 DEBUG: Creating embedded signing URL with BoldSign SDK...');
    console.log('🔍 DEBUG: Template ID:', request.templateId);
    console.log('🔍 DEBUG: Signer Name:', request.signerName);
    console.log('🔍 DEBUG: Signer Email:', request.signerEmail);
    console.log('🔍 DEBUG: Signer Role:', request.signerRole);
    console.log('🔍 DEBUG: Redirect URL:', request.redirectUrl);

    // Create the role for the signer with proper structure
    const role = new Role();
    role.index = 1;
    role.signerName = request.signerName;
    role.signerEmail = request.signerEmail;
    role.signerRole = request.signerRole; // Must match the template role exactly

    console.log('🔍 DEBUG: Created role object:', {
      index: role.index,
      signerName: role.signerName,
      signerEmail: role.signerEmail,
      signerRole: role.signerRole
    });

    // Create the proper embedded template request using the correct SDK structure
    const embeddedTemplateRequest: EmbeddedCreateTemplateRequest = {
      templateId: request.templateId,
      title: `${request.signerRole} Agreement - ${request.signerName}`,
      message: `Please review and sign this ${request.signerRole.toLowerCase()} agreement to proceed.`,
      roles: [role],
      redirectUrl: request.redirectUrl || 'https://distinkt.co/agreement-complete',
      enableSigningOrder: false,
      hideDocumentId: false
    };

    console.log('🔍 DEBUG: Full embedded request object:', JSON.stringify(embeddedTemplateRequest, null, 2));

    console.log('🔍 DEBUG: Sending request to BoldSign template API...');
    console.log('🔍 DEBUG: Template ID being used:', request.templateId);
    
    // Send the embedded template request
    const result = await templateApi.createEmbeddedTemplateUrl(embeddedTemplateRequest);
    
    console.log('🔍 DEBUG: BoldSign API response received:', JSON.stringify(result, null, 2));
    
    // Handle the response - check for various possible URL field names
    const resultObj = result as any;
    const possibleUrlFields = ['sendUrl', 'signUrl', 'signingUrl', 'embeddedUrl', 'url'];
    let signingUrl = null;
    
    for (const field of possibleUrlFields) {
      if (resultObj && resultObj[field]) {
        signingUrl = resultObj[field];
        console.log(`🔍 DEBUG: Found signing URL in field '${field}':`, signingUrl);
        break;
      }
    }
    
    if (signingUrl) {
      return {
        success: true,
        sendUrl: signingUrl,
        documentId: resultObj.documentId || resultObj.id || `embedded-${Date.now()}`
      };
    } else {
      console.log('🔍 DEBUG: Available result properties:', Object.keys(result || {}));
      console.log('🔍 DEBUG: Full result object:', JSON.stringify(result, null, 2));
      throw new Error('Invalid response from BoldSign API - missing signing URL');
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
    redirectUrl: 'https://distinkt.co/talent/agreement-complete'
  });
}

export async function createCreatorAgreementSigningUrl(name: string, email: string): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CREATOR,
    signerName: name,
    signerEmail: email,
    signerRole: 'Creator',
    redirectUrl: 'https://distinkt.co/creator/agreement-complete'
  });
}

export async function createClientAgreementSigningUrl(name: string, email: string): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId: TEMPLATE_IDS.CLIENT,
    signerName: name,
    signerEmail: email,
    signerRole: 'Client',
    redirectUrl: 'https://distinkt.co/client/agreement-complete'
  });
}