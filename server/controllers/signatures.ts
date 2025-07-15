import { Request, Response } from 'express';
import { storage } from '../storage';
import { SystemSettingsData } from '@shared/schema';
import { DirectorProfile } from '@shared/schema';
import { createCreatorAgreementSignature } from '../services/boldsign-sdk';
import { getTemplateDetails } from '../services/boldsign';

/**
 * Get the latest agreement version from BoldSign template
 */
async function getBoldSignAgreementVersion(roleType: 'director' | 'creator' | 'photographer' | 'editor'): Promise<string | null> {
  try {
    // Get the template ID for the role type
    const systemSettings = await storage.getSystemSettings();
    const templateIdKey = `${roleType}AgreementTemplateId`;
    const templateSetting = systemSettings?.find(setting => setting.key === templateIdKey);
    
    if (!templateSetting?.value) {
      console.log(`🔍 No BoldSign template ID found for ${roleType}`);
      return null;
    }
    
    const templateId = templateSetting.value;
    console.log(`🔍 Fetching BoldSign template details for ${roleType} template: ${templateId}`);
    
    // Call BoldSign API to get template version
    const templateDetails = await getTemplateDetails(templateId);
    
    if (templateDetails && templateDetails.version) {
      console.log(`🔍 BoldSign template version for ${roleType}: ${templateDetails.version}`);
      return templateDetails.version;
    } else {
      console.log(`🔍 No version found in BoldSign template for ${roleType}, using fallback`);
      return null;
    }
  } catch (error) {
    console.error(`Error getting BoldSign agreement version for ${roleType}:`, error);
    return null;
  }
}

/**
 * Get agreement version from system settings as fallback
 */
async function getSystemAgreementVersion(roleType: 'director' | 'creator' | 'photographer' | 'editor'): Promise<string | null> {
  try {
    const systemSettings = await storage.getSystemSettings();
    const versionKey = `${roleType}AgreementVersion`;
    const versionSetting = systemSettings?.find(setting => setting.key === versionKey);
    
    return versionSetting?.value || null;
  } catch (error) {
    console.error(`Error getting system agreement version for ${roleType}:`, error);
    return null;
  }
}

/**
 * Create a signature request for a director agreement
 * 
 * Note: This is a temporary implementation that will be replaced with a new e-signature solution.
 */
export async function createDirectorAgreementSignature(req: Request, res: Response) {
  console.log("=== Creating director agreement signature request (temporary implementation) ===");
  try {
    // Check if user is authenticated and is the director or an admin
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const idParam = parseInt(req.params.id);
    
    if (isNaN(idParam)) {
      return res.status(400).json({ message: 'Invalid ID parameter' });
    }
    
    // This could be either a user ID or a director profile ID, so we need to check both
    let directorProfile = await storage.getDirectorProfile(idParam);
    
    // If not found, check if it's a user ID
    if (!directorProfile) {
      directorProfile = await storage.getDirectorProfileByUserId(idParam);
      
      if (!directorProfile) {
        return res.status(404).json({ message: 'Director profile not found' });
      }
    }
    
    // Check if the user is the director or an admin
    const isOwner = req.user.id === directorProfile.userId;
    const isAdmin = req.user.role === 'admin';
    
    // In development/test mode, allow any user to access any director
    if (process.env.NODE_ENV === 'production' && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to perform this action' });
    }
    
    // Get the director's user information
    const directorUser = await storage.getUserById(directorProfile.userId);
    
    if (!directorUser) {
      return res.status(404).json({ message: 'Director user not found' });
    }

    // Get the latest agreement version from system settings
    const systemSettings = await storage.getSystemSettings();
    const latestDirectorAgreementVersion = systemSettings?.directorAgreementVersion || '1.0';
    
    // Create temporary signature data
    const mockSignatureRequestId = `temp-${Date.now()}-${directorProfile.id}`;
    const mockSigningUrl = `/agreements/director/view/${directorProfile.id}`;
    
    try {
      // Update the director profile with temporary signature data
      const updateResult = await storage.updateDirectorProfile(directorProfile.id, {
        signatureRequestId: mockSignatureRequestId,
        signatureUrl: mockSigningUrl,
        signatureStatus: 'pending_new_solution',
        agreementVersion: req.query.version as string || latestDirectorAgreementVersion
      });
      
      // Return response with temporary signing URL
      return res.json({
        success: true,
        message: 'E-signature system is being updated. A new solution will be implemented soon.',
        signingUrl: mockSigningUrl,
        requestId: mockSignatureRequestId,
        signatureStatus: 'pending_new_solution',
        agreementVersion: req.query.version as string || latestDirectorAgreementVersion
      });
    } catch (updateError) {
      return res.status(500).json({ 
        success: false,
        message: 'Failed to update director profile',
        error: updateError instanceof Error ? updateError.message : 'Unknown error updating director profile'
      });
    }
  } catch (error) {
    console.error("Error creating director agreement signature:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while creating the signature request',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Check the status of a director agreement signature
 */
export async function getDirectorSignatureStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    const directorProfile = await storage.getDirectorProfile(directorId);
    
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Return simplified status information
    return res.json({
      signatureStatus: directorProfile.signatureStatus || 'pending_new_solution',
      signatureRequestId: directorProfile.signatureRequestId,
      signingUrl: directorProfile.signatureUrl,
      agreementAccepted: directorProfile.agreementAccepted,
      agreementVersion: directorProfile.agreementVersion,
      agreementAcceptedDate: directorProfile.agreementAcceptedDate,
      message: 'E-signature system is being updated. A new solution will be implemented soon.'
    });
  } catch (error) {
    console.error("Error checking director signature status:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while checking the signature status',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Reset a director's signature
 */
export async function resetDirectorSignature(req: Request, res: Response) {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only admins can reset signatures' });
    }

    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    const directorProfile = await storage.getDirectorProfile(directorId);
    
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Reset signature-related fields
    await storage.updateDirectorProfile(directorId, {
      signatureRequestId: null,
      signatureUrl: null,
      signatureStatus: null,
      signatureCompletedAt: null,
      agreementAccepted: false,
      agreementAcceptedDate: null,
      agreementVersion: null,
      agreementAcceptedByAdmin: false
    });
    
    return res.json({
      success: true,
      message: 'Director signature has been reset'
    });
  } catch (error) {
    console.error("Error resetting director signature:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while resetting the signature',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Create a signature request for a creator agreement using BoldSign
 */
export async function createCreatorSignature(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    // Get creator profile from request body or user
    const { name, email, socialHandles } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ message: 'Name and email are required' });
    }

    // Create BoldSign embedded agreement using Enterprise API
    const { boldsignSDKService } = await import('../services/boldsign-sdk');
    
    const signature = await boldsignSDKService.createCreatorAgreement({
      name,
      email,
      socialHandles: socialHandles || ''
    });

    return res.json({
      success: true,
      documentId: signature.documentId,
      embeddedSigningUrl: signature.embeddedSigningUrl,
      message: 'Creator agreement created successfully'
    });

  } catch (error) {
    console.error("Error creating creator signature:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while creating the signature',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Create a signature request for a creator agreement during registration (no auth required)
 */
export async function createCreatorSignatureForRegistration(req: Request, res: Response) {
  try {
    // Get creator profile from request body
    const { name, email, socialHandles } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ 
        success: false,
        message: 'Name and email are required' 
      });
    }

    // Use the correct BoldSign two-step API flow
    const { boldsignSDKService } = await import('../services/boldsign-sdk');
    
    const signature = await boldsignSDKService.createCreatorAgreement({
      name,
      email,
      socialHandles: socialHandles || ''
    });

    return res.json({
      success: true,
      documentId: signature.documentId,
      embeddedSigningUrl: signature.embeddedSigningUrl,
      message: 'Creator agreement created successfully'
    });

  } catch (error) {
    console.error("Error creating creator signature for registration:", error);
    return res.status(500).json({ 
      success: false,
      message: 'Failed to create creator agreement signature',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Create a signature request for a client agreement
 */
export async function createClientAgreementSignature(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const clientId = parseInt(req.params.id);
    
    if (isNaN(clientId)) {
      return res.status(400).json({ message: 'Invalid client ID' });
    }
    
    const clientProfile = await storage.getClientProfile(clientId);
    
    if (!clientProfile) {
      return res.status(404).json({ message: 'Client profile not found' });
    }
    
    // Check if the user is the client or an admin
    const isOwner = req.user.id === clientProfile.userId;
    const isAdmin = req.user.role === 'admin';
    
    if (process.env.NODE_ENV === 'production' && !isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You are not authorized to perform this action' });
    }
    
    // Get the client's user information
    const clientUser = await storage.getUserById(clientProfile.userId);
    
    if (!clientUser) {
      return res.status(404).json({ message: 'Client user not found' });
    }

    // Get latest agreement version
    const systemSettings = await storage.getSystemSettings();
    const latestClientAgreementVersion = systemSettings?.clientAgreementVersion || '1.0';
    
    // Create temporary signature data
    const mockSignatureRequestId = `temp-client-${Date.now()}-${clientProfile.id}`;
    const mockSigningUrl = `/agreements/client/view/${clientProfile.id}`;
    
    // Update client profile with temporary signature data
    try {
      await storage.updateClientProfile(clientProfile.id, {
        signatureRequestId: mockSignatureRequestId,
        signatureUrl: mockSigningUrl,
        signatureStatus: 'pending_new_solution'
      });
      
      return res.json({
        success: true,
        message: 'E-signature system is being updated. A new solution will be implemented soon.',
        signingUrl: mockSigningUrl,
        requestId: mockSignatureRequestId,
        signatureStatus: 'pending_new_solution'
      });
    } catch (updateError) {
      return res.status(500).json({ 
        success: false,
        message: 'Failed to update client profile',
        error: updateError instanceof Error ? updateError.message : 'Unknown error updating client profile'
      });
    }
  } catch (error) {
    console.error("Error creating client agreement signature:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while creating the signature request',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Check the status of a client agreement signature
 */
export async function getClientSignatureStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const clientId = parseInt(req.params.id);
    
    if (isNaN(clientId)) {
      return res.status(400).json({ message: 'Invalid client ID' });
    }
    
    const clientProfile = await storage.getClientProfile(clientId);
    
    if (!clientProfile) {
      return res.status(404).json({ message: 'Client profile not found' });
    }
    
    // Return simplified status information
    return res.json({
      signatureStatus: clientProfile.signatureStatus || 'pending_new_solution',
      signatureRequestId: clientProfile.signatureRequestId,
      signingUrl: clientProfile.signatureUrl,
      agreementAccepted: clientProfile.agreementAccepted,
      agreementAcceptedDate: clientProfile.agreementAcceptedDate,
      message: 'E-signature system is being updated. A new solution will be implemented soon.'
    });
  } catch (error) {
    console.error("Error checking client signature status:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while checking the signature status',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Handle signature completion callback/webhook
 */
export async function handleSignatureCompletion(req: Request, res: Response) {
  try {
    console.log("Signature completion webhook received");
    // This is a temporary implementation
    return res.status(200).json({
      success: true,
      message: 'E-signature system is being updated. Webhook handling will be implemented with the new solution.'
    });
  } catch (error) {
    console.error("Error handling signature completion:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while handling the signature completion',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}

/**
 * Check if a director's agreement version is current
 */
export async function checkDirectorAgreementStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'You must be logged in to perform this action' });
    }

    const directorId = parseInt(req.params.id);
    
    if (isNaN(directorId)) {
      return res.status(400).json({ message: 'Invalid director ID' });
    }
    
    const directorProfile = await storage.getDirectorProfile(directorId);
    
    if (!directorProfile) {
      return res.status(404).json({ message: 'Director profile not found' });
    }
    
    // Get the latest agreement version from BoldSign if available, otherwise from system settings
    const latestDirectorAgreementVersion = await getBoldSignAgreementVersion('director') || 
      await getSystemAgreementVersion('director') || '1.0';
    
    const hasCurrentVersion = directorProfile.agreementVersion === latestDirectorAgreementVersion;
    
    return res.json({
      hasCurrentVersion,
      currentVersion: directorProfile.agreementVersion,
      latestVersion: latestDirectorAgreementVersion,
      hasAcceptedAgreement: directorProfile.agreementAccepted,
      needsToAcceptNewVersion: directorProfile.agreementAccepted && !hasCurrentVersion
    });
  } catch (error) {
    console.error("Error checking director agreement status:", error);
    return res.status(500).json({ 
      success: false,
      message: 'An error occurred while checking the agreement status',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
}