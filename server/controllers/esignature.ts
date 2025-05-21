import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';
import { logger } from '../utils/logger';
import * as esignature from '../services/esignature';

/**
 * Create a client agreement signature request
 */
export async function createClientAgreementSignature(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, redirectUrl } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Get user
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is a client
    if (user.role !== 'client') {
      return res.status(403).json({ error: 'User is not a client' });
    }

    // Get client profile
    const clientProfile = await storage.getClientProfileByUserId(userId);
    if (!clientProfile) {
      return res.status(404).json({ error: 'Client profile not found' });
    }

    // Check if already signed
    if (clientProfile.agreementAccepted) {
      return res.status(400).json({ error: 'Agreement already signed' });
    }

    // Create signature request
    const result = await esignature.createClientAgreementSignature(
      userId,
      user.name,
      user.email,
      redirectUrl
    );

    // Get system settings to determine the agreement version
    const systemSettings = await storage.getSystemSettings();
    const agreementVersion = systemSettings?.clientAgreementVersion || '1.0';

    // Store signature request in database
    await storage.createSignatureRequest({
      documentId: result.documentId,
      userId: userId,
      userType: 'client',
      status: 'created',
      embeddedSigningUrl: result.embeddedSigningUrl,
      agreementType: 'client',
      agreementVersion
    });

    // Update client profile with signature request ID
    await storage.updateClientAgreement(clientProfile.id, {
      signatureRequestId: result.documentId,
      agreementAccepted: false,
      agreementAcceptedDate: null,
      signatureUrl: null
    });

    res.status(200).json({
      success: true,
      documentId: result.documentId,
      embeddedSigningUrl: result.embeddedSigningUrl
    });
  } catch (error) {
    logger.error('Error creating client agreement signature request:', error);
    res.status(500).json({ error: 'Failed to create signature request' });
  }
}

/**
 * Create a director agreement signature request
 */
export async function createDirectorAgreementSignature(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, redirectUrl } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    // Get user
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is a director
    if (user.role !== 'director') {
      return res.status(403).json({ error: 'User is not a director' });
    }

    // Get director profile
    const directorProfile = await storage.getDirectorProfileByUserId(userId);
    if (!directorProfile) {
      return res.status(404).json({ error: 'Director profile not found' });
    }

    // Check if already signed
    if (directorProfile.agreementAccepted) {
      return res.status(400).json({ error: 'Agreement already signed' });
    }

    // Create signature request
    const result = await esignature.createDirectorAgreementSignature(
      userId,
      user.name,
      user.email,
      redirectUrl
    );

    // Get system settings to determine the agreement version
    const systemSettings = await storage.getSystemSettings();
    const agreementVersion = systemSettings?.directorAgreementVersion || '1.0';

    // Store signature request in database
    await storage.createSignatureRequest({
      documentId: result.documentId,
      userId: userId,
      userType: 'director',
      status: 'created',
      embeddedSigningUrl: result.embeddedSigningUrl,
      agreementType: 'director',
      agreementVersion
    });

    // Update director profile with signature request ID
    await storage.updateDirectorAgreement(directorProfile.id, {
      signatureRequestId: result.documentId,
      agreementAccepted: false,
      agreementAcceptedDate: null,
      signatureUrl: null
    });

    res.status(200).json({
      success: true,
      documentId: result.documentId,
      embeddedSigningUrl: result.embeddedSigningUrl
    });
  } catch (error) {
    logger.error('Error creating director agreement signature request:', error);
    res.status(500).json({ error: 'Failed to create signature request' });
  }
}

/**
 * Check agreement status
 */
export async function checkAgreementStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    // Get signature request
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ error: 'Signature request not found' });
    }

    // Check document status from BoldSign
    const status = await esignature.getDocumentStatus(documentId);

    // If status changed to completed, update profile
    if (status.status === 'Completed' && signatureRequest.status !== 'Completed') {
      // Update signature request status
      await storage.updateSignatureRequest(documentId, {
        status: 'Completed'
      });

      // Update profile based on user type
      if (signatureRequest.userType === 'client') {
        const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
        if (clientProfile) {
          await storage.updateClientAgreement(clientProfile.id, {
            agreementAccepted: true,
            agreementAcceptedDate: new Date(),
            signatureRequestId: documentId,
            signatureUrl: `/api/esignature/download/${documentId}`
          });
        }
      } else if (signatureRequest.userType === 'director') {
        const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
        if (directorProfile) {
          await storage.updateDirectorAgreement(directorProfile.id, {
            agreementAccepted: true,
            agreementAcceptedDate: new Date(),
            signatureRequestId: documentId,
            signatureUrl: `/api/esignature/download/${documentId}`
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      documentId,
      status: status.status,
      completed: status.completed,
      createdOn: status.createdOn,
      expiryDate: status.expiryDate
    });
  } catch (error) {
    logger.error('Error checking agreement status:', error);
    res.status(500).json({ error: 'Failed to check agreement status' });
  }
}

/**
 * Refresh signing URL
 */
export async function refreshSigningUrl(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;
    const { userEmail, redirectUrl } = req.body;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    if (!userEmail) {
      return res.status(400).json({ error: 'User email is required' });
    }

    // Get signature request
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ error: 'Signature request not found' });
    }

    // Get user
    const user = await storage.getUserById(signatureRequest.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if emails match
    if (user.email !== userEmail) {
      return res.status(403).json({ error: 'User email does not match signature request' });
    }

    // Refresh signing URL
    const result = await esignature.refreshSigningUrl(
      documentId,
      user.email,
      redirectUrl
    );

    // Update signature request with new URL
    await storage.updateSignatureRequest(documentId, {
      embeddedSigningUrl: result.embeddedSigningUrl
    });

    res.status(200).json({
      success: true,
      documentId: result.documentId,
      embeddedSigningUrl: result.embeddedSigningUrl
    });
  } catch (error) {
    logger.error('Error refreshing signing URL:', error);
    res.status(500).json({ error: 'Failed to refresh signing URL' });
  }
}

/**
 * Download signed agreement
 */
export async function downloadAgreement(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    // Get signature request
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ error: 'Signature request not found' });
    }

    // Check document status
    const status = await esignature.getDocumentStatus(documentId);
    
    // Only allow downloading if completed
    if (status.status !== 'Completed') {
      return res.status(403).json({ error: 'Document is not yet completed' });
    }

    // Get client or director profile to check permissions
    if (signatureRequest.userType === 'client') {
      const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
      if (!clientProfile) {
        return res.status(404).json({ error: 'Client profile not found' });
      }
    } else if (signatureRequest.userType === 'director') {
      const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
      if (!directorProfile) {
        return res.status(404).json({ error: 'Director profile not found' });
      }
    }

    // Download document
    const document = await esignature.downloadDocument(documentId);

    // Set response headers
    res.setHeader('Content-Type', document.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${document.fileName}"`);
    
    // Send file buffer
    res.send(document.content);
  } catch (error) {
    logger.error('Error downloading agreement:', error);
    res.status(500).json({ error: 'Failed to download agreement' });
  }
}

/**
 * Cancel agreement signature request
 */
export async function cancelAgreement(req: Request, res: Response, next: NextFunction) {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }

    // Get signature request
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ error: 'Signature request not found' });
    }

    // Cancel document
    await esignature.cancelDocument(documentId);

    // Update signature request status
    await storage.updateSignatureRequest(documentId, {
      status: 'Cancelled'
    });

    // Clear signature request ID from profile
    if (signatureRequest.userType === 'client') {
      const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
      if (clientProfile) {
        await storage.updateClientAgreement(clientProfile.id, {
          signatureRequestId: null,
          agreementAccepted: false,
          agreementAcceptedDate: null,
          signatureUrl: null
        });
      }
    } else if (signatureRequest.userType === 'director') {
      const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
      if (directorProfile) {
        await storage.updateDirectorAgreement(directorProfile.id, {
          signatureRequestId: null,
          agreementAccepted: false,
          agreementAcceptedDate: null,
          signatureUrl: null
        });
      }
    }

    res.status(200).json({
      success: true,
      documentId,
      status: 'Cancelled'
    });
  } catch (error) {
    logger.error('Error cancelling agreement:', error);
    res.status(500).json({ error: 'Failed to cancel agreement' });
  }
}