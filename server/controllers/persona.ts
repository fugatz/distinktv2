import { Request, Response } from 'express';
import { storage } from '../storage.js';
import { personaService } from '../services/persona-service.js';

/**
 * Create inquiry with session token (new recommended approach)
 */
export async function createInquiryWithSession(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is talent (not client or admin)
    if (user.role === 'client' || user.role === 'admin') {
      return res.status(403).json({ error: 'Verification is only available for talent' });
    }

    // Create inquiry and get session token from Persona
    const { inquiryId, sessionToken, referenceId, accountId } = await personaService.createInquiryWithSession(user);

    const templateId = process.env.PERSONA_TEMPLATE_ID || '';

    // Store inquiry in database
    await storage.createPersonaInquiry({
      userId: user.id,
      inquiryId,
      referenceId,
      accountId,
      status: 'created',
      templateId,
      environment: process.env.PERSONA_API_KEY?.includes('sandbox') ? 'sandbox' : 'production'
    });

    // Update user with inquiry details for backward compatibility
    await storage.updateUser(user.id, {
      personaInquiryId: inquiryId,
      personaReferenceId: referenceId,
      personaVerificationStatus: 'created'
    });

    return res.json({
      inquiryId,
      sessionToken,
      referenceId
    });
  } catch (error) {
    console.error('Error creating Persona inquiry with session:', error);
    return res.status(500).json({ 
      error: 'Failed to create verification inquiry',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get Persona configuration for direct client initialization (modal approach)
 */
export async function getPersonaConfig(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is talent (not client or admin)
    if (user.role === 'client' || user.role === 'admin') {
      return res.status(403).json({ error: 'Verification is only available for talent' });
    }

    const templateId = process.env.PERSONA_TEMPLATE_ID;
    const environmentId = process.env.PERSONA_ENVIRONMENT_ID;

    if (!templateId) {
      return res.status(500).json({ error: 'Persona template not configured' });
    }

    // Generate stable reference ID for account consolidation
    const referenceId = `user_${user.id}`;

    // Store reference ID for later tracking
    await storage.updateUser(user.id, {
      personaReferenceId: referenceId
    });

    // Return config - environmentId is optional for template-based flows
    return res.json({
      templateId,
      ...(environmentId && { environmentId }), // Only include if set
      referenceId
    });
  } catch (error) {
    console.error('Error getting Persona config:', error);
    return res.status(500).json({ 
      error: 'Failed to get verification configuration',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Create a new Persona inquiry for the authenticated user (legacy - kept for compatibility)
 */
export async function createInquiry(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Check if user is talent (not client or admin)
    if (user.role === 'client' || user.role === 'admin') {
      return res.status(403).json({ error: 'Verification is only available for talent' });
    }

    // Check if already verified
    if (user.personaVerified) {
      return res.status(400).json({ error: 'User is already verified' });
    }

    // Create inquiry with Persona
    const { inquiryId, referenceId, accountId } = await personaService.createInquiry(user);

    const templateId = process.env.PERSONA_TEMPLATE_ID || '';

    // Create inquiry record in history table
    await storage.createPersonaInquiry({
      userId: user.id,
      inquiryId,
      referenceId,
      accountId,
      status: 'created',
      templateId,
      environment: process.env.PERSONA_API_KEY?.includes('sandbox') ? 'sandbox' : 'production'
    });

    // Update user with inquiry details for backward compatibility
    await storage.updateUser(user.id, {
      personaInquiryId: inquiryId,
      personaReferenceId: referenceId,
      personaVerificationStatus: 'created'
    });

    return res.json({
      success: true,
      inquiryId,
      referenceId
    });
  } catch (error) {
    console.error('Error creating Persona inquiry:', error);
    return res.status(500).json({ 
      error: 'Failed to create verification inquiry',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Save inquiry ID after modal completes (stores the inquiryId for later verification)
 */
export async function saveInquiryId(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    const { inquiryId } = req.body;

    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!inquiryId) {
      return res.status(400).json({ error: 'inquiryId is required' });
    }

    const templateId = process.env.PERSONA_TEMPLATE_ID || '';
    const referenceId = `user_${user.id}`; // Stable reference ID

    // Create inquiry record in history table
    await storage.createPersonaInquiry({
      userId: user.id,
      inquiryId,
      referenceId,
      status: 'created',
      templateId,
      environment: process.env.PERSONA_API_KEY?.includes('sandbox') ? 'sandbox' : 'production'
    });

    // Also update user table for backward compatibility
    await storage.updateUser(user.id, {
      personaInquiryId: inquiryId,
      personaVerificationStatus: 'created',
      personaReferenceId: referenceId
    });

    return res.json({ success: true });
  } catch (error) {
    console.error('Error saving inquiry ID:', error);
    return res.status(500).json({ 
      error: 'Failed to save inquiry ID',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Mark verification as complete (called from frontend after Persona flow completes)
 */
export async function completeVerification(req: Request, res: Response) {
  try {
    const user = (req as any).user;
    const { inquiryId, status, fields } = req.body;

    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Verify this inquiry belongs to the user
    if (user.personaInquiryId !== inquiryId) {
      return res.status(403).json({ error: 'Inquiry does not belong to this user' });
    }

    // Update verification status
    const updateData: any = {
      personaVerificationStatus: status
    };

    // If approved, mark as verified
    if (status === 'approved' || status === 'completed') {
      updateData.personaVerified = true;
      updateData.personaVerifiedAt = new Date();
    }

    await storage.updateUser(user.id, updateData);

    return res.json({
      success: true,
      status,
      verified: updateData.personaVerified || false
    });
  } catch (error) {
    console.error('Error completing verification:', error);
    return res.status(500).json({ 
      error: 'Failed to complete verification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get current verification status for the authenticated user
 */
export async function getVerificationStatus(req: Request, res: Response) {
  try {
    const user = (req as any).user;

    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // If user has an inquiry, fetch latest status from Persona
    if (user.personaInquiryId) {
      try {
        const personaStatus = await personaService.getInquiryStatus(user.personaInquiryId);
        
        // Update our database with latest status
        const updateData: any = {
          personaVerificationStatus: personaStatus.status
        };

        if (personaStatus.status === 'approved') {
          updateData.personaVerified = true;
          if (!user.personaVerifiedAt) {
            updateData.personaVerifiedAt = new Date();
          }
        }

        await storage.updateUser(user.id, updateData);

        return res.json({
          inquiryId: user.personaInquiryId,
          status: personaStatus.status,
          verified: updateData.personaVerified || user.personaVerified || false,
          verifiedAt: updateData.personaVerifiedAt || user.personaVerifiedAt
        });
      } catch (error) {
        console.error('Error fetching Persona status:', error);
        // Fall back to database status if API call fails
      }
    }

    // Return database status
    return res.json({
      inquiryId: user.personaInquiryId,
      status: user.personaVerificationStatus || 'not_started',
      verified: user.personaVerified || false,
      verifiedAt: user.personaVerifiedAt
    });
  } catch (error) {
    console.error('Error getting verification status:', error);
    return res.status(500).json({ 
      error: 'Failed to get verification status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Get inquiry history for the authenticated user
 */
export async function getInquiryHistory(req: Request, res: Response) {
  try {
    const user = (req as any).user;

    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Fetch all inquiries for this user
    const inquiries = await storage.getPersonaInquiriesByUserId(user.id);

    return res.json({
      inquiries: inquiries.map(inquiry => ({
        id: inquiry.id,
        inquiryId: inquiry.inquiryId,
        status: inquiry.status,
        accountId: inquiry.accountId,
        environment: inquiry.environment,
        createdAt: inquiry.createdAt,
        completedAt: inquiry.completedAt,
        approvedAt: inquiry.approvedAt
      }))
    });
  } catch (error) {
    console.error('Error getting inquiry history:', error);
    return res.status(500).json({ 
      error: 'Failed to get inquiry history',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

/**
 * Webhook handler for Persona events
 */
export async function handleWebhook(req: Request, res: Response) {
  try {
    const signature = req.headers['persona-signature'] as string;
    
    // Verify webhook signature (optional but recommended)
    if (signature && !personaService.verifyWebhookSignature(signature, JSON.stringify(req.body))) {
      console.warn('Invalid webhook signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const payload = req.body;
    const { inquiryId, status, referenceId, completedAt, accountId } = personaService.parseWebhookPayload(payload);

    console.log('Persona webhook received:', { inquiryId, status, referenceId, accountId });

    // Find user by inquiry ID (preferred) or reference ID (fallback)
    let user = await storage.getUserByPersonaInquiryId(inquiryId);
    
    if (!user && referenceId) {
      // Fallback to reference ID if inquiry ID lookup fails
      user = await storage.getUserByPersonaReferenceId(referenceId);
      
      // If found via referenceId, save the inquiryId for future lookups
      if (user) {
        await storage.updateUser(user.id, {
          personaInquiryId: inquiryId
        });
      }
    }
    
    if (!user) {
      console.warn(`No user found for inquiry ${inquiryId} or reference ${referenceId}`);
      return res.status(404).json({ error: 'User not found' });
    }

    // Update inquiry record in history table (or create if missing for legacy data)
    const existingInquiry = await storage.getPersonaInquiryByInquiryId(inquiryId);
    
    if (!existingInquiry) {
      // Backfill missing inquiry record (for legacy data)
      const templateId = process.env.PERSONA_TEMPLATE_ID || '';
      await storage.createPersonaInquiry({
        userId: user.id,
        inquiryId,
        referenceId,
        accountId,
        status,
        templateId,
        environment: process.env.PERSONA_API_KEY?.includes('sandbox') ? 'sandbox' : 'production',
        ...(status === 'approved' && { approvedAt: completedAt ? new Date(completedAt) : new Date() }),
        ...(completedAt && { completedAt: new Date(completedAt) })
      });
    } else {
      // Update existing inquiry
      const inquiryUpdates: any = {
        status
      };

      // Update account ID if provided (may not be available initially)
      if (accountId && !existingInquiry.accountId) {
        inquiryUpdates.accountId = accountId;
      }

      if (status === 'approved') {
        inquiryUpdates.approvedAt = completedAt ? new Date(completedAt) : new Date();
      }
      
      if (completedAt) {
        inquiryUpdates.completedAt = new Date(completedAt);
      }

      await storage.updatePersonaInquiry(inquiryId, inquiryUpdates);
    }

    // Update user verification status for backward compatibility
    const updateData: any = {
      personaVerificationStatus: status
    };

    if (status === 'approved') {
      updateData.personaVerified = true;
      updateData.personaVerifiedAt = completedAt ? new Date(completedAt) : new Date();
    } else if (status === 'declined' || status === 'expired') {
      updateData.personaVerified = false;
    }

    await storage.updateUser(user.id, updateData);

    console.log(`Updated user ${user.id} verification status to ${status}`);

    return res.json({ success: true });
  } catch (error) {
    console.error('Error handling Persona webhook:', error);
    return res.status(500).json({ 
      error: 'Webhook processing failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
