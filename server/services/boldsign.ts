import BoldSign from 'boldsign';

// Initialize BoldSign client with API key from environment variables
const boldSignClient = new BoldSign({
  apiKey: process.env.BOLDSIGN_API_KEY
});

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
 * Send a document for embedded signing
 * @param options Options for creating the embedded signing request
 * @returns Response containing the document ID and signing URLs
 */
export async function createEmbeddedSigningRequest(options: EmbeddedSigningOptions) {
  try {
    const { documentName, message, redirectUrl, fileBuffer, signers, expiry } = options;

    // Create document send parameters
    const sendParams = {
      documentName: documentName,
      message: message || 'Please sign this document',
      expiry: expiry || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Default 30 days
      redirectUrl: redirectUrl,
      signers: signers.map(signer => ({
        name: signer.name,
        emailAddress: signer.email,
        roleId: signer.role === 'signer' ? 1 : signer.role === 'cc' ? 2 : 3, // 1=signer, 2=cc, 3=witness
        signingOrder: signer.signingOrder || 1
      })),
      templateId: null, // We're using file upload not template
      files: [fileBuffer], // Add file buffer here
      enableEmbeddedSigning: true
    };

    // Send document for signing
    const result = await boldSignClient.document.send(sendParams);

    // Get embedded signing links for all signers
    const signingLinks = [];
    for (const signer of signers) {
      if (signer.role === 'signer') {
        const signingLink = await boldSignClient.document.getEmbeddedSignLink({
          documentId: result.documentId,
          signerEmail: signer.email
        });
        signingLinks.push({
          email: signer.email,
          name: signer.name,
          embeddedSigningUrl: signingLink.signingLink
        });
      }
    }

    return {
      documentId: result.documentId,
      documentStatus: result.status,
      signingLinks
    };
  } catch (error) {
    console.error('Error creating embedded signing request:', error);
    throw new Error(`BoldSign API error: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Get the current status of a document
 * @param documentId The ID of the document to check
 * @returns The document status information
 */
export async function getDocumentStatus(documentId: string) {
  try {
    const status = await boldSignClient.document.getStatus({
      documentId
    });
    return status;
  } catch (error) {
    console.error('Error getting document status:', error);
    throw new Error(`BoldSign API error: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Get a new embedded signing URL if the original has expired
 * @param documentId The document ID
 * @param signerEmail The email of the signer
 * @returns A new embedded signing URL
 */
export async function refreshEmbeddedSigningUrl(documentId: string, signerEmail: string) {
  try {
    const signingLink = await boldSignClient.document.getEmbeddedSignLink({
      documentId,
      signerEmail
    });
    
    return {
      embeddedSigningUrl: signingLink.signingLink
    };
  } catch (error) {
    console.error('Error refreshing embedded signing URL:', error);
    throw new Error(`BoldSign API error: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Download a signed document
 * @param documentId The ID of the document to download
 * @returns The document as a buffer
 */
export async function downloadSignedDocument(documentId: string) {
  try {
    const document = await boldSignClient.document.download({
      documentId
    });
    
    return document;
  } catch (error) {
    console.error('Error downloading signed document:', error);
    throw new Error(`BoldSign API error: ${error.message || 'Unknown error'}`);
  }
}

/**
 * Cancel a document that has been sent for signing
 * @param documentId The ID of the document to cancel
 * @returns Success or failure
 */
export async function cancelDocument(documentId: string) {
  try {
    await boldSignClient.document.cancel({
      documentId,
      reason: 'Cancelled by administrator'
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error cancelling document:', error);
    throw new Error(`BoldSign API error: ${error.message || 'Unknown error'}`);
  }
}