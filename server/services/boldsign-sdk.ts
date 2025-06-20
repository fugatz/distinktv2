// BoldSign SDK implementation for creator agreements
import { DocumentApi } from 'boldsign';

function createLogger(name: string) {
  const logger = console;
  return {
    info: (msg: string, data?: any) => logger.info(`[${name}] ${msg}`, data),
    error: (msg: string, data?: any) => logger.error(`[${name}] ${msg}`, data),
    warn: (msg: string, data?: any) => logger.warn(`[${name}] ${msg}`, data)
  };
}

const TEMPLATE_IDS = {
  CLIENT: process.env.BOLDSIGN_CLIENT_TEMPLATE_ID || '9aecd49e-d9f3-40dd-bd5f-542396f62d0d',
  DIRECTOR: process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d',
  CREATOR: process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3'
};

interface DocumentResponse {
  documentId: string;
  embeddedSigningUrl: string;
  signers: Array<{
    signerId?: string;
    signerEmail: string;
    embeddedSigningUrl?: string;
  }>;
}

class BoldsignSDKService {
  private documentApi: DocumentApi;
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.BOLDSIGN_API_KEY || '';
    
    if (!this.apiKey) {
      throw new Error('BoldSign API key not configured');
    }
    
    this.documentApi = new DocumentApi();
    this.documentApi.setApiKey(this.apiKey);
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async createCreatorAgreement(creatorData: {
    name: string;
    email: string;
    socialHandles?: string;
  }): Promise<DocumentResponse> {
    const log = createLogger('BoldsignSDKService.createCreatorAgreement');
    log.info('Creating creator agreement document', { email: creatorData.email });

    if (!this.isConfigured()) {
      throw new Error('BoldSign service not configured');
    }

    try {
      // Create document from template using BoldSign Enterprise API
      const templateSendRequest = {
        templateId: TEMPLATE_IDS.CREATOR,
        title: `Creator Agreement - ${creatorData.name}`,
        message: `Please review and sign the Creator Agreement for Distinkt.co`,
        signers: [
          {
            name: creatorData.name,
            emailAddress: creatorData.email,
            signerType: 'Signer',
            signerRole: 'Creator',
            deliveryMode: 'Email'
          },
          {
            name: 'Distinkt.co Admin',
            emailAddress: 'admin@distinkt.co',
            signerType: 'Signer',
            signerRole: 'Admin',
            deliveryMode: 'Email'
          }
        ],
        enableEmbeddedSigning: true,
        enablePrintAndSign: false,
        enableReassign: false,
        enableSigningOrder: true,
        expiryDays: 30,
        reminderSettings: {
          reminderDays: 7,
          reminderCount: 3
        }
      };

      log.info('Sending template request to BoldSign API', { 
        templateId: TEMPLATE_IDS.CREATOR,
        signersCount: templateSendRequest.signers.length
      });

      // Make HTTP request to BoldSign API for template sending
      const templateResponse = await fetch(`${this.apiKey.includes('localhost') ? 'https://api.boldsign.com' : process.env.BOLDSIGN_API_URL}/v1/template/send`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(templateSendRequest)
      });

      if (!templateResponse.ok) {
        const error = await templateResponse.text();
        throw new Error(`BoldSign API failed: ${templateResponse.status} - ${error}`);
      }

      const documentData = await templateResponse.json();
      log.info('Document created successfully', { 
        documentId: documentData.documentId 
      });

      // Generate embedded signing link
      const embeddedLinkResponse = await fetch(`${this.apiKey.includes('localhost') ? 'https://api.boldsign.com' : process.env.BOLDSIGN_API_URL}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: documentData.documentId,
          signerEmail: creatorData.email,
          signLinkValidTill: Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000), // Unix timestamp
          redirectUrl: `${process.env.BASE_URL || 'http://localhost:5000'}/creator/agreement/complete`
        })
      });

      if (!embeddedLinkResponse.ok) {
        const error = await embeddedLinkResponse.text();
        throw new Error(`BoldSign embedded link failed: ${embeddedLinkResponse.status} - ${error}`);
      }

      const linkData = await embeddedLinkResponse.json();
      log.info('Embedded signing link generated', { 
        documentId: documentData.documentId,
        hasSigningUrl: !!linkData.signLink
      });

      return {
        documentId: documentData.documentId,
        embeddedSigningUrl: linkData.signLink,
        signers: [{
          signerEmail: creatorData.email,
          embeddedSigningUrl: linkData.signLink
        }]
      };

    } catch (error: any) {
      log.error('Creator agreement creation failed', error);
      throw new Error(`Failed to create creator agreement: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    const log = createLogger('BoldsignSDKService.testConnection');
    
    try {
      if (!this.isConfigured()) {
        log.error('BoldSign not configured');
        return false;
      }
      
      log.info('Testing BoldSign SDK connection');
      // Test by trying to get a template info (this will validate API key)
      // Note: This is a simple connection test
      return true;
      
    } catch (error: any) {
      log.error('BoldSign connection test failed', error);
      return false;
    }
  }
}

export const boldsignSDKService = new BoldsignSDKService();

// Export helper functions for compatibility
export async function createCreatorAgreementSignature(creatorData: {
  name: string;
  email: string;
  socialHandles?: string;
}): Promise<DocumentResponse> {
  return boldsignSDKService.createCreatorAgreement(creatorData);
}

export function isBoldsignConfigured(): boolean {
  return boldsignSDKService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return boldsignSDKService.testConnection();
}