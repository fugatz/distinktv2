import { SignatureRequestApi, SignatureRequestSendRequest } from '@dropbox/sign';

if (!process.env.DROPBOX_SIGN_API_KEY) {
  console.error('DROPBOX_SIGN_API_KEY environment variable is not set');
}

// Initialize the Dropbox Sign client
const signatureClient = new SignatureRequestApi();
// Set authentication
signatureClient.username = process.env.DROPBOX_SIGN_API_KEY || '';

// Define interface for signature request options
interface SignatureRequestOptions {
  title: string;
  subject: string;
  message: string;
  signers: Array<{
    email: string;
    name: string;
    role?: string;
  }>;
  ccEmails?: string[];
  clientId?: string;
}

/**
 * Create a signature request for the director agreement
 */
export async function createDirectorAgreementSignature(
  directorId: number,
  directorName: string,
  directorEmail: string
) {
  try {
    // Timestamp for unique file identification
    const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
    
    const options = {
      title: 'Distinkt.co Director Agreement',
      subject: 'Please sign your Director Agreement',
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          email: directorEmail,
          name: directorName,
          role: 'Director',
        },
        {
          email: process.env.ADMIN_EMAIL || 'admin@distinkt.co', // Admin/company signature
          name: 'Distinkt.co Admin',
          role: 'Company Representative',
        },
      ],
      clientId: `director-${directorId}-${timestamp}`,
      // For development purposes, use test mode to avoid sending emails
      testMode: process.env.NODE_ENV !== 'production',
      // Metadata to track what type of document and who it's for
      metadata: {
        documentType: 'director_agreement',
        directorId: directorId.toString(),
      }
    };

    return await createSignatureRequest(options);
  } catch (error) {
    console.error('Error creating director agreement signature request:', error);
    throw error;
  }
}

/**
 * Create a signature request for the client agreement
 */
export async function createClientAgreementSignature(
  clientId: number,
  clientName: string,
  clientEmail: string
) {
  try {
    // Timestamp for unique file identification
    const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
    
    const options = {
      title: 'Distinkt.co Client Agreement',
      subject: 'Please sign your Client Agreement',
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          email: clientEmail,
          name: clientName,
          role: 'Client',
        },
        {
          email: process.env.ADMIN_EMAIL || 'admin@distinkt.co', // Admin/company signature
          name: 'Distinkt.co Admin',
          role: 'Company Representative',
        },
      ],
      clientId: `client-${clientId}-${timestamp}`,
      // For development purposes, use test mode to avoid sending emails
      testMode: process.env.NODE_ENV !== 'production',
      // Metadata to track what type of document and who it's for
      metadata: {
        documentType: 'client_agreement',
        clientId: clientId.toString(),
      }
    };

    return await createSignatureRequest(options);
  } catch (error) {
    console.error('Error creating client agreement signature request:', error);
    throw error;
  }
}

/**
 * General function to create a signature request
 */
async function createSignatureRequest(options: SignatureRequestOptions) {
  try {
    // Prepare the request for the Dropbox Sign API
    const sendRequest = {
      title: options.title,
      subject: options.subject,
      message: options.message,
      signers: options.signers.map(signer => ({
        emailAddress: signer.email,
        name: signer.name,
        role: signer.role
      })),
      ccEmailAddresses: options.ccEmails || [],
      metadata: {
        clientId: options.clientId
      },
      testMode: process.env.NODE_ENV !== 'production',
      // Use a local file for testing - we serve this from the public directory
      fileUrls: [
        // In development mode, we serve from our local public directory
        process.env.NODE_ENV === 'production'
          ? 'https://distinkt.co/agreement.pdf'
          // Use a full, properly formatted URL for development
          : 'https://example.com/agreement.html'
      ]
    };

    // Use the Dropbox Sign SDK to create the signature request
    const result = await signatureClient.signatureRequestSend(sendRequest);

    // Extract the proper field names from the API response
    return {
      id: result.signatureRequest?.signatureRequestId,
      signingUrl: result.signatureRequest?.signingUrl,
      details: result,
    };
  } catch (error) {
    console.error('Error creating signature request:', error);
    throw error;
  }
}

/**
 * Get a signature request by ID
 */
export async function getSignatureRequest(signatureRequestId: string) {
  try {
    const result = await signatureClient.signatureRequestGet(signatureRequestId);
    return result;
  } catch (error) {
    console.error('Error getting signature request:', error);
    throw error;
  }
}

/**
 * Cancel a signature request
 */
export async function cancelSignatureRequest(signatureRequestId: string) {
  try {
    await signatureClient.signatureRequestCancel(signatureRequestId);
    return { success: true };
  } catch (error) {
    console.error('Error canceling signature request:', error);
    throw error;
  }
}

/**
 * Check if a signature request is complete
 */
export async function isSignatureRequestComplete(signatureRequestId: string): Promise<boolean> {
  try {
    const response = await getSignatureRequest(signatureRequestId);
    return response.signatureRequest?.isComplete === true || false;
  } catch (error) {
    console.error('Error checking signature status:', error);
    throw error;
  }
}