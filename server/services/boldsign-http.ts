import { logger } from '../utils/logger';
import { getTemplateDocumentId } from './boldsign-template-discovery';

function createLogger(name: string) {
  return {
    info: (msg: string, data?: any) => logger.info(`[${name}] ${msg}`, data),
    error: (msg: string, data?: any) => logger.error(`[${name}] ${msg}`, data),
    warn: (msg: string, data?: any) => logger.warn(`[${name}] ${msg}`, data)
  };
}

// Legacy HTTP implementation - deprecated in favor of boldsign-sdk.ts
const BOLDSIGN_BASE_URL = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';

// Dynamic template ID resolution using documentId (per BoldSign support guidance)
async function getTemplateId(templateType: 'client' | 'director' | 'talent' | 'creator'): Promise<string> {
  const documentId = await getTemplateDocumentId(templateType);
  
  if (!documentId) {
    // Fallback to environment variables for backward compatibility
    const fallbackIds = {
      CLIENT: process.env.BOLDSIGN_CLIENT_TEMPLATE_ID,
      DIRECTOR: process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      TALENT: process.env.BOLDSIGN_TALENT_TEMPLATE_ID,
      CREATOR: process.env.BOLDSIGN_CREATOR_TEMPLATE_ID
    };
    
    const fallbackId = fallbackIds[templateType.toUpperCase() as keyof typeof fallbackIds];
    
    if (fallbackId) {
      logger.warn(`Using fallback template ID for ${templateType}`, { fallbackId });
      return fallbackId;
    }
    
    throw new Error(`No template documentId found for type: ${templateType}`);
  }
  
  return documentId;
}

interface DocumentResponse {
  documentId: string;
  embeddedSigningUrl: string;
  signers: Array<{
    signerId?: string;
    signerEmail: string;
    embeddedSigningUrl?: string;
  }>;
}

class BoldsignHTTPService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.BOLDSIGN_API_KEY || '';
    this.baseUrl = BOLDSIGN_BASE_URL;
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async createCreatorAgreement(creatorData: {
    name: string;
    email: string;
    socialHandles?: string;
  }): Promise<DocumentResponse> {
    const log = createLogger('BoldsignHTTPService.createCreatorAgreement');
    log.info('Creating creator agreement document', { email: creatorData.email });

    if (!this.isConfigured()) {
      log.warn('BoldSign not configured, returning mock response');
      return {
        documentId: `mock-creator-${Date.now()}`,
        embeddedSigningUrl: `https://mock-signing-url.com/creator/${Date.now()}`,
        signers: []
      };
    }

    try {
      // Get correct templateId using documentId (per BoldSign support guidance)
      const templateId = await getTemplateId('creator');
      
      const requestBody = {
        templateId,
        title: `Creator Agency Agreement - ${creatorData.name}`,
        message: 'Please review and sign the creator agency agreement to complete your registration.',
        signers: [{
          name: creatorData.name,
          emailAddress: creatorData.email,
          signerType: 'Signer',
          signerRole: 'Signer',
          deliveryMode: 'Email'
        }],
        enableEmbeddedSigning: true,
        hideDocumentId: false,
        redirectUrl: 'https://distinkt.co/creator/onboarding'
      };

      log.info('Sending template request to BoldSign', { templateId: TEMPLATE_IDS.CREATOR });

      const response = await fetch(`${this.baseUrl}/v1/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      log.info('BoldSign API response received', { status: response.status });

      if (!response.ok) {
        const errorText = await response.text();
        log.error('BoldSign API error', { status: response.status, error: errorText });
        throw new Error(`BoldSign API failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      log.info('Creator agreement created successfully', { documentId: result.documentId });

      // Get embedded signing link using the proper API endpoint
      try {
        const embeddedResponse = await fetch(`${this.baseUrl}/v1/document/getEmbeddedSignLink?documentId=${result.documentId}&signerEmail=${encodeURIComponent(creatorData.email)}`, {
          method: 'GET',
          headers: {
            'X-API-KEY': this.apiKey,
            'Accept': 'application/json'
          }
        });

        if (embeddedResponse.ok) {
          const embeddedResult = await embeddedResponse.json();
          log.info('Embedded signing link generated successfully', { documentId: result.documentId });
          
          return {
            documentId: result.documentId,
            embeddedSigningUrl: embeddedResult.signLink,
            signers: [{
              signerEmail: creatorData.email,
              embeddedSigningUrl: embeddedResult.signLink
            }]
          };
        } else {
          const errorText = await embeddedResponse.text();
          log.warn('Failed to get embedded signing link, using fallback URL', { error: errorText });
          
          // Fallback to basic signing URL if embedded link fails
          const fallbackUrl = `https://app.boldsign.com/document/sign/?documentId=${result.documentId}`;
          return {
            documentId: result.documentId,
            embeddedSigningUrl: fallbackUrl,
            signers: [{
              signerEmail: creatorData.email,
              embeddedSigningUrl: fallbackUrl
            }]
          };
        }
      } catch (embeddedError: any) {
        log.error('Error generating embedded signing link', embeddedError);
        // Fallback to basic signing URL
        const fallbackUrl = `https://app.boldsign.com/document/sign/?documentId=${result.documentId}`;
        return {
          documentId: result.documentId,
          embeddedSigningUrl: fallbackUrl,
          signers: [{
            signerEmail: creatorData.email,
            embeddedSigningUrl: fallbackUrl
          }]
        };
      }
    } catch (error: any) {
      log.error('Creator agreement creation failed', error);
      throw new Error(`Failed to create creator agreement: ${error?.message || 'Unknown error'}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/v1/document/list?Page=1&PageSize=1`, {
        method: 'GET',
        headers: {
          'X-API-KEY': this.apiKey,
          'Accept': 'application/json'
        }
      });
      return response.ok;
    } catch (error) {
      logger.error('BoldSign connection test failed:', error);
      return false;
    }
  }
}

export const boldsignHTTPService = new BoldsignHTTPService();

export async function createCreatorAgreementSignature(
  creatorData: { name: string; email: string; socialHandles?: string }
): Promise<DocumentResponse> {
  return boldsignHTTPService.createCreatorAgreement(creatorData);
}

export function isBoldsignConfigured(): boolean {
  return boldsignHTTPService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return boldsignHTTPService.testConnection();
}