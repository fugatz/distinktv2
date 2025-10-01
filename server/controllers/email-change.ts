import { Request, Response } from 'express';
import { emailChangeService } from '../services/email-change-service.js';
import { z } from 'zod';

const initiateEmailChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Password is required'),
  newEmail: z.string().email('Invalid email address'),
});

/**
 * POST /api/account/email-change/initiate
 * Initiate email change process
 */
export async function initiateEmailChange(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const validation = initiateEmailChangeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.issues 
      });
    }

    const { currentPassword, newEmail } = validation.data;

    const result = await emailChangeService.initiateEmailChange({
      userId: req.user.id,
      currentPassword,
      newEmail,
    });

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.json({ 
      message: result.message,
      requestId: result.requestId 
    });
  } catch (error) {
    console.error('Error in initiateEmailChange:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /api/account/email-change/confirm
 * Confirm email change with token
 */
export async function confirmEmailChange(req: Request, res: Response) {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }

    const result = await emailChangeService.confirmEmailChange(token);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.json({ message: result.message });
  } catch (error) {
    console.error('Error in confirmEmailChange:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * POST /api/account/email-change/rollback
 * Cancel email change with token
 */
export async function rollbackEmailChange(req: Request, res: Response) {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Rollback token is required' });
    }

    const result = await emailChangeService.rollbackEmailChange(token);

    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    res.json({ message: result.message });
  } catch (error) {
    console.error('Error in rollbackEmailChange:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * GET /api/account/email-change/status
 * Get pending email change request status
 */
export async function getEmailChangeStatus(req: Request, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const request = await emailChangeService.getPendingRequest(req.user.id);

    if (!request) {
      return res.json({ hasPendingRequest: false });
    }

    // Return safe data (don't expose tokens)
    res.json({
      hasPendingRequest: true,
      newEmail: maskEmail(request.newEmail),
      expiresAt: request.expiresAt,
      createdAt: request.createdAt,
    });
  } catch (error) {
    console.error('Error in getEmailChangeStatus:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Helper: Mask email for display
 */
function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  const visibleChars = Math.min(3, localPart.length);
  const masked = localPart.substring(0, visibleChars) + '***';
  return `${masked}@${domain}`;
}
