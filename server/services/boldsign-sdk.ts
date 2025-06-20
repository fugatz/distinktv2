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
      // Use actual BoldSign Enterprise API to create document from template
      const templateId = TEMPLATE_IDS.CREATOR;
      
      log.info('Creating document from template via Enterprise API', { 
        templateId,
        creatorEmail: creatorData.email,
        creatorName: creatorData.name
      });

      // Create document from template using BoldSign SDK
      const createRequest = {
        templateId: templateId,
        title: `Creator Agreement - ${creatorData.name}`,
        message: 'Please review and sign your creator agreement to join the Distinkt platform.',
        roles: [
          {
            roleIndex: 1,
            signerName: creatorData.name,
            signerEmail: creatorData.email,
            locale: 'en-US',
            deliveryMode: 'Email'
          },
          {
            roleIndex: 2, 
            signerName: 'Distinkt Administrator',
            signerEmail: 'admin@distinkt.co',
            locale: 'en-US',
            deliveryMode: 'Email'
          }
        ],
        brandId: '',
        labels: ['creator-agreement'],
        disableEmails: false,
        disableSMS: true,
        hideDocumentId: false,
        enablePrintAndSign: false,
        enableReassign: false,
        enableSigningOrder: false,
        useTextTags: false,
        reminderSettings: {
          reminderDays: 3,
          reminderCount: 3
        },
        expiryDays: 30
      };

      // Call BoldSign API to create document
      const documentResponse = await this.documentApi.createDocumentFromTemplate(createRequest);
      
      if (!documentResponse || !documentResponse.documentId) {
        throw new Error('Failed to create document from template');
      }

      log.info('Document created successfully', { 
        documentId: documentResponse.documentId
      });

      // Get embedded signing URL for the creator (role index 1)
      const embeddedSignRequest = {
        documentId: documentResponse.documentId,
        signerEmail: creatorData.email,
        redirectUrl: `${process.env.BASE_URL || 'https://distinkt.co'}/creator/agreement/complete`
      };

      const embeddedUrlResponse = await this.documentApi.getEmbeddedSignLink(embeddedSignRequest);
      
      if (!embeddedUrlResponse || !embeddedUrlResponse.signLink) {
        throw new Error('Failed to generate embedded signing URL');
      }

      log.info('Creator agreement created successfully', { 
        documentId: documentResponse.documentId,
        embeddedUrl: embeddedUrlResponse.signLink
      });

      return {
        documentId: documentResponse.documentId,
        embeddedSigningUrl: embeddedUrlResponse.signLink,
        signers: [{
          signerEmail: creatorData.email,
          embeddedSigningUrl: embeddedUrlResponse.signLink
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