import fs from 'fs';
import path from 'path';
import { DocumentApi, SendForSign, DocumentSigner, RequestFile } from 'boldsign';
import { logger } from '../utils/logger';

// Check if API key is available
if (!process.env.BOLDSIGN_API_KEY) {
  logger.warn('BOLDSIGN_API_KEY environment variable is not set. E-signature features will not work.');
}

// Initialize BoldSign API
const documentApi = new DocumentApi();
documentApi.setApiKey(process.env.BOLDSIGN_API_KEY || '');

export interface SignatureRecipient {
  name: string;
  email: string;
  role: 'signer' | 'cc' | 'witness';
  signingOrder?: number;
}

export interface EmbeddedSigningOptions {
  documentName: string;
  message?: string;
  redirectUrl?: string;
  expiry?: Date;
  fileBuffer: Buffer;
  signers: SignatureRecipient[];
}

/**
 * Creates an embedded signing URL for a client agreement
 */
export async function createClientAgreementSignature(userId: number, name: string, email: string, redirectUrl?: string) {
  try {
    logger.info(`Creating client agreement signature request for user ${userId} (${email})`);

    // Get agreement template path
    const agreementPath = path.join(process.cwd(), 'public', 'agreements', 'client', 'agreement-v1.0.pdf');
    
    if (!fs.existsSync(agreementPath)) {
      throw new Error('Client agreement template not found');
    }

    // Read the agreement file
    const fileContent = fs.readFileSync(agreementPath);
    
    // Get current date for agreement naming
    const currentDate = new Date().toISOString().split('T')[0];
    
    // Create document title and message
    const documentTitle = `Client Agreement - ${name} - ${currentDate}`;
    const documentMessage = 'Please review and sign this client agreement for Distinkt.co';

    // Create signer
    const signer = new Signer();
    signer.name = name;
    signer.emailAddress = email;
    signer.signerOrder = 1;
    signer.signerRole = 'Signer';

    // Create file object
    const requestFile = new RequestFile();
    requestFile.fileName = 'client-agreement.pdf';
    requestFile.fileData = fileContent;

    // Create send for sign request
    const sendForSign = new SendForSign();
    sendForSign.title = documentTitle;
    sendForSign.message = documentMessage;
    sendForSign.signers = [signer];
    sendForSign.files = [requestFile];
    sendForSign.enableSigningOrder = false;

    // Send document for signature
    const response = await documentApi.sendDocument(sendForSign);

    if (!response || !response.documentId) {
      throw new Error('Failed to create signature request');
    }

    // Get embedded signing link
    const embeddedSigningResponse = await documentApi.getEmbeddedSignLink({
      documentId: response.documentId,
      signerEmail: email,
      redirectUrl: redirectUrl || '',
      showToolbar: true,
      showNavigationButtons: true,
      showSaveButton: true
    });

    if (!embeddedSigningResponse || !embeddedSigningResponse.signLink) {
      throw new Error('Failed to create embedded signing URL');
    }

    return {
      documentId: response.documentId,
      embeddedSigningUrl: embeddedSigningResponse.signLink
    };
  } catch (error) {
    logger.error('Error creating client agreement signature request:', error);
    throw new Error(`Failed to create signature request: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Creates an embedded signing URL for a director agreement
 */
export async function createDirectorAgreementSignature(userId: number, name: string, email: string, redirectUrl?: string) {
  try {
    logger.info(`Creating director agreement signature request for user ${userId} (${email})`);

    // Get agreement template path
    const agreementPath = path.join(process.cwd(), 'public', 'agreements', 'director', 'agreement-v1.0.pdf');
    
    if (!fs.existsSync(agreementPath)) {
      throw new Error('Director agreement template not found');
    }

    // Read the agreement file
    const fileContent = fs.readFileSync(agreementPath);
    
    // Get current date for agreement naming
    const currentDate = new Date().toISOString().split('T')[0];
    
    // Create document title and message
    const documentTitle = `Director Agreement - ${name} - ${currentDate}`;
    const documentMessage = 'Please review and sign this director agreement for Distinkt.co';

    // Create signer
    const signer = new Signer();
    signer.name = name;
    signer.emailAddress = email;
    signer.signerOrder = 1;
    signer.signerRole = 'Signer';

    // Create file object
    const requestFile = new RequestFile();
    requestFile.fileName = 'director-agreement.pdf';
    requestFile.fileData = fileContent;

    // Create send for sign request
    const sendForSign = new SendForSign();
    sendForSign.title = documentTitle;
    sendForSign.message = documentMessage;
    sendForSign.signers = [signer];
    sendForSign.files = [requestFile];
    sendForSign.enableSigningOrder = false;

    // Send document for signature
    const response = await documentApi.sendDocument(sendForSign);

    if (!response || !response.documentId) {
      throw new Error('Failed to create signature request');
    }

    // Get embedded signing link
    const embeddedSigningResponse = await documentApi.getEmbeddedSignLink({
      documentId: response.documentId,
      signerEmail: email,
      redirectUrl: redirectUrl || '',
      showToolbar: true,
      showNavigationButtons: true,
      showSaveButton: true
    });

    if (!embeddedSigningResponse || !embeddedSigningResponse.signLink) {
      throw new Error('Failed to create embedded signing URL');
    }

    return {
      documentId: response.documentId,
      embeddedSigningUrl: embeddedSigningResponse.signLink
    };
  } catch (error) {
    logger.error('Error creating director agreement signature request:', error);
    throw new Error(`Failed to create signature request: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Send a document for embedded signing
 */
export async function createEmbeddedSigningRequest(options: EmbeddedSigningOptions) {
  try {
    const { documentName, message, redirectUrl, fileBuffer, signers, expiry } = options;

    // Create signers array
    const boldSignSigners = signers.map((signer, index) => {
      const boldSignSigner = new Signer();
      boldSignSigner.name = signer.name;
      boldSignSigner.emailAddress = signer.email;
      boldSignSigner.signerOrder = signer.signingOrder || (index + 1);
      boldSignSigner.signerRole = 'Signer';
      return boldSignSigner;
    });

    // Create file object
    const requestFile = new RequestFile();
    requestFile.fileName = documentName + '.pdf';
    requestFile.fileData = fileBuffer;

    // Create send for sign request
    const sendForSign = new SendForSign();
    sendForSign.title = documentName;
    sendForSign.message = message || 'Please sign this document';
    sendForSign.signers = boldSignSigners;
    sendForSign.files = [requestFile];
    sendForSign.enableSigningOrder = false;

    // Send document for signature
    const result = await documentApi.sendDocument(sendForSign);

    if (!result || !result.documentId) {
      throw new Error('Failed to create signature request');
    }

    // Get embedded signing links for all signers
    const signingLinks = [];
    for (const signer of signers) {
      if (signer.role === 'signer') {
        const signingLink = await documentApi.getEmbeddedSignLink({
          documentId: result.documentId,
          signerEmail: signer.email,
          redirectUrl: redirectUrl || '',
          showToolbar: true,
          showNavigationButtons: true,
          showSaveButton: true
        });
        
        signingLinks.push({
          email: signer.email,
          name: signer.name,
          embeddedSigningUrl: signingLink.signLink
        });
      }
    }

    return {
      documentId: result.documentId,
      documentStatus: 'Sent',
      signingLinks
    };
  } catch (error) {
    logger.error('Error creating embedded signing request:', error);
    throw new Error(`BoldSign API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get the current status of a document
 */
export async function getDocumentStatus(documentId: string) {
  try {
    const status = await documentApi.getDocument(documentId);
    return status;
  } catch (error) {
    logger.error('Error getting document status:', error);
    throw new Error(`BoldSign API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get a new embedded signing URL if the original has expired
 */
export async function refreshEmbeddedSigningUrl(documentId: string, signerEmail: string) {
  try {
    const signingLink = await documentApi.getEmbeddedSignLink({
      documentId,
      signerEmail,
      showToolbar: true,
      showNavigationButtons: true,
      showSaveButton: true
    });
    
    return {
      embeddedSigningUrl: signingLink.signLink
    };
  } catch (error) {
    logger.error('Error refreshing embedded signing URL:', error);
    throw new Error(`BoldSign API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Download a signed document
 */
export async function downloadSignedDocument(documentId: string) {
  try {
    const document = await documentApi.downloadDocument(documentId);
    return document;
  } catch (error) {
    logger.error('Error downloading signed document:', error);
    throw new Error(`BoldSign API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Cancel a document that has been sent for signing
 */
export async function cancelDocument(documentId: string) {
  try {
    await documentApi.deleteDocument(documentId);
    return { success: true };
  } catch (error) {
    logger.error('Error cancelling document:', error);
    throw new Error(`BoldSign API error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}