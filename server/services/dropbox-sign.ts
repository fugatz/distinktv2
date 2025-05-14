import { SignatureRequestApi, TemplateApi } from '@dropbox/sign';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import FormData from 'form-data';

/**
 * Simple function to convert basic Markdown to HTML
 * (This is a minimal implementation since we removed the marked dependency)
 */
function convertMarkdownToHtml(markdown: string): string {
  if (!markdown) return '';
  
  // Replace headers
  let html = markdown
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^##### (.+)$/gm, '<h5>$1</h5>')
    .replace(/^###### (.+)$/gm, '<h6>$1</h6>');
  
  // Replace emphasis and bold
  html = html
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\_\_(.+?)\_\_/g, '<strong>$1</strong>')
    .replace(/\_(.+?)\_/g, '<em>$1</em>');
  
  // Replace links
  html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
  
  // Replace lists
  html = html
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^[0-9]+\. (.+)$/gm, '<li>$1</li>');
  
  // Replace paragraphs (multiple blank lines)
  html = html.replace(/\n\n+/g, '</p><p>');
  
  // Wrap everything in paragraphs
  html = '<p>' + html + '</p>';
  
  // Clean up any duplicate paragraph tags
  html = html.replace(/<\/p><p><\/p><p>/g, '</p><p>');
  
  return html;
}

if (!process.env.DROPBOX_SIGN_API_KEY) {
  console.error('DROPBOX_SIGN_API_KEY environment variable is not set');
}

// Initialize the Dropbox Sign clients
const signatureClient = new SignatureRequestApi();
const templateClient = new TemplateApi();

// Set authentication
signatureClient.username = process.env.DROPBOX_SIGN_API_KEY || '';
templateClient.username = process.env.DROPBOX_SIGN_API_KEY || '';

// Store the client ID globally
const DROPBOX_SIGN_CLIENT_ID = process.env.DROPBOX_SIGN_CLIENT_ID || '878e7275e9c3b6803e456f0120fcf141';

// Check API key and client ID on startup and validate template IDs
// AND update the system settings with the latest template IDs if needed
(async function checkApiCredentials() {
  try {
    console.log('Checking Dropbox Sign API credentials...');
    
    const response = await axios.get('https://api.hellosign.com/v3/template/list', {
      params: {
        client_id: DROPBOX_SIGN_CLIENT_ID
      },
      headers: {
        Authorization: `Basic ${Buffer.from(process.env.DROPBOX_SIGN_API_KEY + ':').toString('base64')}`,
      }
    });
    
    console.log('Dropbox Sign API credentials are valid.');
    console.log(`Found ${response.data?.templates?.length || 0} templates.`);
    
    if (response.data?.templates?.length > 0) {
      console.log('Available template IDs:');
      
      // Known template IDs for Director Agreement
      const knownTemplateIds = {
        directorTemplate1: '5659a0ad29e08540ac880b49eaa0cc6032312d24',  // Older version
        directorTemplate2: '3cac26dfe05eed66ef7d3a8d74fcd580798fb6af'   // Newer version
      };
      
      // Store the templates found that match our known templates
      const directorTemplates: any[] = [];
      const clientTemplates: any[] = [];
      
      response.data.templates.forEach((template: any) => {
        let templateInfo = `- ${template.template_id}: ${template.title || 'Untitled'}`;
        
        // Check if this is one of our known templates
        if (template.template_id === knownTemplateIds.directorTemplate1 || 
            template.template_id === knownTemplateIds.directorTemplate2) {
          templateInfo += ' (Director Agreement)';
          directorTemplates.push(template);
        }
        
        // Log the template info
        console.log(templateInfo);
      });
      
      // Try to update the system settings with the latest template ID
      if (directorTemplates.length > 0) {
        try {
          // Import the needed modules to update system settings
          const { db } = await import('../db');
          const { systemSettings } = await import('../../shared/schema');
          const { eq } = await import('drizzle-orm');
          
          // Sort the templates by creation date (newest first)
          directorTemplates.sort((a, b) => {
            const dateA = new Date(a.created_at || 0).getTime();
            const dateB = new Date(b.created_at || 0).getTime();
            return dateB - dateA; // Descending order (newest first)
          });
          
          // Get the newest template
          const latestDirectorTemplate = directorTemplates[0];
          
          if (latestDirectorTemplate) {
            // Check the current template ID in the database
            const [currentSetting] = await db.select()
              .from(systemSettings)
              .where(eq(systemSettings.key, 'directorAgreementTemplateId'));
            
            if (!currentSetting || currentSetting.value !== `"${latestDirectorTemplate.template_id}"`) {
              console.log(`Updating system settings with latest Director Agreement template ID: ${latestDirectorTemplate.template_id}`);
              
              // Update the template ID in the database
              if (currentSetting) {
                await db.update(systemSettings)
                  .set({ 
                    value: JSON.stringify(latestDirectorTemplate.template_id),
                    updatedAt: new Date()
                  })
                  .where(eq(systemSettings.key, 'directorAgreementTemplateId'));
              } else {
                await db.insert(systemSettings)
                  .values({
                    key: 'directorAgreementTemplateId',
                    value: JSON.stringify(latestDirectorTemplate.template_id),
                    createdAt: new Date(),
                    updatedAt: new Date()
                  });
              }
              
              console.log('System settings updated with latest template ID');
            } else {
              console.log('System settings already using the latest template ID');
            }
          }
        } catch (dbError) {
          console.error('Failed to update system settings with template ID:', dbError);
        }
      }
    }
  } catch (error: any) {
    console.error('Failed to verify Dropbox Sign API credentials:', error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error details:', error.response.data?.error || 'No error details');
    }
  }
})();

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
  clientReferenceId?: string; // Changed from clientId to match API expectations
  metadata?: Record<string, string>;
  testMode?: boolean;
  agreementVersion?: string; // Version of the agreement to use (e.g., "1.1")
}

// Define interface for template signature options
interface TemplateSignatureOptions {
  templateId: string;
  subject: string;
  message: string;
  signers: Record<string, {
    email: string;
    name: string;
  }>;
  ccEmails?: string[];
  clientReferenceId?: string; // Changed from clientId to match API expectations
  metadata?: Record<string, string>;
  testMode?: boolean;
  agreementVersion?: string;
  customFields?: Record<string, string>;
}

/**
 * Create a signature request using a template
 */
export async function createSignatureRequestFromTemplate(options: TemplateSignatureOptions) {
  try {
    console.log(`Creating signature request from template: ${options.templateId}`);
    console.log('Template options:', JSON.stringify(options, null, 2));
    
    // Prepare the request to HelloSign API
    const formData = new FormData();
    
    // Add template_id
    formData.append('template_id', options.templateId);
    
    // Add subject and message
    formData.append('subject', options.subject);
    formData.append('message', options.message);
    
    // Add signers by role - handle both traditional roles and simple numbered roles
    Object.entries(options.signers).forEach(([role, signer], index) => {
      // Add signer with original role name (for custom template roles)
      formData.append(`signers[${role}][email_address]`, signer.email);
      formData.append(`signers[${role}][name]`, signer.name);
      
      // Also add with simple numeric index for standard HelloSign templates
      formData.append(`signers[${index}][email_address]`, signer.email);
      formData.append(`signers[${index}][name]`, signer.name);
    });
    
    // Add CC email addresses if any
    if (options.ccEmails && options.ccEmails.length > 0) {
      options.ccEmails.forEach((email, index) => {
        formData.append(`cc_email_addresses[${index}]`, email);
      });
    }
    
    // Add HelloSign Client ID (app registration ID)
    formData.append('client_id', DROPBOX_SIGN_CLIENT_ID);
    
    // Add client reference ID for tracking this specific request
    if (options.clientReferenceId) {
      formData.append('client_reference_id', options.clientReferenceId);
    }
    
    // Add metadata
    if (options.metadata) {
      Object.entries(options.metadata).forEach(([key, value]) => {
        formData.append(`metadata[${key}]`, value);
      });
    }
    
    // Add custom fields if any
    if (options.customFields) {
      Object.entries(options.customFields).forEach(([name, value]) => {
        formData.append(`custom_fields[${name}]`, value);
      });
    }
    
    // Set test mode
    formData.append('test_mode', (process.env.NODE_ENV !== 'production').toString());
    
    // Send the request
    console.log('Sending template-based signature request...');
    const response = await axios.post(
      'https://api.hellosign.com/v3/signature_request/send_with_template',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Basic ${Buffer.from(process.env.DROPBOX_SIGN_API_KEY + ':').toString('base64')}`,
        },
      }
    );
    
    console.log('Dropbox Sign template API response status:', response.status);
    console.log('Raw response data:', JSON.stringify(response.data, null, 2));
    
    // Process the response to extract the relevant information
    let signatureId = '';
    let signingUrl = '';
    
    if (response.data.signature_request) {
      signatureId = response.data.signature_request.signature_request_id;
      
      // Check if this is an embedded signature (which we don't have in template case typically)
      if (response.data.signature_request.signing_url) {
        signingUrl = response.data.signature_request.signing_url;
        console.log('Template signature request with signing URL');
      } else {
        // For email-based signature requests, there might not be a signing URL
        console.log('Email-based template signature request');
      }
    }
    
    return {
      id: signatureId,
      signingUrl: signingUrl,
      details: response.data,
    };
    
  } catch (error: any) {
    // Enhanced error logging for axios errors
    if (error.response) {
      console.error('=== Dropbox Sign Template API Error Response: ===');
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
      
      // More detailed error info from Dropbox Sign
      if (error.response.data && error.response.data.error) {
        console.error('Error details:');
        console.error('Error name:', error.response.data.error.error_name);
        console.error('Error message:', error.response.data.error.error_msg);
        console.error('Error description:', error.response.data.error.error_description);
        
        // Log the exact request details that caused the error
        console.error('Request that caused error:');
        console.error('URL:', error.config.url);
        console.error('Method:', error.config.method);
        console.error('Headers:', JSON.stringify(error.config.headers, null, 2));
        console.error('Data:', error.config.data.toString());
        
        // For FormData, try to extract the entries
        if (error.config.data instanceof FormData) {
          console.error('FormData entries:');
          try {
            // Log each key and value in the FormData if possible
            for(const [key, value] of Object.entries(error.config.data)) {
              console.error(`${key}: ${value}`);
            }
          } catch (e) {
            console.error('Could not extract FormData entries:', e);
          }
        }
      }
    } else if (error.request) {
      console.error('Dropbox Sign Template API Error - No Response:', error.request);
    } else {
      console.error('Dropbox Sign Template API Error Message:', error.message);
    }
    
    throw error;
  }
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
      clientReferenceId: `director-${directorId}-${timestamp}`,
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
      clientReferenceId: `client-${clientId}-${timestamp}`,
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
    formData.append('metadata[clientId]', options.clientReferenceId || '');
    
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
        
        // Simple Markdown to HTML conversion (since we removed marked dependency)
        const htmlContent = convertMarkdownToHtml(fileContent);
        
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
        
        // Create a simple HTML document to ensure maximum compatibility with Dropbox Sign
        const formattedHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Distinkt.co Director Agreement</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; padding: 20px; }
    h1, h2 { color: #333; }
    .signature-field { 
      border: 2px dashed #aaa; 
      padding: 20px; 
      margin: 30px 0; 
      text-align: center;
    }
    .signature-field p { 
      color: #666; 
      font-style: italic;
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <h1>Distinkt.co Director Agreement</h1>
  <h2>Version ${options.agreementVersion || '1.0'}</h2>
  <div>${htmlContent}</div>
  
  <div class="signature-field">
    <p>Please sign below to indicate your acceptance of this agreement:</p>
    <p>[sig|req|signer1]</p>
    <p>Date: [date|req|signer1]</p>
  </div>
</body>
</html>`;
        
        // Write the formatted HTML content to the file
        fs.writeFileSync(tmpHtmlPath, formattedHtml);
        
        console.log(`Created temporary HTML file at: ${tmpHtmlPath}`);
        
        // Use the HTML file instead
        agreementFilePath = tmpHtmlPath;
      }
    } catch (error) {
      console.error('Error processing file:', error);
    }
    
    // Add the file to the form data
    formData.append('file', fs.createReadStream(agreementFilePath));
    
    // Print the file path for debugging
    console.log(`Going to send file at: ${agreementFilePath}`);
  
    // Verify that the file exists and is readable
    try {
      const fileStats = fs.statSync(agreementFilePath);
      console.log(`File size: ${fileStats.size} bytes`);
      
      // Check if file is empty
      if (fileStats.size === 0) {
        throw new Error('File is empty');
      }
    } catch (fileError: any) {
      console.error(`File verification error: ${fileError.message}`);
      throw new Error(`Agreement file cannot be read: ${fileError.message}`);
    }
  
    console.log('File exists and can be read, proceeding with signature request');
    console.log('Sending standard signature request with direct file upload...');
  
    // Add support for text tags (for signature placement)
    formData.append('use_text_tags', 'true');
    formData.append('hide_text_tags', 'true');
  
    // Add HelloSign Client ID (app registration ID)
    formData.append('client_id', DROPBOX_SIGN_CLIENT_ID);
    
    // Add a unique client reference ID to prevent duplicate requests
    const uniqueRefId = `distinkt-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    formData.append('client_reference_id', uniqueRefId);
  
    // Skip email notifications during testing/development
    if (process.env.NODE_ENV !== 'production') {
      formData.append('is_for_embedded_signing', 'true');
    }

    // Use the standard signature request endpoint
    console.log('Using standard signature request endpoint');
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
    
    // Print the raw response for debugging
    console.log('Raw response data:', JSON.stringify(response.data, null, 2));
    
    // Process the response to extract the relevant information
    let signatureId = '';
    let signingUrl = '';
    
    try {
      if (response.data.signature_request) {
        // Regular signature request
        signatureId = response.data.signature_request.signature_request_id;
        signingUrl = response.data.signature_request.signing_url;
        
        console.log('Regular signature request detected');
      } else if (response.data.embedded && response.data.embedded.sign_url) {
        // Embedded signature with sign_url directly included
        signatureId = response.data.signature_request_id;
        signingUrl = response.data.embedded.sign_url;
        
        console.log('Embedded signature request with sign_url detected');
      } else if (response.data.signature_request_id) {
        // Embedded signature without sign_url - need to retrieve it
        signatureId = response.data.signature_request_id;
        
        console.log('Embedded signature request detected, fetching sign_url...');
        
        // Get the first signature ID from the response
        const signatures = response.data.signatures || [];
        if (signatures.length > 0) {
          const signatureIdForUrl = signatures[0].signature_id;
          
          // Get the embedded signing URL
          const embedResponse = await axios.get(
            `https://api.hellosign.com/v3/embedded/sign_url/${signatureIdForUrl}`,
            {
              headers: {
                Authorization: `Basic ${Buffer.from(process.env.DROPBOX_SIGN_API_KEY + ':').toString('base64')}`,
              }
            }
          );
          
          signingUrl = embedResponse.data.embedded.sign_url;
          console.log('Retrieved embedded signing URL:', signingUrl);
        } else {
          console.error('No signatures found in the response');
        }
      } else {
        console.error('Unexpected response format');
      }
      
      // Log the processed response
      console.log('Processed response:', JSON.stringify({
        signatureId,
        signingUrl,
        statusCode: response.status
      }, null, 2));
      
    } catch (parseErr: any) {
      const errorMessage = parseErr.message || String(parseErr);
      console.error('Error processing signature response:', errorMessage);
    }
    
    // For safety, create a fallback mock URL if no signing URL is available
    if (!signingUrl && process.env.NODE_ENV !== 'production') {
      // Extract email and name from options if available
      let email = '';
      let name = '';
      
      // Try to extract from options
      if (options.signers && options.signers.length > 0) {
        email = encodeURIComponent(options.signers[0].email || '');
        name = encodeURIComponent(options.signers[0].name || '');
      }
      
      signingUrl = `/public/agreement.html?signatureId=${signatureId}&mode=test&email=${email}&name=${name}`;
    }
    
    return {
      id: signatureId,
      signingUrl: signingUrl,
      details: response.data,
    };
    
  } catch (error: any) {
    // Enhanced error logging for axios errors
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('Dropbox Sign API Error Response:');
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
      console.error('Headers:', JSON.stringify(error.response.headers, null, 2));
    } else if (error.request) {
      // The request was made but no response was received
      console.error('Dropbox Sign API Error - No Response:', error.request);
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('Dropbox Sign API Error Message:', error.message);
    }
    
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
    console.log(`Attempting to cancel signature request: ${signatureRequestId}`);
    
    // First try the client library
    try {
      await signatureClient.signatureRequestCancel(signatureRequestId);
      console.log(`Successfully canceled signature request via client: ${signatureRequestId}`);
      return { success: true };
    } catch (error) {
      const clientError = error as Error;
      console.log(`Client cancel failed, trying direct API: ${clientError.message}`);
      
      // If client library fails, try direct API call
      // This handles both regular and embedded signature requests
      const response = await axios.post(
        `https://api.hellosign.com/v3/signature_request/cancel/${signatureRequestId}`,
        // Using empty object as body since it's required by axios but not by the API
        {},
        {
          headers: {
            Authorization: `Basic ${Buffer.from(process.env.DROPBOX_SIGN_API_KEY + ':').toString('base64')}`,
          }
        }
      );
      
      console.log(`Direct API cancel response: ${response.status}`);
      return { success: true };
    }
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