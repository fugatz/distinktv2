// server/services/journeyWelcomeEmailBased.ts
// Alternative email-based approach for journey triggers (proven working)

import { storage } from "../storage";
import { oneSignalUserManagement } from "./onesignal-user-management";

/**
 * Email-based journey trigger using proven OneSignal email system
 * This approach sends a welcome email which triggers the journey in OneSignal dashboard
 * Based on successful testing with gibbin@gmail.com
 */
/**
 * Helper function to extract first name from full name
 */
function extractFirstName(fullName: string | null): string | undefined {
  if (!fullName) return undefined;
  return fullName.split(' ')[0];
}

/**
 * Helper function to extract last name from full name
 */
function extractLastName(fullName: string | null): string | undefined {
  if (!fullName) return undefined;
  const parts = fullName.split(' ');
  return parts.length > 1 ? parts.slice(1).join(' ') : undefined;
}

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

    // Get role-specific profile data
    let experienceLevel: string | undefined;
    let primarySpecialty: string | undefined;
    let topTags: string | undefined;
    let portfolioCount: number | undefined;
    let city: string | undefined;
    let country: string | undefined;
    let instagram: string | undefined;
    let portfolioUrl: string | undefined;
    let onboardingComplete: string | undefined;

    try {
      // Fetch role-specific profile data
      if (user.role === 'director') {
        const directorProfile = await storage.getDirectorProfileByUserId(userId);
        if (directorProfile) {
          experienceLevel = directorProfile.experienceLevel || undefined;
          // Parse location string (format: "City, Country")
          const locationParts = directorProfile.location?.split(',').map(p => p.trim());
          if (locationParts && locationParts.length > 0) {
            city = locationParts[0];
            country = locationParts.length > 1 ? locationParts[1] : undefined;
          }
          instagram = directorProfile.instagramUrl || undefined;
          portfolioUrl = directorProfile.website || `/director/portfolio`;
          
          // Get portfolio count
          const portfolio = await storage.getDirectorPortfolioItems(directorProfile.id);
          portfolioCount = portfolio?.length || 0;
          
          // Check questionnaire completion
          const questionnaire = await storage.getDirectorQuestionnaire(directorProfile.id);
          onboardingComplete = questionnaire ? 'true' : 'false';
        }
      } else if (user.role === 'photographer') {
        const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
        if (photographerProfile) {
          experienceLevel = photographerProfile.experienceLevel || undefined;
          // Parse location string
          const locationParts = photographerProfile.location?.split(',').map(p => p.trim());
          if (locationParts && locationParts.length > 0) {
            city = locationParts[0];
            country = locationParts.length > 1 ? locationParts[1] : undefined;
          }
          instagram = photographerProfile.instagramUrl || undefined;
          portfolioUrl = photographerProfile.website || `/photographer/portfolio`;
          
          // Get portfolio count
          const portfolio = await storage.getPhotographerPortfolioItems(photographerProfile.id);
          portfolioCount = portfolio?.length || 0;
        }
      } else if (user.role === 'editor') {
        const editorProfile = await storage.getEditorProfileByUserId(userId);
        if (editorProfile) {
          experienceLevel = editorProfile.experienceLevel || undefined;
          // Parse location string
          const locationParts = editorProfile.location?.split(',').map(p => p.trim());
          if (locationParts && locationParts.length > 0) {
            city = locationParts[0];
            country = locationParts.length > 1 ? locationParts[1] : undefined;
          }
          instagram = editorProfile.instagramUrl || undefined;
          portfolioUrl = editorProfile.website || `/editor/portfolio`;
          
          // Get portfolio count
          const portfolio = await storage.getEditorPortfolioItems(editorProfile.id);
          portfolioCount = portfolio?.length || 0;
        }
      } else if (user.role === 'creator') {
        const creatorProfile = await storage.getCreatorProfileByUserId(userId);
        if (creatorProfile) {
          experienceLevel = creatorProfile.experienceLevel || undefined;
          // Parse location string
          const locationParts = creatorProfile.location?.split(',').map(p => p.trim());
          if (locationParts && locationParts.length > 0) {
            city = locationParts[0];
            country = locationParts.length > 1 ? locationParts[1] : undefined;
          }
          instagram = creatorProfile.instagramUrl || undefined;
          portfolioUrl = creatorProfile.website || `/creator/portfolio`;
          
          // Get portfolio count
          const portfolio = await storage.getCreatorPortfolioItems(creatorProfile.id);
          portfolioCount = portfolio?.length || 0;
        }
      }
    } catch (profileError) {
      console.error(`Error fetching profile data for user ${userId}:`, profileError);
      // Continue with basic data even if profile fetch fails
    }

    // Send welcome email which triggers the journey
    const dashboardUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/${
      user.role === 'client' ? 'dashboard' : `${user.role}/dashboard`
    }`;

    const emailSent = await oneSignalUserManagement.sendWelcomeEmail(user.email, {
      userName: user.name || 'there',
      firstName: extractFirstName(user.name),
      lastName: extractLastName(user.name),
      preferredName: extractFirstName(user.name) || 'there', // Use first name with fallback
      userRole: user.role,
      experienceLevel,
      primarySpecialty,
      topTags,
      portfolioCount,
      city,
      country,
      timezone: undefined, // Timezone not stored in user profile yet
      language: 'en', // Default to English for now
      instagram,
      portfolioUrl,
      onboardingComplete,
      dashboardUrl: dashboardUrl,
      supportEmail: 'support@distinkt.co'
    });

    // Only mark as sent if email was actually delivered successfully
    if (emailSent) {
      await storage.updateUser(userId, { 
        welcomeEventSentAt: new Date() 
      });
      console.log(`✅ Welcome journey email sent and timestamp recorded for user ${userId}`);
    } else {
      console.warn(`⚠️  Welcome email failed for user ${userId} - will retry on next trigger. Check OneSignal configuration.`);
      // Don't set welcomeEventSentAt - this allows retry on next login or manual trigger
    }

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