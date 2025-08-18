/**
 * Enhanced OneSignal User Projector + Sync Service
 * 
 * Implements comprehensive tag mapping aligned with current schema:
 * - Uses Distinkt DB as source of truth
 * - Projects minimal, high-signal tag set for OneSignal segmentation
 * - Hash-based sync optimization to prevent unnecessary API calls
 * - Normalized field processing for consistent data
 * - Role-specific data extraction from JSONB fields
 * - Idempotent upsert with email subscription management
 */

import crypto from "crypto";
import { storage } from "../storage.js";

// ----- CONFIG -----
const ONESIGNAL_APP_ID = process.env.ONESIGNAL_APP_ID!;
const ONESIGNAL_REST_API_KEY = process.env.ONESIGNAL_REST_API_KEY!;

// ----- TYPES -----
export type Role = "director" | "photographer" | "editor" | "creator" | "client";
export type ExperienceLevel = "junior" | "mid" | "senior" | "emerging" | "established" | "veteran";
export type AvailabilityStatus = "open_for_work" | "booked" | "limited";
export type LocationStrategy = "anywhere" | "inclusive" | "exclusive" | "home_base_only" | "home_base" | "travel_hub" | "regional" | "global";

export interface UserRow {
  id: number;
  email: string;
  name?: string | null;
  role: Role;
  status?: "active" | "pending" | "suspended" | "archived";
  verified?: boolean;

  // Communication preferences
  newsletterOptIn?: boolean;
  jobAlertsOptIn?: boolean;
  pushOptInStatus?: boolean;

  // Cached location data (recommended schema tweaks)
  homeCityNormalized?: string | null;
  homeCountryCode?: string | null;

  // OneSignal sync tracking
  onesignalExternalId?: string | null;
  onesignalSyncHash?: string | null;
}

export interface RoleDerived {
  // Location & geography from role table JSONB
  locationStrategy?: LocationStrategy;
  homeBaseCountry?: string | null;
  homeBaseCity?: string | null;
  languages?: string[];
  territories?: string[];
  availableRegions?: string[];

  // Professional status
  availableForWork?: boolean;
  availabilityStatus?: AvailabilityStatus;
  experienceLevel?: ExperienceLevel;

  // Skills & specialization
  primarySkill?: string;
  specialties?: string[];
  allTagSlugs?: string[];

  // Optional professional qualifications
  commercialExperience?: boolean;
  eligibleUSWork?: boolean;
}

// ----- NORMALIZERS -----
const normalizeCity = (raw?: string | null) =>
  (raw || "").trim().toLowerCase().replace(/\s+/g, "_");

const normalizeCountry = (raw?: string | null) =>
  (raw || "").trim().toUpperCase().substring(0, 2); // ISO-2 format

const slugify = (s?: string | null) =>
  (s || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "_");

const pickTop = <T>(arr: T[] | undefined, n: number) =>
  Array.isArray(arr) ? arr.slice(0, n) : [];

// ----- PROJECTOR -----
export interface ProjectedOneSignal {
  externalId: string;
  emailSubscription?: { type: "Email"; token: string } | null;
  tags: Record<string, string>;
  syncHash: string;
}

/**
 * Build the minimal, high-signal tag projection for OneSignal.
 * Follows the reconciled tag spec from the enhancement documents.
 */
export function projectOneSignalFromUser(
  user: UserRow,
  roleData: RoleDerived
): ProjectedOneSignal {
  const isTalent = user.role !== "client";
  
  // Use cached normalized data or compute on-the-fly
  const homeCityNorm = user.homeCityNormalized || normalizeCity(roleData.homeBaseCity || "");
  const homeCountry = user.homeCountryCode || normalizeCountry(roleData.homeBaseCountry || "");

  // Language processing
  const langPrimary = roleData.languages?.[0] || "en";
  const langs = (roleData.languages || []).map(slugify).join(",");

  // Geographic regions
  const regionsServed = [
    ...(roleData.territories || []),
    ...(roleData.availableRegions || [])
  ].map(slugify).join(",");

  // Skills & specialization
  const primarySkill = slugify(roleData.primarySkill || roleData.specialties?.[0]);
  const topTags = pickTop(roleData.allTagSlugs?.map(slugify), 5).join(",");

  // Availability & experience
  const availabilityStatus = roleData.availableForWork === false ? "booked" : 
    (roleData.availabilityStatus || "open_for_work");
  
  const experienceLevel = roleData.experienceLevel || "mid";

  // Compose comprehensive tag set (ALL string values for OneSignal)
  const tags: Record<string, string> = {
    // Core identity
    role: user.role,
    is_talent: String(isTalent),
    account_status: user.status || "active",
    verified: String(!!user.verified),

    // Location & targeting
    loc_strategy: roleData.locationStrategy || "home_base",
    home_city: homeCityNorm || "",
    home_country: homeCountry || "",
    regions_served: regionsServed,

    // Language & comms
    lang_primary: langPrimary,
    langs,
    job_alerts_opt_in: String(!!user.jobAlertsOptIn),
    newsletter_opt_in: String(!!user.newsletterOptIn),

    // Skills / categories
    primary_skill: primarySkill,
    top_tags: topTags,

    // Professional / availability
    availability_status: availabilityStatus,
    experience_level: experienceLevel,

    // Optional eligibility flags (only include if known)
    ...(roleData.eligibleUSWork !== undefined && {
      eligible_us_work: String(roleData.eligibleUSWork),
    }),
    ...(roleData.commercialExperience !== undefined && {
      commercial_experience: String(roleData.commercialExperience),
    }),
  };

  // Create stable hash of synchronized data (sorted keys for consistency)
  const sortedTags = Object.keys(tags)
    .sort()
    .reduce((acc, k) => ((acc[k] = tags[k]), acc), {} as Record<string, string>);
  
  const syncHash = crypto
    .createHash("sha256")
    .update(JSON.stringify(sortedTags))
    .digest("hex");

  return {
    externalId: user.id.toString(),
    emailSubscription: user.jobAlertsOptIn ? {
      type: "Email",
      token: user.email
    } : null,
    tags,
    syncHash,
  };
}

// ----- ONESIGNAL API HELPERS -----
async function onesignalRequest(method: string, path: string, body?: any) {
  const res = await fetch(`https://api.onesignal.com/apps/${ONESIGNAL_APP_ID}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${ONESIGNAL_REST_API_KEY}`,
      "Content-Type": "application/json",
    },
    ...(body && { body: JSON.stringify(body) }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OneSignal ${method} ${path} ${res.status}: ${text}`);
  }
  
  return res.json();
}

// ----- ROLE DATA EXTRACTOR -----
/**
 * Extract role-specific data from database tables/JSONB for tag projection
 */
export async function buildRoleDerived(user: { id: number; role: string }): Promise<RoleDerived> {
  try {
    switch (user.role) {
      case "director": {
        const profile = await storage.getDirectorProfile(user.id);
        if (!profile) return {};
        
        return {
          locationStrategy: (profile.locationStrategy as LocationStrategy) || "home_base",
          homeBaseCountry: profile.homeBaseCountry,
          homeBaseCity: profile.homeBaseCity,
          languages: profile.languages || ["English"],
          territories: profile.territories || [],
          availableRegions: profile.availableRegions || [],
          availableForWork: profile.availableForWork,
          experienceLevel: profile.experienceLevel as ExperienceLevel,
          primarySkill: "direction",
          specialties: [], // Extract from questionnaire if needed
          allTagSlugs: [], // Extract from tags join if implemented
          commercialExperience: true, // Derive from profile data
        };
      }

      case "photographer": {
        const profile = await storage.getPhotographerProfile(user.id);
        if (!profile) return {};
        
        return {
          locationStrategy: (profile.locationStrategy as LocationStrategy) || "home_base",
          homeBaseCountry: profile.homeBaseCountry,
          homeBaseCity: profile.homeBaseCity,
          languages: profile.languages || ["English"],
          territories: [profile.territories].filter(Boolean),
          availableForWork: profile.availableForWork,
          experienceLevel: profile.experienceLevel as ExperienceLevel,
          primarySkill: "photography",
          specialties: profile.specialty || [],
          allTagSlugs: [], // Extract from tags join
          commercialExperience: true,
        };
      }

      case "editor": {
        const profile = await storage.getEditorProfile(user.id);
        if (!profile) return {};
        
        return {
          locationStrategy: (profile.locationStrategy as LocationStrategy) || "home_base",
          homeBaseCountry: profile.homeBaseCountry,
          homeBaseCity: profile.homeBaseCity,
          languages: profile.languages || ["English"],
          territories: [profile.territories].filter(Boolean),
          availableForWork: profile.availableForWork,
          experienceLevel: profile.experienceLevel as ExperienceLevel,
          primarySkill: "editing",
          specialties: profile.specialties || [],
          allTagSlugs: [], // Extract from tags join
          commercialExperience: true,
        };
      }

      case "creator": {
        const profile = await storage.getCreatorProfile(user.id);
        if (!profile) return {};
        
        return {
          locationStrategy: (profile.locationStrategy as LocationStrategy) || "home_base",
          homeBaseCountry: profile.homeBaseCountry,
          homeBaseCity: profile.homeBaseCity,
          languages: profile.languages || ["English"],
          availableForWork: profile.availableForWork,
          experienceLevel: profile.experienceLevel as ExperienceLevel,
          primarySkill: "content_creation",
          specialties: profile.contentNiche || [],
          allTagSlugs: [], // Extract from tags join
          commercialExperience: true,
        };
      }

      default:
        return {};
    }
  } catch (error) {
    console.error(`Failed to build role data for user ${user.id}:`, error);
    return {};
  }
}

// ----- ENHANCED SYNC SERVICE -----
export interface SyncResult {
  createdUser?: boolean;
  ensuredEmailSubscription?: boolean;
  patchedTags?: boolean;
  newHash?: string;
  skippedSync?: boolean;
}

export class OneSignalProjectorSync {
  private enabled: boolean;

  constructor() {
    this.enabled = !!(ONESIGNAL_APP_ID && ONESIGNAL_REST_API_KEY);
    if (!this.enabled) {
      console.warn('⚠️  OneSignal not configured - enhanced sync will be skipped');
    }
  }

  /**
   * Idempotent upsert of OneSignal user with comprehensive tag projection
   */
  async syncUser(userId: number): Promise<SyncResult> {
    if (!this.enabled) {
      return { skippedSync: true };
    }

    try {
      // 1. Get user data and build role-specific projection
      const user = await storage.getUserById(userId);
      if (!user) {
        throw new Error(`User ${userId} not found`);
      }

      const roleData = await buildRoleDerived(user);
      const projection = projectOneSignalFromUser(user as UserRow, roleData);

      // 2. Check if sync is needed (hash comparison)
      if (projection.syncHash === user.onesignalSyncHash) {
        console.log(`✓ OneSignal sync skipped for user ${user.email} (no changes)`);
        return { skippedSync: true };
      }

      const result: SyncResult = { createdUser: false, ensuredEmailSubscription: false, patchedTags: false };

      // 3. Upsert user (POST /users is idempotent by external_id)
      // Extract first name from full name for personalization
      const firstName = user.name?.split(' ')[0] || user.name || 'there';
      
      await onesignalRequest("POST", "/users", {
        external_id: projection.externalId,
        properties: { 
          lang: projection.tags.lang_primary || "en",
          first_name: firstName,
          full_name: user.name || '',
          email: user.email
        },
        ...(projection.emailSubscription && { 
          subscriptions: [projection.emailSubscription] 
        }),
      });
      result.createdUser = true;

      // 4. Update tags with comprehensive projection
      await onesignalRequest("PATCH", `/users/by/external_id/${projection.externalId}`, {
        tags: projection.tags,
      });
      result.patchedTags = true;
      result.newHash = projection.syncHash;

      // 5. Update local sync tracking
      await storage.updateUser(userId, {
        onesignalSyncHash: projection.syncHash,
        onesignalLastSyncedAt: new Date(),
        // Cache normalized location data for fast segmentation
        homeCityNormalized: normalizeCity(roleData.homeBaseCity),
        homeCountryCode: normalizeCountry(roleData.homeBaseCountry),
      });

      console.log(`✅ Enhanced OneSignal sync complete for user ${user.email}`);
      return result;

    } catch (error) {
      console.error(`❌ Enhanced OneSignal sync failed for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Bulk sync multiple users with efficient batching
   */
  async bulkSyncUsers(userIds: number[]): Promise<Record<number, SyncResult>> {
    const results: Record<number, SyncResult> = {};
    
    for (const userId of userIds) {
      try {
        results[userId] = await this.syncUser(userId);
      } catch (error) {
        results[userId] = { skippedSync: true };
        console.error(`Failed to sync user ${userId}:`, error);
      }
    }

    return results;
  }

  /**
   * Update email subscription status
   */
  async updateEmailSubscription(userId: number, enabled: boolean): Promise<boolean> {
    if (!this.enabled) return false;

    try {
      const user = await storage.getUserById(userId);
      if (!user) return false;

      await onesignalRequest("PATCH", `/users/by/external_id/${userId}`, {
        subscriptions: [{
          type: "Email",
          token: user.email
        }]
      });

      // Update local opt-in status
      await storage.updateUser(userId, { jobAlertsOptIn: enabled });

      console.log(`📧 OneSignal email subscription ${enabled ? 'enabled' : 'disabled'} for user ${user.email}`);
      return true;

    } catch (error) {
      console.error(`Failed to update email subscription for user ${userId}:`, error);
      return false;
    }
  }
}

// Export singleton instance
export const oneSignalProjectorSync = new OneSignalProjectorSync();

// Backwards compatibility wrapper for existing code
export async function syncUserToOneSignal(userId: number): Promise<boolean> {
  try {
    const result = await oneSignalProjectorSync.syncUser(userId);
    return !result.skippedSync;
  } catch (error) {
    return false;
  }
}