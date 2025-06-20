// BoldSign SDK implementation for creator agreements
import fetch from 'node-fetch';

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
  TALENT: process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d',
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
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.BOLDSIGN_API_KEY || '';
    this.baseUrl = process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com';
    
    if (!this.apiKey) {
      throw new Error('BoldSign API key not configured');
    }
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
      const templateId = TEMPLATE_IDS.CREATOR;
      
      log.info('Creating document from template via Enterprise API', { 
        templateId,
        creatorEmail: creatorData.email,
        creatorName: creatorData.name
      });

      // Create document from template using BoldSign-compliant format
      const createRequest = {
        templateId: templateId,
        title: `Creator Agreement - ${creatorData.name}`,
        message: 'Please review and sign your creator agreement to join the Distinkt platform.',
        roles: [
          {
            roleIndex: 1,
            signerName: creatorData.name,
            signerEmail: creatorData.email,
            deliveryMode: 'Email',
            locale: 'EN'
          },
          {
            roleIndex: 2,
            signerName: 'Distinkt Administrator',
            signerEmail: 'admin@distinkt.co',
            deliveryMode: 'Email',
            locale: 'EN'
          }
        ],
        enableSigningOrder: false,
        hideDocumentId: false,
        enablePrintAndSign: false,
        enableReassign: false,
        reminderSettings: {
          reminderDays: 3,
          reminderCount: 2
        },
        expiryDays: 30
      };

      // Call BoldSign template send API
      const response = await fetch(`${this.baseUrl}/v1/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(createRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        log.error('BoldSign API error', { status: response.status, error: errorText });
        throw new Error(`BoldSign API error: ${response.status} - ${errorText}`);
      }

      const documentResponse: any = await response.json();
      
      if (!documentResponse || !documentResponse.documentId) {
        throw new Error('Failed to create document from template - no document ID returned');
      }

      log.info('Document created successfully', { 
        documentId: documentResponse.documentId
      });

      // Get embedded signing URL for the creator
      const embeddedResponse = await fetch(`${this.baseUrl}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: documentResponse.documentId,
          signerEmail: creatorData.email,
          redirectUrl: `${process.env.BASE_URL || 'https://distinkt.co'}/creator/agreement/complete`
        })
      });

      if (!embeddedResponse.ok) {
        const errorText = await embeddedResponse.text();
        log.error('BoldSign embedded URL error', { status: embeddedResponse.status, error: errorText });
        throw new Error(`Failed to get embedded signing URL: ${embeddedResponse.status} - ${errorText}`);
      }

      const embeddedData: any = await embeddedResponse.json();
      
      if (!embeddedData || !embeddedData.signLink) {
        throw new Error('Failed to generate embedded signing URL - no sign link returned');
      }

      log.info('Creator agreement created successfully', { 
        documentId: documentResponse.documentId,
        embeddedUrl: embeddedData.signLink
      });

      return {
        documentId: documentResponse.documentId,
        embeddedSigningUrl: embeddedData.signLink,
        signers: [{
          signerEmail: creatorData.email,
          embeddedSigningUrl: embeddedData.signLink
        }]
      };

    } catch (error: any) {
      log.error('Creator agreement creation failed', error);
      throw new Error(`Failed to create creator agreement: ${error.message}`);
    }
  }

  /**
   * Create a talent agreement document from template
   */
  async createTalentAgreement(talentData: {
    email: string;
    name: string;
  }): Promise<DocumentResponse> {
    const log = createLogger('BoldsignSDKService.createTalentAgreement');
    log.info('Creating talent agreement document', { email: talentData.email });

    if (!this.isConfigured()) {
      throw new Error('BoldSign service not configured');
    }

    try {
      const templateId = TEMPLATE_IDS.TALENT;
      
      log.info('Creating document from template via Enterprise API', { 
        templateId,
        talentEmail: talentData.email,
        talentName: talentData.name
      });

      // Create document from template using BoldSign-compliant format
      const createRequest = {
        templateId: templateId,
        title: `Talent Agreement - ${talentData.name}`,
        message: 'Please review and sign your talent agreement to join the Distinkt platform.',
        roles: [
          {
            roleIndex: 1,
            signerName: talentData.name,
            signerEmail: talentData.email,
            deliveryMode: 'Email',
            locale: 'EN'
          },
          {
            roleIndex: 2,
            signerName: 'Distinkt Administrator',
            signerEmail: 'admin@distinkt.co',
            deliveryMode: 'Email',
            locale: 'EN'
          }
        ],
        enableSigningOrder: false,
        hideDocumentId: false,
        enablePrintAndSign: false,
        enableReassign: false,
        reminderSettings: {
          reminderDays: 3,
          reminderCount: 2
        },
        expiryDays: 30
      };

      // Call BoldSign template send API
      const response = await fetch(`${this.baseUrl}/v1/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(createRequest)
      });

      if (!response.ok) {
        const errorText = await response.text();
        log.error('BoldSign API error', { status: response.status, error: errorText });
        throw new Error(`BoldSign API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json() as any;
      log.info('Talent agreement created successfully', { documentId: result.documentId });

      // Get embedded signing URL for the talent
      const embeddedResponse = await fetch(`${this.baseUrl}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: result.documentId,
          signerEmail: talentData.email,
          signLinkValidTill: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
        })
      });

      const embeddedData = await embeddedResponse.json() as any;
      
      return {
        documentId: result.documentId,
        embeddedSigningUrl: embeddedData.signLink,
        signers: [{
          signerEmail: talentData.email,
          embeddedSigningUrl: embeddedData.signLink
        }]
      };

    } catch (error: any) {
      log.error('Talent agreement creation failed', error);
      throw new Error(`Failed to create talent agreement: ${error.message}`);
    }
  }

  async testConnection(): Promise<boolean> {
    const log = createLogger('BoldsignSDKService.testConnection');
    
    try {
      if (!this.isConfigured()) {
        log.error('BoldSign not configured');
        return false;
      }
      
      log.info('Testing BoldSign API connection');
      
      // Test connection by making a simple API call
      const response = await fetch(`${this.baseUrl}/v1/template/list?PageSize=1`, {
        method: 'GET',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        log.info('BoldSign connection test successful');
        return true;
      } else {
        log.error('BoldSign connection test failed', { status: response.status });
        return false;
      }
      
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