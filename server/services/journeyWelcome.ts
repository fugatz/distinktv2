// server/services/journeyWelcome.ts
import { upsertUser, postEvent } from "./onesignalClient";
import { storage } from "../storage";

const WELCOME_EVENT = "user_registered"; // MUST match Journey trigger in dashboard

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function withRetries<T>(fn: () => Promise<T>, tries = 3) {
  let attempt = 0, delay = 500;
  while (true) {
    try { 
      return await fn(); 
    } catch (e) {
      attempt++;
      if (attempt >= tries) throw e;
      console.log(`OneSignal retry attempt ${attempt}/${tries}, waiting ${delay}ms...`);
      await sleep(delay);
      delay *= 2;
    }
  }
}

export async function onUserRegistered(userId: number) {
  try {
    const user = await storage.getUserById(userId);
    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    // If we already fired the Welcome event, skip
    if (user.welcomeEventSentAt) {
      console.log(`Welcome event already sent for user ${userId} at ${user.welcomeEventSentAt}`);
      return;
    }

    console.log(`🚀 Triggering welcome journey for user ${userId} (${user.email})`);

    // 1) Upsert user to OneSignal
    await withRetries(() =>
      upsertUser({
        externalId: userId.toString(),
        email: user.email,
        lang: "en", // Default to English, could be enhanced later
        createEmailSub: !!user.jobAlertsOptIn,
      })
    );
    console.log(`✅ User ${userId} upserted to OneSignal`);

    // 2) Fire the Journey trigger event once
    await withRetries(() =>
      postEvent(userId.toString(), WELCOME_EVENT, {
        role: user.role,
        city: user.homeCityNormalized || null,
        email: user.email,
        name: user.name,
      })
    );
    console.log(`✅ Welcome event "${WELCOME_EVENT}" sent for user ${userId}`);

    // 3) Mark as sent
    await storage.updateUser(userId, { 
      welcomeEventSentAt: new Date() 
    });
    console.log(`✅ Welcome event timestamp recorded for user ${userId}`);

  } catch (error) {
    console.error(`❌ Failed to trigger welcome journey for user ${userId}:`, error);
    // Don't throw - we don't want to break the signup flow
    // Could add to a retry queue here if needed
  }
}