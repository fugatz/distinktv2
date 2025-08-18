// server/services/journeyWelcomeEmailBased.ts
// Alternative email-based approach for journey triggers (proven working)

import { storage } from "../storage";
import { oneSignalUserManagement } from "./onesignal-user-management";

/**
 * Email-based journey trigger using proven OneSignal email system
 * This approach sends a welcome email which triggers the journey in OneSignal dashboard
 * Based on successful testing with gibbin@gmail.com
 */
export async function triggerWelcomeJourneyViaEmail(userId: number) {
  try {
    const user = await storage.getUserById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    // If we already sent the welcome journey email, skip
    if (user.welcomeEventSentAt) {
      console.log(`Welcome journey already triggered for user ${userId} at ${user.welcomeEventSentAt}`);
      return;
    }

    console.log(`🚀 Triggering email-based welcome journey for user ${userId} (${user.email})`);

    // Send welcome email which triggers the journey
    const dashboardUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/${
      user.role === 'client' ? 'dashboard' : `${user.role}/dashboard`
    }`;

    await oneSignalUserManagement.sendWelcomeEmail(user.email, {
      userName: user.name,
      userRole: user.role,
      dashboardUrl: dashboardUrl,
      supportEmail: 'support@distinkt.co'
    });

    console.log(`✅ Welcome journey email sent for user ${userId}`);

    // Mark as sent
    await storage.updateUser(userId, { 
      welcomeEventSentAt: new Date() 
    });
    console.log(`✅ Welcome journey timestamp recorded for user ${userId}`);

  } catch (error) {
    console.error(`❌ Failed to trigger email-based welcome journey for user ${userId}:`, error);
    // Don't throw - we don't want to break the signup flow
  }
}

/**
 * Enhanced journey trigger that combines OneSignal user sync with email-based journey
 * This provides the best of both approaches:
 * 1. User sync for segmentation and future messaging
 * 2. Email-based journey trigger (proven working)
 */
export async function onUserRegisteredEnhanced(userId: number) {
  try {
    const user = await storage.getUserById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    // If we already processed this user, skip
    if (user.welcomeEventSentAt) {
      console.log(`Enhanced welcome journey already processed for user ${userId}`);
      return;
    }

    console.log(`🚀 Enhanced welcome journey for user ${userId} (${user.email})`);

    // Step 1: Sync user to OneSignal for segmentation (non-blocking)
    try {
      // Use existing projector sync for comprehensive user sync
      const { oneSignalProjectorSync } = await import('./onesignal-projector-sync');
      await oneSignalProjectorSync.syncUser(userId);
      console.log(`✅ User ${userId} synced to OneSignal for segmentation`);
    } catch (syncError) {
      console.error(`OneSignal sync failed for user ${userId}:`, syncError);
      // Continue with journey trigger even if sync fails
    }

    // Step 2: Trigger journey via email (proven working method)
    await triggerWelcomeJourneyViaEmail(userId);

  } catch (error) {
    console.error(`❌ Enhanced welcome journey failed for user ${userId}:`, error);
    // Don't throw - we don't want to break the signup flow
  }
}