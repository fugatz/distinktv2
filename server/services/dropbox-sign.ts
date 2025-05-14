import { SignatureRequestApi, SignatureRequestSendRequest } from '@dropbox/sign';
import * as fs from 'fs';
import * as path from 'path';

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
    
    // In test mode, we need to use example.com emails due to HelloSign restrictions
    const testEmail = process.env.NODE_ENV !== 'production' ? 'test@example.com' : directorEmail;
    
    const options = {
      title: 'Distinkt.co Director Agreement',
      subject: 'Please sign your Director Agreement',
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          email: testEmail,
          name: directorName,
          role: 'Director',
        },
        {
          email: process.env.NODE_ENV !== 'production' ? 'admin@example.com' : (process.env.ADMIN_EMAIL || 'admin@distinkt.co'),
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
    
    // In test mode, we need to use example.com emails due to HelloSign restrictions
    const testEmail = process.env.NODE_ENV !== 'production' ? 'client@example.com' : clientEmail;
    
    const options = {
      title: 'Distinkt.co Client Agreement',
      subject: 'Please sign your Client Agreement',
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          email: testEmail,
          name: clientName,
          role: 'Client',
        },
        {
          email: process.env.NODE_ENV !== 'production' ? 'admin@example.com' : (process.env.ADMIN_EMAIL || 'admin@distinkt.co'),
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
    // Store a reference to the options for later use with the mock URL
    const originalOptions = options;
    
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
      // Instead of using fileUrls, which relies on publicly accessible URLs,
      // we'll use the actual text content of our agreement
      text: fs.readFileSync(
        path.join(process.cwd(), 'public/agreements/agreement-v1.1.txt'),
        'utf8'
      ),
      // Set document name for better identification in Dropbox Sign dashboard
      documentTitle: `Distinkt.co Director Agreement v1.1 - ${new Date().toISOString().slice(0, 10)}`
    };

    // Use the Dropbox Sign SDK to create the signature request
    const result = await signatureClient.signatureRequestSend(sendRequest);
    
    // Log the result structure for debugging in a safe way
    try {
      console.log('Dropbox Sign API response structure:', JSON.stringify({
        resultKeys: Object.keys(result),
        hasSignatureRequest: !!result.signatureRequest,
        signatureRequestKeys: result.signatureRequest ? Object.keys(result.signatureRequest) : null,
        signatureRequestId: result.signatureRequest?.signatureRequestId,
        signingUrl: result.signatureRequest?.signingUrl
      }, null, 2));
    } catch (err) {
      console.log('Could not stringify API response structure:', err.message);
    }

    // Extract the proper field names from the API response
    // Handle different shapes of the API response
    try {
      // Only stringify safe properties to avoid circular references
      const safeResponse = {
        body: result.body,
        response: {
          statusCode: result.response?.statusCode,
          headers: result.response?.headers
        }
      };
      console.log("Safe Dropbox Sign response:", JSON.stringify(safeResponse, null, 2));
    } catch (err) {
      console.log('Could not stringify API response:', err.message);
    }
    
    // In test mode, we need to generate our own signing URL since Dropbox Sign doesn't provide one
    const signatureId = result.signatureRequest?.signatureRequestId || 
                       result.body?.signatureRequest?.signatureRequestId || 
                       result.signatureRequestId;
    
    // Create a fallback URL for the agreement document in development/test mode
    let signingUrl = result.signatureRequest?.signingUrl || 
                    result.body?.signatureRequest?.signingUrl || 
                    result.signingUrl;
    
    // If no signing URL is provided (common in test mode), create a mock URL
    if (!signingUrl && process.env.NODE_ENV !== 'production') {
      // Extract email and name from options if available
      let email = '';
      let name = '';
      
      // Try to extract from original options
      if (originalOptions.signers && originalOptions.signers.length > 0) {
        email = encodeURIComponent(originalOptions.signers[0].email || '');
        name = encodeURIComponent(originalOptions.signers[0].name || '');
      }
      
      signingUrl = `/public/agreement.html?signatureId=${signatureId}&mode=test&email=${email}&name=${name}`;
    }
    
    return {
      id: signatureId,
      signingUrl: signingUrl,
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