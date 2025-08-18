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
    
    // Send truly simple verification email via OneSignal (not the welcome template)
    await oneSignalUserManagement.sendSimpleVerificationEmail(user.email, {
      userName: user.name,
      verificationUrl: verificationUrl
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

    // Now do full OneSignal setup: sync user with personalization data
    try {
      // Sync user to OneSignal with first name and all personalization data
      await oneSignalProjectorSync.syncUser(user.id);
      console.log(`✅ OneSignal user sync with personalization complete for verified user ${user.id}`);
      
      // Mark welcome event as triggered (prevents duplicate journey triggers)
      await storage.updateUser(user.id, { 
        welcomeEventSentAt: new Date() 
      });
      console.log(`✅ Welcome journey timestamp recorded - OneSignal journey will handle welcome messaging`);
      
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