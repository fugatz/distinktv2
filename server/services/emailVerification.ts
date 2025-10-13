// server/services/emailVerification.ts
import { storage } from "../storage";
import { oneSignalUserManagement } from "./onesignal-user-management";
import { onUserRegisteredEnhanced } from "./journeyWelcomeEmailBased";
import { oneSignalProjectorSync } from "./onesignal-projector-sync";
import crypto from "crypto";

/**
 * Email verification system that triggers OneSignal journey after verification
 * This ensures real emails and lets OneSignal handle the welcome experience
 */

export async function sendEmailVerification(userId: number) {
  try {
    const user = await storage.getUserById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    if (user.verified) {
      console.log(`User ${userId} already verified, skipping email`);
      return;
    }

    // Ensure user has a name for OneSignal personalization before proceeding
    if (!user.name || user.name.trim().length < 2) {
      throw new Error(`User ${userId} missing required name for verification email personalization`);
    }

    // Generate verification token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store verification token (reusing password reset token table)
    await storage.createPasswordResetToken({
      userId: user.id,
      token: token,
      expiresAt: expiresAt,
      used: false
    });

    // Send simple verification email - point directly to API endpoint
    const verificationUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/api/auth/verify-email?token=${token}`;
    
    // Send verification email via Gmail service instead of OneSignal for better delivery
    const { emailService } = await import('./email-services');
    
    const verificationEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center;">
          <h1 style="color: #333; margin-bottom: 20px;">Welcome to Distinkt.co!</h1>
          <h2 style="color: #666; font-weight: normal;">Please verify your email address</h2>
        </div>
        
        <div style="padding: 30px 20px;">
          <p style="color: #333; font-size: 16px; line-height: 1.5;">Hi ${user.name},</p>
          <p style="color: #666; font-size: 16px; line-height: 1.5;">
            Thank you for joining Distinkt.co! Please verify your email address to complete your registration and access all platform features.
          </p>
          
          <div style="text-align: center; margin: 40px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold; font-size: 16px;">
              Verify Email Address
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px; line-height: 1.5;">
            Or copy and paste this link into your browser:<br>
            <a href="${verificationUrl}" style="color: #007bff; word-break: break-all;">${verificationUrl}</a>
          </p>
          
          <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 4px; padding: 15px; margin: 20px 0;">
            <p style="color: #856404; margin: 0; font-size: 14px;">
              <strong>Important:</strong> This verification link expires in 24 hours for security reasons.
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0; padding: 20px; border-top: 1px solid #eee;">
            <p style="color: #666; font-size: 14px; margin-bottom: 10px;">
              Having trouble accessing your account?
            </p>
            <a href="${process.env.FRONTEND_URL || 'https://distinkt.co'}/forgot-password" 
               style="color: #007bff; text-decoration: none; font-size: 14px; font-weight: 500;">
              Need help logging in? →
            </a>
          </div>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin-top: 30px;">
          <p style="color: #666; margin: 0; font-size: 14px;">
            Thanks,<br>
            <strong>The Distinkt Team</strong>
          </p>
        </div>
      </div>
    `;

    await emailService.sendEmail({
      to: user.email,
      subject: "Please verify your email address - Distinkt.co",
      html: verificationEmailHtml,
      priority: 'high'
    });

    console.log(`✅ Email verification sent to ${user.email}`);

  } catch (error) {
    console.error(`❌ Failed to send email verification for user ${userId}:`, error);
    throw error;
  }
}

export async function verifyEmailAndTriggerJourney(token: string) {
  try {
    // Find verification token
    const verificationToken = await storage.getPasswordResetToken(token);
    if (!verificationToken || verificationToken.used || verificationToken.expiresAt < new Date()) {
      throw new Error('Invalid or expired verification token');
    }

    // Find user by token's userId
    const user = await storage.getUserById(verificationToken.userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.verified) {
      console.log(`User ${user.id} already verified`);
      return user;
    }

    // Mark email as verified
    await storage.updateUser(user.id, { verified: true });
    
    // Mark token as used to prevent reuse
    await storage.markPasswordResetTokenAsUsed(token);
    console.log(`✅ Verification token used for user ${user.id}`);

    console.log(`✅ Email verified for user ${user.id} (${user.email})`);

    // Now do full OneSignal setup: sync user with personalization data and trigger welcome email
    try {
      // Sync user to OneSignal with first name and all personalization data
      await oneSignalProjectorSync.syncUser(user.id);
      console.log(`✅ OneSignal user sync with personalization complete for verified user ${user.id}`);
      
      // Trigger enhanced welcome journey with template
      const { triggerWelcomeJourneyViaEmail } = await import('./journeyWelcomeEmailBased');
      await triggerWelcomeJourneyViaEmail(user.id);
      console.log(`✅ Welcome journey email triggered for user ${user.id}`);
      
    } catch (journeyError) {
      console.error(`OneSignal setup failed for user ${user.id}:`, journeyError);
      // Don't fail verification if OneSignal fails
    }

    return user;

  } catch (error) {
    console.error('❌ Email verification failed:', error);
    throw error;
  }
}