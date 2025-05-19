import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { SystemSettingsData } from '@shared/schema';
import { db } from '../db';
import { systemSettings } from '../../shared/schema';
import { eq, sql } from 'drizzle-orm';
import { storage } from '../storage';

// Base URL for PandaDoc API
const API_BASE_URL = 'https://api.pandadoc.com/public/v1';

// Check if API key is set
if (!process.env.PANDADOC_API_KEY) {
  console.error('PANDADOC_API_KEY environment variable is not set');
}

// Helper function for API calls
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Authorization': `API-Key ${process.env.PANDADOC_API_KEY}`,
    'Content-Type': 'application/json'
  }
});

// Helper to wait for a document to be in the required state
async function waitForDocumentStatus(documentId: string, targetStatus: string = 'document.draft', maxAttempts: number = 10, initialDelay: number = 2000): Promise<boolean> {
  console.log(`Waiting for document ${documentId} to reach status: ${targetStatus}`);
  let attempts = 0;
  let currentDelay = initialDelay;
  
  // These are the valid document states that can transition to draft eventually
  const validProgressionStates = ['document.uploaded', 'document.processing'];
  
  while (attempts < maxAttempts) {
    try {
      console.log(`Checking document status (attempt ${attempts + 1}/${maxAttempts})...`);
      const response = await api.get(`/documents/${documentId}`);
      const status = response.data.status;
      
      console.log(`Current status: ${status}`);
      
      // If we've reached the target status, we're done
      if (status === targetStatus) {
        console.log(`Document reached target status: ${targetStatus}`);
        return true;
      }
      
      // Document has reached another valid status that can be used
      if (targetStatus === 'document.draft' && status === 'document.sent') {
        console.log(`Document is already in sent status (${status}), which is usable`);
        return true;
      }
      
      // Handle error states
      if (status === 'document.error') {
        console.error(`Document processing failed: ${response.data.info_message || 'Unknown error'}`);
        return false;
      }
      
      // Check if the document is in a valid progression state
      if (!validProgressionStates.includes(status) && status !== targetStatus) {
        console.warn(`Document is in unexpected state ${status}, which may not transition to ${targetStatus}`);
      }
      
      // Wait before next attempt with exponential backoff
      attempts++;
      console.log(`Waiting ${currentDelay}ms before next check...`);
      await new Promise(resolve => setTimeout(resolve, currentDelay));
      currentDelay *= 1.5; // Gentler exponential backoff
    } catch (error) {
      console.error(`Error checking document status: ${error}`);
      attempts++;
      await new Promise(resolve => setTimeout(resolve, currentDelay));
      currentDelay *= 1.5;
    }
  }
  
  console.warn(`Reached maximum attempts (${maxAttempts}) waiting for document status`);
  return false;
}

// Function to validate API credentials and set up templates
export async function checkApiCredentials() {
  try {
    console.log('Checking PandaDoc API credentials...');
    
    // Get list of templates to verify API connectivity
    const response = await api.get('/templates');
    
    console.log('PandaDoc API credentials are valid.');
    console.log(`Found ${response.data?.results?.length || 0} templates.`);
    
    if (response.data?.results?.length > 0) {
      console.log('Available template IDs:');
      
      // Find Director Agreement templates
      const directorTemplates: any[] = [];
      
      response.data.results.forEach((template: any) => {
        let templateInfo = `- ${template.id}: ${template.name || 'Untitled'}`;
        
        // Check if this is a Director Agreement template (by name)
        if (template.name?.includes('Director Agreement')) {
          templateInfo += ' (Director Agreement)';
          directorTemplates.push(template);
        }
        
        // Log the template info
        console.log(templateInfo);
      });
      
      // Update the system settings with the latest template ID
      if (directorTemplates.length > 0) {
        try {
          // Sort the templates by creation date (newest first)
          directorTemplates.sort((a, b) => {
            const dateA = new Date(a.date_created || 0).getTime();
            const dateB = new Date(b.date_created || 0).getTime();
            return dateB - dateA; // Descending order (newest first)
          });
          
          // Get the newest template
          const latestDirectorTemplate = directorTemplates[0];
          
          if (latestDirectorTemplate) {
            // Check the current template ID in the database
            const [currentSetting] = await db.select()
              .from(systemSettings)
              .where(eq(systemSettings.key, 'directorAgreementTemplateId'));
            
            if (!currentSetting || currentSetting.value !== `"${latestDirectorTemplate.id}"`) {
              console.log(`Updating system settings with latest Director Agreement template ID: ${latestDirectorTemplate.id}`);
              
              const templateId: string = latestDirectorTemplate.id;
              
              // Update the template ID in the database
              if (currentSetting) {
                await db.update(systemSettings)
                  .set({ 
                    value: JSON.stringify(templateId),
                    updatedAt: new Date()
                  })
                  .where(eq(systemSettings.key, 'directorAgreementTemplateId'));
              } else {
                await db.insert(systemSettings)
                  .values({
                    key: 'directorAgreementTemplateId',
                    value: JSON.stringify(templateId),
                    createdAt: new Date(),
                    updatedAt: new Date()
                  });
              }
              
              // Also update the agreement settings if necessary
              const [agreementSettings] = await db.select()
                .from(systemSettings)
                .where(eq(systemSettings.key, 'agreementSettings'));
              
              if (!agreementSettings) {
                await db.insert(systemSettings)
                  .values({
                    key: 'agreementSettings',
                    value: JSON.stringify({ 
                      useTemplates: true,
                      defaultSignerRole: 'Director',
                      defaultCounterpartyRole: 'Agency' 
                    }),
                    createdAt: new Date(),
                    updatedAt: new Date()
                  });
              } else {
                let settings = JSON.parse(String(agreementSettings.value));
                settings.useTemplates = true;
                await db.update(systemSettings)
                  .set({ 
                    value: JSON.stringify(settings),
                    updatedAt: new Date()
                  })
                  .where(eq(systemSettings.key, 'agreementSettings'));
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
    
    return true;
  } catch (error: any) {
    console.error('Failed to verify PandaDoc API credentials:', error.message);
    
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error details:', error.response.data || 'No error details');
    }
    
    return false;
  }
}

// Initialize and check credentials on startup
checkApiCredentials().catch(err => {
  console.error('Failed to initialize PandaDoc service:', err);
});

// Interface for template signature options
interface TemplateSignatureOptions {
  templateId: string;
  name: string;  // Document name
  subject?: string; // Email subject (if sent via email)
  message?: string; // Email message (if sent via email)
  signers: {
    role: string;
    email: string;
    first_name: string;
    last_name: string;
  }[];
  metadata?: Record<string, string>;
  tags?: string[];
  custom_fields?: { name: string; value: string }[];
  parse_form_fields?: boolean;
}

/**
 * Create a signature request using a template
 */
// Create a document from a template
export async function createDocumentFromTemplate(options: { 
  templateId: string;
  name: string;
  recipients: Array<{
    email: string;
    first_name: string;
    last_name: string;
    role: string;
  }>;
  fields?: Record<string, any>;
  metadata?: Record<string, string>;
  tags?: string[];
}) {
  try {
    // Update roles if needed - some templates might use "Client" instead of "Director"
    // But keep original role as specified by the caller
    const recipients = options.recipients.map(recipient => {
      return {
        ...recipient,
        // Keep original role from options - user will set the correct role in their system
        role: recipient.role
      };
    });

    // Prepare the request data
    const data = {
      name: options.name,
      template_uuid: options.templateId,
      recipients: recipients,
      fields: options.fields || {},
      metadata: options.metadata || {},
      tags: options.tags || []
    };

    console.log('Creating PandaDoc document with data:', JSON.stringify(data, null, 2));
    
    // Log the headers we're using
    console.log('Using PandaDoc API headers:', {
      'Authorization': 'API-Key XXXX-REDACTED-XXXX',
      'Content-Type': 'application/json'
    });
    
    // Make the API call to create a document from template
    let response;
    try {
      response = await api.post('/documents', data);
    } catch (initialError: any) {
      // If we get a role error, try again with 'Client' role
      if (initialError.response?.data?.detail?.non_field_errors?.some((error: string) => 
          error.includes('Role') && error.includes('does not exist'))) {
        console.log('Role error detected, attempting with "Client" role instead');
        
        // Modify the recipients to use 'Client' role
        data.recipients = options.recipients.map(recipient => ({
          ...recipient,
          role: 'Client'
        }));
        
        // Try again with modified data
        response = await api.post('/documents', data);
      } else {
        // If it's not a role error, rethrow
        throw initialError;
      }
    }
    
    console.log('PandaDoc API response status:', response.status);
    console.log('PandaDoc API response:', JSON.stringify(response.data, null, 2));

    // Return document info
    return {
      id: response.data.id,
      status: response.data.status,
      name: response.data.name,
    };
  } catch (error: any) {
    console.error('PandaDoc error creating document from template:', error.response?.data || error.message);
    throw new Error(`Failed to create document from template: ${error.response?.data?.message || error.message}`);
  }
}

// Send a document for signing
export async function sendDocument(
  documentId: string, 
  subject = 'Please sign this document',
  message = 'Please review and sign this document.'
) {
  try {
    // Send the document using PandaDoc API
    const response = await api.post(`/documents/${documentId}/send`, {
      subject,
      message
    });

    return {
      id: documentId,
      status: response.data.status
    };
  } catch (error: any) {
    console.error('PandaDoc error sending document:', error.response?.data || error.message);
    throw new Error(`Failed to send document: ${error.response?.data?.message || error.message}`);
  }
}

// Create a document session for embedded signing
export async function createDocumentSession(documentId: string, recipientEmail: string) {
  try {
    // Wait for the document to reach a usable state first
    console.log(`Ensuring document ${documentId} is in a usable state before creating session...`);
    
    // Try to wait for the document to reach draft state
    const isReady = await waitForDocumentStatus(documentId, 'document.draft', 15, 2000);
    
    if (!isReady) {
      console.warn(`Document ${documentId} did not reach draft state in time, but will try to create session anyway`);
    } else {
      console.log(`Document ${documentId} is now in a usable state`);
    }
    
    // Check current document status
    const response = await api.get(`/documents/${documentId}`);
    const documentStatus = response.data.status;
    
    console.log(`Creating document session for document ${documentId} with status ${documentStatus}`);
    
    // If document is in draft state, try to send it first (necessary for creating a session)
    if (documentStatus === 'document.draft') {
      try {
        console.log(`Document ${documentId} is in draft state, attempting to send it first...`);
        
        // Try to send the document to activate it for session creation
        await api.post(`/documents/${documentId}/send`, {
          subject: "Please sign this document",
          message: "This document requires your signature."
        });
        
        console.log(`Successfully sent document ${documentId}`);
        
        // Wait a moment for the document status to update
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Check status again after sending
        const updatedResponse = await api.get(`/documents/${documentId}`);
        const updatedStatus = updatedResponse.data.status;
        console.log(`Document status after sending: ${updatedStatus}`);
        
        // Now try to create a session
        try {
          console.log(`Attempting to create session for document ${documentId} after sending`);
          const sessionResponse = await api.post(`/documents/${documentId}/session`, {
            recipient: recipientEmail,
            lifetime: 3600 // 1 hour
          });
          
          console.log(`Session created successfully for sent document ${documentId}`);
          return {
            id: sessionResponse.data.id,
            expiresAt: sessionResponse.data.expires_at
          };
        } catch (sessionAfterSendError: any) {
          console.error(`Session creation failed after sending: ${sessionAfterSendError.message}`);
          
          // Return direct URL as fallback if we can't create a session
          return {
            id: '',
            expiresAt: null,
            status: updatedStatus,
            directUrl: `https://app.pandadoc.com/doc/${documentId}`,
            message: "Session creation failed - Using direct document URL for signing"
          };
        }
      } catch (sendError: any) {
        // Handle send error - likely permission restriction in demo account
        console.error(`Error sending document: ${sendError.message}`);
        
        if (sendError.response?.data?.info_message?.includes('not allowed to send')) {
          console.log('Permission restriction detected - using direct URL method for demo account');
          
          // For demo accounts with restrictions, use direct URL and custom handling
          return {
            id: '',
            expiresAt: null,
            status: documentStatus,
            directUrl: `https://app.pandadoc.com/doc/${documentId}`,
            demoAccount: true,
            message: "Using direct PandaDoc access due to demo account restrictions"
          };
        } else {
          // For other errors, return detailed information
          return {
            id: '',
            expiresAt: null,
            status: documentStatus,
            directUrl: `https://app.pandadoc.com/doc/${documentId}`,
            error: sendError.message,
            message: "Error occurred during document sending - using direct URL"
          };
        }
      }
    } else if (documentStatus === 'document.sent') {
      // For already sent documents, create a regular session
      try {
        console.log(`Document ${documentId} is already in sent state, creating standard session`);
        const sessionResponse = await api.post(`/documents/${documentId}/session`, {
          recipient: recipientEmail,
          lifetime: 3600, // 1 hour session
        });
    
        console.log(`Session created successfully for sent document ${documentId}`);
        return {
          id: sessionResponse.data.id,
          expiresAt: sessionResponse.data.expires_at
        };
      } catch (sentDocSessionError: any) {
        console.error(`Failed to create session for sent document: ${sentDocSessionError.message}`);
        
        // Return direct URL as fallback
        return {
          id: '',
          expiresAt: null,
          status: documentStatus,
          directUrl: `https://app.pandadoc.com/doc/${documentId}`,
          message: "Could not create session for sent document - using direct URL"
        };
      }
    } else if (documentStatus === 'document.uploaded' || documentStatus === 'document.processing') {
      // Document is still being processed, wait longer and try again
      console.log(`Document ${documentId} is still being processed (${documentStatus}), waiting longer...`);
      
      // Wait for 5 seconds
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Try again with a recursive call
      console.log(`Retrying session creation after waiting for document ${documentId}`);
      return await createDocumentSession(documentId, recipientEmail);
    } else {
      // For other document states, try the direct URL approach
      console.log(`Document ${documentId} is in state ${documentStatus}, using direct URL approach`);
      
      return {
        id: '',
        expiresAt: null,
        status: documentStatus,
        directUrl: `https://app.pandadoc.com/doc/${documentId}`,
        message: `Document is in ${documentStatus} state - using direct URL access`
      };
    }
  } catch (error: any) {
    console.error('PandaDoc error creating document session:', error.response?.data || error.message);
    
    // Always return direct URL as fallback
    return {
      id: '',
      expiresAt: null,
      error: error.message,
      directUrl: `https://app.pandadoc.com/doc/${documentId}`,
      message: "Error processing document - using direct URL access"
    };
  }
}

// Legacy function for compatibility
export async function createSignatureRequestFromTemplate(options: TemplateSignatureOptions) {
  try {
    console.log(`Creating PandaDoc signature request from template: ${options.templateId}`);
    
    // Prepare the request to PandaDoc API
    const payload = {
      name: options.name,
      template_uuid: options.templateId,
      recipients: options.signers.map(signer => ({
        email: signer.email,
        first_name: signer.first_name,
        last_name: signer.last_name,
        role: signer.role,
        signing_order: 1  // All signers at the same time
      })),
      metadata: options.metadata || {},
      tags: options.tags || [],
      fields: {}, // Optional field data
      custom_fields: options.custom_fields || []
    };
    
    console.log('Sending PandaDoc template request payload:', JSON.stringify(payload, null, 2));
    
    // Create document from template - with better error handling and retries
    console.log('Attempting to create document with template_uuid:', payload.template_uuid);
    let documentResponse;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount <= maxRetries) {
      try {
        documentResponse = await api.post('/documents', payload);
        console.log(`Document creation successful on attempt ${retryCount + 1}`);
        break; // Success, exit the retry loop
      } catch (apiError: any) {
        console.error(`Document creation error (attempt ${retryCount + 1}/${maxRetries + 1}):`, apiError.response?.data);
        
        if (apiError.response?.data?.detail) {
          console.error('Validation error details:', JSON.stringify(apiError.response.data.detail, null, 2));
        }
        
        retryCount++;
        
        // Stop retrying if this is a validation error (retrying won't help)
        if (apiError.response?.data?.type === 'validation_error') {
          throw apiError;
        }
        
        // If we've reached the max retries, throw the error
        if (retryCount > maxRetries) {
          throw apiError;
        }
        
        // Otherwise, wait and retry
        const delay = 1000 * retryCount; // Increasing delay
        console.log(`Retrying document creation in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    if (!documentResponse) {
      throw new Error('Failed to create document after multiple attempts');
    }
    
    const documentId = documentResponse.data.id;
    
    console.log(`Document created with ID: ${documentId}`);
    
    // Wait for document to be in draft state before sending
    const isReady = await waitForDocumentStatus(documentId, 'document.draft', 10, 1000);
    
    if (!isReady) {
      throw new Error(`Document ${documentId} failed to reach draft state after multiple attempts`);
    }
    
    // IMPORTANT CHANGE: Instead of sending the document, we'll use the document in draft mode
    // This is a workaround for the "You are not allowed to send documents outside of your organization" error
    console.log(`Document ${documentId} is in draft state - using embedded signing instead of sending`);
    
    // We're going to create a document session without sending the document
    // This approach uses the PandaDoc embedded documents workflow instead of email-based signing
    console.log(`Skipping document sending step due to PandaDoc permissions limitations - using draft state instead`);
    
    // Get document details including signing link
    const documentDetails = await api.get(`/documents/${documentId}`);
    
    // Extract the signing URL
    let signingUrl = '';
    
    // Use direct PandaDoc URLs for public document viewing
    console.log('Using direct PandaDoc URLs for document viewing/signing');
    
    // Generate a public view URL for the document 
    // This URL will show the document with a watermark in demo mode
    // In production this is the URL the user can use to view and sign the document
    signingUrl = `https://app.pandadoc.com/document/${documentId}`;
    
    // For testing/demo access
    const viewUrl = `https://app.pandadoc.com/document/${documentId}/view`;
    const editUrl = `https://app.pandadoc.com/document/${documentId}/edit`;
    
    console.log(`Document created with ID ${documentId} - direct access URLs:`);
    console.log(`Sign URL: ${signingUrl}`);
    console.log(`View URL: ${viewUrl}`);
    console.log(`Edit URL: ${editUrl}`);
    
    return {
      id: documentId,
      signingUrl,
      details: documentDetails.data
    };
  } catch (error: any) {
    // Enhanced error logging for API errors
    if (error.response) {
      console.error('=== PandaDoc API Error Response: ===');
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
      
      // Check if this is a validation error
      if (error.response.data?.type === 'validation_error') {
        console.error('Validation error details:', JSON.stringify(error.response.data.detail, null, 2));
        
        // Return more specific error message
        throw new Error(`PandaDoc validation error: ${JSON.stringify(error.response.data.detail)}`);
      }
    } else if (error.request) {
      console.error('PandaDoc API Error - No Response:', error.request);
    } else {
      console.error('PandaDoc API Error Message:', error.message);
    }
    
    throw error;
  }
}

/**
 * Create a client agreement signature request
 */
export async function createClientAgreementSignature(
  clientId: number,
  clientName: string,
  clientEmail: string,
  version: string = '1.0'
) {
  try {
    console.log(`Creating client agreement signature for client ${clientId} (${clientName}, ${clientEmail})`);
    
    // Get client agreement template ID from settings
    const clientTemplateRows = await db.select()
      .from(systemSettings)
      .where(sql`${systemSettings.key} IN ('pandadoc.clientAgreementTemplateId', 'clientAgreementTemplateId')`);
    
    // Try to find the PandaDoc specific template first, then fall back to the generic one
    const clientTemplateRow = clientTemplateRows.find(s => s.key === 'pandadoc.clientAgreementTemplateId') || 
                             clientTemplateRows.find(s => s.key === 'clientAgreementTemplateId');
    
    let templateId = '';
    if (clientTemplateRow) {
      try {
        const parsed = JSON.parse(String(clientTemplateRow.value));
        templateId = typeof parsed === 'string' ? parsed : String(parsed);
      } catch (e) {
        templateId = String(clientTemplateRow.value);
      }
    }
    
    // Fall back to director agreement template if no client template
    if (!templateId) {
      const directorTemplateRows = await db.select()
        .from(systemSettings)
        .where(sql`${systemSettings.key} IN ('pandadoc.directorAgreementTemplateId', 'directorAgreementTemplateId')`);
      
      const directorTemplateRow = directorTemplateRows.find(s => s.key === 'pandadoc.directorAgreementTemplateId') || 
                                 directorTemplateRows.find(s => s.key === 'directorAgreementTemplateId');
      
      if (directorTemplateRow) {
        try {
          const parsed = JSON.parse(String(directorTemplateRow.value));
          templateId = typeof parsed === 'string' ? parsed : String(parsed);
        } catch (e) {
          templateId = String(directorTemplateRow.value);
        }
        console.log('Using director agreement template as fallback:', templateId);
      }
    }
    
    if (!templateId) {
      throw new Error('No template ID found for client agreement');
    }
    
    console.log(`Using client agreement template ID: ${templateId}`);
    
    // Define the signature request options
    const options: TemplateSignatureOptions = {
      templateId: templateId,
      name: `Distinkt.co Client Agreement v${version} - ${clientName}`,
      subject: `Distinkt.co Client Agreement v${version}`,
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          role: 'Client', // Correct role from template
          email: clientEmail,
          first_name: clientName.split(' ')[0] || 'Client',
          last_name: clientName.split(' ').slice(1).join(' ') || `${clientId}`
        },
        {
          role: 'Distinkt', // Correct role from template
          email: 'admin@distinkt.co',
          first_name: 'Distinkt.co',
          last_name: 'Admin'
        }
      ],
      metadata: {
        documentType: 'client_agreement',
        clientId: clientId.toString(),
        agreementVersion: version
      },
      tags: ['client_agreement'],
      custom_fields: [
        { name: 'agreement_version', value: version },
        { name: 'effective_date', value: new Date().toLocaleDateString() }
      ]
    };
    
    // Create the document from template
    const documentInfo = await createSignatureRequestFromTemplate(options);
    
    // Create a document session for immediate signing
    const sessionInfo = await createDocumentSession(documentInfo.id, clientEmail);
    
    // Return the document and session info
    return {
      id: documentInfo.id,
      status: documentInfo.details?.status || 'created',
      signingUrl: sessionInfo.id || ''
    };
  } catch (error) {
    console.error('Error creating client agreement signature:', error);
    throw error;
  }
}

/**
 * Create a director agreement signature request
 */
export async function createDirectorAgreementSignature(
  directorId: number,
  directorName: string,
  directorEmail: string,
  version: string = '1.0'
) {
  try {
    console.log(`Creating PandaDoc signature request for director ${directorId}`, {
      name: directorName,
      email: directorEmail,
      agreementVersion: version
    });
    
    // Validate email format
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!directorEmail || !emailPattern.test(directorEmail)) {
      console.error(`Invalid email format for director ${directorId}: ${directorEmail}`);
      throw new Error(`Invalid email format for director: ${directorEmail}`);
    }
    
    // Make sure we don't have example.com emails in production
    if (process.env.NODE_ENV === 'production' && directorEmail.endsWith('example.com')) {
      console.error(`Cannot use example.com email in production: ${directorEmail}`);
      throw new Error(`Cannot use example.com email in production: ${directorEmail}`);
    }
    
    // Timestamp for unique identification
    const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
    
    // Split name into first and last
    const nameParts = directorName.split(' ');
    const firstName = nameParts[0] || 'Director';
    const lastName = nameParts.slice(1).join(' ') || `${directorId}`;
    
    // Get template ID from settings
    const templateSettings = await db.select()
      .from(systemSettings)
      .where(sql`${systemSettings.key} IN ('pandadoc.directorAgreementTemplateId', 'directorAgreementTemplateId')`);
    
    // Try to find the PandaDoc specific template first, then fall back to the generic one
    const templateSetting = templateSettings.find(s => s.key === 'pandadoc.directorAgreementTemplateId') || 
                           templateSettings.find(s => s.key === 'directorAgreementTemplateId');
    
    if (!templateSetting) {
      throw new Error('No template ID found in system settings');
    }
    
    // Handle the value safely without assuming it's JSON
    let templateId: string;
    try {
      // Try to parse in case it's stored as JSON
      const parsed = JSON.parse(String(templateSetting.value));
      templateId = typeof parsed === 'string' ? parsed : String(parsed);
    } catch (e) {
      // If parsing fails, use the raw value
      templateId = String(templateSetting.value);
    }
    
    console.log(`Using template ID from settings: ${templateId}`);
    
    const options: TemplateSignatureOptions = {
      templateId,
      name: `Director Agreement - ${directorName} v${version}`,
      subject: 'Please sign your Director Agreement',
      message: 'Please sign this agreement to formalize your relationship with Distinkt.co.',
      signers: [
        {
          role: 'Client', // Correct role from template
          email: directorEmail,
          first_name: firstName,
          last_name: lastName
        },
        {
          role: 'Distinkt', // Correct role from template
          email: 'admin@distinkt.co',
          first_name: 'Distinkt.co',
          last_name: 'Admin'
        }
      ],
      metadata: {
        documentType: 'director_agreement',
        directorId: directorId.toString(),
        agreementVersion: version
      },
      tags: ['director-agreement', `director-${directorId}`],
      custom_fields: [
        { name: 'agreement_version', value: version },
        { name: 'effective_date', value: new Date().toLocaleDateString() }
      ]
    };
    
    return await createSignatureRequestFromTemplate(options);
  } catch (error) {
    console.error('Error creating director agreement signature request:', error);
    throw error;
  }
}

/**
 * Get the status of a signature request
 */
export async function getSignatureStatus(documentId: string) {
  try {
    console.log(`Checking signature status for document: ${documentId}`);
    
    const response = await api.get(`/documents/${documentId}`);
    
    console.log(`Document status: ${response.data.status}`);
    
    let status = 'pending';
    let completedAt = null;
    
    // Map PandaDoc statuses to our application statuses
    switch (response.data.status) {
      case 'document.draft':
        status = 'draft';
        break;
      case 'document.sent':
        status = 'in_progress';
        break;
      case 'document.completed':
        status = 'completed';
        completedAt = response.data.date_completed ? new Date(response.data.date_completed) : new Date();
        break;
      case 'document.declined':
        status = 'declined';
        break;
      case 'document.expired':
        status = 'expired';
        break;
      case 'document.error':
        status = 'error';
        break;
      default:
        status = 'unknown';
    }
    
    return {
      id: documentId,
      status,
      completedAt,
      details: response.data
    };
  } catch (error) {
    console.error(`Error getting signature status for document ${documentId}:`, error);
    throw error;
  }
}

/**
 * Cancel a signature request
 */
export async function cancelSignatureRequest(documentId: string) {
  try {
    console.log(`Cancelling signature request for document: ${documentId}`);
    
    await api.delete(`/documents/${documentId}`);
    
    console.log(`Successfully cancelled document: ${documentId}`);
    
    return true;
  } catch (error) {
    console.error(`Error cancelling document ${documentId}:`, error);
    throw error;
  }
}

/**
 * Download a completed document
 */
export async function downloadDocument(documentId: string, outputPath: string) {
  try {
    console.log(`Downloading document: ${documentId}`);
    
    const response = await api.get(`/documents/${documentId}/download`, {
      responseType: 'stream'
    });
    
    const writer = fs.createWriteStream(outputPath);
    
    response.data.pipe(writer);
    
    return new Promise<string>((resolve, reject) => {
      writer.on('finish', () => resolve(outputPath));
      writer.on('error', reject);
    });
  } catch (error) {
    console.error(`Error downloading document ${documentId}:`, error);
    throw error;
  }
}