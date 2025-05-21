import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { 
  createSignatureRequest, 
  getEmbeddedSigningUrl,
  getDocumentStatus, 
  downloadSignedDocument, 
  cancelDocument 
} from '../services/esignature';
import { storage } from '../storage';

/**
 * Create a new signature request for a client agreement
 */
export const createClientAgreementSignature = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, redirectUrl } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        message: 'Missing required field: userId' 
      });
    }

    // Get user from database
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Determine which agreement PDF to use
    const documentPath = path.join(process.cwd(), 'public', 'agreements', 'client', 'agreement-v1.0.pdf');
    const documentName = 'Distinkt Client Agreement';

    // Check if the file exists
    if (!fs.existsSync(documentPath)) {
      return res.status(404).json({ message: 'Agreement PDF not found' });
    }

    // Get the client profile
    const clientProfile = await storage.getClientProfile(userId);
    if (!clientProfile) {
      return res.status(404).json({ message: 'Client profile not found' });
    }

    // Create embedded signing request
    const signingRequest = await createSignatureRequest({
      documentName,
      message: `Please review and sign the ${documentName}`,
      senderName: 'Distinkt.co',
      senderEmail: 'agreements@distinkt.co',
      signerName: user.name || 'Client',
      signerEmail: user.email,
      redirectUrl: redirectUrl || `${req.protocol}://${req.get('host')}/agreement-signed`,
      documentPath,
      enableEmbeddedSigning: true
    });

    // Get the embedded signing URL
    const embeddedSigningData = await getEmbeddedSigningUrl(
      signingRequest.documentId,
      user.email
    );

    // Update the client profile with signature request info
    await storage.updateClientProfile(clientProfile.id, {
      signatureRequestId: signingRequest.documentId,
      signatureUrl: embeddedSigningData.signingUrl,
      agreementAccepted: false,
      agreementAcceptedDate: null
    });

    // Return the document info and signing URL
    res.status(201).json({
      documentId: signingRequest.documentId,
      embeddedSigningUrl: embeddedSigningData.signingUrl,
      status: signingRequest.status
    });
  } catch (error: any) {
    console.error('Error creating client agreement signature:', error);
    res.status(500).json({ 
      message: 'Failed to create signature request', 
      error: error.message 
    });
  }
};

/**
 * Create a new signature request for a director agreement
 */
export const createDirectorAgreementSignature = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, redirectUrl } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        message: 'Missing required field: userId' 
      });
    }

    // Get user from database
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Determine which agreement PDF to use
    const documentPath = path.join(process.cwd(), 'public', 'agreements', 'director', 'agreement-v1.0.pdf');
    const documentName = 'Distinkt Director Agreement';

    // Check if the file exists
    if (!fs.existsSync(documentPath)) {
      return res.status(404).json({ message: 'Agreement PDF not found' });
    }

    // Get the director profile
    const directorProfile = await storage.getDirectorProfile(userId);
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }

    // Create embedded signing request
    const signingRequest = await createSignatureRequest({
      documentName,
      message: `Please review and sign the ${documentName}`,
      senderName: 'Distinkt.co',
      senderEmail: 'agreements@distinkt.co',
      signerName: user.name || 'Director',
      signerEmail: user.email,
      redirectUrl: redirectUrl || `${req.protocol}://${req.get('host')}/agreement-signed`,
      documentPath,
      enableEmbeddedSigning: true
    });

    // Get the embedded signing URL
    const embeddedSigningData = await getEmbeddedSigningUrl(
      signingRequest.documentId,
      user.email
    );

    // Update the director profile with signature request info
    await storage.updateDirectorProfile(directorProfile.id, {
      signatureRequestId: signingRequest.documentId,
      signatureUrl: embeddedSigningData.signingUrl,
      agreementAccepted: false,
      agreementAcceptedDate: null
    });

    // Return the document info and signing URL
    res.status(201).json({
      documentId: signingRequest.documentId,
      embeddedSigningUrl: embeddedSigningData.signingUrl,
      status: signingRequest.status
    });
  } catch (error: any) {
    console.error('Error creating director agreement signature:', error);
    res.status(500).json({ 
      message: 'Failed to create signature request', 
      error: error.message 
    });
  }
};

/**
 * Check agreement status
 */
export const checkAgreementStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Get status from BoldSign
    const status = await getDocumentStatus(documentId);

    // Find the client or director profile with this document ID
    const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
    const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
    
    const profile = clientProfile || directorProfile;
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found with this document ID' });
    }

    // If the document is completed and the agreement is not yet marked as accepted, update it
    if (status.status === 'Completed' && !profile.agreementAccepted) {
      if (clientProfile) {
        await storage.updateClientProfile(profile.id, {
          agreementAccepted: true,
          agreementAcceptedDate: status.completedDate ? new Date(status.completedDate) : new Date()
        });
      } else if (directorProfile) {
        await storage.updateDirectorProfile(profile.id, {
          agreementAccepted: true,
          agreementAcceptedDate: status.completedDate ? new Date(status.completedDate) : new Date()
        });
      }
    }

    res.status(200).json({
      documentId,
      status: status.status,
      profile: profile.id,
      profileType: clientProfile ? 'client' : 'director',
      agreementAccepted: profile.agreementAccepted,
      agreementAcceptedDate: profile.agreementAcceptedDate,
      createdDate: status.sentDate,
      completedDate: status.completedDate,
      lastActivity: status.lastActivity
    });
  } catch (error: any) {
    console.error('Error checking agreement status:', error);
    res.status(500).json({ 
      message: 'Failed to check agreement status', 
      error: error.message 
    });
  }
};

/**
 * Get a new embedded signing URL if the original has expired
 */
export const refreshSigningUrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { userEmail } = req.body;

    if (!documentId || !userEmail) {
      return res.status(400).json({ 
        message: 'Document ID and user email are required' 
      });
    }

    // Get a fresh signing URL
    const embeddedSigningData = await getEmbeddedSigningUrl(
      documentId,
      userEmail
    );

    // Find the client or director profile with this document ID
    const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
    const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
    
    const profile = clientProfile || directorProfile;
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found with this document ID' });
    }

    // Update the profile with the new signing URL
    if (clientProfile) {
      await storage.updateClientProfile(profile.id, {
        signatureUrl: embeddedSigningData.signingUrl
      });
    } else if (directorProfile) {
      await storage.updateDirectorProfile(profile.id, {
        signatureUrl: embeddedSigningData.signingUrl
      });
    }

    res.status(200).json({
      documentId,
      embeddedSigningUrl: embeddedSigningData.signingUrl
    });
  } catch (error: any) {
    console.error('Error refreshing signing URL:', error);
    res.status(500).json({ 
      message: 'Failed to refresh signing URL', 
      error: error.message 
    });
  }
};

/**
 * Download a signed agreement
 */
export const downloadAgreement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Get the document from BoldSign
    const document = await downloadSignedDocument(documentId);

    // Set the headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="signed-agreement-${documentId}.pdf"`);
    
    // Send the file
    res.send(document);
  } catch (error: any) {
    console.error('Error downloading agreement:', error);
    res.status(500).json({ 
      message: 'Failed to download agreement', 
      error: error.message 
    });
  }
};

/**
 * Cancel a signature request
 */
export const cancelAgreement = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { reason } = req.body;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Cancel the document in BoldSign
    await cancelDocument(documentId, reason || 'Cancelled by administrator');

    // Find the client or director profile with this document ID
    const clientProfile = await storage.getClientProfileBySignatureRequestId(documentId);
    const directorProfile = await storage.getDirectorProfileBySignatureRequestId(documentId);
    
    const profile = clientProfile || directorProfile;
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found with this document ID' });
    }

    // Reset the signature info in the profile
    if (clientProfile) {
      await storage.updateClientProfile(profile.id, {
        signatureRequestId: null,
        signatureUrl: null,
        agreementAccepted: false,
        agreementAcceptedDate: null
      });
    } else if (directorProfile) {
      await storage.updateDirectorProfile(profile.id, {
        signatureRequestId: null,
        signatureUrl: null,
        agreementAccepted: false,
        agreementAcceptedDate: null
      });
    }

    res.status(200).json({
      documentId,
      status: 'Cancelled',
      message: 'Agreement signature request cancelled successfully'
    });
  } catch (error: any) {
    console.error('Error cancelling agreement:', error);
    res.status(500).json({ 
      message: 'Failed to cancel agreement', 
      error: error.message 
    });
  }
};