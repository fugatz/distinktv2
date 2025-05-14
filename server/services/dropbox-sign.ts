import { SignatureRequestApi } from '@dropbox/sign';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import FormData from 'form-data';
import { marked } from 'marked'; // For converting markdown to HTML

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
  metadata?: Record<string, string>;
  testMode?: boolean;
  agreementVersion?: string; // Version of the agreement to use (e.g., "1.1")
}

/**
 * Create a signature request for the director agreement
 */
export async function createDirectorAgreementSignature(
  directorId: number,
  directorName: string,
  directorEmail: string,
  version: string = '1.1' // Default to latest version if not specified
) {
  try {
    console.log(`Creating signature request for director ${directorId}`, {
      name: directorName,
      email: directorEmail,
      agreementVersion: version
    });
    
    // Timestamp for unique file identification
    const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
    
    // In test mode, we need to use example.com emails due to HelloSign restrictions
    // But still log the real email for debugging purposes
    console.log(`Using director email: ${directorEmail} (${process.env.NODE_ENV !== 'production' ? 'will convert to test email' : 'using as is'})`);
    const testEmail = process.env.NODE_ENV !== 'production' ? 'test@example.com' : directorEmail;
    
    const options = {
      title: `Distinkt.co Director Agreement v${version}`,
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
        agreementVersion: version
      },
      // Add the agreement version to use in the request
      agreementVersion: version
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
    
    // Create a FormData instance for proper file upload
    const formData = new FormData();
    
    // Add standard fields
    formData.append('title', options.title);
    formData.append('subject', options.subject);
    formData.append('message', options.message);
    
    // Add signers information
    options.signers.forEach((signer, index) => {
      formData.append(`signers[${index}][name]`, signer.name);
      formData.append(`signers[${index}][email_address]`, signer.email);
      if (signer.role) {
        formData.append(`signers[${index}][role]`, signer.role);
      }
    });
    
    // Add CC email addresses if any
    if (options.ccEmails && options.ccEmails.length > 0) {
      options.ccEmails.forEach((email, index) => {
        formData.append(`cc_email_addresses[${index}]`, email);
      });
    }
    
    // Add metadata
    formData.append('metadata[clientId]', options.clientId);
    
    // Set test mode
    formData.append('test_mode', (process.env.NODE_ENV !== 'production').toString());
    
    // Select the appropriate agreement file based on version
    let agreementFilePath = '';
    
    // Use version-specific file if specified, otherwise use the latest version
    if (options.agreementVersion) {
      // Check if this is a director or client agreement based on metadata
      const docType = options.metadata?.documentType || '';
      const isDirectorAgreement = docType.includes('director');
      const folderType = isDirectorAgreement ? 'director' : 'client';
      
      console.log(`Looking for agreement file for ${folderType}, version ${options.agreementVersion}`);
      
      // First try to find a type-specific versioned file in the type-specific folder
      const typeVersionedPathMd = path.join(process.cwd(), `public/agreements/${folderType}/agreement-v${options.agreementVersion}.md`);
      if (fs.existsSync(typeVersionedPathMd)) {
        agreementFilePath = typeVersionedPathMd;
        console.log(`Found markdown agreement file at: ${typeVersionedPathMd}`);
      } else {
        console.log(`File not found at: ${typeVersionedPathMd}`);
      }
      
      // Then try other extensions in the type-specific folder
      if (!agreementFilePath) {
        const extensions = ['.txt', '.html', '.pdf'];
        for (const ext of extensions) {
          const extPath = path.join(process.cwd(), `public/agreements/${folderType}/agreement-v${options.agreementVersion}${ext}`);
          if (fs.existsSync(extPath)) {
            agreementFilePath = extPath;
            console.log(`Found agreement file with extension ${ext} at: ${extPath}`);
            break;
          } else {
            console.log(`File not found at: ${extPath}`);
          }
        }
      }
      
      // Then try the old path format
      if (!agreementFilePath) {
        const legacyPath = path.join(process.cwd(), `public/agreements/agreement-v${options.agreementVersion}.txt`);
        if (fs.existsSync(legacyPath)) {
          agreementFilePath = legacyPath;
          console.log(`Found legacy agreement file at: ${legacyPath}`);
        } else {
          console.log(`File not found at: ${legacyPath}`);
        }
      }
    }
    
    // Dump a list of all available agreement files for debugging
    try {
      console.log("Available agreement files:");
      const directorPath = path.join(process.cwd(), 'public/agreements/director');
      if (fs.existsSync(directorPath)) {
        const files = fs.readdirSync(directorPath);
        console.log(`Director agreements: ${files.join(', ')}`);
      } else {
        console.log("Director agreements folder not found");
      }
      
      const clientPath = path.join(process.cwd(), 'public/agreements/client');
      if (fs.existsSync(clientPath)) {
        const files = fs.readdirSync(clientPath);
        console.log(`Client agreements: ${files.join(', ')}`);
      } else {
        console.log("Client agreements folder not found");
      }
      
      const rootAgreementsPath = path.join(process.cwd(), 'public/agreements');
      if (fs.existsSync(rootAgreementsPath)) {
        const files = fs.readdirSync(rootAgreementsPath);
        console.log(`Root agreements: ${files.join(', ')}`);
      } else {
        console.log("Root agreements folder not found");
      }
    } catch (error) {
      console.error("Error listing agreement files:", error);
    }
    
    // Fallback to default agreement if version-specific file not found
    if (!agreementFilePath) {
      const docType = options.metadata?.documentType || '';
      const isDirectorAgreement = docType.includes('director');
      
      if (isDirectorAgreement) {
        const defaultPath = path.join(process.cwd(), 'public/director-agreement.html');
        if (fs.existsSync(defaultPath)) {
          agreementFilePath = defaultPath;
          console.log(`Using default director agreement file: ${defaultPath}`);
        } else {
          console.log(`Default director agreement file not found at: ${defaultPath}`);
          throw new Error('No agreement file found to send for signature');
        }
      } else {
        const defaultPath = path.join(process.cwd(), 'public/agreement.html');
        if (fs.existsSync(defaultPath)) {
          agreementFilePath = defaultPath;
          console.log(`Using default client agreement file: ${defaultPath}`);
        } else {
          console.log(`Default client agreement file not found at: ${defaultPath}`);
          throw new Error('No agreement file found to send for signature');
        }
      }
    }
    
    // Print file info before sending
    try {
      const stats = fs.statSync(agreementFilePath);
      console.log(`File details: size=${stats.size}bytes, path=${agreementFilePath}`);
      
      // Read the file content
      const fileContent = fs.readFileSync(agreementFilePath, { encoding: 'utf8', flag: 'r' });
      const filePreview = fileContent.substring(0, 100);
      console.log(`File preview: ${filePreview.replace(/\n/g, ' ')}...`);
      
      // Check if this is a markdown file that needs conversion
      const ext = path.extname(agreementFilePath).toLowerCase();
      if (ext === '.md') {
        console.log('Converting markdown file to HTML for Dropbox Sign compatibility');
        
        // Convert markdown to HTML (ensure it's sync, not async)
        const htmlContent = marked.parse(fileContent);
        
        // Create a temporary HTML file
        const tmpHtmlPath = path.join(
          process.cwd(), 
          'public/agreements/temp', 
          `agreement-v${options.agreementVersion || 'latest'}-${Date.now()}.html`
        );
        
        // Ensure the directory exists
        const tempDir = path.dirname(tmpHtmlPath);
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        
        // Write the HTML content to the file (as string, not Promise)
        fs.writeFileSync(tmpHtmlPath, htmlContent.toString());
        
        console.log(`Created temporary HTML file at: ${tmpHtmlPath}`);
        
        // Use the HTML file instead
        agreementFilePath = tmpHtmlPath;
      }
    } catch (error) {
      console.error('Error processing file:', error);
    }
    
    // Add the file to the form data
    formData.append('file', fs.createReadStream(agreementFilePath));
    
    console.log('Sending signature request with direct file upload...');
    
    // Make the API request directly with axios for better file handling
    const response = await axios.post(
      'https://api.hellosign.com/v3/signature_request/send',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Basic ${Buffer.from(process.env.DROPBOX_SIGN_API_KEY + ':').toString('base64')}`,
        },
      }
    );
    
    console.log('Dropbox Sign API response status:', response.status);
    
    // Convert the response to match the expected format
    const result = {
      body: {
        signatureRequest: response.data.signature_request
      },
      response: {
        headers: response.headers,
        statusCode: response.status
      }
    };
    
    // Log the result structure for debugging in a safe way
    try {
      console.log('Dropbox Sign API response structure:', JSON.stringify({
        signatureRequestId: result.body.signatureRequest.signature_request_id,
        signingUrl: result.body.signatureRequest.signing_url,
        isComplete: result.body.signatureRequest.is_complete,
        isDeclined: result.body.signatureRequest.is_declined,
        testMode: result.body.signatureRequest.test_mode
      }, null, 2));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.log('Could not stringify API response structure:', errorMessage);
    }

    // Extract the signature request details from the response
    try {
      console.log("Safe Dropbox Sign response:", JSON.stringify({
        signatureRequestId: result.body.signatureRequest.signature_request_id,
        signingUrl: result.body.signatureRequest.signing_url,
        statusCode: result.response.statusCode
      }, null, 2));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.log('Could not stringify API response:', errorMessage);
    }
    
    // Get the signature request ID from the response
    const signatureId = result.body.signatureRequest.signature_request_id;
    
    // Get the signing URL from the response
    let signingUrl = result.body.signatureRequest.signing_url;
    
    // For safety, create a fallback mock URL if no signing URL is available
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
    // Access response properly based on the Dropbox Sign API structure
    if (response && response.body && response.body.signatureRequest) {
      return response.body.signatureRequest.isComplete === true;
    }
    return false;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Error checking signature status for ${signatureRequestId}:`, errorMessage);
    return false; // Return false instead of throwing so the UI can handle it gracefully
  }
}