import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

const BOLDSIGN_API_BASE_URL = 'https://api.boldsign.com/v1';

/**
 * Create and send a document for signature
 */
export async function createSignatureRequest({
  documentName,
  message,
  senderName,
  senderEmail,
  signerName, 
  signerEmail,
  redirectUrl,
  documentPath,
  enableEmbeddedSigning = true
}: {
  documentName: string;
  message: string;
  senderName: string;
  senderEmail: string;
  signerName: string;
  signerEmail: string;
  redirectUrl?: string;
  documentPath: string;
  enableEmbeddedSigning?: boolean;
}) {
  try {
    // Create a FormData object for the multipart/form-data request
    const formData = new FormData();
    
    // Add document file
    const fileBuffer = fs.readFileSync(documentPath);
    formData.append('Files', fileBuffer, {
      filename: path.basename(documentPath),
      contentType: 'application/pdf'
    });
    
    // Add request parameters
    formData.append('Title', documentName);
    formData.append('Message', message);
    formData.append('EnableEmbeddedSigning', String(enableEmbeddedSigning));
    
    if (redirectUrl) {
      formData.append('RedirectUrl', redirectUrl);
    }
    
    // Add sender information
    formData.append('SenderName', senderName);
    formData.append('SenderEmail', senderEmail);
    
    // Add signer information
    formData.append('Signers[0][Name]', signerName);
    formData.append('Signers[0][EmailAddress]', signerEmail);
    formData.append('Signers[0][SignerType]', 'Signer');
    formData.append('Signers[0][SignerOrder]', '1');
    
    // Send the request to BoldSign API
    const response = await axios.post(
      `${BOLDSIGN_API_BASE_URL}/document/send`,
      formData,
      {
        headers: {
          'X-API-KEY': process.env.BOLDSIGN_API_KEY,
          ...formData.getHeaders()
        }
      }
    );
    
    // Return the response data
    return {
      documentId: response.data.documentId,
      status: response.data.status,
      message: 'Document sent successfully',
      createdDate: new Date()
    };
  } catch (error: any) {
    console.error('Error creating signature request:', error.response?.data || error.message);
    throw new Error(`Failed to create signature request: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Get embedded signing URL for a signer
 */
export async function getEmbeddedSigningUrl(documentId: string, signerEmail: string) {
  try {
    const response = await axios.get(
      `${BOLDSIGN_API_BASE_URL}/document/getEmbeddedSignLink`,
      {
        params: {
          documentId,
          signerEmail
        },
        headers: {
          'X-API-KEY': process.env.BOLDSIGN_API_KEY
        }
      }
    );
    
    return {
      signingUrl: response.data.signingLink
    };
  } catch (error: any) {
    console.error('Error getting embedded signing URL:', error.response?.data || error.message);
    throw new Error(`Failed to get embedded signing URL: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Get the status of a document
 */
export async function getDocumentStatus(documentId: string) {
  try {
    const response = await axios.get(
      `${BOLDSIGN_API_BASE_URL}/document/status`,
      {
        params: {
          documentId
        },
        headers: {
          'X-API-KEY': process.env.BOLDSIGN_API_KEY
        }
      }
    );
    
    return {
      documentId: response.data.documentId,
      status: response.data.status,
      sentDate: response.data.sentDateTime,
      lastActivity: response.data.lastActivityDateTime,
      completedDate: response.data.completedDateTime,
      signers: response.data.signers
    };
  } catch (error: any) {
    console.error('Error getting document status:', error.response?.data || error.message);
    throw new Error(`Failed to get document status: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Download a signed document
 */
export async function downloadSignedDocument(documentId: string) {
  try {
    const response = await axios.get(
      `${BOLDSIGN_API_BASE_URL}/document/download`,
      {
        params: {
          documentId
        },
        headers: {
          'X-API-KEY': process.env.BOLDSIGN_API_KEY
        },
        responseType: 'arraybuffer'
      }
    );
    
    return response.data;
  } catch (error: any) {
    console.error('Error downloading signed document:', error.response?.data || error.message);
    throw new Error(`Failed to download signed document: ${error.response?.data?.message || error.message}`);
  }
}

/**
 * Cancel a document that was sent for signing
 */
export async function cancelDocument(documentId: string, reason: string) {
  try {
    const response = await axios.post(
      `${BOLDSIGN_API_BASE_URL}/document/cancel`,
      {
        documentId,
        reason
      },
      {
        headers: {
          'X-API-KEY': process.env.BOLDSIGN_API_KEY,
          'Content-Type': 'application/json'
        }
      }
    );
    
    return {
      success: true,
      message: 'Document cancelled successfully'
    };
  } catch (error: any) {
    console.error('Error cancelling document:', error.response?.data || error.message);
    throw new Error(`Failed to cancel document: ${error.response?.data?.message || error.message}`);
  }
}