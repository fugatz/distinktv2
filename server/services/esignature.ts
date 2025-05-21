import axios from 'axios';
import fs from 'fs';
import path from 'path';
import * as BoldSign from 'boldsign';
import { logger } from '../utils/logger';

// Check if API key is available
if (!process.env.BOLDSIGN_API_KEY) {
  logger.warn('BOLDSIGN_API_KEY environment variable is not set. E-signature features will not work.');
}

// BoldSign API client configuration
const apiKey = process.env.BOLDSIGN_API_KEY || '';
const apiClient = new BoldSign.ApiClient();
apiClient.setApiKey(apiKey);

// Create document and signing API instance
const documentApi = new BoldSign.DocumentApi(apiClient);
const signingLinkApi = new BoldSign.SigningLinkApi(apiClient);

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
    
    // Create document
    const documentTitle = `Client Agreement - ${name} - ${currentDate}`;
    const documentMessage = 'Please review and sign this client agreement for Distinkt.co';
    
    // Set up signing roles
    const signers = [
      {
        name: name,
        emailAddress: email,
        signerType: BoldSign.SignerTypeEnum.Signer,
        signerOrder: 1,
        locale: 'en',
        formFields: []
      }
    ];
    
    // Create document send request
    const documentRequest = {
      title: documentTitle,
      message: documentMessage,
      signers: signers,
      files: [
        {
          content: fileContent.toString('base64'),
          fileName: 'client-agreement.pdf',
          fileContent: null
        }
      ],
      signInOrder: false,
      sendViewOption: BoldSign.SendViewOption.PreparePage,
      redirectUrl: redirectUrl || '',
      enableSigningOrder: false
    };
    
    // Send document for signature
    const response = await documentApi.sendDocument(documentRequest);
    
    if (!response || !response.documentId) {
      throw new Error('Failed to create signature request');
    }
    
    // Create embedded signing URL
    const embeddedSigningRequest = {
      documentId: response.documentId,
      signerEmail: email,
      redirectUrl: redirectUrl || '',
      signCompleteUrl: redirectUrl || '',
      redirectMode: BoldSign.RedirectMode.FormPost,
      showToolbar: true,
      showSendButton: true,
      showSaveButton: true,
      showNavigationButtons: true,
      showPreviewButton: true,
      showPrintButton: true
    };
    
    const embeddedSigningResponse = await signingLinkApi.getEmbeddedSignLink(embeddedSigningRequest);
    
    if (!embeddedSigningResponse || !embeddedSigningResponse.url) {
      throw new Error('Failed to create embedded signing URL');
    }
    
    return {
      documentId: response.documentId,
      embeddedSigningUrl: embeddedSigningResponse.url
    };
  } catch (error) {
    logger.error('Error creating client agreement signature request:', error);
    throw new Error(`Failed to create signature request: ${error.message || 'Unknown error'}`);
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
    
    // Create document
    const documentTitle = `Director Agreement - ${name} - ${currentDate}`;
    const documentMessage = 'Please review and sign this director agreement for Distinkt.co';
    
    // Set up signing roles
    const signers = [
      {
        name: name,
        emailAddress: email,
        signerType: BoldSign.SignerTypeEnum.Signer,
        signerOrder: 1,
        locale: 'en',
        formFields: []
      }
    ];
    
    // Create document send request
    const documentRequest = {
      title: documentTitle,
      message: documentMessage,
      signers: signers,
      files: [
        {
          content: fileContent.toString('base64'),
          fileName: 'director-agreement.pdf',
          fileContent: null
        }
      ],
      signInOrder: false,
      sendViewOption: BoldSign.SendViewOption.PreparePage,
      redirectUrl: redirectUrl || '',
      enableSigningOrder: false
    };
    
    // Send document for signature
    const response = await documentApi.sendDocument(documentRequest);
    
    if (!response || !response.documentId) {
      throw new Error('Failed to create signature request');
    }
    
    // Create embedded signing URL
    const embeddedSigningRequest = {
      documentId: response.documentId,
      signerEmail: email,
      redirectUrl: redirectUrl || '',
      signCompleteUrl: redirectUrl || '',
      redirectMode: BoldSign.RedirectMode.FormPost,
      showToolbar: true,
      showSendButton: true,
      showSaveButton: true,
      showNavigationButtons: true,
      showPreviewButton: true,
      showPrintButton: true
    };
    
    const embeddedSigningResponse = await signingLinkApi.getEmbeddedSignLink(embeddedSigningRequest);
    
    if (!embeddedSigningResponse || !embeddedSigningResponse.url) {
      throw new Error('Failed to create embedded signing URL');
    }
    
    return {
      documentId: response.documentId,
      embeddedSigningUrl: embeddedSigningResponse.url
    };
  } catch (error) {
    logger.error('Error creating director agreement signature request:', error);
    throw new Error(`Failed to create signature request: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Refreshes an embedded signing URL for a document
 */
export async function refreshSigningUrl(documentId: string, signerEmail: string, redirectUrl?: string) {
  try {
    logger.info(`Refreshing signing URL for document ${documentId}, signer ${signerEmail}`);
    
    // Create embedded signing URL
    const embeddedSigningRequest = {
      documentId: documentId,
      signerEmail: signerEmail,
      redirectUrl: redirectUrl || '',
      signCompleteUrl: redirectUrl || '',
      redirectMode: BoldSign.RedirectMode.FormPost,
      showToolbar: true,
      showSendButton: true,
      showSaveButton: true,
      showNavigationButtons: true,
      showPreviewButton: true,
      showPrintButton: true
    };
    
    const embeddedSigningResponse = await signingLinkApi.getEmbeddedSignLink(embeddedSigningRequest);
    
    if (!embeddedSigningResponse || !embeddedSigningResponse.url) {
      throw new Error('Failed to refresh embedded signing URL');
    }
    
    return {
      documentId: documentId,
      embeddedSigningUrl: embeddedSigningResponse.url
    };
  } catch (error) {
    logger.error('Error refreshing signing URL:', error);
    throw new Error(`Failed to refresh signing URL: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Gets the current status of a document
 */
export async function getDocumentStatus(documentId: string) {
  try {
    logger.info(`Getting document status for ${documentId}`);
    
    const response = await documentApi.getDocumentProperties(documentId);
    
    if (!response) {
      throw new Error('Failed to get document status');
    }
    
    return {
      documentId: documentId,
      status: response.documentStatus,
      completed: response.documentStatus === 'Completed',
      createdOn: response.createdDate,
      expiryDate: response.expiryDate
    };
  } catch (error) {
    logger.error('Error getting document status:', error);
    throw new Error(`Failed to get document status: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Downloads a signed document
 */
export async function downloadDocument(documentId: string) {
  try {
    logger.info(`Downloading document ${documentId}`);
    
    const response = await documentApi.downloadDocument(documentId);
    
    if (!response || !response.content) {
      throw new Error('Failed to download document');
    }
    
    // Convert base64 to buffer
    const buffer = Buffer.from(response.content, 'base64');
    
    return {
      fileName: response.fileName || `document-${documentId}.pdf`,
      contentType: 'application/pdf',
      content: buffer
    };
  } catch (error) {
    logger.error('Error downloading document:', error);
    throw new Error(`Failed to download document: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Cancels a document signing request
 */
export async function cancelDocument(documentId: string) {
  try {
    logger.info(`Cancelling document ${documentId}`);
    
    await documentApi.voidDocument(documentId, { voidReason: 'Cancelled by administrator' });
    
    return {
      success: true,
      documentId: documentId
    };
  } catch (error) {
    logger.error('Error cancelling document:', error);
    throw new Error(`Failed to cancel document: ${error.message || 'Unknown error'}`);
  }
}