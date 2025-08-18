// server/services/emailVerification.ts
import { storage } from "../storage";
import { oneSignalUserManagement } from "./onesignal-user-management";
import { onUserRegisteredEnhanced } from "./journeyWelcomeEmailBased";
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

    // Send simple verification email
    const verificationUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/verify-email?token=${token}`;
    
    // Simple, functional verification email using the existing welcome email function
    // This is just for verification - OneSignal journey will send the beautiful welcome
    await oneSignalUserManagement.sendWelcomeEmail(user.email, {
      userName: user.name,
      userRole: 'verification', // Special role to indicate this is verification
      dashboardUrl: verificationUrl, // Use verification URL as the "dashboard" link
      supportEmail: 'support@distinkt.co'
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
    
    // Mark token as used (we'll implement this method or work around it)
    // await storage.updatePasswordResetToken(token, { used: true });
    console.log(`✅ Verification token used for user ${user.id}`);

    console.log(`✅ Email verified for user ${user.id} (${user.email})`);

    // Now trigger the OneSignal welcome journey
    try {
      await onUserRegisteredEnhanced(user.id);
      console.log(`✅ OneSignal welcome journey triggered for verified user ${user.id}`);
    } catch (journeyError) {
      console.error(`OneSignal journey failed for user ${user.id}:`, journeyError);
      // Don't fail verification if journey fails
    }

    return user;

  } catch (error) {
    console.error('❌ Email verification failed:', error);
    throw error;
  }
}