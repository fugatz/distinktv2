import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { createEmbeddedSigningRequest, getDocumentStatus, refreshEmbeddedSigningUrl, downloadSignedDocument, cancelDocument } from '../services/boldsign';
import { storage } from '../storage';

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

    // Get user from database
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Determine which agreement PDF to use
    let documentPath;
    let documentName;
    
    if (agreementType === 'client') {
      documentPath = path.join(process.cwd(), 'public', 'agreements', 'client', 'agreement-v1.0.pdf');
      documentName = 'Distinkt Client Agreement';
    } else if (agreementType === 'director') {
      documentPath = path.join(process.cwd(), 'public', 'agreements', 'director', 'agreement-v1.0.pdf');
      documentName = 'Distinkt Director Agreement';
    } else {
      return res.status(400).json({ message: 'Invalid agreement type' });
    }

    // Check if the file exists
    if (!fs.existsSync(documentPath)) {
      return res.status(404).json({ message: 'Agreement PDF not found' });
    }

    // Read file
    const fileBuffer = fs.readFileSync(documentPath);

    // Create embedded signing request
    const signingRequest = await createEmbeddedSigningRequest({
      documentName,
      message: `Please review and sign the ${documentName}`,
      redirectUrl: redirectUrl || `${req.protocol}://${req.get('host')}/agreement-signed`,
      fileBuffer,
      signers: [
        {
          name: recipientName,
          email: recipientEmail,
          role: 'signer',
          signingOrder: 1
        }
      ]
    });

    // Save the signature request details in our database
    const signatureRecord = await storage.createSignatureRequest({
      userId,
      agreementType,
      agreementId: agreementId || null,
      recipientEmail,
      recipientName,
      documentId: signingRequest.documentId,
      status: signingRequest.documentStatus,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Update the appropriate agreement record with the signature request ID
    if (agreementType === 'client' && agreementId) {
      await storage.updateClientAgreement(
        agreementId, 
        { signatureRequestId: signingRequest.documentId }
      );
    } else if (agreementType === 'director' && agreementId) {
      await storage.updateDirectorAgreement(
        agreementId, 
        { signatureRequestId: signingRequest.documentId }
      );
    }

    // Return the signing links and document ID
    res.status(201).json({
      signatureId: signatureRecord.id,
      documentId: signingRequest.documentId,
      signingLinks: signingRequest.signingLinks,
      status: signingRequest.documentStatus
    });
  } catch (error) {
    console.error('Error creating signature request:', error);
    res.status(500).json({ message: 'Failed to create signature request', error: error.message });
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

    // Get status from BoldSign
    const status = await getDocumentStatus(documentId);

    // Get the signature request from our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    // Update the status in our database if it has changed
    if (status.status !== signatureRequest.status) {
      await storage.updateSignatureRequest(
        signatureRequest.id,
        { status: status.status, updatedAt: new Date() }
      );
    }

    res.status(200).json({
      documentId,
      status: status.status,
      created: status.createdDateTime,
      lastActivity: status.signedDateTime || status.lastActivityDateTime,
      details: status
    });
  } catch (error) {
    console.error('Error getting signature status:', error);
    res.status(500).json({ message: 'Failed to get signature status', error: error.message });
  }
};

/**
 * Refresh an embedded signing URL if it has expired
 */
export const refreshSigningUrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;
    const { signerEmail } = req.body;

    if (!documentId || !signerEmail) {
      return res.status(400).json({ message: 'Document ID and signer email are required' });
    }

    // Get a fresh signing URL
    const result = await refreshEmbeddedSigningUrl(documentId, signerEmail);

    res.status(200).json({
      documentId,
      signerEmail,
      embeddedSigningUrl: result.embeddedSigningUrl
    });
  } catch (error) {
    console.error('Error refreshing signing URL:', error);
    res.status(500).json({ message: 'Failed to refresh signing URL', error: error.message });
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

    // Get the document from BoldSign
    const document = await downloadSignedDocument(documentId);

    // Set the headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="signed-document-${documentId}.pdf"`);
    
    // Send the file
    res.send(document);
  } catch (error) {
    console.error('Error downloading document:', error);
    res.status(500).json({ message: 'Failed to download document', error: error.message });
  }
};

/**
 * Cancel a signature request
 */
export const cancelSignatureRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentId } = req.params;

    if (!documentId) {
      return res.status(400).json({ message: 'Document ID is required' });
    }

    // Cancel the document in BoldSign
    await cancelDocument(documentId);

    // Get the signature request from our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(documentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }

    // Update the status in our database
    await storage.updateSignatureRequest(
      signatureRequest.id,
      { status: 'Cancelled', updatedAt: new Date() }
    );

    res.status(200).json({
      documentId,
      status: 'Cancelled',
      message: 'Signature request cancelled successfully'
    });
  } catch (error) {
    console.error('Error cancelling signature request:', error);
    res.status(500).json({ message: 'Failed to cancel signature request', error: error.message });
  }
};

/**
 * Handle BoldSign webhook notifications
 */
export const handleWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const webhookData = req.body;
    
    // Verify webhook authenticity (implement your own verification logic)
    
    // Process the webhook data
    const { DocumentId, EventType, EventData } = webhookData;
    
    // Find the signature request in our database
    const signatureRequest = await storage.getSignatureRequestByDocumentId(DocumentId);
    if (!signatureRequest) {
      return res.status(404).json({ message: 'Signature request not found' });
    }
    
    // Update our database based on the event type
    switch (EventType) {
      case 'DocumentCompleted':
        await storage.updateSignatureRequest(
          signatureRequest.id,
          { 
            status: 'Completed',
            completedAt: new Date(EventData.CompletedDateTime),
            updatedAt: new Date()
          }
        );
        
        // Update the agreement record to mark it as accepted based on talent type
        const completedDate = new Date(EventData.CompletedDateTime);
        
        // Find which talent profile needs to be updated by checking signature request ID
        try {
          // Check photographer profiles
          const photographers = await storage.getAllPhotographers();
          for (const photographer of photographers) {
            if (photographer.signatureRequestId === DocumentId) {
              await storage.updatePhotographerProfile(photographer.id, {
                agreementAccepted: true,
                agreementAcceptedDate: completedDate
              });
              console.log(`Updated photographer agreement: ${photographer.id}`);
              break;
            }
          }
          
          // Check creator profiles
          const creators = await storage.getAllCreators();
          for (const creator of creators) {
            if (creator.signatureRequestId === DocumentId) {
              await storage.updateCreatorProfile(creator.id, {
                agreementAccepted: true,
                agreementAcceptedDate: completedDate
              });
              console.log(`Updated creator agreement: ${creator.id}`);
              break;
            }
          }
          
          // Check director profiles
          const directors = await storage.getAllDirectors();
          for (const director of directors) {
            if (director.signatureRequestId === DocumentId) {
              await storage.updateDirectorProfile(director.id, {
                agreementAccepted: true,
                agreementAcceptedDate: completedDate
              });
              console.log(`Updated director agreement: ${director.id}`);
              break;
            }
          }
          
          // Check editor profiles (they use same agreement as directors)
          const editors = await storage.getAllEditors();
          for (const editor of editors) {
            if (editor.signatureRequestId === DocumentId) {
              await storage.updateEditorProfile(editor.id, {
                agreementAccepted: true,
                agreementAcceptedDate: completedDate
              });
              console.log(`Updated editor agreement: ${editor.id}`);
              break;
            }
          }
          
        } catch (error) {
          console.error('Error updating talent agreement status:', error);
        }
        break;
        
      case 'DocumentCancelled':
        await storage.updateSignatureRequest(
          signatureRequest.id,
          { 
            status: 'Cancelled',
            updatedAt: new Date()
          }
        );
        break;
        
      case 'DocumentViewed':
      case 'DocumentSigned':
        // Update last activity timestamp
        await storage.updateSignatureRequest(
          signatureRequest.id,
          { 
            updatedAt: new Date()
          }
        );
        break;
        
      default:
        // Handle other event types as needed
        break;
    }
    
    // Acknowledge receipt of the webhook
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ message: 'Failed to process webhook', error: error.message });
  }
};