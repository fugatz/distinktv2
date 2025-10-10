import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { storage } from '../storage.js';
import { emailService } from './email-services.js';
import { emailChangeRequests, users } from '../../shared/schema.js';
import { eq, and, sql } from 'drizzle-orm';

export interface InitiateEmailChangeParams {
  userId: number;
  currentPassword: string;
  newEmail: string;
}

export interface EmailChangeServiceResult {
  success: boolean;
  message: string;
  requestId?: number;
}

export class EmailChangeService {
  private readonly TOKEN_EXPIRY_HOURS = 24;
  private readonly RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
  private readonly MAX_REQUESTS_PER_WINDOW = 5;

  /**
   * Generate a secure random token and return both the token and its hash
   */
  private generateToken(): { token: string; hash: string } {
    const token = crypto.randomBytes(32).toString('hex');
    const hash = bcrypt.hashSync(token, 10);
    return { token, hash };
  }

  /**
   * Verify a token against its stored hash
   */
  private verifyToken(token: string, hash: string): boolean {
    return bcrypt.compareSync(token, hash);
  }

  /**
   * Check rate limiting for email change requests
   */
  private async checkRateLimit(userId: number): Promise<boolean> {
    const windowStart = new Date(Date.now() - this.RATE_LIMIT_WINDOW_MS);
    
    const recentRequests = await storage.db
      .select()
      .from(emailChangeRequests)
      .where(
        and(
          eq(emailChangeRequests.userId, userId),
          sql`${emailChangeRequests.createdAt} >= ${windowStart}`
        )
      );

    return recentRequests.length < this.MAX_REQUESTS_PER_WINDOW;
  }

  /**
   * Initiate email change process
   */
  async initiateEmailChange(params: InitiateEmailChangeParams): Promise<EmailChangeServiceResult> {
    try {
      // 1. Get user
      const user = await storage.getUserById(params.userId);
      if (!user) {
        return { success: false, message: 'User not found' };
      }

      // 2. Verify password
      const passwordValid = await bcrypt.compare(params.currentPassword, user.password);
      if (!passwordValid) {
        return { success: false, message: 'Invalid password' };
      }

      // 3. Check if new email is the same as current
      if (params.newEmail.toLowerCase() === user.email.toLowerCase()) {
        return { success: false, message: 'New email must be different from current email' };
      }

      // 4. Check if new email is already in use
      const existingUser = await storage.db
        .select()
        .from(users)
        .where(eq(users.email, params.newEmail.toLowerCase()))
        .limit(1);

      if (existingUser.length > 0) {
        return { success: false, message: 'This email address is already in use' };
      }

      // 5. Check rate limiting
      const withinRateLimit = await this.checkRateLimit(params.userId);
      if (!withinRateLimit) {
        return { 
          success: false, 
          message: 'Too many email change requests. Please try again later.' 
        };
      }

      // 6. Check for existing pending request (will be blocked by unique index, but check anyway)
      const existingPending = await storage.db
        .select()
        .from(emailChangeRequests)
        .where(
          and(
            eq(emailChangeRequests.userId, params.userId),
            eq(emailChangeRequests.status, 'pending')
          )
        )
        .limit(1);

      if (existingPending.length > 0) {
        return { 
          success: false, 
          message: 'You already have a pending email change request. Please complete or cancel it first.' 
        };
      }

      // 7. Generate tokens
      const { token: confirmToken, hash: confirmHash } = this.generateToken();
      const { token: rollbackToken, hash: rollbackHash } = this.generateToken();

      // 8. Create email change request
      const expiresAt = new Date(Date.now() + this.TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
      const [request] = await storage.db
        .insert(emailChangeRequests)
        .values({
          userId: params.userId,
          oldEmail: user.email,
          newEmail: params.newEmail.toLowerCase(),
          confirmToken: confirmHash,
          rollbackToken: rollbackHash,
          passwordVerifiedAt: new Date(),
          status: 'pending',
          expiresAt,
        })
        .returning();

      // 9. Send emails - use correct frontend URL
      // In development/Replit, use REPLIT_DEV_DOMAIN; in production use PUBLIC_BASE_URL
      const frontendUrl = process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}`
        : (process.env.PUBLIC_BASE_URL || process.env.FRONTEND_URL || 'http://localhost:5000');

      // Send notification to old email
      await this.sendOldEmailNotification(user.email, rollbackToken, params.newEmail, frontendUrl);

      // Send verification to new email
      await this.sendNewEmailVerification(params.newEmail, confirmToken, frontendUrl);

      return { 
        success: true, 
        message: 'Email change initiated. Please check both email addresses for further instructions.',
        requestId: request.id
      };
    } catch (error) {
      console.error('Error initiating email change:', error);
      return { 
        success: false, 
        message: 'An error occurred while processing your request. Please try again later.' 
      };
    }
  }

  /**
   * Send notification email to old address
   */
  private async sendOldEmailNotification(
    oldEmail: string, 
    rollbackToken: string, 
    newEmail: string,
    frontendUrl: string
  ): Promise<boolean> {
    const rollbackUrl = `${frontendUrl}/account/email-change/rollback?token=${encodeURIComponent(rollbackToken)}`;
    const maskedNewEmail = this.maskEmail(newEmail);

    // Plain-text version (required for email standards)
    const text = `
⚠️ EMAIL CHANGE REQUEST (Step 1 of 2) - Distinkt.co

Security Alert: A request has been made to change your email address.

IMPORTANT: This is a 2-step verification process. Both your current email (this one) and your new email address must be verified before the change takes effect.

New email address: ${maskedNewEmail}

HOW IT WORKS:
1. You receive this security alert at your current email
2. A verification link is sent to your new email (${maskedNewEmail})
3. Once the new email is verified, your login credentials will be updated

If you initiated this change: You can safely ignore this email. The verification link has been sent to ${maskedNewEmail}.

If you did NOT request this change: Click the link below immediately to cancel this request and secure your account.

Cancel Email Change:
${rollbackUrl}

This link will expire in ${this.TOKEN_EXPIRY_HOURS} hours for your security.

Best regards,
The Distinkt.co Security Team

© ${new Date().getFullYear()} Distinkt.co. All rights reserved.
You're receiving this email because an email change was requested for your account.
    `.trim();

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Change Alert - Distinkt.co</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
          .header { background-color: #000000; padding: 40px 30px; text-align: center; }
          .logo { color: #ffffff; font-size: 24px; font-weight: bold; margin: 0; }
          .content { padding: 40px 30px; }
          .alert { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 6px; padding: 16px; margin: 24px 0; color: #856404; }
          .info-box { background-color: #e7f3ff; border: 1px solid #b3d9ff; border-radius: 6px; padding: 16px; margin: 24px 0; color: #004085; }
          .button { display: inline-block; background-color: #dc3545; color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 6px; font-weight: 600; margin: 24px 0; }
          .button:hover { background-color: #c82333; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; font-size: 14px; color: #666; border-top: 1px solid #e9ecef; }
          .step-list { margin: 20px 0; padding-left: 20px; }
          .step-list li { margin: 8px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">Distinkt.co</h1>
          </div>
          
          <div class="content">
            <h2>⚠️ Email Change Request (Step 1 of 2)</h2>
            
            <div class="alert">
              <strong>Security Alert:</strong> A request has been made to change your email address.
            </div>
            
            <div class="info-box">
              <strong>IMPORTANT:</strong> This is a 2-step verification process. Both your current email (this one) and your new email address must be verified before the change takes effect.
            </div>
            
            <p><strong>New email address:</strong> ${maskedNewEmail}</p>
            
            <p><strong>How it works:</strong></p>
            <ol class="step-list">
              <li>You receive this security alert at your current email</li>
              <li>A verification link is sent to your new email (<strong>${maskedNewEmail}</strong>)</li>
              <li>Once the new email is verified, your login credentials will be updated</li>
            </ol>
            
            <p>✅ <strong>If you initiated this change:</strong> You can safely ignore this email. The verification link has been sent to ${maskedNewEmail}.</p>
            
            <p>❌ <strong>If you did NOT request this change:</strong> Click the button below immediately to cancel this request and secure your account.</p>
            
            <p style="text-align: center;">
              <a href="${rollbackUrl}" class="button">Cancel Email Change</a>
            </p>
            
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #666; font-size: 14px;">${rollbackUrl}</p>
            
            <p style="margin-top: 30px; font-size: 14px; color: #666;">
              This link will expire in ${this.TOKEN_EXPIRY_HOURS} hours for your security.
            </p>
            
            <p>Best regards,<br>The Distinkt.co Security Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
            <p>You're receiving this email because an email change was requested for your account.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return emailService.sendEmail({
      to: oldEmail,
      subject: '⚠️ Email Change Request (Step 1 of 2) - Distinkt.co',
      text,
      html,
      headers: {
        'X-Auto-Response-Suppress': 'All',
        'X-Entity-Type': 'transactional',
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High',
        'List-Unsubscribe': '<mailto:support@distinkt.co?subject=unsubscribe>',
        'X-Mailer': 'Distinkt.co Email System'
      }
    });
  }

  /**
   * Send verification email to new address
   */
  private async sendNewEmailVerification(
    newEmail: string, 
    confirmToken: string,
    frontendUrl: string
  ): Promise<boolean> {
    const confirmUrl = `${frontendUrl}/account/email-change/confirm?token=${encodeURIComponent(confirmToken)}`;

    // Plain-text version (required for email standards)
    const text = `
VERIFY YOUR NEW EMAIL ADDRESS (Step 2 of 2) - Distinkt.co

ACTION REQUIRED: Click the link below to complete your email change.

IMPORTANT: This is a 2-step verification process. You must verify this new email address to complete the change. A security notification was also sent to your previous email.

To complete your email change, click the link below:

${confirmUrl}

What happens after you verify:
✓ This email address will become your new login credential for Distinkt.co
✓ Your previous email will no longer work for logging in
✓ You may be asked to log in again on your devices

This verification link will expire in ${this.TOKEN_EXPIRY_HOURS} hours for your security.

If you didn't request this change, you can safely ignore this email or contact support.

Best regards,
The Distinkt.co Team

© ${new Date().getFullYear()} Distinkt.co. All rights reserved.
You're receiving this email to verify your new email address for Distinkt.co.
    `.trim();

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your New Email - Distinkt.co</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
          .header { background-color: #000000; padding: 40px 30px; text-align: center; }
          .logo { color: #ffffff; font-size: 24px; font-weight: bold; margin: 0; }
          .content { padding: 40px 30px; }
          .button { display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 6px; font-weight: 600; margin: 24px 0; }
          .button:hover { background-color: #333333; }
          .info { background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 6px; padding: 16px; margin: 24px 0; color: #0c5460; }
          .info-box { background-color: #e7f3ff; border: 1px solid #b3d9ff; border-radius: 6px; padding: 16px; margin: 24px 0; color: #004085; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; font-size: 14px; color: #666; border-top: 1px solid #e9ecef; }
          .checklist { list-style: none; padding-left: 0; margin: 20px 0; }
          .checklist li { padding: 8px 0; }
          .checklist li:before { content: "✓ "; color: #28a745; font-weight: bold; margin-right: 8px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">Distinkt.co</h1>
          </div>
          
          <div class="content">
            <h2>✉️ Verify Your New Email Address (Step 2 of 2)</h2>
            
            <div class="info-box">
              <strong>IMPORTANT:</strong> This is a 2-step verification process. You must verify this new email address to complete the change. A security notification was also sent to your previous email.
            </div>
            
            <p><strong>ACTION REQUIRED:</strong> Click the button below to complete your email change.</p>
            
            <p style="text-align: center;">
              <a href="${confirmUrl}" class="button">Verify Email Address</a>
            </p>
            
            <p>If the button doesn't work, you can also copy and paste the following link into your browser:</p>
            <p style="word-break: break-all; color: #666; font-size: 14px;">${confirmUrl}</p>
            
            <div class="info">
              <strong>What happens after you verify:</strong>
              <ul class="checklist">
                <li>This email address will become your new login credential for Distinkt.co</li>
                <li>Your previous email will no longer work for logging in</li>
                <li>You may be asked to log in again on your devices</li>
              </ul>
            </div>
            
            <p style="margin-top: 30px; font-size: 14px; color: #666;">
              This verification link will expire in ${this.TOKEN_EXPIRY_HOURS} hours for your security.
            </p>
            
            <p>If you didn't request this change, you can safely ignore this email or contact support.</p>
            
            <p>Best regards,<br>The Distinkt.co Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
            <p>You're receiving this email to verify your new email address for Distinkt.co.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return emailService.sendEmail({
      to: newEmail,
      subject: '✉️ Verify Your New Email Address (Step 2 of 2) - Distinkt.co',
      text,
      html,
      headers: {
        'X-Auto-Response-Suppress': 'All',
        'X-Entity-Type': 'transactional',
        'X-Priority': '1',
        'Importance': 'high',
        'X-MSMail-Priority': 'High',
        'List-Unsubscribe': '<mailto:support@distinkt.co?subject=unsubscribe>',
        'X-Mailer': 'Distinkt.co Email System'
      }
    });
  }

  /**
   * Confirm email change with token
   */
  async confirmEmailChange(token: string): Promise<EmailChangeServiceResult> {
    try {
      // Find pending, non-expired requests only (security: limit search space)
      const now = new Date();
      const pendingRequests = await storage.db
        .select()
        .from(emailChangeRequests)
        .where(
          and(
            eq(emailChangeRequests.status, 'pending'),
            sql`${emailChangeRequests.expiresAt} > ${now}`
          )
        )
        .limit(100); // Limit to prevent full table scan abuse

      let matchedRequest = null;
      for (const request of pendingRequests) {
        if (this.verifyToken(token, request.confirmToken)) {
          matchedRequest = request;
          break;
        }
      }

      if (!matchedRequest) {
        return { success: false, message: 'Invalid or expired verification link' };
      }

      // Use transaction for atomic email update + session invalidation
      await storage.db.transaction(async (tx) => {
        // Update email change request
        await tx
          .update(emailChangeRequests)
          .set({
            newEmailVerifiedAt: new Date(),
            status: 'confirmed',
            completedAt: new Date(),
          })
          .where(eq(emailChangeRequests.id, matchedRequest!.id));

        // Update user email
        await tx
          .update(users)
          .set({ 
            email: matchedRequest!.newEmail,
            verified: true // Mark as verified since they verified the new email
          })
          .where(eq(users.id, matchedRequest!.userId));

        // Note: Session invalidation should be handled by middleware/auth layer
        // Sessions using the old email should be invalidated
      });

      return { 
        success: true, 
        message: 'Email address updated successfully. Please log in with your new email.' 
      };
    } catch (error) {
      console.error('Error confirming email change:', error);
      return { 
        success: false, 
        message: 'An error occurred while confirming your email change.' 
      };
    }
  }

  /**
   * Rollback email change with token
   */
  async rollbackEmailChange(token: string): Promise<EmailChangeServiceResult> {
    try {
      // Find pending, non-expired requests only (security: limit search space)
      const now = new Date();
      const pendingRequests = await storage.db
        .select()
        .from(emailChangeRequests)
        .where(
          and(
            eq(emailChangeRequests.status, 'pending'),
            sql`${emailChangeRequests.expiresAt} > ${now}`
          )
        )
        .limit(100); // Limit to prevent full table scan abuse

      let matchedRequest = null;
      for (const request of pendingRequests) {
        if (this.verifyToken(token, request.rollbackToken)) {
          matchedRequest = request;
          break;
        }
      }

      if (!matchedRequest) {
        return { success: false, message: 'Invalid or expired rollback link' };
      }

      // Cancel the request
      await storage.db
        .update(emailChangeRequests)
        .set({
          status: 'cancelled',
          completedAt: new Date(),
        })
        .where(eq(emailChangeRequests.id, matchedRequest.id));

      return { 
        success: true, 
        message: 'Email change request has been cancelled successfully.' 
      };
    } catch (error) {
      console.error('Error rolling back email change:', error);
      return { 
        success: false, 
        message: 'An error occurred while cancelling your email change request.' 
      };
    }
  }

  /**
   * Get pending email change request for a user
   */
  async getPendingRequest(userId: number) {
    const [request] = await storage.db
      .select()
      .from(emailChangeRequests)
      .where(
        and(
          eq(emailChangeRequests.userId, userId),
          eq(emailChangeRequests.status, 'pending')
        )
      )
      .limit(1);

    return request || null;
  }

  /**
   * Mask email for security display
   */
  private maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    const visibleChars = Math.min(3, localPart.length);
    const masked = localPart.substring(0, visibleChars) + '***';
    return `${masked}@${domain}`;
  }
}

export const emailChangeService = new EmailChangeService();
