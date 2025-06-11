import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { 
  createEmbeddedSigningRequest, 
  getDocumentStatus, 
  refreshEmbeddedSigningUrl, 
  downloadSignedDocument, 
  cancelDocument,
  createClientAgreementSignature,
  createDirectorAgreementSignature,
  isBoldsignConfigured,
  testBoldsignConnection
} from '../services/boldsign-complete';
import { storage } from '../storage';
import { logger } from '../utils/logger';

/**
 * Create a new signature request for an agreement
 */
export const createSignatureRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, agreementType, agreementId, recipientEmail, recipientName, redirectUrl } = req.body;

    if (!userId || !agreementType || !recipientEmail || !recipientName) {
      return res.status(400).json({ 
        message: 'Missing required fields: userId, agreementType, recipientEmail, recipientName' 
      });
    }

    // Check if Boldsign is configured
    if (!isBoldsignConfigured()) {
      return res.status(503).json({ 
        message: 'E-signature service not configured. Please set BOLDSIGN_API_KEY environment variable.' 
      });
    }

    // Get user from database
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    let signingResult;

    try {
      // Create signature request based on agreement type
      if (agreementType === 'client') {
        signingResult = await createClientAgreementSignature(
          userId, 
          recipientName, 
          recipientEmail, 
          redirectUrl || `${req.protocol}://${req.get('host')}/agreement-signed`
        );
      } else if (agreementType === 'director') {
        signingResult = await createDirectorAgreementSignature(
          userId, 
          recipientName, 
          recipientEmail, 
          redirectUrl || `${req.protocol}://${req.get('host')}/agreement-signed`
        );
      } else {
        return res.status(400).json({ message: 'Invalid agreement type. Must be "client" or "director"' });
      }
    } catch (agreementError) {
      logger.error('Agreement creation error:', agreementError);
      
      // Check if it's a missing template error
      if (agreementError.message.includes('template not found')) {
        return res.status(404).json({ 
          message: 'Agreement template not found. Please contact administrator.',
          error: agreementError.message 
        });
      }
      
      return res.status(500).json({ 
        message: 'Failed to create agreement signature request', 
        error: agreementError.message 
      });
    }

    // Save the signature request details in our database
    const signatureRecord = await storage.createSignatureRequest({
      documentId: signingResult.documentId,
      userId,
      userType: agreementType as 'client' | 'director',
      status: 'sent',
      embeddedSigningUrl: signingResult.embeddedSigningUrl
    });

    // Update the appropriate agreement record with the signature request ID
    if (agreementType === 'client' && agreementId) {
      try {
        await storage.updateClientAgreement(
          agreementId, 
          { 
            signatureRequestId: signingResult.documentId,
            agreementAccepted: false,
            agreementAcceptedDate: new Date() // This will be updated when actually signed
          }
        );
      } catch (updateError) {
        logger.warn('Failed to update client agreement record:', updateError);
      }
    } else if (agreementType === 'director' && agreementId) {
      try {
        await storage.updateDirectorAgreement(
          agreementId, 
          { 
            signatureRequestId: signingResult.documentId,
            agreementAccepted: false,
            agreementAcceptedDate: new Date() // This will be updated when actually signed
          }
        );
      } catch (updateError) {
        logger.warn('Failed to update director agreement record:', updateError);
      }
    }

    // Return the signing information
    res.status(201).json({
      signatureId: signatureRecord.id,
      documentId: signingResult.documentId,
      embeddedSigningUrl: signingResult.embeddedSigningUrl,
      signerEmail: signingResult.signerEmail,
      documentTitle: signingResult.documentTitle,
      status: 'sent'
    });
  } catch (error) {
    logger.error('Error creating signature request:', error);
    res.status(500).json({ 
      message: 'Failed to create signature request', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Get the status of a signature request
 */
export const getSignatureStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Get the signature request from our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    let boldsignStatus;
    try {
      // Get status from BoldSign
      boldsignStatus = await getDocumentStatus(documentId);
    } catch (statusError) {
      logger.warn('Failed to get status from Boldsign:', statusError);
      // Return database status if Boldsign API fails
      return res.status(200).json({
        documentId,
        status: signatureRequest.status,
        created: signatureRequest.createdAt,
        lastActivity: signatureRequest.createdAt,
        source: 'database'
      });
    }

    // Update the status in our database if it has changed
    if (boldsignStatus.status !== signatureRequest.status) {
      await storage.updateSignatureRequest(
        documentId,
        { status: boldsignStatus.status }
      );
    }

    res.status(200).json({
      documentId,
      status: boldsignStatus.status,
      created: boldsignStatus.createdDateTime,
      lastActivity: boldsignStatus.signedDateTime || boldsignStatus.lastActivityDateTime,
      details: boldsignStatus,
      source: 'boldsign'
    });
  } catch (error) {
    logger.error('Error getting signature status:', error);
    res.status(500).json({ 
      message: 'Failed to get signature status', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Refresh an embedded signing URL if it has expired
 */
export const refreshSigningUrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { signerEmail, redirectUrl } = req.body;

    if (!documentId || !signerEmail) {
      return res.status(400).json({ message: 'Document ID and signer email are required' });
    }

    // Get the signature request from our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    // Get a fresh signing URL
    const result = await refreshEmbeddedSigningUrl(
      documentId, 
      signerEmail, 
      redirectUrl || ''
    );

    // Update the URL in our database
    await storage.updateSignatureRequest(
      documentId,
      { embeddedSigningUrl: result.embeddedSigningUrl }
    );

    res.status(200).json({
      documentId,
      signerEmail,
      embeddedSigningUrl: result.embeddedSigningUrl,
      refreshed: true
    });
  } catch (error) {
    logger.error('Error refreshing signing URL:', error);
    res.status(500).json({ 
      message: 'Failed to refresh signing URL', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Download a signed document
 */
export const downloadDocument = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Get the signature request from our database to verify it exists
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    // Get the document from BoldSign
    const document = await downloadSignedDocument(documentId);

    // Set the headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="signed-document-${documentId}.pdf"`);
    
    // Send the file
    res.send(document);
  } catch (error) {
    logger.error('Error downloading document:', error);
    res.status(500).json({ 
      message: 'Failed to download document', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Cancel a signature request
 */
export const cancelSignatureRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { reason } = req.body;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Get the signature request from our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    // Cancel the document in BoldSign
    await cancelDocument(documentId, reason);

    // Update the status in our database
    await storage.updateSignatureRequest(
      documentId,
      { status: 'cancelled' }
    );

    res.status(200).json({
      documentId,
      status: 'cancelled',
      message: 'Signature request cancelled successfully'
    });
  } catch (error) {
    logger.error('Error cancelling signature request:', error);
    res.status(500).json({ 
      message: 'Failed to cancel signature request', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Handle BoldSign webhook notifications
 */
export const handleWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const webhookData = req.body;
    
    logger.info('Received Boldsign webhook:', webhookData);
    
    // Process the webhook data
    const { DocumentId, EventType, EventData } = webhookData;
    
    if (!DocumentId || !EventType) {
      return res.status(400).json({ message: 'Invalid webhook data: missing DocumentId or EventType' });
    }
    
    // Find the signature request in our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(DocumentId);
    if (!signatureRequest) {
      logger.warn(`Signature request not found for document ID: ${DocumentId}`);
      return res.status(404).json({ message: 'Signature request not found' });
    }
    
    // Update our database based on the event type
    switch (EventType) {
      case 'DocumentCompleted':
        await storage.updateSignatureRequest(
          DocumentId,
          { status: 'completed' }
        );
        
        // Update the agreement record to mark it as accepted
        if (signatureRequest.userType === 'client') {
          const clientProfile = await storage.getClientProfileBySignatureRequestId(DocumentId);
          if (clientProfile) {
            await storage.updateClientAgreement(
              clientProfile.id,
              {
                agreementAccepted: true,
                agreementAcceptedDate: new Date(EventData?.CompletedDateTime || new Date()),
                signatureRequestId: DocumentId
              }
            );
          }
        } else if (signatureRequest.userType === 'director') {
          const directorProfile = await storage.getDirectorProfileBySignatureRequestId(DocumentId);
          if (directorProfile) {
            await storage.updateDirectorAgreement(
              directorProfile.id,
              {
                agreementAccepted: true,
                agreementAcceptedDate: new Date(EventData?.CompletedDateTime || new Date()),
                signatureRequestId: DocumentId
              }
            );
          }
        }
        break;
        
      case 'DocumentCancelled':
        await storage.updateSignatureRequest(
          DocumentId,
          { status: 'cancelled' }
        );
        break;
        
      case 'DocumentViewed':
        await storage.updateSignatureRequest(
          DocumentId,
          { status: 'viewed' }
        );
        break;
        
      case 'DocumentSigned':
        await storage.updateSignatureRequest(
          DocumentId,
          { status: 'signed' }
        );
        break;
        
      default:
        logger.info(`Unhandled webhook event type: ${EventType}`);
        break;
    }
    
    // Acknowledge receipt of the webhook
    res.status(200).json({ success: true, message: 'Webhook processed successfully' });
  } catch (error) {
    logger.error('Error processing webhook:', error);
    res.status(500).json({ 
      message: 'Failed to process webhook', 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
};

/**
 * Check Boldsign service health
 */
export const checkServiceHealth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isConfigured = isBoldsignConfigured();
    
    if (!isConfigured) {
      return res.status(503).json({
        status: 'unavailable',
        message: 'Boldsign API key not configured',
        configured: false,
        connected: false
      });
    }

    const isConnected = await testBoldsignConnection();
    
    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? 'healthy' : 'unhealthy',
      configured: isConfigured,
      connected: isConnected,
      message: isConnected ? 'Boldsign service is operational' : 'Cannot connect to Boldsign API'
    });
  } catch (error) {
    logger.error('Error checking service health:', error);
    res.status(500).json({
      status: 'error',
      configured: isBoldsignConfigured(),
      connected: false,
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};