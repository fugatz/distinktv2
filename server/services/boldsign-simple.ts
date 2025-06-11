import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger';

// Simple Boldsign service using direct HTTP requests with correct authentication
const BOLDSIGN_BASE_URL = 'https://api.boldsign.com/v1';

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

  constructor() {
    this.config = {
      apiKey: process.env.BOLDSIGN_API_KEY || '',
      baseUrl: BOLDSIGN_BASE_URL
    };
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
      const params = new URLSearchParams({
        documentId,
        signerEmail
      });
      
      if (redirectUrl) {
        params.append('redirectUrl', redirectUrl);
      }

      const response = await this.makeRequest(`/document/getEmbeddedSignLink?${params}`);
      const result = await response.json();
      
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
    // Use your specific client template ID
    const templateId = process.env.BOLDSIGN_CLIENT_TEMPLATE_ID || '9aecd49e-d9f3-40dd-bd5f-542396f62d0d';
    
    const request = {
      templateId: templateId,
      title: `Client Agreement - ${name}`,
      message: 'Please review and sign the client agreement to proceed with your project.',
      roles: [{
        roleIndex: 1,
        signerName: name,
        signerEmail: email
      }],
      enableSigningOrder: false,
      hideDocumentId: false
    };

    if (redirectUrl) {
      request['redirectUrl'] = redirectUrl;
    }

    logger.info('Creating document from template', { templateId, name, email });

    // Create document from template using correct endpoint
    const response = await fetch(`${boldsignService['config'].baseUrl}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': boldsignService['config'].apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Template send failed', { status: response.status, error: errorText });
      throw new Error(`Failed to create document from template: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    logger.info('Document created from template', { documentId: result.documentId });

    // Get embedded signing URL
    const embeddedSigningUrl = await boldsignService.getEmbeddedSigningUrl(
      result.documentId, 
      email, 
      redirectUrl
    );

    return {
      documentId: result.documentId,
      embeddedSigningUrl
    };
  } catch (error) {
    logger.error('Error creating client agreement signature:', error);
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
    // Use Boldsign template instead of local file
    const templateId = process.env.BOLDSIGN_TALENT_TEMPLATE_ID || 'f7755aff-c142-48df-b639-52fa01d5670d';
    
    const request = {
      templateId: templateId,
      title: `Director Agreement - ${name}`,
      message: 'Please review and sign the director agreement to join our platform.',
      roles: [{
        roleIndex: 1,
        signerName: name,
        signerEmail: email
      }],
      enableSigningOrder: false,
      hideDocumentId: false
    };

    if (redirectUrl) {
      request['redirectUrl'] = redirectUrl;
    }

    logger.info('Creating director document from template', { templateId, name, email });

    // Create document from template
    const response = await fetch(`${boldsignService['config'].baseUrl}/template/send`, {
      method: 'POST',
      headers: {
        'X-API-KEY': boldsignService['config'].apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('Director template send failed', { status: response.status, error: errorText });
      throw new Error(`Failed to create director document from template: ${response.status} ${errorText}`);
    }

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
  } catch (error) {
    logger.error('Error creating director agreement signature:', error);
    throw error;
  }
}

// Export helper functions for testing API connectivity
export function isBoldsignConfigured(): boolean {
  return boldsignService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return await boldsignService.testConnection();
}
  return boldsignService.isConfigured();
}

export async function testBoldsignConnection(): Promise<boolean> {
  return boldsignService.testConnection();
}