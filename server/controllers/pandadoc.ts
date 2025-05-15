import { Request, Response } from 'express';
import axios from 'axios';
import { storage } from '../storage';
import { getSignatureStatus } from '../services/pandadoc';

const PANDADOC_API_URL = 'https://api.pandadoc.com/public/v1';

/**
 * Create a document session for embedded signing
 */
export async function createDocumentSession(req: Request, res: Response) {
  try {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const documentId = req.params.id;
    
    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }
    
    // Create a PandaDoc session for embedded signing
    try {
      // Get the user's email from the database if not available in req.user
      const user = await storage.getUserById(req.user.id);
      const userEmail = user?.email || '';
      
      if (!userEmail) {
        return res.status(400).json({ message: 'User email not found' });
      }
      
      const response = await axios.post(
        `${PANDADOC_API_URL}/documents/${documentId}/session`,
        {
          recipient: userEmail,
          lifetime: 3600, // 1 hour session
          // Use share with expiration option to ensure security
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
        },
        {
          headers: {
            'Authorization': `API-Key ${process.env.PANDADOC_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (response.data && response.data.id) {
        // Return the session data
        return res.status(200).json({
          url: `https://app.pandadoc.com/s/${response.data.id}`,
          sessionId: response.data.id,
          expiresAt: response.data.expires_at
        });
      } else {
        throw new Error('Invalid response from PandaDoc API');
      }
    } catch (error: any) {
      console.error('PandaDoc session creation error:', error);
      
      // Handle specific API error cases
      if (error.response) {
        console.error('PandaDoc API error response:', error.response.data);
        return res.status(error.response.status).json({
          message: `PandaDoc API error: ${error.response.data.message || error.response.statusText}`,
          error: error.response.data
        });
      }
      
      return res.status(500).json({ 
        message: 'Failed to create PandaDoc session',
        error: error.message
      });
    }
  } catch (error) {
    console.error('Error creating PandaDoc session:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * Create a new document from a template
 */
export async function createDocumentFromTemplate(req: Request, res: Response) {
  try {
    console.log('PandaDoc createDocumentFromTemplate called, request body:', JSON.stringify(req.body, null, 2));
    
    // Check if user is authenticated
    if (!req.user) {
      console.log('No authenticated user found for document creation');
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }
    
    console.log('User authenticated:', req.user.id);
    
    // Get the user's full info including email
    const user = await storage.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    console.log('User details retrieved:', user.id, user.email);

    const { templateId, name, recipients, fields, metadata, tags } = req.body;
    
    if (!templateId) {
      return res.status(400).json({ message: 'Template ID is required' });
    }
    
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ message: 'At least one recipient is required' });
    }
    
    // Create a document from template using PandaDoc API
    try {
      const response = await axios.post(
        `${PANDADOC_API_URL}/documents`,
        {
          name: name || 'Document from template',
          template_uuid: templateId,
          recipients: recipients,
          fields: fields || {},
          metadata: metadata || {},
          tags: tags || []
        },
        {
          headers: {
            'Authorization': `API-Key ${process.env.PANDADOC_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Return the document data
      return res.status(201).json({
        id: response.data.id,
        status: response.data.status,
        name: response.data.name,
        message: 'Document created successfully'
      });
    } catch (error: any) {
      console.error('PandaDoc document creation error:', error);
      
      // Handle specific API error cases
      if (error.response) {
        console.error('PandaDoc API error response:', JSON.stringify(error.response.data, null, 2));
        console.error('Status code:', error.response.status);
        console.error('Status text:', error.response.statusText);
        return res.status(error.response.status).json({
          message: `PandaDoc API error: ${error.response.data?.message || error.response.statusText}`,
          error: error.response.data
        });
      }
      
      // Log full error for debugging
      console.error('Full error object:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      return res.status(500).json({ 
        message: 'Failed to create document from template',
        error: error.message
      });
    }
  } catch (error) {
    console.error('Error creating document from template:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * Get document status
 */
export async function getDocumentStatus(req: Request, res: Response) {
  try {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const documentId = req.params.id;
    
    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }
    
    // Get document status from PandaDoc API
    try {
      const response = await axios.get(
        `${PANDADOC_API_URL}/documents/${documentId}`,
        {
          headers: {
            'Authorization': `API-Key ${process.env.PANDADOC_API_KEY}`
          }
        }
      );
      
      // Map PandaDoc status to our application status
      let status = 'unknown';
      switch(response.data.status) {
        case 'document.draft':
          status = 'draft';
          break;
        case 'document.sent':
          status = 'in_progress';
          break;
        case 'document.completed':
          status = 'completed';
          break;
        case 'document.declined':
          status = 'declined';
          break;
        case 'document.expired':
          status = 'expired';
          break;
        default:
          status = 'unknown';
      }
      
      // Generate the direct signing URL
      const signingUrl = `https://app.pandadoc.com/document/${response.data.id}`;
      
      // Return the document status with signing URL
      return res.status(200).json({
        id: response.data.id,
        status: response.data.status, // Use the original PandaDoc status for client formatting
        name: response.data.name,
        completedAt: response.data.date_completed,
        createdAt: response.data.date_created,
        metadata: response.data.metadata,
        signingUrl: signingUrl
      });
    } catch (error: any) {
      console.error('PandaDoc document status error:', error);
      
      // Handle specific API error cases
      if (error.response) {
        console.error('PandaDoc API error response:', error.response.data);
        return res.status(error.response.status).json({
          message: `PandaDoc API error: ${error.response.data.message || error.response.statusText}`,
          error: error.response.data
        });
      }
      
      return res.status(500).json({ 
        message: 'Failed to get document status',
        error: error.message
      });
    }
  } catch (error) {
    console.error('Error getting document status:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

/**
 * Send a document for signing
 */
export async function sendDocument(req: Request, res: Response) {
  try {
    // Check if user is authenticated
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const documentId = req.params.id;
    const { subject, message } = req.body;
    
    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }
    
    // Send document using PandaDoc API
    try {
      const response = await axios.post(
        `${PANDADOC_API_URL}/documents/${documentId}/send`,
        {
          subject: subject || 'Please sign this document',
          message: message || 'Please review and sign this document.'
        },
        {
          headers: {
            'Authorization': `API-Key ${process.env.PANDADOC_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Return success message
      return res.status(200).json({
        id: documentId,
        status: response.data.status,
        message: 'Document sent successfully'
      });
    } catch (error: any) {
      console.error('PandaDoc send document error:', error);
      
      // Handle specific API error cases
      if (error.response) {
        console.error('PandaDoc API error response:', error.response.data);
        return res.status(error.response.status).json({
          message: `PandaDoc API error: ${error.response.data.message || error.response.statusText}`,
          error: error.response.data
        });
      }
      
      return res.status(500).json({ 
        message: 'Failed to send document',
        error: error.message
      });
    }
  } catch (error) {
    console.error('Error sending document:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}