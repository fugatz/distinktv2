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
    // Prepare the request data
    const data = {
      name: options.name,
      template_uuid: options.templateId,
      recipients: options.recipients,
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
    const response = await api.post('/documents', data);
    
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
    // Create a session for the document
    const response = await api.post(`/documents/${documentId}/session`, {
      recipient: recipientEmail,
      lifetime: 3600, // 1 hour session
    });

    return {
      id: response.data.id,
      expiresAt: response.data.expires_at
    };
  } catch (error: any) {
    console.error('PandaDoc error creating document session:', error.response?.data || error.message);
    throw new Error(`Failed to create document session: ${error.response?.data?.message || error.message}`);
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
    
    // Create document from template - with better error handling
    console.log('Attempting to create document with template_uuid:', payload.template_uuid);
    let documentResponse;
    try {
      documentResponse = await api.post('/documents', payload);
    } catch (apiError: any) {
      console.error('Document creation error:', apiError.response?.data);
      if (apiError.response?.data?.detail) {
        console.error('Validation error details:', JSON.stringify(apiError.response.data.detail, null, 2));
      }
      throw apiError;
    }
    
    const documentId = documentResponse.data.id;
    
    console.log(`Document created with ID: ${documentId}`);
    
    // Send the document
    await api.post(`/documents/${documentId}/send`, {
      subject: options.subject || 'Please sign this document',
      message: options.message || 'Please review and sign this document.'
    });
    
    console.log(`Document ${documentId} sent for signature`);
    
    // Get document details including signing link
    const documentDetails = await api.get(`/documents/${documentId}`);
    
    // Extract the signing URL
    let signingUrl = '';
    if (documentDetails.data.status === 'document.sent') {
      // Find the signing link for the first signer
      const recipientResponse = await api.get(`/documents/${documentId}/session`);
      signingUrl = recipientResponse.data.id 
        ? `https://app.pandadoc.com/s/${recipientResponse.data.id}` 
        : '';
    }
    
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
          role: 'Client',
          email: clientEmail,
          first_name: clientName.split(' ')[0] || 'Client',
          last_name: clientName.split(' ').slice(1).join(' ') || `${clientId}`
        },
        {
          role: 'Company',
          email: process.env.NODE_ENV !== 'production' ? 'admin@example.com' : (process.env.ADMIN_EMAIL || 'admin@distinkt.co'),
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
          role: 'Director',
          email: directorEmail,
          first_name: firstName,
          last_name: lastName
        },
        {
          role: 'Agency',
          email: process.env.NODE_ENV !== 'production' ? 'admin@example.com' : (process.env.ADMIN_EMAIL || 'admin@distinkt.co'),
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