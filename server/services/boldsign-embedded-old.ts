import { TemplateApi, EmbeddedSendTemplateFormRequest, Role } from 'boldsign';

const BOLDSIGN_API_KEY = process.env.BOLDSIGN_API_KEY;

if (!BOLDSIGN_API_KEY) {
  throw new Error('BOLDSIGN_API_KEY environment variable is required');
}

// Initialize the BoldSign Template API
const templateApi = new TemplateApi();
templateApi.setApiKey(BOLDSIGN_API_KEY);

interface EmbeddedSigningRequest {
  templateId: string;
  signerName: string;
  signerEmail: string;
  signerRole: string;
  redirectUrl?: string;
}

// Template IDs for different agreement types
const TEMPLATE_IDS = {
  TALENT: '6225f0b2-01c8-45a0-9721-4165cc700011', // For directors, editors, photographers
  CREATOR: 'cdba9b15-5141-4a47-8bbc-cfe7d4fc3c38', // For creators/content creators
  CLIENT: 'f7755aff-c142-48df-b639-52fa01d5670d'  // For clients
};

interface EmbeddedSigningResponse {
  success: boolean;
  sendUrl?: string;
  documentId?: string;
  error?: string;
}

export async function createEmbeddedSigningUrl(request: EmbeddedSigningRequest): Promise<EmbeddedSigningResponse> {
  try {
    console.log('Creating embedded signing URL with BoldSign SDK...');
    console.log('Template ID:', request.templateId);
    console.log('Signer:', request.signerName, request.signerEmail);
    console.log('Role:', request.signerRole);

    // Create the role for the signer
    const role = new Role();
    role.roleIndex = 1;
    role.signerName = request.signerName;
    role.signerEmail = request.signerEmail;
    role.signerRole = request.signerRole; // Must match the template role exactly

    // Create the embedded request
    const embeddedRequest = new EmbeddedSendTemplateFormRequest();
    embeddedRequest.roles = [role];
    embeddedRequest.redirectUrl = request.redirectUrl || 'https://distinkt.co/talent/agreement-complete';
    embeddedRequest.showToolbar = true;
    embeddedRequest.sendViewOption = EmbeddedSendTemplateFormRequest.SendViewOptionEnum.FillingPage;

    console.log('Sending request to BoldSign template API...');
    
    // Send the embedded template request
    const result = await templateApi.createEmbeddedRequestUrl(request.templateId, embeddedRequest);
    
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

    // Create the embedded signing URL
    const result = await templateApi.createEmbeddedRequestUrlTemplate(request.templateId, embeddedRequest);

    console.log('✅ BoldSign embedded signing URL created successfully');
    console.log('Send URL:', result.sendUrl);

    return {
      success: true,
      sendUrl: result.sendUrl,
      documentId: result.documentId
    };

  } catch (error: any) {
    console.error('❌ BoldSign embedded signing failed:', error);
    
    // Log detailed error information
    if (error.response?.body) {
      console.error('Response body:', error.response.body);
    }
    if (error.response?.statusCode) {
      console.error('Status code:', error.response.statusCode);
    }

    return {
      success: false,
      error: error.message || 'Failed to create embedded signing URL'
    };
  }
}

// Function specifically for talent agreements
export async function createTalentAgreementSigningUrl(
  signerName: string,
  signerEmail: string,
  templateId: string = '6225f0b2-01c8-45a0-9721-4165cc700011' // Default template from accessible list
): Promise<EmbeddedSigningResponse> {
  return createEmbeddedSigningUrl({
    templateId,
    signerName,
    signerEmail,
    signerRole: 'Talent', // This must match the role name in the BoldSign template
    redirectUrl: 'https://distinkt.co/talent/agreement-complete'
  });
}

// Function to test with different template IDs and role names
export async function testEmbeddedSigning(
  signerName: string,
  signerEmail: string
): Promise<{ templateId: string; roleAttempt: string; result: EmbeddedSigningResponse }[]> {
  const accessibleTemplates = [
    '6225f0b2-01c8-45a0-9721-4165cc700011',
    'f235d0ff-132a-4152-962f-714dd57486de',
    '39f1c84f-999e-4bd4-978c-33b0d0e5e9aa'
  ];

  const roleNames = ['Talent', 'Signer', 'Creator', 'Recipient', 'Party1', 'Signer 1'];
  const results = [];

  for (const templateId of accessibleTemplates) {
    for (const roleName of roleNames) {
      try {
        console.log(`Testing template ${templateId} with role "${roleName}"`);
        
        const result = await createEmbeddedSigningUrl({
          templateId,
          signerName,
          signerEmail,
          signerRole: roleName
        });

        results.push({
          templateId,
          roleAttempt: roleName,
          result
        });

        // If successful, we can stop testing this template
        if (result.success) {
          console.log(`✅ Success with template ${templateId} and role "${roleName}"`);
          break;
        }

      } catch (error) {
        console.log(`❌ Failed: template ${templateId} with role "${roleName}":`, error.message);
        results.push({
          templateId,
          roleAttempt: roleName,
          result: {
            success: false,
            error: error.message
          }
        });
      }
    }
  }

  return results;
}