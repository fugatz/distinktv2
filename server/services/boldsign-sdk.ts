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
  DIRECTOR: process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d',
  CREATOR: process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || 'd7e53a2e-659c-416b-80e9-ef6c7d7e97e3'
};

interface SigningLink {
  signerEmail: string;
  signerName: string;
  signerRole: string;
  signingUrl: string;
}

interface DocumentResponse {
  documentId: string;
  signingLinks: SigningLink[];
  embeddedSigningUrl?: string;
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
    const templateId = TEMPLATE_IDS.CREATOR;

    const payload = {
      templateId,
      title: 'Creator Agreement',
      message: 'Please review and sign this agreement.',
      signers: [
        {
          role: 'Creator',
          name: creatorData.name,
          emailAddress: creatorData.email,
          signerType: 'Embedded',
          redirectUrl: 'https://example.com/thank-you'
        },
        {
          role: 'Agency',
          name: 'Distinkt Admin',
          emailAddress: 'admin@distinkt.co',
          signerType: 'Remote'
        }
      ],
      isEmbeddedSigning: true,
      displayOrder: true,
      isOrderSigner: true,
      sendViewOption: 'Send'
    };

    const response = await fetch(`${this.baseUrl}/v1/template/send`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('BoldSign error:', errorBody);
      throw new Error(`BoldSign API error: ${response.statusText}`);
    }

    const data = await response.json() as any;
    
    // Extract signing links from response
    const signingLinks: SigningLink[] = [];
    if (data.signingLinks && Array.isArray(data.signingLinks)) {
      data.signingLinks.forEach((link: any) => {
        signingLinks.push({
          signerEmail: link.signerEmail,
          signerName: link.signerName || creatorData.name,
          signerRole: link.signerRole || 'Creator',
          signingUrl: link.signingUrl
        });
      });
    }

    // Find the Creator's signing URL for embedded signing
    const creatorSigningLink = signingLinks.find(link => link.signerRole === 'Creator');
    
    return {
      documentId: data.documentId,
      signingLinks,
      embeddedSigningUrl: creatorSigningLink?.signingUrl
    };
    log.info('Creating creator agreement document', { email: creatorData.email });

    if (!this.isConfigured()) {
      throw new Error('BoldSign service not configured');
    }

    try {
      const templateId = TEMPLATE_IDS.CREATOR;
      
      log.info('Step 1: Creating document from template', { 
        templateId,
        creatorEmail: creatorData.email,
        creatorName: creatorData.name
      });

      // Step 1: Create document from template using correct BoldSign endpoint
      const createDocumentPayload = {
        templateId: templateId,
        title: "Creator Agreement",
        signers: [
          {
            role: "Creator",
            name: creatorData.name,
            emailAddress: creatorData.email,
            signerType: "Signer",
            redirectUrl: `${process.env.BASE_URL || 'https://distinkt.co'}/creator/agreement/complete`
          },
          {
            role: "Admin", 
            name: "Distinkt Admin",
            emailAddress: "admin@distinkt.co",
            signerType: "Signer",
            redirectUrl: `${process.env.BASE_URL || 'https://distinkt.co'}/admin/agreements`
          }
        ]
      };

      const createResponse = await fetch(`${this.baseUrl}/v1/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(createDocumentPayload)
      });

      if (!createResponse.ok) {
        const errorText = await createResponse.text();
        log.error('BoldSign create document error', { status: createResponse.status, error: errorText });
        throw new Error(`BoldSign create document error: ${createResponse.status} - ${errorText}`);
      }

      const createResult: any = await createResponse.json();
      
      if (!createResult || !createResult.documentId) {
        throw new Error('Failed to create document from template - no document ID returned');
      }

      const documentId = createResult.documentId;
      log.info('Step 1 complete: Document created', { documentId });

      // Step 2: Get embedded signing URL for creator
      log.info('Step 2: Getting embedded signing URL', { documentId });

      const embeddedResponse = await fetch(`${this.baseUrl}/v1/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentId: documentId,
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

      log.info('Creator agreement flow complete', { 
        documentId,
        embeddedUrl: embeddedData.signLink
      });

      return {
        documentId: documentId,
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