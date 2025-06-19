import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger';
import { DocumentApi } from 'boldsign';

// Simple Boldsign service using direct HTTP requests with correct authentication
const BOLDSIGN_BASE_URL = 'https://api.boldsign.com/v1';

// Template IDs for different agreement types
const TEMPLATE_IDS = {
  CLIENT: process.env.BOLDSIGN_CLIENT_TEMPLATE_ID || '9aecd49e-d9f3-40dd-bd5f-542396f62d0d',
  DIRECTOR: process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d',
  CREATOR: process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || '' // Will be set after template creation
};

interface BoldsignConfig {
  apiKey: string;
  baseUrl: string;
}

interface SignerInfo {
  name: string;
  emailAddress: string;
  signerType: 'Signer' | 'Reviewer' | 'CC';
  signerOrder: number;
}

interface SendForSignRequest {
  title: string;
  message?: string;
  signers: SignerInfo[];
  files: {
    fileName: string;
    fileData: string; // Base64 encoded
  }[];
  enableSigningOrder: boolean;
  redirectUrl?: string;
}

interface DocumentResponse {
  documentId: string;
  signers: Array<{
    signerId: string;
    signerEmail: string;
    embeddedSigningUrl?: string;
  }>;
}

interface DocumentStatus {
  documentId: string;
  title: string;
  status: 'Draft' | 'InProgress' | 'Completed' | 'Declined' | 'Expired' | 'Revoked';
  signers: Array<{
    signerEmail: string;
    signerStatus: 'NotSigned' | 'Signed' | 'Declined';
  }>;
}

class BoldsignService {
  private config: BoldsignConfig;

  private documentApi: DocumentApi;

  constructor() {
    this.config = {
      apiKey: process.env.BOLDSIGN_API_KEY || '',
      baseUrl: BOLDSIGN_BASE_URL
    };
    
    // Initialize DocumentApi for embedded signing
    this.documentApi = new DocumentApi();
    this.documentApi.setApiKey(this.config.apiKey);
  }

  private getHeaders(): Record<string, string> {
    return {
      'X-API-KEY': this.config.apiKey,
      'Content-Type': 'application/json'
    };
  }

  private getMultipartHeaders(): Record<string, string> {
    return {
      'X-API-KEY': this.config.apiKey
    };
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${this.config.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Boldsign API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response;
  }

  async createDocument(request: SendForSignRequest): Promise<DocumentResponse> {
    try {
      logger.info('Creating Boldsign document', { title: request.title });

      // Create FormData for multipart request
      const formData = new FormData();
      
      // Add document metadata
      formData.append('Title', request.title);
      if (request.message) {
        formData.append('Message', request.message);
      }
      formData.append('EnableSigningOrder', request.enableSigningOrder.toString());
      if (request.redirectUrl) {
        formData.append('RedirectUrl', request.redirectUrl);
      }

      // Add signers
      request.signers.forEach((signer, index) => {
        formData.append(`Signers[${index}].Name`, signer.name);
        formData.append(`Signers[${index}].EmailAddress`, signer.emailAddress);
        formData.append(`Signers[${index}].SignerType`, signer.signerType);
        formData.append(`Signers[${index}].SignerOrder`, signer.signerOrder.toString());
      });

      // Add files
      request.files.forEach((file, index) => {
        const buffer = Buffer.from(file.fileData, 'base64');
        const blob = new Blob([buffer], { type: 'application/pdf' });
        formData.append(`Files[${index}]`, blob, file.fileName);
      });

      const response = await fetch(`${this.config.baseUrl}/document/send`, {
        method: 'POST',
        headers: this.getMultipartHeaders(),
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create document: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      logger.info('Document created successfully', { documentId: result.documentId });
      
      return result;
    } catch (error) {
      logger.error('Error creating Boldsign document:', error);
      throw error;
    }
  }

  async getEmbeddedSigningUrl(documentId: string, signerEmail: string, redirectUrl?: string): Promise<string> {
    try {
      logger.info('Getting embedded signing URL via REST API', { documentId, signerEmail });

      const requestBody = {
        documentId,
        signerEmail,
        redirectUrl: redirectUrl || 'https://distinkt.co/agreements/complete',
        signLinkValidTill: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
        locale: 'EN'
      };

      const response = await fetch(`${this.config.baseUrl}/document/getEmbeddedSignLink`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.config.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Failed to get embedded signing URL', { 
          status: response.status, 
          error: errorText 
        });
        throw new Error(`Failed to get embedded signing URL: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      logger.info('Embedded signing URL retrieved', { documentId, url: result.signLink });
      
      return result.signLink;
    } catch (error) {
      logger.error('Error getting embedded signing URL:', error);
      throw error;
    }
  }

  async getDocumentStatus(documentId: string): Promise<DocumentStatus> {
    try {
      const response = await this.makeRequest(`/document/properties?documentId=${documentId}`);
      const result = await response.json();
      
      return {
        documentId: result.documentId,
        title: result.title,
        status: result.status,
        signers: result.signers || []
      };
    } catch (error) {
      logger.error('Error getting document status:', error);
      throw error;
    }
  }

  async downloadDocument(documentId: string): Promise<Buffer> {
    try {
      const response = await this.makeRequest(`/document/download?documentId=${documentId}`);
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      logger.error('Error downloading document:', error);
      throw error;
    }
  }

  async cancelDocument(documentId: string, reason?: string): Promise<void> {
    try {
      const body = JSON.stringify({
        documentId,
        message: reason || 'Document cancelled'
      });

      await this.makeRequest('/document/revoke', {
        method: 'POST',
        body
      });

      logger.info('Document cancelled successfully', { documentId });
    } catch (error) {
      logger.error('Error cancelling document:', error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await this.makeRequest('/document/list?Page=1&PageSize=1');
      return response.ok;
    } catch (error) {
      logger.error('Boldsign connection test failed:', error);
      return false;
    }
  }

  async createCreatorAgreement(creatorData: {
    name: string;
    email: string;
    socialHandles: string;
  }): Promise<DocumentResponse> {
    try {
      logger.info('Creating creator agreement document', { email: creatorData.email });

      if (!TEMPLATE_IDS.CREATOR) {
        // Create document without template using HTML content
        return await this.createCreatorAgreementFromHTML(creatorData);
      }

      const requestBody = {
        templateId: TEMPLATE_IDS.CREATOR,
        title: `Creator Agency Agreement - ${creatorData.name}`,
        message: 'Please review and sign the creator agency agreement to complete your registration.',
        roles: [{
          roleIndex: 1,
          signerName: creatorData.name,
          signerEmail: creatorData.email,
          formFields: [{
            id: 'creator_name',
            value: creatorData.name
          }, {
            id: 'creator_email', 
            value: creatorData.email
          }, {
            id: 'social_handles',
            value: creatorData.socialHandles
          }, {
            id: 'agreement_date',
            value: new Date().toLocaleDateString()
          }]
        }],
        enableSigningOrder: false,
        hideDocumentId: false,
        redirectUrl: 'https://distinkt.co/creator/dashboard?agreement=completed'
      };

      const response = await fetch(`${this.config.baseUrl}/template/createDocument`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.config.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Failed to create creator agreement document', { 
          status: response.status, 
          error: errorText 
        });
        throw new Error(`Failed to create creator agreement: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      logger.info('Creator agreement document created successfully', { documentId: result.documentId });
      
      return result;
    } catch (error) {
      logger.error('Error creating creator agreement document:', error);
      throw error;
    }
  }

  private async createCreatorAgreementFromHTML(creatorData: {
    name: string;
    email: string;
    socialHandles: string;
  }): Promise<DocumentResponse> {
    try {
      // Read the creator agreement HTML template
      const templatePath = path.join(process.cwd(), 'public', 'agreements', 'creator-agreement.html');
      let htmlContent = fs.readFileSync(templatePath, 'utf8');
      
      // Replace placeholders with actual data
      htmlContent = htmlContent
        .replace(/{{CREATOR_NAME}}/g, creatorData.name)
        .replace(/{{CREATOR_EMAIL}}/g, creatorData.email)
        .replace(/{{SOCIAL_HANDLES}}/g, creatorData.socialHandles)
        .replace(/{{DATE}}/g, new Date().toLocaleDateString());

      // Convert HTML to base64
      const htmlBase64 = Buffer.from(htmlContent, 'utf8').toString('base64');

      // Use multipart/form-data format for BoldSign API
      const formData = new FormData();
      formData.append('Title', `Creator Agency Agreement - ${creatorData.name}`);
      formData.append('Message', 'Please review and sign the creator agency agreement to complete your registration.');
      formData.append('Signers[0].Name', creatorData.name);
      formData.append('Signers[0].EmailAddress', creatorData.email);
      formData.append('Signers[0].SignerType', 'Signer');
      formData.append('Signers[0].SignerOrder', '1');
      formData.append('EnableSigningOrder', 'false');
      
      // Add file as blob
      const htmlBlob = new Blob([htmlContent], { type: 'text/html' });
      formData.append('Files', htmlBlob, 'creator-agreement.html');

      const response = await fetch(`${this.config.baseUrl}/v1/document/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': this.config.apiKey
          // Don't set Content-Type for FormData - let browser set it with boundary
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Failed to create creator agreement document from HTML', { 
          status: response.status, 
          error: errorText 
        });
        throw new Error(`Failed to create creator agreement: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      logger.info('Creator agreement document created from HTML successfully', { documentId: result.documentId });
      
      return result;
    } catch (error) {
      logger.error('Error creating creator agreement document from HTML:', error);
      throw error;
    }
  }

  isConfigured(): boolean {
    return !!this.config.apiKey;
  }
}

// Export service instance
export const boldsignService = new BoldsignService();

// Helper functions for common operations
export async function createClientAgreementSignature(
  userId: number, 
  name: string, 
  email: string, 
  redirectUrl?: string
): Promise<{ documentId: string; embeddedSigningUrl: string }> {
  try {
    // Create a simple client agreement document without templates
    const clientAgreementContent = `
JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovUmVzb3VyY2VzIDw8Ci9Gb250IDQgMCISD4KPj4KL0NvbnRlbnRzIDUgMCBSCj4+CmVuZG9iago0IDAgb2JqCjw8Ci9GMSA2IDAgUgo+PgplbmRvYmoKNSAwIG9iago8PAovTGVuZ3RoIDQ0Cj4+CnN0cmVhbQpCVAovRjEgMTIgVGYKNzIgNzIwIFRkCihDbGllbnQgQWdyZWVtZW50KSBUagpFVApzdHJlYW0KZW5kb2JqCjYgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNDUgMDAwMDAgbiAKMDAwMDAwMDI3NyAwMDAwMCBuIAowMDAwMDAwMzcxIDAwMDAwIG4gCnRyYWlsZXIKPDwKL1NpemUgNwovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDY5CiUlRU9G
`;

    // Check if we have a valid template ID first
    const templateId = process.env.BOLDSIGN_CLIENT_TEMPLATE_ID;
    
    if (templateId && templateId.length > 10) {
      // Use template-based approach with correct Boldsign API format
      const request = {
        templateId: templateId,
        title: `Client Agreement - ${name}`,
        message: `Dear ${name}, please review and sign this client agreement to proceed with your project.`,
        roles: [{
          roleIndex: 1,
          signerName: name,
          signerEmail: email,
          signerOrder: 1
        }],
        enableSigningOrder: false,
        hideDocumentId: false
      };
      
      if (redirectUrl) {
        request['redirectUrl'] = redirectUrl;
      }
      
      logger.info('Creating document from template', { templateId, name, email });
      
      // Use the template/send endpoint for template-based documents
      const response = await fetch(`${boldsignService['config'].baseUrl}/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': boldsignService['config'].apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });
      
      if (response.ok) {
        const result = await response.json();
        logger.info('Document created from template', { documentId: result.documentId });
        
        const embeddedSigningUrl = await boldsignService.getEmbeddedSigningUrl(
          result.documentId, 
          email, 
          redirectUrl
        );
        
        return {
          documentId: result.documentId,
          embeddedSigningUrl
        };
      }
      
      // Template failed, fall back to PDF creation
      const errorText = await response.text();
      logger.warn('Template creation failed, falling back to PDF', { status: response.status, error: errorText });
    }
    
    // Convert base64 to Buffer for SDK compatibility  
    const pdfBuffer = Buffer.from(clientAgreementContent.trim(), 'base64');

    const request = {
      documentName: `Client Agreement - ${name}`,
      message: `Dear ${name}, please review and sign this client agreement to proceed with your project.`,
      recipients: [{
        recipientName: name,
        recipientEmail: email,
        role: 'Signer',
        enableEmbeddedSigning: true
      }],
      files: [{
        fileName: 'client-agreement.pdf',
        fileData: pdfBuffer
      }]
    };

    if (redirectUrl) {
      request['redirectUrl'] = redirectUrl;
    }

    logger.info('Creating client agreement document', { name, email });

    // Use raw REST API instead of SDK due to stream compatibility issues
    const config = {
      baseUrl: process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com',
      apiKey: process.env.BOLDSIGN_API_KEY!
    };

    // Create request payload with base64 encoded file
    const requestPayload = {
      documentName: request.documentName,
      message: request.message,
      signers: request.recipients,
      files: [{
        fileName: 'client-agreement.pdf',
        base64: pdfBuffer.toString('base64')
      }],
      redirectUrl: redirectUrl || 'https://distinkt.co/agreements/complete'
    };

    const response = await fetch(`${config.baseUrl}/v1/document/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': config.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Failed to create client agreement document', { 
        status: response.status, 
        error: errorText 
      });
      throw new Error(`Document creation failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    logger.info('Client agreement created successfully', { documentId: result.documentId, signers: result.signers });

    // Find the signer for embedded signing
    const signer = result.signers?.find((s: any) => s.signerEmail === email);
    if (!signer) {
      throw new Error('Signer not found in document creation response');
    }

    // Get embedded signing URL using REST API for client agreement
    const embeddedSigningUrlResponse = await fetch(`${config.baseUrl}/v1/document/getEmbeddedSignLink`, {
      method: 'POST',
      headers: {
        'X-API-KEY': config.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        documentId: result.documentId,
        signerEmail: email,
        redirectUrl: redirectUrl || 'https://distinkt.co/agreements/complete'
      })
    });

    if (!embeddedSigningUrlResponse.ok) {
      const errorText = await embeddedSigningUrlResponse.text();
      logger.error('Failed to get embedded signing URL for client', { 
        status: embeddedSigningUrlResponse.status, 
        error: errorText 
      });
      throw new Error(`Failed to get embedded signing URL: ${embeddedSigningUrlResponse.status} - ${errorText}`);
    }

    const embeddedResult = await embeddedSigningUrlResponse.json();
    const embeddedSigningUrl = embeddedResult.signLink;

    return {
      documentId: result.documentId,
      embeddedSigningUrl,
      signerId: signer.signerId
    };
  } catch (error) {
    logger.error('Error creating client agreement signature:', error);
    throw error;
  }
}

export async function createCreatorAgreementSignature(
  name: string,
  email: string,
  socialHandles: string,
  redirectUrl?: string
): Promise<{ documentId: string; embeddedSigningUrl: string }> {
  
  if (!boldsignService.isConfigured()) {
    throw new Error('BoldSign service not configured');
  }

  try {
    // Use the director template ID for creators (we can create a separate template later)
    const templateId = process.env.BOLDSIGN_DIRECTOR_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d';
    
    const request = {
      templateId: templateId,
      title: `Creator Agency Agreement - ${name}`,
      message: `Dear ${name}, please review and sign this creator agency agreement to complete your registration.`,
      roles: [{
        roleIndex: 1,
        signerName: name,
        signerEmail: email,
        signerOrder: 1
      }],
      enableSigningOrder: false,
      hideDocumentId: true
    };
    
    if (redirectUrl) {
      (request as any)['redirectUrl'] = redirectUrl;
    }
    
    logger.info('Creating creator document from template', { templateId, name, email });
    
    const response = await fetch(`${boldsignService['config'].baseUrl}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': boldsignService['config'].apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    });
    
    if (response.ok) {
      const result = await response.json();
      logger.info('Creator document created from template', { documentId: result.documentId });
      
      // Get embedded signing URL
      const embeddedUrl = await boldsignService.getEmbeddedSigningUrl(
        result.documentId,
        email,
        redirectUrl
      );

      return {
        documentId: result.documentId,
        embeddedSigningUrl: embeddedUrl
      };
    } else {
      const errorText = await response.text();
      logger.error('Failed to create creator document from template', { 
        status: response.status, 
        error: errorText 
      });
      throw new Error(`Failed to create creator agreement: ${response.status} ${response.statusText} - ${errorText}`);
    }
    
  } catch (error) {
    logger.error('Error creating creator agreement signature:', error);
    throw error;
  }
}

export async function createDirectorAgreementSignature(
  userId: number, 
  name: string, 
  email: string, 
  redirectUrl?: string
): Promise<{ documentId: string; embeddedSigningUrl: string }> {
  try {
    // Director agreement PDF content
    const directorAgreementContent = `
JVBERi0xLjQKMSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgMiAwIFIKPj4KZW5kb2JqCjIgMCBvYmoKPDwKL1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUl0KL0NvdW50IDEKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL1BhZ2UKL1BhcmVudCAyIDAgUgovTWVkaWFCb3ggWzAgMCA2MTIgNzkyXQovUmVzb3VyY2VzIDw8Ci9Gb250IDQgMCBSCj4+Ci9Db250ZW50cyA1IDAgUgo+PgplbmRvYmoKNCAwIG9iago8PAovRjEgNiAwIFIKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0xlbmd0aCA0Ngo+PgpzdHJlYW0KQlQKL0YxIDEyIFRmCjcyIDcyMCBUZAooRGlyZWN0b3IgQWdyZWVtZW50KSBUagpFVApzdHJlYW0KZW5kb2JqCjYgMCBvYmoKPDwKL1R5cGUgL0ZvbnQKL1N1YnR5cGUgL1R5cGUxCi9CYXNlRm9udCAvSGVsdmV0aWNhCj4+CmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyNDUgMDAwMDAgbiAKMDAwMDAwMDI3NyAwMDAwMCBuIAowMDAwMDAwMzczIDAwMDAwIG4gCnRyYWlsZXIKPDwKL1NpemUgNwovUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDcxCiUlRU9G
`;

    // Check if we have a valid template ID first
    const templateId = process.env.BOLDSIGN_DIRECTOR_TEMPLATE_ID;
    
    if (templateId && templateId.length > 10) {
      // Use template-based approach with correct Boldsign API format
      const request = {
        templateId: templateId,
        title: `Director Agreement - ${name}`,
        message: `Dear ${name}, please review and sign this director agreement to join our talent network.`,
        roles: [{
          roleIndex: 1,
          signerName: name,
          signerEmail: email,
          signerOrder: 1
        }],
        enableSigningOrder: false,
        hideDocumentId: false
      };
      
      if (redirectUrl) {
        request['redirectUrl'] = redirectUrl;
      }
      
      logger.info('Creating director document from template', { templateId, name, email });
      
      // Use the template/send endpoint for template-based documents
      const response = await fetch(`${boldsignService['config'].baseUrl}/template/send`, {
        method: 'POST',
        headers: {
          'X-API-KEY': boldsignService['config'].apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });
      
      if (response.ok) {
        const result = await response.json();
        logger.info('Director document created from template', { documentId: result.documentId });
        
        const embeddedSigningUrl = await boldsignService.getEmbeddedSigningUrl(
          result.documentId, 
          email, 
          redirectUrl
        );
        
        return {
          documentId: result.documentId,
          embeddedSigningUrl
        };
      }
      
      // Template failed, fall back to PDF creation
      const errorText = await response.text();
      logger.warn('Director template creation failed, falling back to PDF', { status: response.status, error: errorText });
    }
    
    // Convert base64 to Buffer for SDK compatibility
    const pdfBuffer = Buffer.from(directorAgreementContent.trim(), 'base64');

    const request = {
      documentName: `Director Agreement - ${name}`,
      message: `Dear ${name}, please review and sign this director agreement to join our talent network.`,
      recipients: [{
        recipientName: name,
        recipientEmail: email,
        role: 'Signer',
        enableEmbeddedSigning: true
      }],
      files: [{
        fileName: 'director-agreement.pdf',
        fileData: pdfBuffer
      }]
    };

    if (redirectUrl) {
      request['redirectUrl'] = redirectUrl;
    }

    logger.info('Creating director agreement document', { name, email });

    // Use raw REST API instead of SDK due to stream compatibility issues
    const config = {
      baseUrl: process.env.BOLDSIGN_API_URL || 'https://api.boldsign.com',
      apiKey: process.env.BOLDSIGN_API_KEY!
    };

    // Create request payload with base64 encoded file
    const requestPayload = {
      documentName: request.documentName,
      message: request.message,
      signers: request.recipients,
      files: [{
        fileName: 'director-agreement.pdf',
        base64: pdfBuffer.toString('base64')
      }],
      redirectUrl: redirectUrl || 'https://distinkt.co/agreements/complete'
    };

    const response = await fetch(`${config.baseUrl}/v1/document/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': config.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Failed to create director agreement document', { 
        status: response.status, 
        error: errorText 
      });
      throw new Error(`Document creation failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    logger.info('Director agreement created successfully', { documentId: result.documentId, signers: result.signers });

    // Find the signer for embedded signing
    const signer = result.signers?.find((s: any) => s.signerEmail === email);
    if (!signer) {
      throw new Error('Signer not found in document creation response');
    }

    // Get embedded signing URL using REST API for director agreement
    const embeddedSigningUrlResponse = await fetch(`${config.baseUrl}/v1/document/getEmbeddedSignLink`, {
      method: 'POST',
      headers: {
        'X-API-KEY': config.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        documentId: result.documentId,
        signerEmail: email,
        redirectUrl: redirectUrl || 'https://distinkt.co/agreements/complete'
      })
    });

    if (!embeddedSigningUrlResponse.ok) {
      const errorText = await embeddedSigningUrlResponse.text();
      logger.error('Failed to get embedded signing URL for director', { 
        status: embeddedSigningUrlResponse.status, 
        error: errorText 
      });
      throw new Error(`Failed to get embedded signing URL: ${embeddedSigningUrlResponse.status} - ${errorText}`);
    }

    const embeddedResult = await embeddedSigningUrlResponse.json();
    const embeddedSigningUrl = embeddedResult.signLink;

    return {
      documentId: result.documentId,
      embeddedSigningUrl,
      signerId: signer.signerId
    };
  } catch (error) {
    logger.error('Error creating director agreement signature:', error);
    throw error;
  }
}

// Helper functions for testing API connectivity

export function isBoldsignConfigured(): boolean {
  return boldsignService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return await boldsignService.testConnection();
}