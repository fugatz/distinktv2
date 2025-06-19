import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';
import { logger } from '../utils/logger';
import { EmailService } from '../services/email';
import {
  boldsignHTTPService,
  createCreatorAgreementSignature,
  isBoldsignConfigured,
  testBoldsignConnection
} from '../services/boldsign-http';

// Legacy function placeholders for compatibility
const createClientAgreementSignature = async (userId: number, name: string, email: string, redirectUrl?: string) => {
  return createCreatorAgreementSignature({ name, email, socialHandles: '' });
};

const createDirectorAgreementSignature = async (userId: number, name: string, email: string, redirectUrl?: string) => {
  return createCreatorAgreementSignature({ name, email, socialHandles: '' });
};

const boldsignService = boldsignHTTPService;

export interface CreateSignatureRequest {
  userId: number;
  agreementType: 'client' | 'director';
  recipientName: string;
  recipientEmail: string;
  redirectUrl?: string;
}

export async function createSignatureRequest(req: Request, res: Response, next: NextFunction) {
  try {
    if (!isBoldsignConfigured()) {
      return res.status(503).json({
        error: 'E-signature service not configured',
        message: 'The e-signature service is currently unavailable. Please contact support.'
      });
    }

    const { userId, agreementType, recipientName, recipientEmail, redirectUrl } = req.body as CreateSignatureRequest;

    // Validate required fields
    if (!userId || !agreementType || !recipientName || !recipientEmail) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'userId, agreementType, recipientName, and recipientEmail are required'
      });
    }

    if (!['client', 'director'].includes(agreementType)) {
      return res.status(400).json({
        error: 'Invalid agreement type',
        message: 'agreementType must be either "client" or "director"'
      });
    }

    logger.info('Creating signature request', { 
      userId, 
      agreementType, 
      recipientEmail: recipientEmail.replace(/(.{3}).*(@.*)/, '$1***$2') 
    });

    let result;
    
    if (agreementType === 'creator') {
      result = await createCreatorAgreementSignature({
        name: recipientName,
        email: recipientEmail,
        socialHandles: ''
      });
    } else {
      // For now, use creator agreement for all types until other templates are fixed
      result = await createCreatorAgreementSignature({
        name: recipientName,
        email: recipientEmail,
        socialHandles: ''
      });
    }

    // Store signature request in database
    const signatureRequest = await storage.createSignatureRequest({
      documentId: result.documentId,
      userId,
      userType: agreementType,
      status: 'created',
      embeddedSigningUrl: result.embeddedSigningUrl
    });

    // Update user profile with signature request details
    if (agreementType === 'client') {
      await storage.updateClientAgreement(userId, {
        signatureRequestId: result.documentId,
        signatureUrl: result.embeddedSigningUrl,
        agreementAccepted: false
      });
    } else {
      await storage.updateDirectorAgreement(userId, {
        signatureRequestId: result.documentId,
        signatureUrl: result.embeddedSigningUrl,
        agreementAccepted: false
      });
    }

    // Send email notification for document signing
    try {
      const documentType = agreementType === 'client' ? 'Client Agreement' : 'Director Agreement';
      const signingUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/signature/${result.documentId}`;
      
      await EmailService.notifyDocumentSigning(
        recipientEmail,
        recipientName,
        documentType,
        'Platform Agreement',
        signingUrl
      );
      
      logger.info('Document signing notification sent', { 
        documentId: result.documentId, 
        recipientEmail: recipientEmail.replace(/(.{3}).*(@.*)/, '$1***$2') 
      });
    } catch (emailError) {
      logger.warn('Failed to send document signing notification email', { 
        documentId: result.documentId, 
        error: emailError 
      });
      // Don't fail the request if email fails
    }

    res.status(201).json({
      success: true,
      data: {
        documentId: result.documentId,
        embeddedSigningUrl: result.embeddedSigningUrl,
        signatureRequestId: signatureRequest.id
      }
    });

  } catch (error) {
    logger.error('Error creating signature request:', error);
    res.status(500).json({
      error: 'Failed to create signature request',
      message: 'An error occurred while creating the signature request. Please try again.'
    });
  }
}

export async function getSignatureStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({
        error: 'Missing document ID',
        message: 'Document ID is required'
      });
    }

    if (!isBoldsignConfigured()) {
      return res.status(503).json({
        error: 'E-signature service not configured',
        message: 'The e-signature service is currently unavailable.'
      });
    }

    const status = await boldsignService.getDocumentStatus(documentId);
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);

    res.json({
      success: true,
      data: {
        documentId,
        status: status.status,
        title: status.title,
        signers: status.signers,
        signatureRequest
      }
    });

  } catch (error) {
    logger.error('Error getting signature status:', error);
    res.status(500).json({
      error: 'Failed to get signature status',
      message: 'An error occurred while retrieving the signature status.'
    });
  }
}

export async function refreshSigningUrl(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;
    const { redirectUrl } = req.body;

    if (!documentId) {
      return res.status(400).json({
        error: 'Missing document ID',
        message: 'Document ID is required'
      });
    }

    if (!isBoldsignConfigured()) {
      return res.status(503).json({
        error: 'E-signature service not configured',
        message: 'The e-signature service is currently unavailable.'
      });
    }

    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({
        error: 'Signature request not found',
        message: 'No signature request found for the provided document ID'
      });
    }

    // Get the signer email from the document status
    const status = await boldsignService.getDocumentStatus(documentId);
    const signerEmail = status.signers[0]?.signerEmail;

    if (!signerEmail) {
      return res.status(400).json({
        error: 'No signer found',
        message: 'No signer information found for this document'
      });
    }

    const newSigningUrl = await boldsignService.getEmbeddedSigningUrl(documentId, signerEmail, redirectUrl);

    // Update the signature request with new URL
    await storage.updateSignatureRequest(documentId, {
      embeddedSigningUrl: newSigningUrl
    });

    res.json({
      success: true,
      data: {
        documentId,
        embeddedSigningUrl: newSigningUrl
      }
    });

  } catch (error) {
    logger.error('Error refreshing signing URL:', error);
    res.status(500).json({
      error: 'Failed to refresh signing URL',
      message: 'An error occurred while refreshing the signing URL.'
    });
  }
}

export async function downloadDocument(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({
        error: 'Missing document ID',
        message: 'Document ID is required'
      });
    }

    if (!isBoldsignConfigured()) {
      return res.status(503).json({
        error: 'E-signature service not configured',
        message: 'The e-signature service is currently unavailable.'
      });
    }

    const documentBuffer = await boldsignService.downloadDocument(documentId);
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="signed-agreement-${documentId}.pdf"`);
    res.send(documentBuffer);

  } catch (error) {
    logger.error('Error downloading document:', error);
    res.status(500).json({
      error: 'Failed to download document',
      message: 'An error occurred while downloading the document.'
    });
  }
}

export async function cancelSignatureRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;
    const { reason } = req.body;

    if (!documentId) {
      return res.status(400).json({
        error: 'Missing document ID',
        message: 'Document ID is required'
      });
    }

    if (!isBoldsignConfigured()) {
      return res.status(503).json({
        error: 'E-signature service not configured',
        message: 'The e-signature service is currently unavailable.'
      });
    }

    await boldsignService.cancelDocument(documentId, reason);

    // Update signature request status
    await storage.updateSignatureRequest(documentId, {
      status: 'cancelled'
    });

    res.json({
      success: true,
      message: 'Signature request cancelled successfully'
    });

  } catch (error) {
    logger.error('Error cancelling signature request:', error);
    res.status(500).json({
      error: 'Failed to cancel signature request',
      message: 'An error occurred while cancelling the signature request.'
    });
  }
}

export async function handleWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const webhookData = req.body;
    
    logger.info('Received Boldsign webhook:', { 
      eventType: webhookData.eventType,
      documentId: webhookData.documentId 
    });

    // Process webhook based on event type
    switch (webhookData.eventType) {
      case 'DocumentCompleted':
        await handleDocumentCompleted(webhookData);
        break;
      case 'DocumentDeclined':
        await handleDocumentDeclined(webhookData);
        break;
      case 'DocumentExpired':
        await handleDocumentExpired(webhookData);
        break;
      default:
        logger.info('Unhandled webhook event type:', webhookData.eventType);
    }

    res.status(200).json({ success: true });

  } catch (error) {
    logger.error('Error handling webhook:', error);
    res.status(500).json({
      error: 'Webhook processing failed',
      message: 'An error occurred while processing the webhook.'
    });
  }
}

async function handleDocumentCompleted(webhookData: any) {
  const { documentId } = webhookData;
  
  try {
    // Update signature request status
    await storage.updateSignatureRequest(documentId, {
      status: 'completed'
    });

    // Update user profile agreement status
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (signatureRequest) {
      let userDetails = null;
      let documentType = '';
      
      if (signatureRequest.userType === 'client') {
        userDetails = await storage.getClientByUserId(signatureRequest.userId);
        documentType = 'Client Agreement';
        await storage.updateClientAgreement(signatureRequest.userId, {
          agreementAccepted: true,
          agreementAcceptedDate: new Date()
        });
      } else {
        userDetails = await storage.getDirectorByUserId(signatureRequest.userId);
        documentType = 'Director Agreement';
        await storage.updateDirectorAgreement(signatureRequest.userId, {
          agreementAccepted: true,
          agreementAcceptedDate: new Date()
        });
      }

      // Send completion email notification
      if (userDetails) {
        try {
          const userEmail = userDetails.email || userDetails.username;
          const userName = userDetails.name || userDetails.firstName || 'User';
          
          await EmailService.notifyDocumentCompleted(
            userEmail,
            userName,
            documentType,
            'Platform Agreement'
          );
          
          logger.info('Document completion notification sent', { 
            documentId, 
            userEmail: userEmail?.replace(/(.{3}).*(@.*)/, '$1***$2') 
          });
        } catch (emailError) {
          logger.warn('Failed to send document completion notification', { 
            documentId, 
            error: emailError 
          });
        }
      }
    }

    logger.info('Document completed successfully:', { documentId });
  } catch (error) {
    logger.error('Error handling completed document:', error);
  }
}

async function handleDocumentDeclined(webhookData: any) {
  const { documentId } = webhookData;
  
  try {
    await storage.updateSignatureRequest(documentId, {
      status: 'declined'
    });

    logger.info('Document declined:', { documentId });
  } catch (error) {
    logger.error('Error handling declined document:', error);
  }
}

async function handleDocumentExpired(webhookData: any) {
  const { documentId } = webhookData;
  
  try {
    await storage.updateSignatureRequest(documentId, {
      status: 'expired'
    });

    logger.info('Document expired:', { documentId });
  } catch (error) {
    logger.error('Error handling expired document:', error);
  }
}

export async function checkServiceHealth(req: Request, res: Response, next: NextFunction) {
  try {
    const isConfigured = isBoldsignConfigured();
    let isConnected = false;

    if (isConfigured) {
      isConnected = await testBoldsignConnection();
    }

    res.json({
      success: true,
      data: {
        configured: isConfigured,
        connected: isConnected,
        status: isConfigured && isConnected ? 'healthy' : 'unavailable',
        message: isConfigured 
          ? (isConnected ? 'Service is operational' : 'Service configured but connection failed')
          : 'Service not configured - API key missing'
      }
    });

  } catch (error) {
    logger.error('Error checking service health:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      message: 'Unable to determine service health'
    });
  }
}