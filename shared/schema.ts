import { pgTable, text, serial, integer, boolean, jsonb, timestamp, real, date, numeric, varchar, index, uniqueIndex } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// OAuth state storage table for secure OAuth flows (TikTok, YouTube, Spotify, etc.)
// Stores state tokens in database instead of session cookies for cross-browser reliability
export const oauthStates = pgTable(
  "oauth_states",
  {
    id: serial("id").primaryKey(),
    state: varchar("state", { length: 255 }).notNull().unique(),
    provider: varchar("provider", { length: 50 }).notNull(), // 'tiktok', 'youtube', 'spotify', etc.
    creatorId: integer("creator_id"), // Optional: only for creator-specific OAuth
    userId: integer("user_id"), // Optional: for user-level OAuth
    codeVerifier: varchar("code_verifier", { length: 255 }), // For PKCE flows
    additionalData: jsonb("additional_data"), // Any extra data needed for callback
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("idx_oauth_states_state").on(table.state),
    index("idx_oauth_states_expires_at").on(table.expiresAt),
    index("idx_oauth_states_provider").on(table.provider),
  ]
);

export type OAuthState = typeof oauthStates.$inferSelect;
export type InsertOAuthState = typeof oauthStates.$inferInsert;

// Replit Auth User table
export const replitUsers = pgTable("replit_users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: text("role").$type<UserRole>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof replitUsers.$inferInsert;
export type ReplitUser = typeof replitUsers.$inferSelect;

// Provider Auth Users table
export const providerUsers = pgTable("provider_users", {
  id: serial("id").primaryKey(),
  provider: text("provider").notNull(), // "google", "apple", etc.
  providerId: text("provider_id").notNull(),
  email: varchar("email"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: text("role").$type<UserRole>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertProviderUser = typeof providerUsers.$inferInsert;
export type ProviderUser = typeof providerUsers.$inferSelect;

// Password Reset Tokens table
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;

// Email Change Requests table - for secure email change workflow
export const emailChangeRequests = pgTable("email_change_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  oldEmail: text("old_email").notNull(),
  newEmail: text("new_email").notNull(),
  confirmToken: text("confirm_token").notNull().unique(), // Hashed token for new email verification
  rollbackToken: text("rollback_token").notNull().unique(), // Hashed token for old email rollback
  passwordVerifiedAt: timestamp("password_verified_at"),
  newEmailVerifiedAt: timestamp("new_email_verified_at"),
  status: text("status").notNull().default("pending"), // pending, confirmed, expired, cancelled
  initiatedByOAuth: boolean("initiated_by_oauth").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_email_change_user_id").on(table.userId),
  index("idx_email_change_status").on(table.status),
  index("idx_email_change_new_email").on(table.newEmail),
]);

export type EmailChangeRequest = typeof emailChangeRequests.$inferSelect;
export type InsertEmailChangeRequest = typeof emailChangeRequests.$inferInsert;

// System Settings table
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type SystemSettings = {
  id: number;
  key: string;
  value: any;
  createdAt: Date;
  updatedAt: Date;
}

// Specific system settings types
export type SystemSettingsData = {
  directorAgreementVersion?: string;
  clientAgreementVersion?: string;
  directorAgreementTemplateId?: string;  // Dropbox Sign template ID for director agreements
  clientAgreementTemplateId?: string;    // Dropbox Sign template ID for client agreements
  platformFeatures?: {
    enableMusicMatching?: boolean;
    enableAIMatching?: boolean;
    enablePortfolio?: boolean;
  };
  aiMatchingSettings?: {
    defaultThreshold?: number;
    maxResults?: number;
  };
  agreementSettings?: {
    useTemplates?: boolean;        // When true, use templates instead of file uploads
    defaultSignerRole?: string;    // Default role for the primary signer in template (e.g., "Director")
    defaultCounterpartyRole?: string; // Default role for the counterparty in template (e.g., "Company")
  };
};

// Custom URL validation using a very forgiving pattern
const urlRegex = /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)([\w.,@?^=%&:/~+#-]*[\w@?^=%&/~+#-])?$/;
const customUrlValidation = () => z.string().optional().or(z.literal('')).refine(
  (val) => !val || val === '' || urlRegex.test(val),
  { message: "Please enter a valid website URL" }
);

// Contact form inquiry types for dynamic branching
export const inquiryTypes = [
  "general",
  "support", 
  "sales",
  "talent_inquiry",
  "client_inquiry",
  "partnership",
  "media"
] as const;
export type InquiryType = typeof inquiryTypes[number];

// Contact form schema with enhanced fields and dynamic branching
export const contactFormSchema = z.object({
  // Step 1: Basic contact info
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  inquiryType: z.enum(inquiryTypes, { message: "Please select an inquiry type." }),
  
  // Step 2: Conditional fields based on inquiry type
  subject: z.string().min(5, { message: "Subject must be at least 5 characters." }).optional(),
  message: z.string().min(10, { message: "Message must be at least 10 characters." }),
  
  // Conditional fields for specific inquiry types
  company: z.string().optional(),
  budget: z.string().optional(),
  timeline: z.string().optional(),
  projectType: z.string().optional(),
  

  
  // Contact preferences
  preferredContactMethod: z.enum(["email", "phone", "video_call"]).default("email"),
  phoneNumber: z.string().optional(),
  
  // System fields
  recaptchaToken: z.string().optional(),
}).refine((data) => {
  // Require company for business inquiries
  if (['sales', 'client_inquiry', 'partnership'].includes(data.inquiryType) && !data.company) {
    return false;
  }
  // Require phone for phone contact preference
  if (data.preferredContactMethod === 'phone' && !data.phoneNumber) {
    return false;
  }
  return true;
}, {
  message: "Please fill in all required fields for your inquiry type.",
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

// Timeline suggestion types for AI-powered date interpretation
export const timelineCategories = [
  "overallStart", 
  "overallEnd", 
  "deadline", 
  "prebid", 
  "directorCalls", 
  "treatmentsAndBidsDue",
  "award", 
  "shootWindow", 
  "milestone"
] as const;

export type TimelineCategory = typeof timelineCategories[number];

export const timelineReferenceTypes = ["email", "document", "now"] as const;
export type TimelineReferenceType = typeof timelineReferenceTypes[number];

export const timelineSources = ["rule", "ai"] as const;
export type TimelineSource = typeof timelineSources[number];

export type TimelineSuggestion = {
  label: string;
  category: TimelineCategory;
  start: string;
  end?: string;
  reference: {
    type: TimelineReferenceType;
    date: string;
  };
  confidence: number;
  source: TimelineSource;
  reasoning?: string;
  rawText: string;
};

export type TimelineExtractionResult = {
  suggestions: TimelineSuggestion[];
  top: {
    start?: string;
    end?: string;
  };
  rawMentions: string[];
};

// User types and roles - expanded for multi-role platform
export const userRoles = ["director", "photographer", "editor", "creator", "client", "admin", "team_member"] as const;
export type UserRole = typeof userRoles[number];

// Enhanced questionnaire types
export enum QuestionnaireUserRole {
  CREATOR = 'creator',
  DIRECTOR = 'director', 
  EDITOR = 'editor',
  PHOTOGRAPHER = 'photographer'
}

export const ROLE_DISPLAY_NAMES = {
  [QuestionnaireUserRole.CREATOR]: 'Content Creator',
  [QuestionnaireUserRole.DIRECTOR]: 'Director',
  [QuestionnaireUserRole.EDITOR]: 'Editor',
  [QuestionnaireUserRole.PHOTOGRAPHER]: 'Photographer'
};

// User status types
export const userStatuses = ["active", "inactive", "suspended", "archived"] as const;
export type UserStatus = typeof userStatuses[number];

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").$type<UserRole>().notNull().default("client"),
  name: text("name").notNull(),
  urlSlug: text("url_slug").unique(), // Unique URL slug for portfolio pages like "Stuart_Douglas"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  profileImageUrl: text("profile_image_url"),
  verified: boolean("verified").default(false),
  verifiedAt: timestamp("verified_at"),
  status: text("status").$type<UserStatus>().notNull().default("active"),
  // OneSignal integration fields
  onesignalPlayerIds: text("onesignal_player_ids").array(),
  onesignalExternalId: text("onesignal_external_id"),
  pushOptInStatus: boolean("push_opt_in_status").default(false),
  pushOptInDate: timestamp("push_opt_in_date"),
  lastNotificationSentAt: timestamp("last_notification_sent_at"),
  
  // Enhanced OneSignal sync fields (recommended schema tweaks)
  homeCityNormalized: text("home_city_normalized"), // Cached normalized city for fast segmentation
  homeCountryCode: text("home_country_code"), // Cached ISO-2 country code
  onesignalSyncHash: text("onesignal_sync_hash"), // Hash of last synced data to prevent unnecessary updates
  onesignalLastSyncedAt: timestamp("onesignal_last_synced_at"), // When last sync occurred
  
  // Communication preferences for OneSignal segmentation
  newsletterOptIn: boolean("newsletter_opt_in").default(false),
  jobAlertsOptIn: boolean("job_alerts_opt_in").default(false),
  
  // OneSignal Journey tracking
  welcomeEventSentAt: timestamp("welcome_event_sent_at"), // Timestamp when welcome journey was triggered
  
  // Persona identity verification fields
  // NOTE: These fields are LEGACY for backward compatibility. New code should use persona_inquiries table.
  personaInquiryId: text("persona_inquiry_id"), // [LEGACY] Latest Persona inquiry ID - use persona_inquiries table for full history
  personaVerificationStatus: text("persona_verification_status"), // [LEGACY TERMINOLOGY] Actually stores inquiry status, not verification status. Use persona_inquiries.status for correct terminology.
  personaVerified: boolean("persona_verified").default(false), // [LEGACY CACHE] Mirrors latest approved status from persona_inquiries
  personaVerifiedAt: timestamp("persona_verified_at"), // [LEGACY CACHE] Mirrors latest approval timestamp
  personaReferenceId: text("persona_reference_id"), // Stable reference ID: user_${userId}
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
  role: true,
  name: true,
  profileImageUrl: true,
  verified: true,
  status: true,
  homeCityNormalized: true,
  homeCountryCode: true,
  newsletterOptIn: true,
  jobAlertsOptIn: true,
}).extend({
  // Client profile fields for registration
  company: z.string().optional(),
  jobTitle: z.string().optional(), 
  projectDescription: z.string().optional(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Persona Inquiries table - tracks all verification attempts
export const personaInquiries = pgTable("persona_inquiries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  inquiryId: text("inquiry_id").notNull().unique(), // Persona inquiry ID
  referenceId: text("reference_id").notNull(), // Stable reference ID: user_${userId}
  accountId: text("account_id"), // Persona Account ID (if available)
  status: text("status").notNull(), // Inquiry status: created, pending, needs-review, approved, declined, expired
  templateId: text("template_id").notNull(), // Template used for this inquiry
  environment: text("environment").notNull().default("production"), // sandbox or production
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"), // When inquiry was completed/finalized
  approvedAt: timestamp("approved_at"), // When inquiry was approved
  metadata: jsonb("metadata"), // Additional data from Persona
}, (table) => [
  index("idx_persona_inquiry_user_id").on(table.userId),
  index("idx_persona_inquiry_reference_id").on(table.referenceId),
  index("idx_persona_inquiry_status").on(table.status),
]);

export type PersonaInquiry = typeof personaInquiries.$inferSelect;
export type InsertPersonaInquiry = typeof personaInquiries.$inferInsert;

// Director profile table
export const directorProfiles = pgTable("director_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  bio: text("bio"),
  location: text("location"),
  website: text("website"),
  availableForWork: boolean("available_for_work").default(true),
  experienceLevel: text("experience_level"),
  portfolioUrls: jsonb("portfolio_urls").$type<string[]>(),
  reelUrl: text("reel_url"),
  reelThumbnailUrl: text("reel_thumbnail_url"),
  photoUrl: text("photo_url"),
  gender: text("gender"),
  nationality: text("nationality"),
  territories: jsonb("territories").$type<string[]>().default([]),
  availableRegions: jsonb("available_regions").$type<string[]>().default([]),
  travelWillingness: text("travel_willingness").default("local"),
  remoteCapable: boolean("remote_capable").default(false),
  travelDayRateMultiplier: real("travel_day_rate_multiplier").default(1.0),
  dayRate: integer("day_rate"),
  passports: jsonb("passports").$type<string[]>(),
  instagramUrl: text("instagram_url"),
  snapchatUrl: text("snapchat_url"),
  phoneNumber: text("phone_number"),
  immigrationStatus: text("immigration_status"),
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  agreementAcceptedByAdmin: boolean("agreement_accepted_by_admin").default(false),
  agreementVersion: text("agreement_version"), // Tracks which version of the agreement was signed
  lastAgreementReminderSent: timestamp("last_agreement_reminder_sent"),
  // Electronic signature fields
  signatureRequestId: text("signature_request_id"), // Dropbox Sign signature request ID
  signatureUrl: text("signature_url"), // URL for electronic signature flow
  signatureStatus: text("signature_status").default("not_started"), // Status of the signature process: not_started, in_progress, completed, declined
  signatureCompletedAt: timestamp("signature_completed_at"), // When the signature was completed
  // Spotify integration fields
  spotifyUsername: text("spotify_username"),
  allowPlaylistAnalysis: boolean("allow_playlist_analysis").default(false),
  spotifyConnected: boolean("spotify_connected").default(false),
  spotifyAccessToken: text("spotify_access_token"),
  spotifyRefreshToken: text("spotify_refresh_token"),
  spotifyTokenExpiry: timestamp("spotify_token_expiry"),
  // Enhanced profile fields
  pressContent: text("press_content"), // For storing press information
  extendedBio: text("extended_bio"), // For the detailed BIO section
  contactInfo: text("contact_info"), // Additional contact information
  // Citizenship and work authorization fields
  visaDetails: jsonb("visa_details").$type<{country: string, type: string, expiration: string}[]>(),
  workRestrictions: text("work_restrictions"),
  
  // Language capabilities
  languages: text("languages").array().default(["English"]),
  
  // New optimized location fields
  locationStrategy: text("location_strategy").$type<"anywhere" | "inclusive" | "exclusive" | "home_base_only">().default("anywhere"),
  preferredCountries: text("preferred_countries").array().default([]), // Only for 'inclusive' strategy
  excludedCountries: text("excluded_countries").array().default([]),   // Only for 'exclusive' strategy
  homeBaseCountry: text("home_base_country"), // Always required - for contracts & distance calc
  homeBaseCity: text("home_base_city"),       // Always required - for contracts & distance calc  
  homeBaseLat: real("home_base_lat"),         // For distance calculations
  homeBaseLng: real("home_base_lng"),         // For distance calculations
  maxTravelDistance: integer("max_travel_distance"), // Only for 'home_base_only' strategy (km)
  remoteWorkAvailable: boolean("remote_work_available").default(false), // Standardize across all profiles
  locationNotes: text("location_notes") // Free text for complex cases
});

export const insertDirectorProfileSchema = createInsertSchema(directorProfiles).pick({
  userId: true,
  bio: true,
  location: true,
  website: true,
  availableForWork: true,
  experienceLevel: true,
  portfolioUrls: true,
  reelUrl: true,
  reelThumbnailUrl: true,
  photoUrl: true,
  gender: true,
  nationality: true,
  territories: true,
  availableRegions: true,
  travelWillingness: true,
  remoteCapable: true,
  travelDayRateMultiplier: true,
  dayRate: true,
  passports: true,
  instagramUrl: true,
  snapchatUrl: true,
  phoneNumber: true,
  immigrationStatus: true,
  agreementAccepted: true,
  agreementAcceptedDate: true,
  agreementAcceptedByAdmin: true,
  agreementVersion: true,
  lastAgreementReminderSent: true,
  // Electronic signature fields
  signatureRequestId: true,
  signatureUrl: true,
  signatureCompletedAt: true,
  signatureStatus: true,
  // Spotify fields
  spotifyUsername: true,
  allowPlaylistAnalysis: true,
  spotifyConnected: true,
  spotifyAccessToken: true,
  spotifyRefreshToken: true,
  spotifyTokenExpiry: true,
  // Enhanced profile fields
  pressContent: true,
  extendedBio: true,
  contactInfo: true,
  // Citizenship and work authorization fields
  visaDetails: true,
  workRestrictions: true,
  // Language capabilities
  languages: true,
  // New optimized location fields
  locationStrategy: true,
  preferredCountries: true,
  excludedCountries: true,
  homeBaseCountry: true,
  homeBaseCity: true,
  homeBaseLat: true,
  homeBaseLng: true,
  maxTravelDistance: true,
  remoteWorkAvailable: true,
  locationNotes: true,
});

export type InsertDirectorProfile = z.infer<typeof insertDirectorProfileSchema>;
export type DirectorProfile = typeof directorProfiles.$inferSelect;

// Photographer profile table
export const photographerProfiles = pgTable("photographer_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  bio: text("bio"),
  location: text("location"),
  website: text("website"),
  availableForWork: boolean("available_for_work").default(true),
  experienceLevel: text("experience_level"), // 'emerging', 'mid-level', 'established', 'veteran'
  portfolioUrls: jsonb("portfolio_urls").$type<string[]>().default([]),
  photoUrl: text("photo_url"),
  
  // Language capabilities
  languages: text("languages").array().default(["English"]),
  
  // Photographer-specific fields
  specialty: text("specialty").array().default([]), // ['fashion', 'commercial', 'portrait', 'product', 'editorial']
  equipmentList: jsonb("equipment_list").$type<{[key: string]: any}>().default({}),
  studioAccess: boolean("studio_access").default(false),
  studioLocation: text("studio_location"),
  portfolioWebsite: text("portfolio_website"),
  publicationCredits: jsonb("publication_credits").$type<string[]>().default([]),
  shootingStyle: text("shooting_style"),
  postProductionCapable: boolean("post_production_capable").default(true),
  
  // Common professional fields
  gender: text("gender"),
  nationality: text("nationality"),
  territories: text("territories"),
  dayRate: integer("day_rate"),
  passports: jsonb("passports").$type<string[]>().default([]),
  instagramUrl: text("instagram_url"),
  snapchatUrl: text("snapchat_url"),
  phoneNumber: text("phone_number"),
  immigrationStatus: text("immigration_status"),
  

  
  // Agreement fields
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  agreementAcceptedByAdmin: boolean("agreement_accepted_by_admin").default(false),
  agreementVersion: text("agreement_version"),
  signatureRequestId: text("signature_request_id"),
  signatureUrl: text("signature_url"),
  signatureStatus: text("signature_status").default("not_started"),
  signatureCompletedAt: timestamp("signature_completed_at"),
  
  // Questionnaire completion fields
  questionnaireCompleted: boolean("questionnaire_completed").default(false),
  questionnaireCompletedAt: timestamp("questionnaire_completed_at"),
  
  // Extended info
  pressContent: text("press_content"),
  extendedBio: text("extended_bio"),
  contactInfo: text("contact_info"),
  visaDetails: jsonb("visa_details").$type<{country: string, type: string, expiration: string}[]>(),
  workRestrictions: text("work_restrictions"),
  
  // New optimized location fields
  locationStrategy: text("location_strategy").$type<"anywhere" | "inclusive" | "exclusive" | "home_base_only">().default("anywhere"),
  preferredCountries: text("preferred_countries").array().default([]), // Only for 'inclusive' strategy
  excludedCountries: text("excluded_countries").array().default([]),   // Only for 'exclusive' strategy
  homeBaseCountry: text("home_base_country"), // Always required - for contracts & distance calc
  homeBaseCity: text("home_base_city"),       // Always required - for contracts & distance calc  
  homeBaseLat: real("home_base_lat"),         // For distance calculations
  homeBaseLng: real("home_base_lng"),         // For distance calculations
  maxTravelDistance: integer("max_travel_distance"), // Only for 'home_base_only' strategy (km)
  remoteWorkAvailable: boolean("remote_work_available").default(false), // Standardize across all profiles
  locationNotes: text("location_notes"), // Free text for complex cases
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPhotographerProfileSchema = createInsertSchema(photographerProfiles).pick({
  userId: true,
  bio: true,
  location: true,
  website: true,
  availableForWork: true,
  experienceLevel: true,
  portfolioUrls: true,
  photoUrl: true,
  // Language capabilities
  languages: true,
  specialty: true,
  equipmentList: true,
  studioAccess: true,
  studioLocation: true,
  portfolioWebsite: true,
  publicationCredits: true,
  shootingStyle: true,
  postProductionCapable: true,
  gender: true,
  nationality: true,
  territories: true,
  dayRate: true,
  passports: true,
  instagramUrl: true,
  snapchatUrl: true,
  phoneNumber: true,
  immigrationStatus: true,
  agreementAccepted: true,
  agreementAcceptedDate: true,
  agreementAcceptedByAdmin: true,
  agreementVersion: true,
  signatureRequestId: true,
  signatureUrl: true,
  signatureStatus: true,
  signatureCompletedAt: true,
  pressContent: true,
  extendedBio: true,
  contactInfo: true,
  visaDetails: true,
  workRestrictions: true,
  // New optimized location fields
  locationStrategy: true,
  preferredCountries: true,
  excludedCountries: true,
  homeBaseCountry: true,
  homeBaseCity: true,
  homeBaseLat: true,
  homeBaseLng: true,
  maxTravelDistance: true,
  remoteWorkAvailable: true,
  locationNotes: true,
});

export type InsertPhotographerProfile = z.infer<typeof insertPhotographerProfileSchema>;
export type PhotographerProfile = typeof photographerProfiles.$inferSelect;

// Editor profile table
export const editorProfiles = pgTable("editor_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  bio: text("bio"),
  location: text("location"),
  website: text("website"),
  availableForWork: boolean("available_for_work").default(true),
  experienceLevel: text("experience_level"), // 'emerging', 'mid-level', 'established', 'veteran'
  portfolioUrls: jsonb("portfolio_urls").$type<string[]>().default([]),
  photoUrl: text("photo_url"),
  
  // Language capabilities
  languages: text("languages").array().default(["English"]),
  
  // Editor-specific fields
  softwareProficiency: jsonb("software_proficiency").$type<{[key: string]: string}>().default({}), // {premiere: "expert", resolve: "intermediate"}
  editingStyle: text("editing_style"),
  specialties: text("specialties").array(), // ['narrative', 'commercial', 'music_video', 'documentary']
  colorGradingCapable: boolean("color_grading_capable").default(false),
  motionGraphicsCapable: boolean("motion_graphics_capable").default(false),
  soundDesignCapable: boolean("sound_design_capable").default(false),
  hardwareSetup: text("hardware_setup"),
  remoteCapable: boolean("remote_capable").default(true),
  
  // Common professional fields
  gender: text("gender"),
  nationality: text("nationality"),
  territories: text("territories"),
  dayRate: integer("day_rate"),
  passports: jsonb("passports").$type<string[]>().default([]),
  instagramUrl: text("instagram_url"),
  phoneNumber: text("phone_number"),
  immigrationStatus: text("immigration_status"),
  
  // Agreement fields
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  signatureRequestId: text("signature_request_id"),
  signatureUrl: text("signature_url"),
  signatureStatus: text("signature_status").default("not_started"),
  signatureCompletedAt: timestamp("signature_completed_at"),
  
  // Extended info
  pressContent: text("press_content"),
  extendedBio: text("extended_bio"),
  contactInfo: text("contact_info"),
  visaDetails: jsonb("visa_details").$type<{country: string, type: string, expiration: string}[]>(),
  workRestrictions: text("work_restrictions"),
  
  // New optimized location fields
  locationStrategy: text("location_strategy").$type<"anywhere" | "inclusive" | "exclusive" | "home_base_only">().default("anywhere"),
  preferredCountries: text("preferred_countries").array().default([]), // Only for 'inclusive' strategy
  excludedCountries: text("excluded_countries").array().default([]),   // Only for 'exclusive' strategy
  homeBaseCountry: text("home_base_country"), // Always required - for contracts & distance calc
  homeBaseCity: text("home_base_city"),       // Always required - for contracts & distance calc  
  homeBaseLat: real("home_base_lat"),         // For distance calculations
  homeBaseLng: real("home_base_lng"),         // For distance calculations
  maxTravelDistance: integer("max_travel_distance"), // Only for 'home_base_only' strategy (km)
  remoteWorkAvailable: boolean("remote_work_available").default(false), // Standardize across all profiles
  locationNotes: text("location_notes"), // Free text for complex cases
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEditorProfileSchema = createInsertSchema(editorProfiles).pick({
  userId: true,
  bio: true,
  location: true,
  website: true,
  availableForWork: true,
  experienceLevel: true,
  portfolioUrls: true,
  photoUrl: true,
  // Language capabilities
  languages: true,
  softwareProficiency: true,
  editingStyle: true,
  specialties: true,
  colorGradingCapable: true,
  motionGraphicsCapable: true,
  soundDesignCapable: true,
  hardwareSetup: true,
  remoteCapable: true,
  gender: true,
  nationality: true,
  territories: true,
  dayRate: true,
  passports: true,
  instagramUrl: true,
  phoneNumber: true,
  immigrationStatus: true,
  agreementAccepted: true,
  agreementAcceptedDate: true,
  signatureRequestId: true,
  signatureUrl: true,
  signatureStatus: true,
  signatureCompletedAt: true,
  pressContent: true,
  extendedBio: true,
  contactInfo: true,
  visaDetails: true,
  workRestrictions: true,
  // New optimized location fields
  locationStrategy: true,
  preferredCountries: true,
  excludedCountries: true,
  homeBaseCountry: true,
  homeBaseCity: true,
  homeBaseLat: true,
  homeBaseLng: true,
  maxTravelDistance: true,
  remoteWorkAvailable: true,
  locationNotes: true,
});

export type InsertEditorProfile = z.infer<typeof insertEditorProfileSchema>;
export type EditorProfile = typeof editorProfiles.$inferSelect;

// Creator profile table
export const creatorProfiles = pgTable("creator_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  
  // Basic information
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  shortBio: text("short_bio"), // 150 char limit for cards
  location: text("location"),
  website: text("website"),
  availableForWork: boolean("available_for_work").default(true),
  
  // Personal details
  gender: text("gender"),
  nationality: text("nationality"),
  phoneNumber: text("phone_number"),
  immigrationStatus: text("immigration_status"),
  
  // Creator classification
  experienceLevel: text("experience_level").$type<"emerging" | "mid-level" | "established" | "veteran">().default("emerging"),
  creatorType: text("creator_type").$type<"content_creator" | "influencer" | "hybrid">().default("content_creator"),
  
  // Primary platform and niche
  primaryPlatform: text("primary_platform").$type<"tiktok" | "youtube" | "instagram" | "multi_platform">().notNull(),
  contentNiche: text("content_niche").array().notNull().default([]),
  secondaryNiches: text("secondary_niches").array().default([]),
  
  // Audience metrics (aggregated from all platforms)
  totalFollowers: integer("total_followers").default(0),
  avgEngagementRate: numeric("avg_engagement_rate", { precision: 5, scale: 2 }).default("0"),
  audienceDemographics: jsonb("audience_demographics").$type<{
    ageRanges: { "13-17": number, "18-24": number, "25-34": number, "35-44": number, "45+": number },
    genderSplit: { male: number, female: number, other: number },
    topCountries: string[],
    topCities: string[],
    interests: string[]
  }>(),
  
  // Work preferences
  turnaroundTime: text("turnaround_time").$type<"24-48h" | "3-5days" | "1week" | "2weeks">().default("3-5days"),
  responseTime: text("response_time").$type<"instant" | "same_day" | "24h" | "48h">().default("24h"),
  preferredBrands: text("preferred_brands").array().default([]),
  avoidBrands: text("avoid_brands").array().default([]), // Competitor exclusions
  
  // Language capabilities
  languages: text("languages").array().default(["English"]),
  captionLanguages: text("caption_languages").array().default(["English"]),
  
  // Pricing structure
  baseContentRate: integer("base_content_rate"), // Starting price per piece in cents
  preferredDealStructure: text("preferred_deal_structure").$type<"per_post" | "package" | "campaign" | "flexible">().default("flexible"),
  minProjectBudget: integer("min_project_budget"), // Minimum project size in cents
  
  // Professional details
  hasMediaKit: boolean("has_media_kit").default(false),
  mediaKitUrl: text("media_kit_url"),
  hasRateCard: boolean("has_rate_card").default(false),
  rateCardUrl: text("rate_card_url"),
  
  // Career progression
  commercialExperience: boolean("commercial_experience").default(false),
  traditionalMediaInterest: boolean("traditional_media_interest").default(false),
  completedBrandDeals: integer("completed_brand_deals").default(0),
  totalEarnings: integer("total_earnings").default(0), // Track platform earnings
  
  // Geographic availability
  availableRegions: jsonb("available_regions").$type<string[]>().default([]),
  travelWillingness: text("travel_willingness").$type<"local_only" | "regional" | "national" | "international">().default("local_only"),
  remoteContentCapable: boolean("remote_content_capable").default(true),
  
  // Platform features
  verifiedStatus: jsonb("verified_status").$type<Record<string, boolean>>().default({}), // {tiktok: true, instagram: false}
  specialAccess: jsonb("special_access").$type<string[]>().default([]), // ["instagram_reels_play", "youtube_shorts_fund"]
  
  // Agreement and compliance
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  agreementVersion: text("agreement_version"),
  signatureRequestId: text("signature_request_id"),
  signatureUrl: text("signature_url"),
  signatureStatus: text("signature_status").default("not_started"),
  signatureCompletedAt: timestamp("signature_completed_at"),
  
  // Profile completeness
  profileCompleteness: integer("profile_completeness").default(0), // 0-100 percentage
  lastActiveAt: timestamp("last_active_at").defaultNow(),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  
  // New optimized location fields
  locationStrategy: text("location_strategy").$type<"anywhere" | "inclusive" | "exclusive" | "home_base_only">().default("anywhere"),
  preferredCountries: text("preferred_countries").array().default([]), // Only for 'inclusive' strategy
  excludedCountries: text("excluded_countries").array().default([]),   // Only for 'exclusive' strategy
  homeBaseCountry: text("home_base_country"), // Always required - for contracts & distance calc
  homeBaseCity: text("home_base_city"),       // Always required - for contracts & distance calc  
  homeBaseLat: real("home_base_lat"),         // For distance calculations
  homeBaseLng: real("home_base_lng"),         // For distance calculations
  maxTravelDistance: integer("max_travel_distance"), // Only for 'home_base_only' strategy (km)
  remoteWorkAvailable: boolean("remote_work_available").default(false), // Standardize across all profiles
  locationNotes: text("location_notes"), // Free text for complex cases
  
  // Portfolio display preferences
  platformOrder: jsonb("platform_order").$type<string[]>(), // Custom order for displaying platforms in public portfolio
});

export const insertCreatorProfileSchema = createInsertSchema(creatorProfiles).pick({
  userId: true,
  displayName: true,
  bio: true,
  shortBio: true,
  location: true,
  website: true,
  availableForWork: true,
  gender: true,
  nationality: true,
  phoneNumber: true,
  immigrationStatus: true,
  experienceLevel: true,
  creatorType: true,
  primaryPlatform: true,
  contentNiche: true,
  secondaryNiches: true,
  totalFollowers: true,
  avgEngagementRate: true,
  audienceDemographics: true,
  turnaroundTime: true,
  responseTime: true,
  preferredBrands: true,
  avoidBrands: true,
  languages: true,
  captionLanguages: true,
  baseContentRate: true,
  preferredDealStructure: true,
  minProjectBudget: true,
  hasMediaKit: true,
  mediaKitUrl: true,
  hasRateCard: true,
  rateCardUrl: true,
  commercialExperience: true,
  traditionalMediaInterest: true,
  completedBrandDeals: true,
  availableRegions: true,
  travelWillingness: true,
  remoteContentCapable: true,
  verifiedStatus: true,
  specialAccess: true,
  // New optimized location fields
  locationStrategy: true,
  preferredCountries: true,
  excludedCountries: true,
  homeBaseCountry: true,
  homeBaseCity: true,
  homeBaseLat: true,
  homeBaseLng: true,
  maxTravelDistance: true,
  remoteWorkAvailable: true,
  locationNotes: true,
  platformOrder: true,
}).extend({
  // Validations
  shortBio: z.string().max(150).optional(),
  website: z.string().url().optional().or(z.literal("")),
  mediaKitUrl: z.string().url().optional().or(z.literal("")),
  rateCardUrl: z.string().url().optional().or(z.literal("")),
});

export type InsertCreatorProfile = z.infer<typeof insertCreatorProfileSchema>;
export type CreatorProfile = typeof creatorProfiles.$inferSelect;

// OneSignal Availability Check Tables

// Define enums for availability check system
export const availabilityStatusEnum = ["pending", "available", "unavailable", "expired"] as const;
export type AvailabilityStatus = typeof availabilityStatusEnum[number];

export const interestLevelEnum = ["no_response", "interested", "not_interested"] as const;
export type InterestLevel = typeof interestLevelEnum[number];

export const notificationSequenceStatusEnum = ["pending", "active", "completed", "failed", "expired", "cancelled"] as const;
export type NotificationSequenceStatus = typeof notificationSequenceStatusEnum[number];

export const declineReasonEnum = ["location", "rate", "timing", "legal", "availability", "project_fit", "other"] as const;
export type DeclineReason = typeof declineReasonEnum[number];

export const notificationTypeEnum = ["email", "push", "sms"] as const;
export type NotificationType = typeof notificationTypeEnum[number];

export const notificationLogStatusEnum = ["pending", "sent", "delivered", "opened", "clicked", "failed", "bounced"] as const;
export type NotificationLogStatus = typeof notificationLogStatusEnum[number];

// OneSignal automation sequences table
export const availabilityCheckSequences = pgTable("availability_check_sequences", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  initialDelayHours: integer("initial_delay_hours").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email templates for availability checks
export const availabilityEmailTemplates = pgTable("availability_email_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content"),
  templateType: text("template_type").$type<"initial" | "reminder" | "final">().notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Sequence steps for automated follow-ups
export const availabilityCheckSequenceSteps = pgTable("availability_check_sequence_steps", {
  id: serial("id").primaryKey(),
  sequenceId: integer("sequence_id").notNull().references(() => availabilityCheckSequences.id),
  stepOrder: integer("step_order").notNull(),
  delayHours: integer("delay_hours").notNull(),
  notificationType: text("notification_type").notNull(),
  subject: text("subject"),
  emailTemplateId: integer("email_template_id").references(() => availabilityEmailTemplates.id),
  pushTemplate: text("push_template"),
  conditionType: text("condition_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

// OneSignal notification logs
export const availabilityNotificationLogs = pgTable("availability_notification_logs", {
  id: serial("id").primaryKey(),
  availabilityCheckId: integer("availability_check_id").notNull().references(() => availabilityChecks.id),
  sequenceStepId: integer("sequence_step_id").references(() => availabilityCheckSequenceSteps.id),
  onesignalId: text("onesignal_id"),
  notificationType: text("notification_type").$type<NotificationType>().notNull(),
  status: text("status").$type<NotificationLogStatus>().notNull().default("pending"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  // Indexes for querying notification logs efficiently
  index("idx_notification_logs_availability_check").on(table.availabilityCheckId),
  index("idx_notification_logs_onesignal_id").on(table.onesignalId),
  index("idx_notification_logs_status").on(table.status),
  index("idx_notification_logs_created_at").on(table.createdAt),
]);

// Additional availability check supporting tables (PRD implementation)

// Availability check configuration per project
export const availabilityCheckConfig = pgTable("availability_check_config", {
  id: serial("id").primaryKey(),
  projectType: varchar("project_type"),
  locationPreferenceWeight: integer("location_preference_weight"),
  legalRequirementWeight: integer("legal_requirement_weight"),
  rateNegotiationEnabled: boolean("rate_negotiation_enabled"),
  maxRateVariancePercent: integer("max_rate_variance_percent"),
  autoDeclineOnLegalFail: boolean("auto_decline_on_legal_fail"),
  requireLocationConfirmation: boolean("require_location_confirmation"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Availability check analytics per project
export const availabilityCheckAnalytics = pgTable("availability_check_analytics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  totalInvited: integer("total_invited"),
  totalResponded: integer("total_responded"),
  interestedCount: integer("interested_count"),
  notInterestedCount: integer("not_interested_count"),
  noResponseCount: integer("no_response_count"),
  legalEligibleCount: integer("legal_eligible_count"),
  legalIneligibleCount: integer("legal_ineligible_count"),
  locationAcceptedCount: integer("location_accepted_count"),
  locationDeclinedCount: integer("location_declined_count"),
  rateAcceptedCount: integer("rate_accepted_count"),
  rateNegotiatedCount: integer("rate_negotiated_count"),
  avgResponseTimeHours: numeric("avg_response_time_hours"),
  avgNegotiatedRateVariance: numeric("avg_negotiated_rate_variance"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Email tracking for availability checks (SendGrid/email provider integration)
export const availabilityCheckEmails = pgTable("availability_check_emails", {
  id: serial("id").primaryKey(),
  availabilityCheckId: integer("availability_check_id").references(() => availabilityChecks.id).notNull(),
  emailProvider: text("email_provider").default("sendgrid"),
  emailId: text("email_id"),
  templateId: integer("template_id").references(() => availabilityEmailTemplates.id),
  emailStatus: text("email_status").default("queued"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  bouncedAt: timestamp("bounced_at"),
  bounceReason: text("bounce_reason"),
  responseStartedAt: timestamp("response_started_at"),
  responseSubmittedAt: timestamp("response_submitted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAvailabilityCheckSequenceSchema = createInsertSchema(availabilityCheckSequences).pick({
  name: true,
  description: true,
  isActive: true,
  initialDelayHours: true,
});

export const insertAvailabilityEmailTemplateSchema = createInsertSchema(availabilityEmailTemplates).pick({
  name: true,
  subject: true,
  htmlContent: true,
  textContent: true,
  templateType: true,
  isActive: true,
});

export const insertAvailabilityCheckSequenceStepSchema = createInsertSchema(availabilityCheckSequenceSteps).pick({
  sequenceId: true,
  stepOrder: true,
  delayHours: true,
  notificationType: true,
  subject: true,
  emailTemplateId: true,
  pushTemplate: true,
  conditionType: true,
});

export const insertAvailabilityNotificationLogSchema = createInsertSchema(availabilityNotificationLogs).pick({
  availabilityCheckId: true,
  sequenceStepId: true,
  onesignalId: true,
  notificationType: true,
  status: true,
  sentAt: true,
  deliveredAt: true,
  openedAt: true,
  clickedAt: true,
  errorMessage: true,
  metadata: true,
});

// New PRD supporting table schemas
export const insertAvailabilityCheckConfigSchema = createInsertSchema(availabilityCheckConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAvailabilityCheckAnalyticsSchema = createInsertSchema(availabilityCheckAnalytics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAvailabilityCheckEmailsSchema = createInsertSchema(availabilityCheckEmails).omit({
  id: true,
  createdAt: true,
});

export type InsertAvailabilityCheckSequence = z.infer<typeof insertAvailabilityCheckSequenceSchema>;
export type AvailabilityCheckSequence = typeof availabilityCheckSequences.$inferSelect;

export type InsertAvailabilityCheckSequenceStep = z.infer<typeof insertAvailabilityCheckSequenceStepSchema>;
export type AvailabilityCheckSequenceStep = typeof availabilityCheckSequenceSteps.$inferSelect;

export type InsertAvailabilityNotificationLog = z.infer<typeof insertAvailabilityNotificationLogSchema>;
export type AvailabilityNotificationLog = typeof availabilityNotificationLogs.$inferSelect;

export type InsertAvailabilityEmailTemplate = z.infer<typeof insertAvailabilityEmailTemplateSchema>;
export type AvailabilityEmailTemplate = typeof availabilityEmailTemplates.$inferSelect;

// New PRD supporting table types
export type InsertAvailabilityCheckConfig = z.infer<typeof insertAvailabilityCheckConfigSchema>;
export type AvailabilityCheckConfig = typeof availabilityCheckConfig.$inferSelect;

export type InsertAvailabilityCheckAnalytics = z.infer<typeof insertAvailabilityCheckAnalyticsSchema>;
export type AvailabilityCheckAnalytics = typeof availabilityCheckAnalytics.$inferSelect;

export type InsertAvailabilityCheckEmails = z.infer<typeof insertAvailabilityCheckEmailsSchema>;
export type AvailabilityCheckEmails = typeof availabilityCheckEmails.$inferSelect;

// Creator social media accounts
export const creatorSocialAccounts = pgTable("creator_social_accounts", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Platform identification
  platform: text("platform").$type<"tiktok" | "youtube" | "instagram" | "twitter" | "linkedin" | "facebook">().notNull(),
  username: text("username").notNull(),
  profileUrl: text("profile_url").notNull(),
  profileImageUrl: text("profile_image_url"),
  
  // Authentication (encrypted)
  platformUserId: text("platform_user_id"),
  accessToken: text("access_token"), // Encrypted
  refreshToken: text("refresh_token"), // Encrypted
  tokenExpiry: timestamp("token_expiry"),
  scopesGranted: text("scopes_granted").array().default([]),
  
  // Account metrics
  followers: integer("followers").default(0),
  following: integer("following").default(0),
  totalPosts: integer("total_posts").default(0),
  avgViews: integer("avg_views").default(0),
  avgLikes: integer("avg_likes").default(0),
  avgComments: integer("avg_comments").default(0),
  avgShares: integer("avg_shares").default(0),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Platform-specific metrics
  platformMetrics: jsonb("platform_metrics").$type<Record<string, any>>().default({}),
  
  // Audience insights
  audienceGender: jsonb("audience_gender").$type<{ male: number, female: number, other: number }>(),
  audienceAge: jsonb("audience_age").$type<Record<string, number>>(),
  audienceLocation: jsonb("audience_location").$type<{ countries: Record<string, number>, cities: Record<string, number> }>(),
  audienceInterests: text("audience_interests").array().default([]),
  
  // Sync configuration
  syncEnabled: boolean("sync_enabled").default(true),
  syncFrequency: text("sync_frequency").$type<"hourly" | "daily" | "weekly" | "manual">().default("daily"),
  lastSyncedAt: timestamp("last_synced_at"),
  lastSyncError: text("last_sync_error"),
  syncAttempts: integer("sync_attempts").default(0),
  
  // Verification and status
  isVerified: boolean("is_verified").default(false),
  verificationDate: timestamp("verification_date"),
  accountStatus: text("account_status").$type<"active" | "inactive" | "suspended" | "deleted">().default("active"),
  
  // Metadata
  addedAt: timestamp("added_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Ensure unique platform accounts per creator - composite unique constraint
  uniqueIndex("idx_creator_platform_unique").on(table.creatorId, table.platform)
]);

export const insertCreatorSocialAccountSchema = createInsertSchema(creatorSocialAccounts).pick({
  creatorId: true,
  platform: true,
  username: true,
  profileUrl: true,
  profileImageUrl: true,
  platformUserId: true,
  followers: true,
  following: true,
  totalPosts: true,
  avgViews: true,
  avgLikes: true,
  avgComments: true,
  avgShares: true,
  engagementRate: true,
  platformMetrics: true,
  audienceGender: true,
  audienceAge: true,
  audienceLocation: true,
  audienceInterests: true,
  syncEnabled: true,
  syncFrequency: true,
  isVerified: true,
  accountStatus: true,
}).extend({
  profileUrl: z.string().url(),
  profileImageUrl: z.string().url().optional(),
});

export type InsertCreatorSocialAccount = z.infer<typeof insertCreatorSocialAccountSchema>;
export type CreatorSocialAccount = typeof creatorSocialAccounts.$inferSelect;

// TikTok OAuth tokens table for creator integration
export const tikTokOAuthTokens = pgTable("tiktok_oauth_tokens", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // TikTok OAuth data
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenType: text("token_type").default("bearer"),
  expiresIn: integer("expires_in"), // seconds
  expiresAt: timestamp("expires_at"),
  scope: text("scope").array().default([]),
  
  // TikTok user info
  tikTokUserId: text("tiktok_user_id").notNull(),
  tikTokUsername: text("tiktok_username"),
  tikTokDisplayName: text("tiktok_display_name"),
  tikTokAvatarUrl: text("tiktok_avatar_url"),
  
  // Connection status
  connectionStatus: text("connection_status").$type<"active" | "expired" | "revoked" | "error">().default("active"),
  lastRefreshedAt: timestamp("last_refreshed_at"),
  refreshAttempts: integer("refresh_attempts").default(0),
  lastErrorMessage: text("last_error_message"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Ensure unique TikTok connection per creator
  index("idx_creator_tiktok_unique").on(table.creatorId),
  // Index for TikTok user ID lookups
  index("idx_tiktok_user_id").on(table.tikTokUserId),
]);

export const insertTikTokOAuthTokenSchema = createInsertSchema(tikTokOAuthTokens).pick({
  creatorId: true,
  accessToken: true,
  refreshToken: true,
  tokenType: true,
  expiresIn: true,
  expiresAt: true,
  scope: true,
  tikTokUserId: true,
  tikTokUsername: true,
  tikTokDisplayName: true,
  tikTokAvatarUrl: true,
  connectionStatus: true,
  lastRefreshedAt: true,
  refreshAttempts: true,
  lastErrorMessage: true,
});

export type InsertTikTokOAuthToken = z.infer<typeof insertTikTokOAuthTokenSchema>;
export type TikTokOAuthToken = typeof tikTokOAuthTokens.$inferSelect;

// TikTok OAuth state mapping for CSRF protection
export const tikTokOAuthStates = pgTable("tiktok_oauth_states", {
  id: serial("id").primaryKey(),
  state: text("state").notNull().unique(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_tiktok_oauth_state").on(table.state),
  index("idx_tiktok_oauth_state_expires").on(table.expiresAt),
]);

export const insertTikTokOAuthStateSchema = createInsertSchema(tikTokOAuthStates).pick({
  state: true,
  creatorId: true,
  userId: true,
  expiresAt: true,
});

export type InsertTikTokOAuthState = z.infer<typeof insertTikTokOAuthStateSchema>;
export type TikTokOAuthState = typeof tikTokOAuthStates.$inferSelect;

// YouTube OAuth tokens table for creator integration
export const youTubeOAuthTokens = pgTable("youtube_oauth_tokens", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // YouTube OAuth data
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  tokenType: text("token_type").default("Bearer"),
  expiresIn: integer("expires_in"), // seconds
  expiresAt: timestamp("expires_at"),
  scope: text("scope").array().default([]),
  
  // YouTube channel info
  youtubeChannelId: text("youtube_channel_id").notNull(),
  youtubeChannelTitle: text("youtube_channel_title"),
  youtubeChannelCustomUrl: text("youtube_channel_custom_url"),
  youtubeChannelThumbnail: text("youtube_channel_thumbnail"),
  
  // Connection status
  connectionStatus: text("connection_status").$type<"active" | "expired" | "revoked" | "error">().default("active"),
  lastRefreshedAt: timestamp("last_refreshed_at"),
  refreshAttempts: integer("refresh_attempts").default(0),
  lastErrorMessage: text("last_error_message"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Ensure unique YouTube connection per creator
  index("idx_creator_youtube_unique").on(table.creatorId),
  // Index for YouTube channel ID lookups
  index("idx_youtube_channel_id").on(table.youtubeChannelId),
]);

export const insertYouTubeOAuthTokenSchema = createInsertSchema(youTubeOAuthTokens).pick({
  creatorId: true,
  accessToken: true,
  refreshToken: true,
  tokenType: true,
  expiresIn: true,
  expiresAt: true,
  scope: true,
  youtubeChannelId: true,
  youtubeChannelTitle: true,
  youtubeChannelCustomUrl: true,
  youtubeChannelThumbnail: true,
  connectionStatus: true,
  lastRefreshedAt: true,
  refreshAttempts: true,
  lastErrorMessage: true,
});

export type InsertYouTubeOAuthToken = z.infer<typeof insertYouTubeOAuthTokenSchema>;
export type YouTubeOAuthToken = typeof youTubeOAuthTokens.$inferSelect;

// YouTube OAuth state mapping for CSRF protection
export const youTubeOAuthStates = pgTable("youtube_oauth_states", {
  id: serial("id").primaryKey(),
  state: text("state").notNull().unique(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_youtube_oauth_state").on(table.state),
  index("idx_youtube_oauth_state_expires").on(table.expiresAt),
]);

export const insertYouTubeOAuthStateSchema = createInsertSchema(youTubeOAuthStates).pick({
  state: true,
  creatorId: true,
  userId: true,
  expiresAt: true,
});

export type InsertYouTubeOAuthState = z.infer<typeof insertYouTubeOAuthStateSchema>;
export type YouTubeOAuthState = typeof youTubeOAuthStates.$inferSelect;

// Creator content packages
export const creatorContentPackages = pgTable("creator_content_packages", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Package identification
  packageName: text("package_name").notNull(),
  packageType: text("package_type").$type<"standard" | "premium" | "custom" | "bulk">().notNull(),
  description: text("description"),
  shortDescription: text("short_description"), // For cards
  
  // Content specifications
  contentTypes: text("content_types").array().notNull(), // ["post", "story", "reel", "video"]
  platforms: text("platforms").array().notNull(), // ["instagram", "tiktok", "youtube"]
  deliverableCount: integer("deliverable_count").notNull(),
  revisionRounds: integer("revision_rounds").default(2),
  
  // Pricing structure
  basePrice: integer("base_price").notNull(), // In cents
  currency: text("currency").default("USD"),
  pricePerDeliverable: integer("price_per_deliverable"), // If applicable
  
  // Timeline
  turnaroundDays: integer("turnaround_days").notNull(),
  rushAvailable: boolean("rush_available").default(false),
  rushUpcharge: integer("rush_upcharge").default(0), // Percentage or fixed amount
  
  // Content specifications
  contentSpecs: jsonb("content_specs").$type<{
    videoLength?: { min: number, max: number }, // seconds
    imageSpecs?: { width: number, height: number, formats: string[] },
    captionLength?: { min: number, max: number }, // characters
    hashtagsIncluded?: boolean,
    brandMentionRequired?: boolean,
    callToActionIncluded?: boolean,
    contentThemes?: string[],
    stylRequirements?: string[]
  }>(),
  
  // Usage rights and licensing
  usageRights: jsonb("usage_rights").$type<{
    duration: string, // "30_days", "90_days", "1_year", "perpetual"
    platforms: string[], // Where brand can repost
    modifications: boolean, // Can brand edit content
    commercial: boolean, // Commercial usage allowed
    exclusivity: boolean, // Exclusive to this brand
    geography: string[], // Geographic restrictions
    additionalTerms?: string[]
  }>(),
  
  // Add-ons and extras
  availableAddons: jsonb("available_addons").$type<Array<{
    name: string,
    description: string,
    price: number, // In cents
    type: "content" | "service" | "rights"
  }>>().default([]),
  
  // Performance and requirements
  minimumFollowers: integer("minimum_followers").default(0),
  targetAudience: text("target_audience").array().default([]),
  contentCategories: text("content_categories").array().default([]),
  brandRestrictions: text("brand_restrictions").array().default([]),
  
  // Package status and visibility
  isActive: boolean("is_active").default(true),
  isPublic: boolean("is_public").default(true),
  isFeatured: boolean("is_featured").default(false),
  displayOrder: integer("display_order").default(0),
  
  // Performance tracking
  viewCount: integer("view_count").default(0),
  inquiryCount: integer("inquiry_count").default(0),
  bookingCount: integer("booking_count").default(0),
  completionRate: numeric("completion_rate", { precision: 5, scale: 2 }).default("0"),
  averageRating: numeric("average_rating", { precision: 3, scale: 2 }).default("0"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_packages_active").on(table.creatorId, table.isActive),
  index("idx_packages_featured").on(table.isFeatured, table.displayOrder),
]);

export const insertCreatorContentPackageSchema = createInsertSchema(creatorContentPackages).pick({
  creatorId: true,
  packageName: true,
  packageType: true,
  description: true,
  shortDescription: true,
  contentTypes: true,
  platforms: true,
  deliverableCount: true,
  revisionRounds: true,
  basePrice: true,
  currency: true,
  pricePerDeliverable: true,
  turnaroundDays: true,
  rushAvailable: true,
  rushUpcharge: true,
  contentSpecs: true,
  usageRights: true,
  availableAddons: true,
  minimumFollowers: true,
  targetAudience: true,
  contentCategories: true,
  brandRestrictions: true,
  isActive: true,
  isPublic: true,
  isFeatured: true,
  displayOrder: true,
}).extend({
  shortDescription: z.string().max(200).optional(),
  basePrice: z.number().min(1),
  turnaroundDays: z.number().min(1),
});

export type InsertCreatorContentPackage = z.infer<typeof insertCreatorContentPackageSchema>;
export type CreatorContentPackage = typeof creatorContentPackages.$inferSelect;

// Creator portfolio items
export const creatorPortfolioItems = pgTable("creator_portfolio_items", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Content identification
  title: text("title").notNull(),
  description: text("description"),
  contentType: text("content_type").$type<"post" | "story" | "reel" | "video" | "carousel" | "live">().notNull(),
  platform: text("platform").$type<"tiktok" | "youtube" | "instagram" | "twitter" | "linkedin" | "facebook">().notNull(),
  
  // Content URLs and media
  contentUrl: text("content_url"), // Original platform URL
  thumbnailUrl: text("thumbnail_url"),
  mediaUrls: text("media_urls").array().default([]), // Downloaded/cached media
  embedCode: text("embed_code"), // For embedding on external sites
  
  // Performance metrics
  views: integer("views").default(0),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  saves: integer("saves").default(0),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Content details
  publishedAt: timestamp("published_at"),
  contentTags: text("content_tags").array().default([]),
  contentCategory: text("content_category"),
  brandMention: text("brand_mention"), // If sponsored content
  isSponsored: boolean("is_sponsored").default(false),
  
  // Technical specifications
  duration: integer("duration"), // For video content in seconds
  dimensions: jsonb("dimensions").$type<{ width: number, height: number }>(),
  fileSize: integer("file_size"), // In bytes
  format: text("format"), // mp4, jpg, png, etc.
  
  // Portfolio management
  isFeature: boolean("is_featured").default(false),
  displayOrder: integer("display_order").default(0),
  isPublic: boolean("is_public").default(true),
  portfolioCategory: text("portfolio_category"), // Custom creator categories
  
  // Campaign and brand information
  campaignName: text("campaign_name"),
  brandName: text("brand_name"),
  campaignObjective: text("campaign_objective"),
  targetAudience: text("target_audience").array().default([]),
  
  // Performance tracking over time
  metricsHistory: jsonb("metrics_history").$type<Array<{
    date: string,
    views: number,
    likes: number,
    comments: number,
    shares: number,
    saves?: number
  }>>().default([]),
  
  // Sync and validation
  lastSyncedAt: timestamp("last_synced_at"),
  isValid: boolean("is_valid").default(true), // Content still exists on platform
  validationError: text("validation_error"),
  
  // Source tracking for integration-based content
  contentSource: text("content_source").$type<"manual" | "integration">().default("manual"), // How content was added
  platformContentId: text("platform_content_id"), // Unique platform ID for lookup (e.g., TikTok video ID, YouTube video ID)
  
  // Metadata
  addedAt: timestamp("added_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_portfolio_featured").on(table.creatorId, table.isFeature),
  index("idx_portfolio_performance").on(table.creatorId, table.engagementRate),
  index("idx_portfolio_category").on(table.creatorId, table.portfolioCategory),
  index("idx_portfolio_source").on(table.creatorId, table.contentSource),
]);

export const insertCreatorPortfolioItemSchema = createInsertSchema(creatorPortfolioItems).pick({
  creatorId: true,
  title: true,
  description: true,
  contentType: true,
  platform: true,
  contentUrl: true,
  thumbnailUrl: true,
  mediaUrls: true,
  embedCode: true,
  views: true,
  likes: true,
  comments: true,
  shares: true,
  saves: true,
  engagementRate: true,
  publishedAt: true,
  contentTags: true,
  contentCategory: true,
  brandMention: true,
  isSponsored: true,
  duration: true,
  dimensions: true,
  fileSize: true,
  format: true,
  isFeature: true,
  displayOrder: true,
  isPublic: true,
  portfolioCategory: true,
  campaignName: true,
  brandName: true,
  campaignObjective: true,
  targetAudience: true,
}).extend({
  contentUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
  mediaUrls: z.array(z.string().url()).optional(),
});

export type InsertCreatorPortfolioItem = z.infer<typeof insertCreatorPortfolioItemSchema>;
export type CreatorPortfolioItem = typeof creatorPortfolioItems.$inferSelect;

// Portfolio filter facets for public portfolio page
export type PortfolioFilterFacets = {
  categories: Array<{ value: string; count: number }>;
  platforms: Array<{ value: string; count: number }>;
  niches: Array<{ value: string; count: number }>;
};

// Creator Portfolio Item Tags (many-to-many relationship)
export const creatorPortfolioItemTags = pgTable("creator_portfolio_item_tags", {
  id: serial("id").primaryKey(),
  portfolioItemId: integer("portfolio_item_id").notNull().references(() => creatorPortfolioItems.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_portfolio_item_tags_item").on(table.portfolioItemId),
  index("idx_portfolio_item_tags_tag").on(table.tagId),
  // Unique constraint to prevent duplicate tag assignments
  uniqueIndex("idx_portfolio_item_tags_unique").on(table.portfolioItemId, table.tagId),
]);

export const insertCreatorPortfolioItemTagSchema = createInsertSchema(creatorPortfolioItemTags).pick({
  portfolioItemId: true,
  tagId: true,
});

export type InsertCreatorPortfolioItemTag = z.infer<typeof insertCreatorPortfolioItemTagSchema>;
export type CreatorPortfolioItemTag = typeof creatorPortfolioItemTags.$inferSelect;

// Platform synced content - cache for integration content before curation
export const platformSyncedContent = pgTable("platform_synced_content", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Platform identification
  platform: text("platform").$type<"tiktok" | "youtube" | "vimeo" | "instagram" | "snapchat">().notNull(),
  platformContentId: text("platform_content_id").notNull(), // Unique ID from platform (e.g., TikTok video ID, YouTube video ID)
  
  // Content metadata
  title: text("title").notNull(),
  description: text("description"),
  contentType: text("content_type").$type<"post" | "story" | "reel" | "video" | "carousel" | "live" | "short">().notNull(),
  
  // URLs and media
  contentUrl: text("content_url").notNull(), // Original platform URL
  embedUrl: text("embed_url"), // Embeddable URL if different
  thumbnailUrl: text("thumbnail_url"),
  coverImageUrl: text("cover_image_url"),
  
  // Performance metrics (from platform API)
  views: integer("views").default(0),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  saves: integer("saves").default(0),
  
  // Content details
  duration: integer("duration"), // Video duration in seconds
  publishedAt: timestamp("published_at"),
  
  // Platform-specific data (store everything in JSONB)
  platformData: jsonb("platform_data").$type<Record<string, any>>().default({}),
  
  // Curation status
  isCurated: boolean("is_curated").default(false), // Selected for portfolio
  curatedAt: timestamp("curated_at"),
  portfolioItemId: integer("portfolio_item_id").references(() => creatorPortfolioItems.id, { onDelete: "set null" }), // Link to portfolio if curated
  
  // Sync tracking
  lastSyncedAt: timestamp("last_synced_at").defaultNow().notNull(),
  syncError: text("sync_error"),
  isValid: boolean("is_valid").default(true), // Content still exists on platform
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_platform_content_creator").on(table.creatorId, table.platform),
  index("idx_platform_content_curated").on(table.creatorId, table.isCurated),
  index("idx_platform_content_id").on(table.platform, table.platformContentId),
]);

export const insertPlatformSyncedContentSchema = createInsertSchema(platformSyncedContent).pick({
  creatorId: true,
  platform: true,
  platformContentId: true,
  title: true,
  description: true,
  contentType: true,
  contentUrl: true,
  embedUrl: true,
  thumbnailUrl: true,
  coverImageUrl: true,
  views: true,
  likes: true,
  comments: true,
  shares: true,
  saves: true,
  duration: true,
  publishedAt: true,
  platformData: true,
  isCurated: true,
}).extend({
  contentUrl: z.string().url(),
  embedUrl: z.string().url().optional(),
  thumbnailUrl: z.string().url().optional(),
  coverImageUrl: z.string().url().optional(),
});

export type InsertPlatformSyncedContent = z.infer<typeof insertPlatformSyncedContentSchema>;
export type PlatformSyncedContent = typeof platformSyncedContent.$inferSelect;

// Creator analytics history
export const creatorAnalyticsHistory = pgTable("creator_analytics_history", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Time period
  recordDate: timestamp("record_date").notNull(),
  periodType: text("period_type").$type<"daily" | "weekly" | "monthly">().notNull(),
  
  // Aggregated metrics across all platforms
  totalFollowers: integer("total_followers").default(0),
  followerGrowth: integer("follower_growth").default(0),
  totalViews: integer("total_views").default(0),
  totalEngagements: integer("total_engagements").default(0),
  avgEngagementRate: numeric("avg_engagement_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Platform-specific breakdowns
  platformMetrics: jsonb("platform_metrics").$type<Record<string, {
    followers: number,
    followerGrowth: number,
    views: number,
    engagements: number,
    engagementRate: number,
    posts: number
  }>>().default({}),
  
  // Content performance
  postsPublished: integer("posts_published").default(0),
  topPerformingPost: jsonb("top_performing_post").$type<{
    id: number,
    platform: string,
    views: number,
    engagements: number,
    url?: string
  }>(),
  
  // Audience insights snapshot
  audienceSnapshot: jsonb("audience_snapshot").$type<{
    demographics: {
      ageRanges: Record<string, number>,
      genderSplit: Record<string, number>,
      topCountries: string[],
      topCities: string[]
    },
    interests: string[],
    activeHours: number[]
  }>(),
  
  // Business metrics
  campaignsActive: integer("campaigns_active").default(0),
  revenueGenerated: integer("revenue_generated").default(0), // In cents
  avgCPM: numeric("avg_cpm", { precision: 8, scale: 2 }),
  avgCPC: numeric("avg_cpc", { precision: 8, scale: 2 }),
  
  // Growth metrics
  growthMetrics: jsonb("growth_metrics").$type<{
    followerGrowthRate: number,
    engagementGrowthRate: number,
    viewGrowthRate: number,
    reachGrowthRate: number
  }>(),
  
  // Metadata
  dataSource: text("data_source").default("platform_api"), // How data was collected
  dataQuality: text("data_quality").$type<"high" | "medium" | "low">().default("high"),
  processingNotes: text("processing_notes"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_analytics_date").on(table.creatorId, table.recordDate),
  index("idx_analytics_period").on(table.periodType, table.recordDate),
]);

export const insertCreatorAnalyticsHistorySchema = createInsertSchema(creatorAnalyticsHistory).pick({
  creatorId: true,
  recordDate: true,
  periodType: true,
  totalFollowers: true,
  followerGrowth: true,
  totalViews: true,
  totalEngagements: true,
  avgEngagementRate: true,
  platformMetrics: true,
  postsPublished: true,
  topPerformingPost: true,
  audienceSnapshot: true,
  campaignsActive: true,
  revenueGenerated: true,
  avgCPM: true,
  avgCPC: true,
  growthMetrics: true,
  dataSource: true,
  dataQuality: true,
  processingNotes: true,
});

export type InsertCreatorAnalyticsHistory = z.infer<typeof insertCreatorAnalyticsHistorySchema>;
export type CreatorAnalyticsHistory = typeof creatorAnalyticsHistory.$inferSelect;

// Creator project matches - junction table for AI matching
export const creatorProjectMatches = pgTable("creator_project_matches", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  
  // Matching metadata
  matchScore: numeric("match_score").notNull(), // 0.00 to 100.00
  matchReason: text("match_reason"),
  aiAnalysis: jsonb("ai_analysis").$type<{
    audienceAlignment: number,
    contentStyleMatch: number,
    brandSafety: number,
    performancePrediction: number,
    budgetCompatibility: number,
    availabilityMatch: number,
    strengths: string[],
    concerns: string[],
    recommendations: string[]
  }>(),
  
  // Match status and progression
  matchStatus: text("match_status").$type<"pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted">().default("pending"),
  creatorResponse: text("creator_response").$type<"interested" | "not_interested" | "need_more_info">(),
  clientResponse: text("client_response").$type<"interested" | "not_interested" | "shortlisted" | "selected">(),
  
  // Communication tracking
  initialContactSent: boolean("initial_contact_sent").default(false),
  creatorViewed: boolean("creator_viewed").default(false),
  creatorResponseDate: timestamp("creator_response_date"),
  clientViewedCreator: boolean("client_viewed_creator").default(false),
  
  // Proposal and negotiation
  proposalSent: boolean("proposal_sent").default(false),
  proposalAccepted: boolean("proposal_accepted").default(false),
  negotiationNotes: text("negotiation_notes"),
  agreedRate: integer("agreed_rate"), // In cents if selected
  
  // Performance prediction
  predictedEngagement: numeric("predicted_engagement"),
  predictedReach: integer("predicted_reach"),
  riskFactors: text("risk_factors").array().default([]),
  
  // Additional database fields to match reality
  tier: text("tier"),
  adminNotes: text("admin_notes"),
  status: text("status"),
  approvalDate: timestamp("approval_date"),
  version: integer("version"),
  confidence: numeric("confidence"),
  audienceAlignment: numeric("audience_alignment"),
  contentStyleMatch: numeric("content_style_match"),
  brandSafety: numeric("brand_safety"),
  performancePrediction: numeric("performance_prediction"),
  budgetCompatibility: numeric("budget_compatibility"),
  availabilityMatch: numeric("availability_match"),
  strengths: text("strengths"),
  concerns: text("concerns"),
  recommendations: text("recommendations"),
  
  // Metadata
  matchedAt: timestamp("matched_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  // Ensure unique creator-project pairs
  index("idx_creator_project_unique").on(table.creatorId, table.projectId),
  index("idx_project_matches_score").on(table.projectId, table.matchScore),
  index("idx_creator_matches_status").on(table.creatorId, table.matchStatus),
]);

export const insertCreatorProjectMatchSchema = createInsertSchema(creatorProjectMatches).pick({
  creatorId: true,
  projectId: true,
  matchScore: true,
  matchReason: true,
  aiAnalysis: true,
  matchStatus: true,
  creatorResponse: true,
  clientResponse: true,
  proposalSent: true,
  proposalAccepted: true,
  negotiationNotes: true,
  agreedRate: true,
  predictedEngagement: true,
  predictedReach: true,
  riskFactors: true,
});

export type InsertCreatorProjectMatch = z.infer<typeof insertCreatorProjectMatchSchema>;
export type CreatorProjectMatch = typeof creatorProjectMatches.$inferSelect;

// Director project matches - separate table for director-specific matching
export const directorProjectMatches = pgTable("director_project_matches", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  
  // Matching metadata  
  matchScore: numeric("match_score").notNull(), // 0.00 to 100.00
  matchReason: text("match_reason"),
  aiAnalysis: jsonb("ai_analysis").$type<{
    creative: number,
    technical: number,
    practical: number,
    personal: number,
    visualStyle: number,
    storytelling: number,
    strengths: string[],
    weaknesses: string[],
    recommendations: string[]
  }>(),
  
  // Match status and progression
  matchStatus: text("match_status").$type<"pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted">().default("pending"),
  directorResponse: text("director_response").$type<"interested" | "not_interested" | "need_more_info">(),
  clientResponse: text("client_response").$type<"interested" | "not_interested" | "shortlisted" | "selected">(),
  
  // Communication tracking
  initialContactSent: boolean("initial_contact_sent").default(false),
  directorViewed: boolean("director_viewed").default(false),
  directorResponseDate: timestamp("director_response_date"),
  clientViewedDirector: boolean("client_viewed_director").default(false),
  
  // Proposal and negotiation
  proposalSent: boolean("proposal_sent").default(false),
  proposalAccepted: boolean("proposal_accepted").default(false),
  negotiationNotes: text("negotiation_notes"),
  agreedRate: integer("agreed_rate"), // In cents if selected
  
  // Director-specific predictions
  predictedDeliverables: jsonb("predicted_deliverables").$type<{
    treatmentQuality: number,
    onTimeDelivery: number,
    budgetAdherence: number,
    clientSatisfaction: number
  }>(),
  riskFactors: text("risk_factors").array().default([]),
  
  // Metadata
  matchedAt: timestamp("matched_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_director_project_unique").on(table.directorId, table.projectId),
  index("idx_director_project_matches_score").on(table.projectId, table.matchScore),
  index("idx_director_matches_status").on(table.directorId, table.matchStatus),
]);

export const insertDirectorProjectMatchSchema = createInsertSchema(directorProjectMatches).pick({
  directorId: true,
  projectId: true,
  matchScore: true,
  matchReason: true,
  aiAnalysis: true,
  matchStatus: true,
  directorResponse: true,
  clientResponse: true,
  proposalSent: true,
  proposalAccepted: true,
  negotiationNotes: true,
  agreedRate: true,
  predictedDeliverables: true,
  riskFactors: true,
});

export type InsertDirectorProjectMatch = z.infer<typeof insertDirectorProjectMatchSchema>;
export type DirectorProjectMatch = typeof directorProjectMatches.$inferSelect;

// Photographer project matches
export const photographerProjectMatches = pgTable("photographer_project_matches", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  
  // Matching metadata
  matchScore: numeric("match_score").notNull(),
  matchReason: text("match_reason"),
  aiAnalysis: jsonb("ai_analysis").$type<{
    creative: number,
    technical: number,
    practical: number,
    personal: number,
    aesthetic: number,
    portfolio: number,
    strengths: string[],
    weaknesses: string[],
    recommendations: string[]
  }>(),
  
  // Match status and progression
  matchStatus: text("match_status").$type<"pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted">().default("pending"),
  photographerResponse: text("photographer_response").$type<"interested" | "not_interested" | "need_more_info">(),
  clientResponse: text("client_response").$type<"interested" | "not_interested" | "shortlisted" | "selected">(),
  
  // Communication tracking
  initialContactSent: boolean("initial_contact_sent").default(false),
  photographerViewed: boolean("photographer_viewed").default(false),
  photographerResponseDate: timestamp("photographer_response_date"),
  clientViewedPhotographer: boolean("client_viewed_photographer").default(false),
  
  // Proposal and negotiation
  proposalSent: boolean("proposal_sent").default(false),
  proposalAccepted: boolean("proposal_accepted").default(false),
  negotiationNotes: text("negotiation_notes"),
  agreedRate: integer("agreed_rate"),
  
  // Photographer-specific predictions
  predictedShootMetrics: jsonb("predicted_shoot_metrics").$type<{
    imageQuality: number,
    shotVariety: number,
    postProcessingSpeed: number,
    clientCollaboration: number
  }>(),
  riskFactors: text("risk_factors").array().default([]),
  
  // Metadata
  matchedAt: timestamp("matched_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_photographer_project_unique").on(table.photographerId, table.projectId),
  index("idx_photographer_project_matches_score").on(table.projectId, table.matchScore),
  index("idx_photographer_matches_status").on(table.photographerId, table.matchStatus),
]);

export const insertPhotographerProjectMatchSchema = createInsertSchema(photographerProjectMatches).pick({
  photographerId: true,
  projectId: true,
  matchScore: true,
  matchReason: true,
  aiAnalysis: true,
  matchStatus: true,
  photographerResponse: true,
  clientResponse: true,
  proposalSent: true,
  proposalAccepted: true,
  negotiationNotes: true,
  agreedRate: true,
  predictedShootMetrics: true,
  riskFactors: true,
});

export type InsertPhotographerProjectMatch = z.infer<typeof insertPhotographerProjectMatchSchema>;
export type PhotographerProjectMatch = typeof photographerProjectMatches.$inferSelect;

// Editor project matches
export const editorProjectMatches = pgTable("editor_project_matches", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id, { onDelete: "cascade" }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  
  // Matching metadata
  matchScore: numeric("match_score").notNull(),
  matchReason: text("match_reason"),
  aiAnalysis: jsonb("ai_analysis").$type<{
    creative: number,
    technical: number,
    practical: number,
    personal: number,
    editingStyle: number,
    softwareProficiency: number,
    strengths: string[],
    weaknesses: string[],
    recommendations: string[]
  }>(),
  
  // Match status and progression
  matchStatus: text("match_status").$type<"pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted">().default("pending"),
  editorResponse: text("editor_response").$type<"interested" | "not_interested" | "need_more_info">(),
  clientResponse: text("client_response").$type<"interested" | "not_interested" | "shortlisted" | "selected">(),
  
  // Communication tracking
  initialContactSent: boolean("initial_contact_sent").default(false),
  editorViewed: boolean("editor_viewed").default(false),
  editorResponseDate: timestamp("editor_response_date"),
  clientViewedEditor: boolean("client_viewed_editor").default(false),
  
  // Proposal and negotiation
  proposalSent: boolean("proposal_sent").default(false),
  proposalAccepted: boolean("proposal_accepted").default(false),
  negotiationNotes: text("negotiation_notes"),
  agreedRate: integer("agreed_rate"),
  
  // Editor-specific predictions
  predictedEditMetrics: jsonb("predicted_edit_metrics").$type<{
    editingSpeed: number,
    creativeFlair: number,
    revisionHandling: number,
    technicalExecution: number
  }>(),
  riskFactors: text("risk_factors").array().default([]),
  
  // Metadata
  matchedAt: timestamp("matched_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_editor_project_unique").on(table.editorId, table.projectId),
  index("idx_editor_project_matches_score").on(table.projectId, table.matchScore),
  index("idx_editor_matches_status").on(table.editorId, table.matchStatus),
]);

export const insertEditorProjectMatchSchema = createInsertSchema(editorProjectMatches).pick({
  editorId: true,
  projectId: true,
  matchScore: true,
  matchReason: true,
  aiAnalysis: true,
  matchStatus: true,
  editorResponse: true,
  clientResponse: true,
  proposalSent: true,
  proposalAccepted: true,
  negotiationNotes: true,
  agreedRate: true,
  predictedEditMetrics: true,
  riskFactors: true,
});

export type InsertEditorProjectMatch = z.infer<typeof insertEditorProjectMatchSchema>;
export type EditorProjectMatch = typeof editorProjectMatches.$inferSelect;

// Section 8: Analytics Integration - Package Performance Analytics
export const packageAnalytics = pgTable("package_analytics", {
  id: serial("id").primaryKey(),
  packageId: integer("package_id").notNull().references(() => creatorContentPackages.id, { onDelete: "cascade" }),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Time period tracking
  recordDate: timestamp("record_date").notNull(),
  periodType: text("period_type").$type<"daily" | "weekly" | "monthly" | "quarterly">().notNull(),
  
  // Performance metrics
  viewCount: integer("view_count").default(0),
  inquiryCount: integer("inquiry_count").default(0),
  proposalRequests: integer("proposal_requests").default(0),
  bookingCount: integer("booking_count").default(0),
  conversionRate: numeric("conversion_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Revenue tracking
  totalRevenue: integer("total_revenue").default(0), // In cents
  averageBookingValue: integer("average_booking_value").default(0), // In cents
  revenueGrowth: numeric("revenue_growth", { precision: 5, scale: 2 }).default("0"),
  
  // Engagement analytics
  clickThroughRate: numeric("click_through_rate", { precision: 5, scale: 2 }).default("0"),
  timeSpentViewing: integer("time_spent_viewing").default(0), // In seconds
  returnVisitorRate: numeric("return_visitor_rate", { precision: 5, scale: 2 }).default("0"),
  
  // Competition analysis
  marketPosition: integer("market_position"), // Ranking among similar packages
  priceCompetitiveness: numeric("price_competitiveness", { precision: 5, scale: 2 }),
  
  // Client feedback aggregation
  averageRating: numeric("average_rating", { precision: 3, scale: 2 }).default("0"),
  reviewCount: integer("review_count").default(0),
  clientSatisfactionScore: numeric("client_satisfaction_score", { precision: 5, scale: 2 }),
  
  // Performance optimization insights
  optimizationSuggestions: jsonb("optimization_suggestions").$type<Array<{
    type: "pricing" | "content" | "delivery" | "marketing",
    suggestion: string,
    impact: "high" | "medium" | "low",
    effort: "high" | "medium" | "low"
  }>>().default([]),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_package_analytics_date").on(table.packageId, table.recordDate),
  index("idx_package_analytics_performance").on(table.packageId, table.conversionRate),
  index("idx_creator_package_analytics").on(table.creatorId, table.recordDate),
]);

// Creator Revenue Analytics
export const creatorRevenueAnalytics = pgTable("creator_revenue_analytics", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Time period
  recordDate: timestamp("record_date").notNull(),
  periodType: text("period_type").$type<"daily" | "weekly" | "monthly" | "quarterly" | "yearly">().notNull(),
  
  // Revenue breakdown
  totalRevenue: integer("total_revenue").default(0), // In cents
  packageRevenue: integer("package_revenue").default(0), // From packages
  customProjectRevenue: integer("custom_project_revenue").default(0), // From custom projects
  tipRevenue: integer("tip_revenue").default(0), // From tips/bonuses
  
  // Revenue by platform
  revenueByPlatform: jsonb("revenue_by_platform").$type<Record<string, number>>().default({}),
  
  // Revenue by package type
  revenueByPackageType: jsonb("revenue_by_package_type").$type<Record<string, number>>().default({}),
  
  // Client analysis
  newClients: integer("new_clients").default(0),
  returningClients: integer("returning_clients").default(0),
  clientRetentionRate: numeric("client_retention_rate", { precision: 5, scale: 2 }).default("0"),
  averageClientValue: integer("average_client_value").default(0), // In cents
  
  // Growth metrics
  revenueGrowthRate: numeric("revenue_growth_rate", { precision: 5, scale: 2 }).default("0"),
  projectedRevenue: integer("projected_revenue").default(0), // In cents
  goalProgress: numeric("goal_progress", { precision: 5, scale: 2 }).default("0"),
  
  // Seasonal insights
  seasonalTrends: jsonb("seasonal_trends").$type<Array<{
    month: number,
    averageRevenue: number,
    trend: "up" | "down" | "stable"
  }>>().default([]),
  
  // Expense tracking
  platformFees: integer("platform_fees").default(0), // In cents
  marketingSpend: integer("marketing_spend").default(0), // In cents
  netRevenue: integer("net_revenue").default(0), // In cents
  profitMargin: numeric("profit_margin", { precision: 5, scale: 2 }).default("0"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_revenue_date").on(table.creatorId, table.recordDate),
  index("idx_revenue_growth").on(table.creatorId, table.revenueGrowthRate),
]);

// Creator Performance Benchmarks
export const creatorPerformanceBenchmarks = pgTable("creator_performance_benchmarks", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Benchmark categories
  category: text("category").$type<"engagement" | "revenue" | "client_satisfaction" | "growth" | "efficiency">().notNull(),
  metric: text("metric").notNull(), // Specific metric being benchmarked
  
  // Benchmark data
  creatorValue: numeric("creator_value", { precision: 10, scale: 2 }).notNull(),
  industryAverage: numeric("industry_average", { precision: 10, scale: 2 }),
  percentileRank: integer("percentile_rank"), // 1-100
  
  // Comparison groups
  comparedToPeers: jsonb("compared_to_peers").$type<{
    similarFollowerCount: { average: number, percentile: number },
    sameNiche: { average: number, percentile: number },
    sameExperience: { average: number, percentile: number }
  }>(),
  
  // Trend analysis
  trendDirection: text("trend_direction").$type<"improving" | "declining" | "stable">(),
  changeFromLastPeriod: numeric("change_from_last_period", { precision: 5, scale: 2 }),
  
  // Goal tracking
  personalGoal: numeric("personal_goal", { precision: 10, scale: 2 }),
  goalProgress: numeric("goal_progress", { precision: 5, scale: 2 }).default("0"),
  daysToGoal: integer("days_to_goal"),
  
  // Recommendations
  improvementRecommendations: jsonb("improvement_recommendations").$type<Array<{
    area: string,
    action: string,
    expectedImpact: string,
    timeframe: string
  }>>().default([]),
  
  // Time tracking
  recordDate: timestamp("record_date").notNull(),
  validUntil: timestamp("valid_until"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_benchmarks").on(table.creatorId, table.category),
  index("idx_benchmark_performance").on(table.creatorId, table.percentileRank),
]);

// Analytics Dashboard Widgets
export const analyticsDashboardWidgets = pgTable("analytics_dashboard_widgets", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Widget configuration
  widgetType: text("widget_type").$type<"revenue_chart" | "package_performance" | "engagement_metrics" | "client_analytics" | "growth_trends" | "benchmarks" | "goals" | "calendar">().notNull(),
  widgetTitle: text("widget_title").notNull(),
  
  // Layout and positioning
  position: integer("position").notNull(),
  size: text("size").$type<"small" | "medium" | "large" | "full">().default("medium"),
  isVisible: boolean("is_visible").default(true),
  
  // Widget-specific configuration
  widgetConfig: jsonb("widget_config").$type<{
    timeRange?: string,
    metrics?: string[],
    filters?: Record<string, any>,
    chartType?: string,
    groupBy?: string,
    showComparison?: boolean
  }>().default({}),
  
  // Data refresh settings
  refreshInterval: integer("refresh_interval").default(3600), // In seconds
  lastRefreshed: timestamp("last_refreshed"),
  autoRefresh: boolean("auto_refresh").default(true),
  
  // Custom styling
  customStyling: jsonb("custom_styling").$type<{
    backgroundColor?: string,
    textColor?: string,
    borderColor?: string,
    chartColors?: string[]
  }>(),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_dashboard_widgets").on(table.creatorId, table.position),
  index("idx_visible_widgets").on(table.creatorId, table.isVisible),
]);

// Insert schemas
export const insertPackageAnalyticsSchema = createInsertSchema(packageAnalytics).pick({
  packageId: true,
  creatorId: true,
  recordDate: true,
  periodType: true,
  viewCount: true,
  inquiryCount: true,
  proposalRequests: true,
  bookingCount: true,
  conversionRate: true,
  totalRevenue: true,
  averageBookingValue: true,
  revenueGrowth: true,
  clickThroughRate: true,
  timeSpentViewing: true,
  returnVisitorRate: true,
  marketPosition: true,
  priceCompetitiveness: true,
  averageRating: true,
  reviewCount: true,
  clientSatisfactionScore: true,
  optimizationSuggestions: true,
});

export const insertCreatorRevenueAnalyticsSchema = createInsertSchema(creatorRevenueAnalytics).pick({
  creatorId: true,
  recordDate: true,
  periodType: true,
  totalRevenue: true,
  packageRevenue: true,
  customProjectRevenue: true,
  tipRevenue: true,
  revenueByPlatform: true,
  revenueByPackageType: true,
  newClients: true,
  returningClients: true,
  clientRetentionRate: true,
  averageClientValue: true,
  revenueGrowthRate: true,
  projectedRevenue: true,
  goalProgress: true,
  seasonalTrends: true,
  platformFees: true,
  marketingSpend: true,
  netRevenue: true,
  profitMargin: true,
});

export const insertCreatorPerformanceBenchmarksSchema = createInsertSchema(creatorPerformanceBenchmarks).pick({
  creatorId: true,
  category: true,
  metric: true,
  creatorValue: true,
  industryAverage: true,
  percentileRank: true,
  comparedToPeers: true,
  trendDirection: true,
  changeFromLastPeriod: true,
  personalGoal: true,
  goalProgress: true,
  daysToGoal: true,
  improvementRecommendations: true,
  recordDate: true,
  validUntil: true,
});

export const insertAnalyticsDashboardWidgetsSchema = createInsertSchema(analyticsDashboardWidgets).pick({
  creatorId: true,
  widgetType: true,
  widgetTitle: true,
  position: true,
  size: true,
  isVisible: true,
  widgetConfig: true,
  refreshInterval: true,
  autoRefresh: true,
  customStyling: true,
});

// Type exports
export type InsertPackageAnalytics = z.infer<typeof insertPackageAnalyticsSchema>;
export type PackageAnalytics = typeof packageAnalytics.$inferSelect;

export type InsertCreatorRevenueAnalytics = z.infer<typeof insertCreatorRevenueAnalyticsSchema>;
export type CreatorRevenueAnalytics = typeof creatorRevenueAnalytics.$inferSelect;

export type InsertCreatorPerformanceBenchmarks = z.infer<typeof insertCreatorPerformanceBenchmarksSchema>;
export type CreatorPerformanceBenchmarks = typeof creatorPerformanceBenchmarks.$inferSelect;

export type InsertAnalyticsDashboardWidgets = z.infer<typeof insertAnalyticsDashboardWidgetsSchema>;
export type AnalyticsDashboardWidgets = typeof analyticsDashboardWidgets.$inferSelect;

// Company table
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  clientType: text("client_type"),   // Agency, Production Company, Brand, or Producer
  industry: text("industry"),
  website: text("website"),
  companySize: text("company_size"),
  logo: text("logo"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  // Brand information
  brandHistory: text("brand_history"),
  brandGuidelines: text("brand_guidelines"),
  styleGuide: text("style_guide"),
  previousWork: jsonb("previous_work").$type<string[]>(),
  createdBy: integer("created_by").references(() => users.id),
});

export const insertCompanySchema = createInsertSchema(companies)
  .pick({
    name: true,
    clientType: true,
    industry: true,
    website: true,
    companySize: true,
    logo: true,
    brandHistory: true,
    brandGuidelines: true,
    styleGuide: true,
    previousWork: true,
    createdBy: true,
  })
  .extend({
    website: customUrlValidation(),
  });

export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companies.$inferSelect;

// Company members table (for user-company relationship)
export const companyMembers = pgTable("company_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  companyId: integer("company_id").notNull().references(() => companies.id),
  role: text("role").default("member").notNull(), // admin, member, etc.
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  invitedBy: integer("invited_by").references(() => users.id),
});

// AI Extraction Analytics table for Phase 4 Scale
export const aiExtractionAnalytics = pgTable("ai_extraction_analytics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  extractionTimeMs: integer("extraction_time_ms").notNull(),
  fieldsExtracted: integer("fields_extracted").notNull(),
  confidenceScores: jsonb("confidence_scores").$type<Record<string, number>>(),
  userModifications: jsonb("user_modifications").$type<Record<string, any>>(),
  documentType: text("document_type"), // pdf, docx, image, slides_url, etc.
  documentSizeBytes: integer("document_size_bytes"),
  processingModel: text("processing_model").default("gpt-4o"),
  errorDetails: jsonb("error_details"),
  benchmarkDataGenerated: boolean("benchmark_data_generated").default(false),
  scopeWarningsTriggered: integer("scope_warnings_triggered").default(0),
  valueOptimizationsCount: integer("value_optimizations_count").default(0),
  similarityScore: real("similarity_score"), // for benchmark matching
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAiExtractionAnalyticsSchema = createInsertSchema(aiExtractionAnalytics).pick({
  projectId: true,
  extractionTimeMs: true,
  fieldsExtracted: true,
  confidenceScores: true,
  userModifications: true,
  documentType: true,
  documentSizeBytes: true,
  processingModel: true,
  errorDetails: true,
  benchmarkDataGenerated: true,
  scopeWarningsTriggered: true,
  valueOptimizationsCount: true,
  similarityScore: true,
});

export type InsertAiExtractionAnalytics = z.infer<typeof insertAiExtractionAnalyticsSchema>;
export type AiExtractionAnalytics = typeof aiExtractionAnalytics.$inferSelect;

// Performance Cache table for Phase 4 optimization
export const performanceCache = pgTable("performance_cache", {
  id: serial("id").primaryKey(),
  cacheKey: text("cache_key").notNull().unique(),
  cacheData: jsonb("cache_data").notNull(),
  documentHash: text("document_hash"), // for document content-based caching
  expiresAt: timestamp("expires_at").notNull(),
  hitCount: integer("hit_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPerformanceCacheSchema = createInsertSchema(performanceCache).pick({
  cacheKey: true,
  cacheData: true,
  documentHash: true,
  expiresAt: true,
  hitCount: true,
});

export type InsertPerformanceCache = z.infer<typeof insertPerformanceCacheSchema>;
export type PerformanceCache = typeof performanceCache.$inferSelect;

// Availability Check table - implements DirectorAvailabilityFlow.md with enhanced features
export const availabilityChecks = pgTable("availability_checks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id).notNull(),
  directorId: integer("director_id").references(() => directorProfiles.id).notNull(),
  role: text("role").notNull().default("director"), // director, editor, photographer, creator
  status: text("status").$type<AvailabilityStatus>().notNull().default("pending"),
  requestSentAt: timestamp("request_sent_at"),
  responseReceivedAt: timestamp("response_received_at"),
  message: text("message"), // Custom message sent to director
  directorResponse: text("director_response"), // Director's response message
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  // Calendar conflict tracking
  hasCalendarConflict: boolean("has_calendar_conflict").default(false),
  conflictDates: jsonb("conflict_dates").$type<string[]>(), // ISO date strings
  // Response deadline
  responseDeadline: timestamp("response_deadline"),
  remindersSent: integer("reminders_sent").default(0),
  lastReminderSent: timestamp("last_reminder_sent"),
  // Enhanced Availability Check fields (Phase 2)
  // Interest tracking
  interestLevel: text("interest_level").$type<InterestLevel>().notNull().default("no_response"),
  declineReason: text("decline_reason").$type<DeclineReason | null>(),
  declineReasonDetails: text("decline_reason_details"),
  // Work location details
  workLocationPreference: text("work_location_preference").default("on_location"), // on_location, remote, hybrid, flexible
  workLocationCountry: text("work_location_country"),
  workLocationCity: text("work_location_city"),
  workLocationLat: real("work_location_lat"),
  workLocationLng: real("work_location_lng"),
  workCountry: text("work_country"), // alias for compatibility
  workCity: text("work_city"), // alias for compatibility
  locationAccepted: boolean("location_accepted").default(false),
  locationNotes: text("location_notes"),
  // Legal eligibility
  legalEligibilityConfirmed: boolean("legal_eligibility_confirmed").default(false),
  legalCountry: text("legal_country"),
  workPermitStatus: text("work_permit_status"), // citizen, permanent_resident, work_visa, requires_sponsorship, not_eligible
  taxStatus: text("tax_status"),
  legalNotes: text("legal_notes"),
  hasWorkPermit: boolean("has_work_permit"),
  workPermitDetails: text("work_permit_details"),
  // Rate negotiation
  rateAccepted: boolean("rate_accepted").default(false),
  proposedDayRate: integer("proposed_day_rate"),
  proposedTotalFee: integer("proposed_total_fee"),
  proposedGrossRate: integer("proposed_gross_rate"),
  proposedNetRate: integer("proposed_net_rate"),
  finalGrossRate: integer("final_gross_rate"),
  finalNetRate: integer("final_net_rate"),
  rateBelowPreference: boolean("rate_below_preference").default(false),
  platformCommissionBasisPoints: integer("platform_commission_basis_points").default(1000),
  counterRate: integer("counter_rate"),
  clientBudgetRange: text("client_budget_range"), // e.g., "$50k-$75k"
  rateNotes: text("rate_notes"),
  // Enhanced timeline
  firstReminderSentAt: timestamp("first_reminder_sent_at"),
  secondReminderSentAt: timestamp("second_reminder_sent_at"),
  // Decline details
  unableToWorkDates: text("unable_to_work_dates"),
  alternativeTalentSuggested: text("alternative_talent_suggested"),
  // Enhanced availability details
  availableFrom: date("available_from"),
  availableTo: date("available_to"),
  partialAvailability: boolean("partial_availability").default(false),
  availabilityNotes: text("availability_notes"),
  // Email campaign tracking
  emailSent: boolean("email_sent").default(false),
  emailOpenedAt: timestamp("email_opened_at"),
  emailClickedAt: timestamp("email_clicked_at"),
  formSubmittedAt: timestamp("form_submitted_at"),
  // Interest confirmation
  interestNotes: text("interest_notes"),
  interestConfirmedAt: timestamp("interest_confirmed_at"),
  // Analytics
  responseTime: integer("response_time"), // in hours
  
  // Enhanced availability check fields - Phase 2 enhancements
  // Multi-talent support
  talentId: integer("talent_id"), // Generic talent ID (can be director, editor, photographer, etc.)
  talentType: text("talent_type"), // "director", "editor", "photographer", "creator"
  
  // Timeline and availability tracking
  proposedTimeline: text("proposed_timeline"),
  
  // Treatment submission
  treatmentSubmitted: boolean("treatment_submitted").default(false),
  treatmentUrl: text("treatment_url"),
  treatmentSubmittedAt: timestamp("treatment_submitted_at"),
  
  // Rate information
  quotedRate: integer("quoted_rate"), // in cents
  talentDayRate: integer("talent_day_rate"), // in cents
  netRateForTalent: integer("net_rate_for_talent"), // in cents
  rateGrossMargin: integer("rate_gross_margin"), // in cents
  
  // Legal confirmation tracking
  legalConfirmationRequired: boolean("legal_confirmation_required").default(false),
  legalConfirmationReceived: boolean("legal_confirmation_received").default(false),
  legalConfirmationReceivedAt: timestamp("legal_confirmation_received_at"),
  
  // E-signature integration
  signatureBuildId: text("signature_build_id"),
  signatureCompleted: boolean("signature_completed").default(false),
  signatureCompletedAt: timestamp("signature_completed_at"),
  
  // Work location details
  workLocationState: text("work_location_state"),
  remoteWorkOffered: boolean("remote_work_offered").default(false),
  
  // Work authorization
  requiresWorkAuthorization: boolean("requires_work_authorization").default(false),
  
  // Travel requirements
  travelRequired: boolean("travel_required").default(false),
  travelDetails: text("travel_details"),
  
  // Accommodation and logistics
  accommodationProvided: boolean("accommodation_provided").default(false),
  accommodationDetails: text("accommodation_details"),
  expensesReimbursement: boolean("expenses_reimbursement").default(false),
  perDiemAmount: integer("per_diem_amount"), // in cents
  
  // Email tracking
  emailSentAt: timestamp("email_sent_at"),
  
  // Internal management
  internalNotes: text("internal_notes"),
  cancelledReason: text("cancelled_reason"),
  declinedReason: text("declined_reason"),
  
  // Response tracking
  reminderSentAt: timestamp("reminder_sent_at"),
  
  // Additional fields for database compatibility  
  workLocation: text("work_location"),
  grossRate: numeric("gross_rate"),
  platformCommission: numeric("platform_commission"),
  netRate: numeric("net_rate"),
  compatibilityScore: real("compatibility_score"),
  matchingFactors: jsonb("matching_factors"),
  selectedForShortlist: boolean("selected_for_shortlist"),
  clientFeedback: text("client_feedback"),
  finalOutcome: text("final_outcome"),
  onesignalNotificationId: text("onesignal_notification_id"),
  onesignalEmailId: text("onesignal_email_id"),
  notificationSequenceStatus: text("notification_sequence_status").$type<NotificationSequenceStatus>().notNull().default("pending"),
  lastNotificationSentAt: timestamp("last_notification_sent_at"),
  notificationOpens: integer("notification_opens").default(0),
  notificationClicks: integer("notification_clicks").default(0)
}, (table) => [
  // Indexes for performance optimization
  index("idx_availability_checks_project_id").on(table.projectId),
  index("idx_availability_checks_director_id").on(table.directorId),
  index("idx_availability_checks_status").on(table.status),
  index("idx_availability_checks_interest_level").on(table.interestLevel),
  index("idx_availability_checks_notification_status").on(table.notificationSequenceStatus),
  index("idx_availability_checks_onesignal_id").on(table.onesignalNotificationId),
  index("idx_availability_checks_response_deadline").on(table.responseDeadline),
]);

// Availability check types
export type AvailabilityCheck = typeof availabilityChecks.$inferSelect;

export const insertAvailabilityCheckSchema = createInsertSchema(availabilityChecks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAvailabilityCheck = z.infer<typeof insertAvailabilityCheckSchema>;

// Advanced Matching Analytics for director-project compatibility
export const matchingAnalytics = pgTable("matching_analytics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").references(() => projects.id),
  directorId: integer("director_id").references(() => directorProfiles.id),
  compatibilityScore: real("compatibility_score").notNull(),
  matchingFactors: jsonb("matching_factors").$type<{
    budget: number;
    location: number;
    style: number;
    experience: number;
    availability: number;
  }>(),
  selectedForShortlist: boolean("selected_for_shortlist").default(false),
  clientFeedback: text("client_feedback"),
  directorResponse: text("director_response"),
  finalOutcome: text("final_outcome"),
  
  // OneSignal integration fields
  onesignalNotificationId: text("onesignal_notification_id"),
  onesignalEmailId: text("onesignal_email_id"),
  notificationSequenceStatus: text("notification_sequence_status").default("pending"),
  lastNotificationSentAt: timestamp("last_notification_sent_at"),
  notificationOpens: integer("notification_opens").default(0),
  notificationClicks: integer("notification_clicks").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMatchingAnalyticsSchema = createInsertSchema(matchingAnalytics).pick({
  projectId: true,
  directorId: true,
  compatibilityScore: true,
  matchingFactors: true,
  selectedForShortlist: true,
  clientFeedback: true,
  directorResponse: true,
  finalOutcome: true,
});

export type InsertMatchingAnalytics = z.infer<typeof insertMatchingAnalyticsSchema>;
export type MatchingAnalytics = typeof matchingAnalytics.$inferSelect;



export const insertCompanyMemberSchema = createInsertSchema(companyMembers)
  .pick({
    userId: true,
    companyId: true,
    role: true,
    invitedBy: true,
  });

export type InsertCompanyMember = z.infer<typeof insertCompanyMemberSchema>;
export type CompanyMember = typeof companyMembers.$inferSelect;

// Client profile table - modified to optionally reference a company
export const clientProfiles = pgTable("client_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  companyId: integer("company_id").references(() => companies.id), // Optional reference to company
  companyName: text("company_name").notNull(),
  jobTitle: text("job_title"), // User's job title/role
  projectDescription: text("project_description"), // Description of their project/needs
  industry: text("industry"),
  website: text("website"),
  companySize: text("company_size"),
  bio: text("bio"), // Company description/about information
  useCompanyResources: boolean("use_company_resources").default(false),
  // Contact fields
  cellPhone: text("cell_phone"),
  businessPhone: text("business_phone"),
  phoneNumber: text("phone_number"), // For settings page phone number
  // Notification preferences
  emailNotifications: boolean("email_notifications").default(true),
  pushNotifications: boolean("push_notifications").default(true),
  smsNotifications: boolean("sms_notifications").default(false),
  projectUpdates: boolean("project_updates").default(true),
  marketingEmails: boolean("marketing_emails").default(false),
  // Agreement fields
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  // Electronic signature fields
  signatureRequestId: text("signature_request_id"), // Dropbox Sign signature request ID
  signatureUrl: text("signature_url"), // URL for electronic signature flow
  signatureCompletedAt: timestamp("signature_completed_at"), // When the signature was completed
  signatureStatus: text("signature_status").default("not_started"), // Status of the signature process: not_started, in_progress, completed, declined
});

export const insertClientProfileSchema = createInsertSchema(clientProfiles)
  .pick({
    userId: true,
    companyId: true,
    companyName: true,
    jobTitle: true,
    projectDescription: true,
    industry: true,
    website: true,
    companySize: true,
    bio: true,
    useCompanyResources: true,
    phoneNumber: true,
    emailNotifications: true,
    pushNotifications: true,
    smsNotifications: true,
    projectUpdates: true,
    marketingEmails: true,
    cellPhone: true,
    businessPhone: true,
    // Agreement fields
    agreementAccepted: true,
    agreementAcceptedDate: true,
    // Electronic signature fields
    signatureRequestId: true, 
    signatureUrl: true,
    signatureCompletedAt: true,
    signatureStatus: true,
  })
  .extend({
    website: customUrlValidation(),
  });

export type InsertClientProfile = z.infer<typeof insertClientProfileSchema>;
export type ClientProfile = typeof clientProfiles.$inferSelect;

// Tags table
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
  type: text("type").notNull(), // "self" or "curator"
  weight: numeric("weight").default("1.0"), // Weight for AI matching (curator tags typically weighted higher)
  confidence: numeric("confidence").default("1.0"), // Confidence score (0.0-1.0)
  source: text("source"), // Source of tag (e.g., "admin_verified", "ai_extracted", "user_selected")
  visibilityRoles: jsonb("visibility_roles").$type<string[]>().default(["client", "admin", "director", "photographer", "editor", "creator"]),
});

export const insertTagSchema = createInsertSchema(tags).pick({
  name: true,
  category: true,
  type: true,
  weight: true,
  confidence: true,
  source: true,
  visibilityRoles: true,
});

export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tags.$inferSelect;

// Director Tags junction table
export const directorTags = pgTable("director_tags", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  tagId: integer("tag_id").notNull().references(() => tags.id),
});

export const insertDirectorTagSchema = createInsertSchema(directorTags).pick({
  directorId: true,
  tagId: true,
});

export type InsertDirectorTag = z.infer<typeof insertDirectorTagSchema>;
export type DirectorTag = typeof directorTags.$inferSelect;

// Photographer Tags junction table
export const photographerTags = pgTable("photographer_tags", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  tagId: integer("tag_id").notNull().references(() => tags.id),
});

export const insertPhotographerTagSchema = createInsertSchema(photographerTags).pick({
  photographerId: true,
  tagId: true,
});

export type InsertPhotographerTag = z.infer<typeof insertPhotographerTagSchema>;
export type PhotographerTag = typeof photographerTags.$inferSelect;

// Editor Tags junction table
export const editorTags = pgTable("editor_tags", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  tagId: integer("tag_id").notNull().references(() => tags.id),
});

export const insertEditorTagSchema = createInsertSchema(editorTags).pick({
  editorId: true,
  tagId: true,
});

export type InsertEditorTag = z.infer<typeof insertEditorTagSchema>;
export type EditorTag = typeof editorTags.$inferSelect;

// Creator Tags junction table
export const creatorTags = pgTable("creator_tags", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  tagId: integer("tag_id").notNull().references(() => tags.id),
});

export const insertCreatorTagSchema = createInsertSchema(creatorTags).pick({
  creatorId: true,
  tagId: true,
});

export type InsertCreatorTag = z.infer<typeof insertCreatorTagSchema>;
export type CreatorTag = typeof creatorTags.$inferSelect;

// Portfolio item category enum
export const portfolioCategories = [
  "features",
  "commercials",
  "music_videos",
  "short_films",
  "documentaries",
  "social",
  "stills",
  "press",
  "other"
] as const;
export type PortfolioCategory = typeof portfolioCategories[number];

// Director roles in a project
export const directorRoleOptions = [
  "director_only",
  "director_dp",
  "director_editor",
  "full_creative_lead"
] as const;
export type DirectorRole = typeof directorRoleOptions[number];

// Budget tier options
export const budgetTierOptions = [
  "low_budget",
  "mid_range",
  "high_end",
  "premium"
] as const;
export type BudgetTier = typeof budgetTierOptions[number];

// Creative category tags
export const creativeCategories = [
  "narrative",
  "documentary",
  "comedy",
  "beauty",
  "automotive",
  "lifestyle",
  "emotional",
  "conceptual",
  "action",
  "product_focused",
  "dialogue_driven",
  "testimonial",
  "other"
] as const;
export type CreativeCategory = typeof creativeCategories[number];

// Visual style tags for portfolio items
export const visualStyles = [
  "cinematic",
  "raw_authentic",
  "stylized",
  "minimalist",
  "vibrant",
  "moody",
  "futuristic",
  "vintage",
  "high_contrast",
  "whimsical",
  "gritty",
  "elegant",
  "surreal",
  "other"
] as const;
export type VisualStyleTag = typeof visualStyles[number];

// Portfolio items table for directors
export const portfolioItems = pgTable("portfolio_items", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").$type<PortfolioCategory>().notNull(),
  imageUrl: text("image_url"),
  videoUrl: text("video_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  clientName: text("client_name"),
  year: integer("year"),
  sortOrder: integer("sort_order").default(0),
  displayOrder: integer("display_order").default(0),
  featured: boolean("featured").default(false),
  isPublic: boolean("is_public").default(true),
  
  // New metadata fields
  creativeIntent: text("creative_intent"), // Director's statement about vision/concept (150 chars max)
  technicalApproach: text("technical_approach"), // Production techniques, equipment, visual style (150 chars max)
  clientContext: text("client_context"), // Industry, campaign goals, target audience (100 chars max)
  directorRole: text("director_role").$type<DirectorRole>(), // [Director only, Director+DP, Director+Editor, Full Creative Lead]
  budgetTier: text("budget_tier").$type<BudgetTier>(), // [Low Budget, Mid-Range, High-End, Premium]
  productionChallenges: text("production_challenges"), // Obstacles overcome during production (150 chars max)
  creativeCategories: jsonb("creative_categories").$type<CreativeCategory[]>(), // [Narrative, Documentary, Comedy, Beauty, etc]
  visualStyles: jsonb("visual_styles").$type<VisualStyleTag[]>(), // [Cinematic, Raw/Authentic, Stylized, Minimalist, etc]
  
  // Admin-only fields
  adminNotes: text("admin_notes"), // Notes visible only to admins
  adminTags: jsonb("admin_tags").$type<string[]>(), // Admin-only curation tags
  adminEdits: jsonb("admin_edits").$type<{ timestamp: string, fieldName: string, oldValue: string, newValue: string, adminId: number }[]>(), // Track admin edits
  flaggedForReview: boolean("flagged_for_review").default(false), // Flag for admin review
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPortfolioItemSchema = createInsertSchema(portfolioItems).pick({
  directorId: true,
  title: true,
  description: true,
  category: true,
  imageUrl: true,
  videoUrl: true,
  thumbnailUrl: true,
  clientName: true,
  year: true,
  sortOrder: true,
  displayOrder: true,
  featured: true,
  isPublic: true,
  
  // New metadata fields
  creativeIntent: true,
  technicalApproach: true,
  clientContext: true,
  directorRole: true,
  budgetTier: true,
  productionChallenges: true,
  creativeCategories: true,
  visualStyles: true,
  
  // Admin-only fields (typically only set by admin users)
  adminNotes: true,
  adminTags: true,
  flaggedForReview: true,
}).extend({
  // Add validation for character limits
  creativeIntent: z.string().max(150, { message: "Creative intent must be 150 characters or less" }).optional().nullable(),
  technicalApproach: z.string().max(150, { message: "Technical approach must be 150 characters or less" }).optional().nullable(),
  clientContext: z.string().max(100, { message: "Client/brand context must be 100 characters or less" }).optional().nullable(),
  productionChallenges: z.string().max(150, { message: "Production challenges must be 150 characters or less" }).optional().nullable(),
});

export type InsertPortfolioItem = z.infer<typeof insertPortfolioItemSchema>;
export type PortfolioItem = typeof portfolioItems.$inferSelect;

// Photographer portfolio items table
export const photographerPortfolioItems = pgTable("photographer_portfolio_items", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"), // 'fashion', 'commercial', 'editorial', etc.
  clientName: text("client_name"),
  agencyName: text("agency_name"),
  year: integer("year"),
  
  // Media fields for photos - standardized to match director schema
  mediaType: text("media_type").default("image"), // 'image', 'gallery', 'video'
  imageUrl: text("image_url"),
  thumbnailUrl: text("thumbnail_url"),
  mediaUrls: jsonb("media_urls").$type<{primary: string, thumbnail: string, gallery?: string[]}>(),
  platform: text("platform"), // 'cloudinary', 'instagram', 'behance'
  platformId: text("platform_id"),
  
  // Categorization
  styleTags: jsonb("style_tags").$type<string[]>().default([]),
  categoryTags: jsonb("category_tags").$type<string[]>().default([]),
  shootingConditions: text("shooting_conditions").array(), // ['studio', 'outdoor', 'underwater', 'aerial']
  
  // Professional details
  role: text("role").default("primary photographer"),
  teamCredits: jsonb("team_credits").$type<{[key: string]: string}>().default({}), // {stylist: "Name", makeup: "Name"}
  budgetTier: text("budget_tier"),
  usageRights: text("usage_rights"),
  
  featured: boolean("featured").default(false),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPhotographerPortfolioItemSchema = createInsertSchema(photographerPortfolioItems).pick({
  photographerId: true,
  title: true,
  description: true,
  category: true,
  clientName: true,
  agencyName: true,
  year: true,
  mediaType: true,
  imageUrl: true,
  thumbnailUrl: true,
  mediaUrls: true,
  platform: true,
  platformId: true,
  styleTags: true,
  categoryTags: true,
  shootingConditions: true,
  role: true,
  teamCredits: true,
  budgetTier: true,
  usageRights: true,
  featured: true,
  displayOrder: true,
});

export type InsertPhotographerPortfolioItem = z.infer<typeof insertPhotographerPortfolioItemSchema>;
export type PhotographerPortfolioItem = typeof photographerPortfolioItems.$inferSelect;

// Editor portfolio items table
export const editorPortfolioItems = pgTable("editor_portfolio_items", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  clientName: text("client_name"),
  agencyName: text("agency_name"),
  year: integer("year"),
  
  // Media fields - standardized to match director schema
  mediaType: text("media_type").default("video"),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  thumbnailUrl: text("thumbnail_url"),
  vimeoId: text("vimeo_id"),
  youtubeId: text("youtube_id"),
  
  // Editor-specific details
  projectType: text("project_type"), // 'commercial', 'feature', 'short', 'music_video'
  durationSeconds: integer("duration_seconds"),
  directorName: text("director_name"),
  role: text("role").default("editor"), // 'editor', 'assistant_editor', 'colorist'
  softwareUsed: text("software_used").array(),
  
  // Categorization
  styleTags: jsonb("style_tags").$type<string[]>().default([]),
  categoryTags: jsonb("category_tags").$type<string[]>().default([]),
  
  featured: boolean("featured").default(false),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEditorPortfolioItemSchema = createInsertSchema(editorPortfolioItems).pick({
  editorId: true,
  title: true,
  description: true,
  category: true,
  clientName: true,
  agencyName: true,
  year: true,
  mediaType: true,
  imageUrl: true,
  videoUrl: true,
  thumbnailUrl: true,
  vimeoId: true,
  youtubeId: true,
  projectType: true,
  durationSeconds: true,
  directorName: true,
  role: true,
  softwareUsed: true,
  styleTags: true,
  categoryTags: true,
  featured: true,
  displayOrder: true,
});

export type InsertEditorPortfolioItem = z.infer<typeof insertEditorPortfolioItemSchema>;
export type EditorPortfolioItem = typeof editorPortfolioItems.$inferSelect;

// Talent Contact Inquiries
export const talentContactInquiries = pgTable("talent_contact_inquiries", {
  id: serial("id").primaryKey(),
  talentId: integer("talent_id").notNull(),
  talentName: text("talent_name").notNull(),
  talentType: text("talent_type").$type<"director" | "photographer" | "editor" | "creator">().notNull(),
  
  // Contact Information
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  phone: text("phone"),
  
  // Inquiry Details
  inquiryType: text("inquiry_type").$type<"collaboration" | "booking" | "general_inquiry" | "commercial_project" | "event_coverage" | "other">().notNull(),
  message: text("message").notNull(),
  
  // Tracking
  sourceUrl: text("source_url"),
  status: text("status").$type<"new" | "contacted" | "in_discussion" | "closed">().default("new"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTalentContactInquirySchema = createInsertSchema(talentContactInquiries).pick({
  talentId: true,
  talentName: true,
  talentType: true,
  name: true,
  email: true,
  company: true,
  phone: true,
  inquiryType: true,
  message: true,
  sourceUrl: true,
});

export type InsertTalentContactInquiry = z.infer<typeof insertTalentContactInquirySchema>;
export type TalentContactInquiry = typeof talentContactInquiries.$inferSelect;

// Project status enum
export const projectStatuses = [
  "draft",
  "pending_review",
  "matching",
  "availability_check",
  "shortlisting",
  "selection",
  "completed",
  "cancelled",
] as const;
export type ProjectStatus = typeof projectStatuses[number];

// Document types for file uploads
export const documentTypes = [
  "brief",
  "creative_deck",
  "moodboard",
  "schedule",
  "nda",
  "reference",
  "other",
] as const;
export type DocumentType = typeof documentTypes[number];

// AI Processing types
export const processingStatuses = [
  "pending",
  "processing", 
  "completed",
  "failed",
  "requires_review"
] as const;
export type ProcessingStatus = typeof processingStatuses[number];

// AI Extraction types
export interface ExtractedField<T = string> {
  value: T;
  confidence: "high" | "medium" | "low";
  confidenceScore: number; // 0.0 to 1.0
  evidence?: string; // Optional evidence text from source
}

export interface ExtractedBrief {
  fields: {
    title?: ExtractedField<string>;
    description?: ExtractedField<string>;
    briefSummary?: ExtractedField<string>;
    background?: ExtractedField<string>;
    businessChallenge?: ExtractedField<string>;
    campaignObjectives?: ExtractedField<string[]>;
    deliverables?: ExtractedField<string[]>;
    budget?: {
      min?: number | null;
      max?: number | null;
      confirmed: boolean;
      confidence: "high" | "medium" | "low";
      confidenceScore: number;
      notes: string;
      evidence?: string; // Short quote from source
    };
    timeline?: ExtractedField<string>;
    location?: ExtractedField<string>;
    targetAudience?: ExtractedField<string>;
    projectType?: ExtractedField<string>;
    keyInsights?: ExtractedField<string>;
    creativeDirection?: ExtractedField<string>;
    campaignProposition?: ExtractedField<string>;
    toneAndManner?: ExtractedField<string>;
    notes?: ExtractedField<string>;
    // Optional structured fields for enhanced extraction
    timelineMilestones?: ExtractedField<{ name: string; date: string | null }[]>;
    timelineStartDate?: ExtractedField<string | null>;
    timelineEndDate?: ExtractedField<string | null>;
    deliverablesStructured?: ExtractedField<Array<{
      type: string; // "video"|"still"|"cutdown"|"story"|"reel"|etc
      count?: number | null;
      duration?: string | null; // keep string (":15","1:30"), parse later if desired
      channel?: string | null; // "TV","OLV",etc
      notes?: string | null;
    }>>;
    locations?: ExtractedField<string[]>; // alongside existing single 'location'
    creativeTone?: ExtractedField<string[]>;
    styleRefs?: ExtractedField<string[]>;
  };
  mapped_tags?: string[];
  raw_tag_insights?: string[];
  canonicalTags?: string[];
  metadata: {
    extractionQuality: number; // 0.0 to 1.0
    ambiguities: string[];
    suggestions: string[];
    missingFields: string[];
    valueOptimizations?: string[];
  };
  benchmarking?: {
    similarProjectsCount: number;
    averageBudget: { min: number; max: number };
    averageTimeline: string;
    industryStandards: string;
    recommendedAdjustments: string[];
  };
  strategy?: {
    keyInsights: { value: string; confidence: string };
    creativeDirection: { value: string; confidence: string };
    campaignProposition: { value: string; confidence: string };
    toneAndManner: { value: string; confidence: string };
  };
  documentMode?: "text-heavy" | "image-heavy" | "mixed";
  userFeedback?: {
    acceptedFields: string[];
    modifiedFields: { field: string; original: string; updated: string }[];
  };
}

export interface ExtractedImage {
  url: string;
  caption: string;
  relevance: "high" | "medium" | "low";
  extractedAt: string;
}

export interface BenchmarkData {
  similarProjects: number;
  budgetComparison: {
    percentile: number;
    suggestion: string;
  };
  timelineComparison: {
    typical: string;
    suggestion: string;
  };
  bundleOpportunities: {
    service: string;
    savings: number;
    description: string;
  }[];
}

// Enhanced Brief Intelligence structure for projects.intel JSONB field
export interface BriefIntel {
  extracted: {
    title?: string;
    client?: string;
    agency?: string;
    producer?: string;
    deliverables?: Array<{
      type: string;
      count: number;
      durationSec?: number;
    }>;
    budgetRaw?: string;
    timelineRaw?: string;
    locations?: string[];
    notes?: string[];
    references?: Array<{
      page: number;
      caption: string;
    }>;
  };
  inferred: {
    genre?: string[];
    pacing?: string[];
    audienceVibe?: string[];
    productionNotes?: string[];
  };
  signals: {
    fluidityScore?: number;
    budgetCertainty?: number;
    timelineRigidity?: number;
    brandMentions?: Array<{
      name: string;
    }>;
    styleKeywords?: string[];
  };
  assets: {
    posterPage?: number;
    thumbnails?: Array<{
      page: number;
      url: string;
    }>;
    palette?: string[];
  };
  confidence: {
    title?: number;
    deliverables?: number;
    budgetRaw?: number;
    timelineRaw?: number;
  };
  evidence: Array<{
    field: string;
    page: number;
  }>;
}

// Projects table
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientProfiles.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  
  // Main brief fields
  brief: text("brief"),
  background: text("background"),
  businessChallenge: text("business_challenge"),
  campaignObjectives: text("campaign_objectives"),
  targetAudience: text("target_audience"),
  keyInsights: text("key_insights"),
  campaignProposition: text("campaign_proposition"),
  toneAndManner: text("tone_and_manner"),
  creativeDirection: text("creative_direction"),
  
  // Technical details
  creativeLinks: jsonb("creative_links").$type<string[]>(),
  deliverables: jsonb("deliverables").$type<string[]>(),
  timing: text("timing"),
  budgetMin: integer("budget_min"),
  budgetMax: integer("budget_max"),
  projectType: text("project_type").array(),
  location: text("location"),
  buildRequired: boolean("build_required").default(false),
  prelightDays: integer("prelight_days"),
  fullProductionBid: boolean("full_production_bid").default(false),
  
  // Project tracking
  measurementCriteria: text("measurement_criteria"),
  additionalConsiderations: text("additional_considerations"),
  notes: text("notes"), // Catch-all for extracted text that doesn't fit specific fields (script examples, etc.)
  awardDate: timestamp("award_date"),
  deadline: timestamp("deadline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  status: text("status").$type<ProjectStatus>().notNull().default("draft"),
  adminFeedback: text("admin_feedback"),
  
  // AI Extracted fields (PRD requirement)
  extractedBudgetMin: integer("extracted_budget_min"),
  extractedBudgetMax: integer("extracted_budget_max"),
  extractedDeadline: date("extracted_deadline"),
  extractedProjectType: text("extracted_project_type"),
  
  // Reference documents
  creativeDecks: jsonb("creative_decks").$type<{id: string, name: string, size: number, type: string, thumbnail?: string}[]>().default([]),
  productionDocs: jsonb("production_docs").$type<{id: string, name: string, size: number, type: string, thumbnail?: string}[]>().default([]),
  
  // Project thumbnail images (from PDF/document processing)
  thumbnailImageUrl: text("thumbnail_image_url"), // Small thumbnail for cards
  posterImageUrl: text("poster_image_url"), // Larger poster image for detail views
  brandLogoUrl: text("brand_logo_url"), // Optional brand logo for future use
  
  // Enhanced AI extraction results
  intel: jsonb("intel").$type<BriefIntel>(), // Full AI/deterministic extraction blob
  
  // AI Field Enhancement metadata
  titleAiMeta: jsonb("title_ai_meta").$type<FieldAIMeta>(),
  briefAiMeta: jsonb("brief_ai_meta").$type<FieldAIMeta>(),
  backgroundAiMeta: jsonb("background_ai_meta").$type<FieldAIMeta>(),
  businessChallengeAiMeta: jsonb("business_challenge_ai_meta").$type<FieldAIMeta>(),
  campaignObjectivesAiMeta: jsonb("campaign_objectives_ai_meta").$type<FieldAIMeta>(),
  targetAudienceAiMeta: jsonb("target_audience_ai_meta").$type<FieldAIMeta>(),
  keyInsightsAiMeta: jsonb("key_insights_ai_meta").$type<FieldAIMeta>(),
  campaignPropositionAiMeta: jsonb("campaign_proposition_ai_meta").$type<FieldAIMeta>(),
  toneAndMannerAiMeta: jsonb("tone_and_manner_ai_meta").$type<FieldAIMeta>(),
  creativeDirectionAiMeta: jsonb("creative_direction_ai_meta").$type<FieldAIMeta>(),
  
  // Production location fields
  shootCountry: text("shoot_country"),
  shootCity: text("shoot_city"),  
  shootLat: real("shoot_lat"),
  shootLng: real("shoot_lng"),
  allowRemote: boolean("allow_remote").default(false),
  localTalentPreferred: boolean("local_talent_preferred").default(false),
  
  // Team project sharing fields
  shareWithCompany: boolean("share_with_company").default(false),
  sharedWithEmails: jsonb("shared_with_emails").$type<string[]>().default([]),
  
  // Multi-role selection fields
  rolesNeeded: text("roles_needed").array().default([]), // Array of roles: ['director', 'photographer', 'editor', 'creator']
  roleSelectionCompleted: boolean("role_selection_completed").default(false),
});



export const insertProjectSchema = createInsertSchema(projects)
  .pick({
    clientId: true,
    title: true,
    description: true,
    
    // Main brief fields
    brief: true,
    background: true,
    businessChallenge: true,
    campaignObjectives: true,
    targetAudience: true,
    keyInsights: true,
    campaignProposition: true,
    toneAndManner: true,
    
    // Technical details
    creativeLinks: true,
    deliverables: true,
    timing: true,
    budgetMin: true,
    budgetMax: true,
    projectType: true,
    location: true, 
    buildRequired: true,
    prelightDays: true,
    fullProductionBid: true,
    
    // Project tracking
    measurementCriteria: true,
    additionalConsiderations: true,
    notes: true,
    awardDate: true,
    deadline: true,
    status: true,
    adminFeedback: true,
    
    // Production location fields
    shootCountry: true,
    shootCity: true,  
    shootLat: true,
    shootLng: true,
    allowRemote: true,
    localTalentPreferred: true,
    
    // Team project sharing fields
    shareWithCompany: true,
    sharedWithEmails: true,
    
    // Multi-role selection fields
    rolesNeeded: true,
    roleSelectionCompleted: true,
    
    // Project thumbnail images and enhanced extraction
    thumbnailImageUrl: true,
    posterImageUrl: true,
    brandLogoUrl: true,
    intel: true,
  })
  .extend({
    // Make deadline accept ISO string format as well
    deadline: z.string().nullable().optional().or(z.date().nullable().optional()),
    awardDate: z.string().nullable().optional().or(z.date().nullable().optional()),
  });

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

// Project Tags junction table
// Project Documents table
export const projectDocuments = pgTable("project_documents", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: integer("file_size").notNull(),
  fileType: text("file_type").notNull(),  // MIME type
  documentType: text("document_type").$type<DocumentType>().notNull(),
  description: text("description"),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
  uploadedBy: integer("uploaded_by").notNull().references(() => users.id),
  textContent: text("text_content"),  // Extracted text for AI processing
  
  // AI Extraction fields
  aiExtractedData: jsonb("ai_extracted_data").$type<ExtractedBrief>(),
  extractionConfidence: numeric("extraction_confidence", { precision: 3, scale: 2 }),
  benchmarkData: jsonb("benchmark_data").$type<BenchmarkData>(),
  processingStatus: text("processing_status").$type<ProcessingStatus>().default("pending"),
  extractedImages: jsonb("extracted_images").$type<ExtractedImage[]>(),
  processingStartedAt: timestamp("processing_started_at"),
  processingCompletedAt: timestamp("processing_completed_at"),
  
  // Enhanced Tag Strategy - PRD v2.3
  rawTagInsights: text("raw_tag_insights").array(), // Freeform phrases captured during AI parsing
});

export const insertProjectDocumentSchema = createInsertSchema(projectDocuments).pick({
  projectId: true,
  fileName: true,
  filePath: true,
  fileSize: true,
  fileType: true,
  documentType: true,
  description: true,
  uploadedBy: true,
  textContent: true,
  aiExtractedData: true,
  extractionConfidence: true,
  benchmarkData: true,
  processingStatus: true,
  extractedImages: true,
  processingStartedAt: true,
  processingCompletedAt: true,
  rawTagInsights: true,
});

export type InsertProjectDocument = z.infer<typeof insertProjectDocumentSchema>;
export type ProjectDocument = typeof projectDocuments.$inferSelect;

export const projectTags = pgTable("project_tags", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  tagId: integer("tag_id").notNull().references(() => tags.id),
});

export const insertProjectTagSchema = createInsertSchema(projectTags).pick({
  projectId: true,
  tagId: true,
});

export type InsertProjectTag = z.infer<typeof insertProjectTagSchema>;
export type ProjectTag = typeof projectTags.$inferSelect;

// Multi-role project requirements table
export const projectRoleRequirements = pgTable("project_role_requirements", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  role: text("role").$type<UserRole>().notNull(),
  quantityNeeded: integer("quantity_needed").default(1),
  specificRequirements: text("specific_requirements"),
  budgetMin: integer("budget_min"),
  budgetMax: integer("budget_max"),
  experienceLevelRequired: text("experience_level_required"),
  requiredSkills: jsonb("required_skills").$type<string[]>().default([]),
  niceToHaveSkills: jsonb("nice_to_have_skills").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProjectRoleRequirementSchema = createInsertSchema(projectRoleRequirements).pick({
  projectId: true,
  role: true,
  quantityNeeded: true,
  specificRequirements: true,
  budgetMin: true,
  budgetMax: true,
  experienceLevelRequired: true,
  requiredSkills: true,
  niceToHaveSkills: true,
});

export type InsertProjectRoleRequirement = z.infer<typeof insertProjectRoleRequirementSchema>;
export type ProjectRoleRequirement = typeof projectRoleRequirements.$inferSelect;

// Generic availability for any creative role
export const creativeAvailabilityChecks = pgTable("creative_availability_checks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  userId: integer("user_id").notNull().references(() => users.id),
  role: text("role").$type<UserRole>().notNull(),
  status: text("status").default("pending"),
  requestSentAt: timestamp("request_sent_at"),
  responseReceivedAt: timestamp("response_received_at"),
  message: text("message"),
  creativeResponse: text("creative_response"),
  hasCalendarConflict: boolean("has_calendar_conflict").default(false),
  conflictDates: jsonb("conflict_dates").$type<string[]>(),
  responseDeadline: timestamp("response_deadline"),
  remindersSent: integer("reminders_sent").default(0),
  lastReminderSent: timestamp("last_reminder_sent"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCreativeAvailabilityCheckSchema = createInsertSchema(creativeAvailabilityChecks).pick({
  projectId: true,
  userId: true,
  role: true,
  status: true,
  requestSentAt: true,
  responseReceivedAt: true,
  message: true,
  creativeResponse: true,
  hasCalendarConflict: true,
  conflictDates: true,
  responseDeadline: true,
  remindersSent: true,
  lastReminderSent: true,
});

export type InsertCreativeAvailabilityCheck = z.infer<typeof insertCreativeAvailabilityCheckSchema>;
export type CreativeAvailabilityCheck = typeof creativeAvailabilityChecks.$inferSelect;

// Legacy status types - kept for backward compatibility
export const availabilityStatuses = ["available", "unavailable", "tentative"] as const;
export type LegacyAvailabilityStatus = typeof availabilityStatuses[number];

export const interestStatuses = ["interested", "not_interested", "no_response"] as const;
export type InterestStatus = typeof interestStatuses[number];

// Director Project Interests table (Step 4)
export const directorProjectInterests = pgTable("director_project_interests", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  availabilityStatus: text("availability_status").$type<LegacyAvailabilityStatus>().default("tentative"),
  interestStatus: text("interest_status").$type<InterestStatus>().default("no_response"),
  responseDate: timestamp("response_date"),
  invitationSentDate: timestamp("invitation_sent_date"),
  followUpSentDate: timestamp("follow_up_sent_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // Additional timeframe information
  availableFrom: date("available_from"),
  availableTo: date("available_to"),
  additionalNotes: text("additional_notes"),
});

export const insertDirectorProjectInterestSchema = createInsertSchema(directorProjectInterests).pick({
  projectId: true,
  directorId: true,
  availabilityStatus: true,
  interestStatus: true,
  responseDate: true,
  invitationSentDate: true,
  followUpSentDate: true,
  availableFrom: true,
  availableTo: true,
  additionalNotes: true,
});

export type InsertDirectorProjectInterest = z.infer<typeof insertDirectorProjectInterestSchema>;
export type DirectorProjectInterest = typeof directorProjectInterests.$inferSelect;

// Shortlist table
export const shortlists = pgTable("shortlists", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  matchScore: real("match_score"),
  selected: boolean("selected").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  // New fields for tracking director notification and commitment (Step 8)
  notificationSentDate: timestamp("notification_sent_date"),
  commitmentConfirmed: boolean("commitment_confirmed").default(false),
  commitmentDate: timestamp("commitment_date"),
  treatmentDeadline: timestamp("treatment_deadline"),
  // Selection process fields (Step 12-13)
  isWinner: boolean("is_winner").default(false),
  selectionDate: timestamp("selection_date"),
  notifiedOfSelection: boolean("notified_of_selection").default(false),
  notificationDate: timestamp("notification_date"),
  feedbackProvided: boolean("feedback_provided").default(false),
  selectionRationale: text("selection_rationale"),
});

export const insertShortlistSchema = createInsertSchema(shortlists).pick({
  projectId: true,
  directorId: true,
  matchScore: true,
  selected: true,
  notificationSentDate: true,
  commitmentConfirmed: true,
  commitmentDate: true,
  treatmentDeadline: true,
  isWinner: true,
  selectionDate: true,
  notifiedOfSelection: true,
  notificationDate: true,
  feedbackProvided: true,
  selectionRationale: true,
});

export type InsertShortlist = z.infer<typeof insertShortlistSchema>;
export type Shortlist = typeof shortlists.$inferSelect;

// Messages table
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  fromUserId: integer("from_user_id").notNull().references(() => users.id),
  toUserId: integer("to_user_id").notNull().references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  read: boolean("read").default(false),
  flagged: boolean("flagged").default(false),
  moderated: boolean("moderated").default(false),
  messageType: text("message_type").default("standard"),
  actionUrl: text("action_url"),
  // OneSignal notification tracking
  notificationSent: boolean("notification_sent").default(false),
  notificationSentAt: timestamp("notification_sent_at"),
  notificationId: text("notification_id"),
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  fromUserId: true,
  toUserId: true,
  projectId: true,
  content: true,
  messageType: true,
  actionUrl: true,
});

export const directorAvailability = pgTable("director_availability", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  status: text("status").default("pending").notNull(), // pending, available, unavailable
  responseDate: timestamp("response_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  notes: text("notes"),
});

export const insertDirectorAvailabilitySchema = createInsertSchema(directorAvailability).pick({
  projectId: true,
  directorId: true,
  status: true,
  notes: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertDirectorAvailability = z.infer<typeof insertDirectorAvailabilitySchema>;
export type DirectorAvailability = typeof directorAvailability.$inferSelect;

// Director Unavailable Dates table - for general availability calendar
export const directorUnavailableDates = pgTable("director_unavailable_dates", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDirectorUnavailableDateSchema = createInsertSchema(directorUnavailableDates).pick({
  directorId: true,
  startDate: true,
  endDate: true,
  reason: true,
});

export type InsertDirectorUnavailableDate = z.infer<typeof insertDirectorUnavailableDateSchema>;
export type DirectorUnavailableDate = typeof directorUnavailableDates.$inferSelect;

// Photographer Unavailable Dates table - for general availability calendar
export const photographerUnavailableDates = pgTable("photographer_unavailable_dates", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPhotographerUnavailableDateSchema = createInsertSchema(photographerUnavailableDates).pick({
  photographerId: true,
  startDate: true,
  endDate: true,
  reason: true,
});

export type InsertPhotographerUnavailableDate = z.infer<typeof insertPhotographerUnavailableDateSchema>;
export type PhotographerUnavailableDate = typeof photographerUnavailableDates.$inferSelect;

// Editor Unavailable Dates table - for general availability calendar
export const editorUnavailableDates = pgTable("editor_unavailable_dates", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertEditorUnavailableDateSchema = createInsertSchema(editorUnavailableDates).pick({
  editorId: true,
  startDate: true,
  endDate: true,
  reason: true,
});

export type InsertEditorUnavailableDate = z.infer<typeof insertEditorUnavailableDateSchema>;
export type EditorUnavailableDate = typeof editorUnavailableDates.$inferSelect;

// Creator Unavailable Dates table - for general availability calendar
export const creatorUnavailableDates = pgTable("creator_unavailable_dates", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCreatorUnavailableDateSchema = createInsertSchema(creatorUnavailableDates).pick({
  creatorId: true,
  startDate: true,
  endDate: true,
  reason: true,
});

export type InsertCreatorUnavailableDate = z.infer<typeof insertCreatorUnavailableDateSchema>;
export type CreatorUnavailableDate = typeof creatorUnavailableDates.$inferSelect;

// Treatment submission table
export const treatments = pgTable("treatments", {
  id: serial("id").primaryKey(),
  shortlistId: integer("shortlist_id").notNull().references(() => shortlists.id),
  content: text("content").notNull(),
  attachments: jsonb("attachments").$type<string[]>(),
  status: text("status").notNull().default("submitted"), // submitted, approved, rejected
  feedback: text("feedback"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  // Additional fields for client review process (Step 11)
  reviewedByClient: boolean("reviewed_by_client").default(false),
  reviewDate: timestamp("review_date"),
  clientNotes: text("client_notes"),
});

export const insertTreatmentSchema = createInsertSchema(treatments).pick({
  shortlistId: true,
  content: true,
  attachments: true,
  status: true,
  feedback: true,
  reviewedByClient: true,
  reviewDate: true,
  clientNotes: true,
});

export type InsertTreatment = z.infer<typeof insertTreatmentSchema>;
export type Treatment = typeof treatments.$inferSelect;

// Treatment Evaluation table (Step 11)
export const treatmentEvaluations = pgTable("treatment_evaluations", {
  id: serial("id").primaryKey(),
  treatmentId: integer("treatment_id").notNull().references(() => treatments.id),
  userId: integer("user_id").notNull().references(() => users.id), // who submitted the evaluation (client or admin)
  creativeScore: integer("creative_score"), // 1-10 rating
  feasibilityScore: integer("feasibility_score"), // 1-10 rating
  alignmentScore: integer("alignment_score"), // 1-10 rating
  overallScore: integer("overall_score"), // 1-10 rating
  comments: text("comments"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTreatmentEvaluationSchema = createInsertSchema(treatmentEvaluations).pick({
  treatmentId: true,
  userId: true,
  creativeScore: true,
  feasibilityScore: true,
  alignmentScore: true,
  overallScore: true,
  comments: true,
});

export type InsertTreatmentEvaluation = z.infer<typeof insertTreatmentEvaluationSchema>;
export type TreatmentEvaluation = typeof treatmentEvaluations.$inferSelect;

// Project Timeline Metrics table (Step 14)
export const projectMetrics = pgTable("project_metrics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  // Timeline metrics
  briefSubmissionDate: timestamp("brief_submission_date"),
  aiMatchingDate: timestamp("ai_matching_date"),
  adminReviewDate: timestamp("admin_review_date"),
  clientShortlistDate: timestamp("client_shortlist_date"),
  treatmentsReceivedDate: timestamp("treatments_received_date"),
  winnerSelectedDate: timestamp("winner_selected_date"),
  projectCompletedDate: timestamp("project_completed_date"),
  // Process metrics
  totalDirectorsMatched: integer("total_directors_matched"),
  totalDirectorsInterested: integer("total_directors_interested"),
  totalDirectorsShortlisted: integer("total_directors_shortlisted"),
  totalTreatmentsSubmitted: integer("total_treatments_submitted"),
  // Outcome metrics
  clientSatisfactionScore: integer("client_satisfaction_score"), // 1-10 rating
  directorSatisfactionScore: integer("director_satisfaction_score"), // 1-10 rating
  projectSuccessNotes: text("project_success_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProjectMetricsSchema = createInsertSchema(projectMetrics).pick({
  projectId: true,
  briefSubmissionDate: true,
  aiMatchingDate: true,
  adminReviewDate: true,
  clientShortlistDate: true,
  treatmentsReceivedDate: true,
  winnerSelectedDate: true,
  projectCompletedDate: true,
  totalDirectorsMatched: true,
  totalDirectorsInterested: true,
  totalDirectorsShortlisted: true,
  totalTreatmentsSubmitted: true,
  clientSatisfactionScore: true,
  directorSatisfactionScore: true,
  projectSuccessNotes: true,
});

export type InsertProjectMetrics = z.infer<typeof insertProjectMetricsSchema>;
export type ProjectMetrics = typeof projectMetrics.$inferSelect;

// AI Matching Configuration table for tiered batching (defined later in schema)

// AI Matching Results table for storing batch results
export const aiMatchingResults = pgTable("ai_matching_results", {
  id: serial("id").primaryKey(),
  configurationId: integer("configuration_id").notNull(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  batchNumber: integer("batch_number").notNull(),
  matchScore: numeric("match_score", { precision: 3, scale: 2 }).notNull(),
  confidenceLevel: text("confidence_level").$type<"high" | "medium" | "low">().notNull(),
  reasoning: text("reasoning"),
  matchFactors: jsonb("match_factors").$type<string[]>(),
  processingTime: integer("processing_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_ai_matching_results_project_director").on(table.projectId, table.directorId),
  index("idx_ai_matching_results_configuration").on(table.configurationId),
  index("idx_ai_matching_results_match_score").on(table.matchScore),
]);

export const insertAiMatchingResultSchema = createInsertSchema(aiMatchingResults).pick({
  configurationId: true,
  projectId: true,
  directorId: true,
  batchNumber: true,
  matchScore: true,
  confidenceLevel: true,
  reasoning: true,
  matchFactors: true,
  processingTime: true,
});

export type InsertAiMatchingResult = z.infer<typeof insertAiMatchingResultSchema>;
export type AiMatchingResult = typeof aiMatchingResults.$inferSelect;

// Director Questionnaire Tables

// Creative style and influences
export const visualStyleOptions = [
  "Cinematic/filmic",
  "Documentary/observational",
  "Highly stylized/design-focused",
  "Naturalistic/authentic",
  "Experimental/avant-garde",
  "Comedy/humorous",
  "Emotionally driven",
  "Narrative-focused",
  "VFX/technically innovative",
  "Minimalist/simple"
] as const;
export type VisualStyleOption = typeof visualStyleOptions[number];

export const influenceAspectOptions = [
  "Visual composition",
  "Storytelling approach",
  "Working with actors",
  "Editing style",
  "Use of music/sound",
  "Production design",
  "Technical innovation",
  "Conceptual thinking"
] as const;
export type InfluenceAspect = typeof influenceAspectOptions[number];

export const directorCreativeStyles = pgTable("director_creative_styles", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  visualStyles: jsonb("visual_styles").$type<VisualStyleOption[]>().notNull(),
  influencingDirectors: jsonb("influencing_directors").$type<string[]>().notNull(),
  influenceAspects: jsonb("influence_aspects").$type<InfluenceAspect[]>().notNull(),
  styleDescription: text("style_description").notNull(),
  influences: text("influences"),
});

export const insertDirectorCreativeStyleSchema = createInsertSchema(directorCreativeStyles).pick({
  directorId: true,
  visualStyles: true,
  influencingDirectors: true,
  influenceAspects: true,
  styleDescription: true,
  influences: true,
});

export type InsertDirectorCreativeStyle = z.infer<typeof insertDirectorCreativeStyleSchema>;
export type DirectorCreativeStyle = typeof directorCreativeStyles.$inferSelect;

// Project preferences
export const projectTypeOptions = [
  "Character-driven narratives",
  "Visually striking/design-focused",
  "Documentary/interview-based",
  "Comedy/humorous",
  "Product demonstration",
  "Celebrity/talent-focused"
] as const;
export type ProjectType = typeof projectTypeOptions[number];

export const projectAvoidanceOptions = [
  "Those with unrealistic timelines",
  "Those with insufficient budget for the concept",
  "Those requiring capabilities outside my expertise",
  "Those with creative direction I disagree with",
  "Those for brands/products I don't support",
  "Those that feel too similar to work I've already done"
] as const;
export type ProjectAvoidance = typeof projectAvoidanceOptions[number];

export const productionScenarioOptions = [
  "Large crew productions",
  "Small, nimble team setups",
  "Studio-controlled environments",
  "Location shooting with natural elements",
  "Working with professional actors",
  "Working with non-actors/real people",
  "Technical/VFX-heavy productions",
  "Spontaneous/reactive shooting situations"
] as const;
export type ProductionScenario = typeof productionScenarioOptions[number];

export const directorProjectPreferences = pgTable("director_project_preferences", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  projectTypeRankings: jsonb("project_type_rankings").$type<Record<ProjectType, number>>().notNull(),
  projectTypesAvoid: jsonb("project_types_avoid").$type<ProjectAvoidance[]>().notNull(),
  productionScenarios: jsonb("production_scenarios").$type<ProductionScenario[]>().notNull(),
});

export const insertDirectorProjectPreferenceSchema = createInsertSchema(directorProjectPreferences).pick({
  directorId: true,
  projectTypeRankings: true,
  projectTypesAvoid: true,
  productionScenarios: true,
});

export type InsertDirectorProjectPreference = z.infer<typeof insertDirectorProjectPreferenceSchema>;
export type DirectorProjectPreference = typeof directorProjectPreferences.$inferSelect;

// Working style
export const directingStyleOptions = [
  "Highly preparatory - extensive storyboarding and planning",
  "Balanced - planned but open to organic discoveries",
  "Improvisational - minimal pre-planning, discover on set",
  "Collaborative - heavily involve crew and talent in creative decisions",
  "Visionary - strong predetermined vision I execute precisely"
] as const;
export type DirectingStyle = typeof directingStyleOptions[number];

export const talentApproachOptions = [
  "I prefer avoiding non-professionals when possible",
  "I use careful casting and minimal dialogue",
  "I spend extensive time making them comfortable",
  "I create controlled environments for authentic moments",
  "I thrive capturing authentic moments with real people"
] as const;
export type TalentApproach = typeof talentApproachOptions[number];

export const clientCollaborationOptions = [
  "I prefer clear boundaries - they define goals, I execute creative",
  "I invite deep collaboration throughout the process",
  "I present options and guide them to the best solution",
  "I educate clients and manage expectations actively",
  "I adapt my approach based on the client's experience"
] as const;
export type ClientCollaboration = typeof clientCollaborationOptions[number];

export const directorWorkingStyles = pgTable("director_working_styles", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  directingStyle: text("directing_style").$type<DirectingStyle>().notNull(),
  talentApproach: text("talent_approach").$type<TalentApproach>().notNull(),
  clientCollaboration: text("client_collaboration").$type<ClientCollaboration>().notNull(),
});

export const insertDirectorWorkingStyleSchema = createInsertSchema(directorWorkingStyles).pick({
  directorId: true,
  directingStyle: true,
  talentApproach: true,
  clientCollaboration: true,
});

export type InsertDirectorWorkingStyle = z.infer<typeof insertDirectorWorkingStyleSchema>;
export type DirectorWorkingStyle = typeof directorWorkingStyles.$inferSelect;

// Career Focus
export const careerFocusOptions = [
  "Expanding into new commercial genres",
  "Refining my unique visual style",
  "Building relationships with higher-tier agencies/brands",
  "Incorporating new technology/techniques",
  "Improving storytelling capabilities",
  "Expanding into longer-form content"
] as const;
export type CareerFocus = typeof careerFocusOptions[number];

export const projectScaleOptions = [
  "Social media/digital content (smaller budgets, faster turnaround)",
  "Mid-range commercials (moderate budgets, standard production)",
  "High-end commercials (larger budgets, extensive production)",
  "Any scale - I adjust my approach to the project needs"
] as const;
export type ProjectScale = typeof projectScaleOptions[number];

export const directorCareerFocus = pgTable("director_career_focus", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  developmentAreas: jsonb("development_areas").$type<CareerFocus[]>().notNull(),
  projectScalePreference: text("project_scale_preference").$type<ProjectScale>().notNull(),
});

export const insertDirectorCareerFocusSchema = createInsertSchema(directorCareerFocus).pick({
  directorId: true,
  developmentAreas: true,
  projectScalePreference: true,
});

export type InsertDirectorCareerFocus = z.infer<typeof insertDirectorCareerFocusSchema>;
export type DirectorCareerFocus = typeof directorCareerFocus.$inferSelect;

// Open-ended responses
export const directorOpenEndedResponses = pgTable("director_open_ended_responses", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  directorMotivation: text("director_motivation").notNull(),
  commercialSuccessDefinition: text("commercial_success_definition").notNull(),
  reelSelectionCriteria: text("reel_selection_criteria").notNull(),
  problemSolvingExample: text("problem_solving_example").notNull(),
  preferredBriefType: text("preferred_brief_type").notNull(),
  visualStorytellingApproach: text("visual_storytelling_approach").notNull(),
  uniqueDirectorialQuality: text("unique_directorial_quality").notNull(),
});

export const insertDirectorOpenEndedResponseSchema = createInsertSchema(directorOpenEndedResponses).pick({
  directorId: true,
  directorMotivation: true,
  commercialSuccessDefinition: true,
  reelSelectionCriteria: true,
  problemSolvingExample: true,
  preferredBriefType: true,
  visualStorytellingApproach: true,
  uniqueDirectorialQuality: true,
});

export type InsertDirectorOpenEndedResponse = z.infer<typeof insertDirectorOpenEndedResponseSchema>;
export type DirectorOpenEndedResponse = typeof directorOpenEndedResponses.$inferSelect;

// Enhanced Visual Style Options for Multi-Role System
export const VISUAL_STYLES = {
  common: [
    "Cinematic",
    "Authentic/Documentary", 
    "Stylized",
    "Minimalist",
    "Abstract/Experimental",
    "Comedy/Humorous",
    "Narrative-driven",
    "Technical/VFX-heavy",
    "Fashion/Beauty",
    "Performance-focused"
  ],
  creator: [
    "Lifestyle",
    "User-Generated Style",
    "Educational/How-to",
    "Vlog/Personal"
  ],
  photographer: [
    "Editorial",
    "Commercial",
    "Portrait", 
    "Product"
  ],
  editor: [
    "Fast-paced/Dynamic",
    "Smooth/Seamless",
    "Rhythmic/Musical",
    "Montage"
  ],
  director: []
} as const;

// Content niches for creators
export const CONTENT_NICHES = [
  "Fashion & Style",
  "Beauty & Makeup",
  "Fitness & Wellness",
  "Food & Cooking",
  "Travel & Adventure",
  "Tech & Gaming",
  "Comedy & Entertainment",
  "Education & How-to",
  "Lifestyle & Vlog",
  "Business & Entrepreneurship"
] as const;

// Software proficiency for editors
export const EDITING_SOFTWARE = [
  "Adobe Premiere Pro",
  "Final Cut Pro",
  "DaVinci Resolve",
  "Avid Media Composer",
  "After Effects",
  "Cinema 4D"
] as const;

// Photography specialties
export const PHOTOGRAPHY_SPECIALTIES = [
  "Fashion",
  "Beauty",
  "Product",
  "Lifestyle",
  "Food & Beverage",
  "Automotive",
  "Architecture",
  "Portrait",
  "Event"
] as const;

// User profiles table to track questionnaire roles
export const userProfiles = pgTable("user_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique().references(() => users.id),
  role: text("role").$type<QuestionnaireUserRole>().notNull(),
  completionStatus: integer("completion_status").default(0),
  isActive: boolean("is_active").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertUserProfile = typeof userProfiles.$inferInsert;

// Common availability table for all roles
export const userAvailability = pgTable("user_availability", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  role: text("role").$type<QuestionnaireUserRole>().notNull(),
  regionalExpertise: text("regional_expertise"),
  marketsExperience: text("markets_experience"),
  territoriesUnavailable: text("territories_unavailable"),
  travelAvailability: boolean("travel_availability").default(true),
  typicalDayRate: text("typical_day_rate"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_user_availability_unique").on(table.userId, table.role),
]);

export type UserAvailability = typeof userAvailability.$inferSelect;
export type InsertUserAvailability = typeof userAvailability.$inferInsert;

// Common integrations table for all roles
export const userIntegrations = pgTable("user_integrations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  role: text("role").$type<QuestionnaireUserRole>().notNull(),
  spotifyConnected: boolean("spotify_connected").default(false),
  spotifyData: jsonb("spotify_data"),
  instagramConnected: boolean("instagram_connected").default(false),
  instagramData: jsonb("instagram_data"),
  tiktokConnected: boolean("tiktok_connected").default(false),
  tiktokData: jsonb("tiktok_data"),
  youtubeConnected: boolean("youtube_connected").default(false),
  youtubeData: jsonb("youtube_data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_user_integrations_unique").on(table.userId, table.role),
]);

export type UserIntegrations = typeof userIntegrations.$inferSelect;
export type InsertUserIntegrations = typeof userIntegrations.$inferInsert;

// CREATOR TABLES
export const creatorQuestionnaires = pgTable("creator_questionnaires", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  basicInfoId: integer("basic_info_id").references(() => creatorBasicInfo.id),
  creativeStyleId: integer("creative_style_id").references(() => creatorCreativeStyles.id),
  projectPreferenceId: integer("project_preference_id").references(() => creatorProjectPreferences.id),
  workingStyleId: integer("working_style_id").references(() => creatorWorkingStyles.id),
  careerFocusId: integer("career_focus_id").references(() => creatorCareerFocus.id),
  openEndedResponseId: integer("open_ended_response_id").references(() => creatorOpenEndedResponses.id),
  professionalLinksData: jsonb("professional_links_data"),
  creativeStyleData: jsonb("creative_style_data"),
  projectPreferencesData: jsonb("project_preferences_data"),
  workingStyleData: jsonb("working_style_data"),
  careerFocusData: jsonb("career_focus_data"),
  availabilityData: jsonb("availability_data"),
  openEndedData: jsonb("open_ended_data"),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  completionPercentage: integer("completion_percentage").default(0),
  embeddings: jsonb("embeddings"),
});

export type CreatorQuestionnaire = typeof creatorQuestionnaires.$inferSelect;
export type InsertCreatorQuestionnaire = typeof creatorQuestionnaires.$inferInsert;

export const creatorBasicInfo = pgTable("creator_basic_info", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  profilePhoto: text("profile_photo"),
  eligibleUS: text("eligible_us"),
  eligibilityDetails: text("eligibility_details"),
  yearsExperience: text("years_experience"),
  currentlyRepresented: text("currently_represented"),
  representationDetails: text("representation_details"),
  unionAffiliations: text("union_affiliations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorBasicInfo = typeof creatorBasicInfo.$inferSelect;
export type InsertCreatorBasicInfo = typeof creatorBasicInfo.$inferInsert;

export const creatorProfessionalLinks = pgTable("creator_professional_links", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  website: text("website"),
  instagram: text("instagram"),
  tiktok: text("tiktok"),
  youtube: text("youtube"),
  linkedin: text("linkedin"),
  otherLinks: jsonb("other_links"),
  notableBrands: text("notable_brands"),
  awardsRecognition: text("awards_recognition"),
  selectedAwards: jsonb("selected_awards").$type<string[]>().default([]),
  followerMetrics: jsonb("follower_metrics"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorProfessionalLinks = typeof creatorProfessionalLinks.$inferSelect;
export type InsertCreatorProfessionalLinks = typeof creatorProfessionalLinks.$inferInsert;

export const creatorCreativeStyles = pgTable("creator_creative_styles", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  visualStyles: jsonb("visual_styles").$type<string[]>().default([]),
  contentNiches: jsonb("content_niches").$type<string[]>().default([]),
  contentFormats: jsonb("content_formats").$type<string[]>().default([]),
  colorPalettes: jsonb("color_palettes").$type<string[]>().default([]),
  visualInfluences: jsonb("visual_influences").$type<string[]>().default([]),
  influencingCreators: jsonb("influencing_creators").$type<string[]>().default([]),
  referenceLinks: text("reference_links"),
  styleDescription: text("style_description"),
  audienceDemographics: text("audience_demographics"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorCreativeStyle = typeof creatorCreativeStyles.$inferSelect;
export type InsertCreatorCreativeStyle = typeof creatorCreativeStyles.$inferInsert;

export const creatorProjectPreferences = pgTable("creator_project_preferences", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  projectTypeRankings: jsonb("project_type_rankings"),
  brandCollaborationPreferences: jsonb("brand_collaboration_preferences").$type<string[]>().default([]),
  projectTypesAvoid: jsonb("project_types_avoid").$type<string[]>().default([]),
  projectScalePreference: text("project_scale_preference"),
  contentExclusivity: text("content_exclusivity"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorProjectPreference = typeof creatorProjectPreferences.$inferSelect;
export type InsertCreatorProjectPreference = typeof creatorProjectPreferences.$inferInsert;

export const creatorWorkingStyles = pgTable("creator_working_styles", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  contentPlanningStyle: text("content_planning_style"),
  brandGuidelinesApproach: text("brand_guidelines_approach"),
  clientCollaboration: text("client_collaboration"),
  revisionApproach: text("revision_approach"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorWorkingStyle = typeof creatorWorkingStyles.$inferSelect;
export type InsertCreatorWorkingStyle = typeof creatorWorkingStyles.$inferInsert;

export const creatorCareerFocus = pgTable("creator_career_focus", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  developmentAreas: jsonb("development_areas").$type<string[]>().default([]),
  growthStrategy: text("growth_strategy"),
  monetizationGoals: text("monetization_goals"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorCareerFocus = typeof creatorCareerFocus.$inferSelect;
export type InsertCreatorCareerFocus = typeof creatorCareerFocus.$inferInsert;

export const creatorOpenEndedResponses = pgTable("creator_open_ended_responses", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  personalCreativeProcess: text("personal_creative_process"),
  uniqueStrengths: text("unique_strengths"),
  idealProjectDescription: text("ideal_project_description"),
  creativeChallenges: text("creative_challenges"),
  additionalInformation: text("additional_information"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type CreatorOpenEndedResponse = typeof creatorOpenEndedResponses.$inferSelect;
export type InsertCreatorOpenEndedResponse = typeof creatorOpenEndedResponses.$inferInsert;



// Director Basic Info Table (matching other roles)
export const directorBasicInfo = pgTable("director_basic_info", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  profilePhoto: text("profile_photo"),
  eligibleUS: text("eligible_us"),
  eligibilityDetails: text("eligibility_details"),
  yearsExperience: text("years_experience"),
  currentlyRepresented: text("currently_represented"),
  representationDetails: text("representation_details"),
  unionAffiliations: text("union_affiliations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type DirectorBasicInfo = typeof directorBasicInfo.$inferSelect;
export type InsertDirectorBasicInfo = typeof directorBasicInfo.$inferInsert;

export const insertDirectorBasicInfoSchema = createInsertSchema(directorBasicInfo).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Main questionnaire table linking all responses
export const directorQuestionnaires = pgTable("director_questionnaires", {
  id: serial("id").primaryKey(),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  basicInfoId: integer("basic_info_id").references(() => directorBasicInfo.id),
  creativeStyleId: integer("creative_style_id").references(() => directorCreativeStyles.id),
  projectPreferenceId: integer("project_preference_id").references(() => directorProjectPreferences.id),
  workingStyleId: integer("working_style_id").references(() => directorWorkingStyles.id),
  careerFocusId: integer("career_focus_id").references(() => directorCareerFocus.id),
  openEndedResponseId: integer("open_ended_response_id").references(() => directorOpenEndedResponses.id),
  professionalLinksData: jsonb("professional_links_data"), // Store professional links data
  projectPreferencesData: jsonb("project_preferences_data"), // Store project preferences data
  workingStyleData: jsonb("working_style_data"), // Store working style data
  careerFocusData: jsonb("career_focus_data"), // Store career focus data
  availabilityData: jsonb("availability_data"), // Store availability data
  openEndedData: jsonb("open_ended_data"), // Store open-ended responses data
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  completionPercentage: integer("completion_percentage").default(0),
  embeddings: jsonb("embeddings"), // Store the vector embeddings from OpenAI
});

export const insertDirectorQuestionnaireSchema = createInsertSchema(directorQuestionnaires).pick({
  directorId: true,
  creativeStyleId: true,
  projectPreferenceId: true,
  workingStyleId: true,
  careerFocusId: true,
  openEndedResponseId: true,
  professionalLinksData: true,
  projectPreferencesData: true,
  workingStyleData: true,
  completedAt: true,
  completionPercentage: true,
  embeddings: true,
});

export type InsertDirectorQuestionnaire = z.infer<typeof insertDirectorQuestionnaireSchema>;
export type DirectorQuestionnaire = typeof directorQuestionnaires.$inferSelect;

// Team Member tables for client organization collaboration
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  clientProfileId: integer("client_profile_id").notNull().references(() => clientProfiles.id),
  role: text("role").notNull(),
  permissions: jsonb("permissions").$type<string[]>().default([]),
  invitedBy: integer("invited_by").references(() => users.id),
  invitedAt: timestamp("invited_at").defaultNow().notNull(),
  invitationAccepted: boolean("invitation_accepted").default(false),
  invitationAcceptedAt: timestamp("invitation_accepted_at"),
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).pick({
  userId: true,
  clientProfileId: true,
  role: true,
  permissions: true,
  invitedBy: true,
});

export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type TeamMember = typeof teamMembers.$inferSelect;

// Feedback types
export const feedbackTypes = ["thumbs_up", "thumbs_down", "neutral"] as const;
export type FeedbackType = typeof feedbackTypes[number];

// Director Reel Feedback table
export const reelFeedback = pgTable("reel_feedback", {
  id: serial("id").primaryKey(),
  directorProfileId: integer("director_profile_id").notNull().references(() => directorProfiles.id),
  userId: integer("user_id").notNull().references(() => users.id),
  projectId: integer("project_id").references(() => projects.id),
  feedbackType: text("feedback_type").$type<FeedbackType>().notNull(),
  notes: text("notes"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertReelFeedbackSchema = createInsertSchema(reelFeedback).pick({
  directorProfileId: true,
  userId: true,
  projectId: true,
  feedbackType: true, 
  notes: true,
});

export type InsertReelFeedback = z.infer<typeof insertReelFeedbackSchema>;
export type ReelFeedback = typeof reelFeedback.$inferSelect;

// Treatment Feedback table
export const treatmentFeedback = pgTable("treatment_feedback", {
  id: serial("id").primaryKey(),
  treatmentId: integer("treatment_id").notNull().references(() => treatments.id),
  userId: integer("user_id").notNull().references(() => users.id),
  feedbackType: text("feedback_type").$type<FeedbackType>().notNull(),
  notes: text("notes"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const insertTreatmentFeedbackSchema = createInsertSchema(treatmentFeedback).pick({
  treatmentId: true,
  userId: true,
  feedbackType: true,
  notes: true,
});

export type InsertTreatmentFeedback = z.infer<typeof insertTreatmentFeedbackSchema>;
export type TreatmentFeedback = typeof treatmentFeedback.$inferSelect;

// Music Feature Schema Definitions - Unified for All Talent Roles

/**
 * Music Profiles Table (Unified for All Roles)
 * 
 * Stores music preferences for all talent types (directors, photographers, editors, creators), including:
 * - Spotify integration status
 * - Manual preferences (genres, artists, tracks)
 * - Privacy and sharing settings
 * - Personality analysis results
 */
export const musicProfiles = pgTable("music_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id).unique(),
  role: text("role").$type<UserRole>().notNull(),
  
  // Spotify integration
  spotifyConnected: boolean("spotify_connected").default(false),
  spotifyUserId: text("spotify_user_id"),
  spotifyRefreshToken: text("spotify_refresh_token"),
  
  // Manual preferences
  genres: jsonb("genres").$type<string[]>().default([]),
  artists: jsonb("artists").$type<string[]>().default([]),
  tracks: jsonb("tracks").$type<{id: string, name: string, artist: string, album: string}[]>().default([]),
  
  // Privacy settings
  shareMusicProfile: boolean("share_music_profile").default(false),
  allowDataCollection: boolean("allow_data_collection").default(true),
  
  // Stored Personality Analysis Results
  personalityAnalysis: jsonb("personality_analysis").$type<{
    creativity: {
      score: number;
      traits: string[];
      description: string;
    };
    energy: {
      score: number;
      description: string;
    };
    mood: {
      primary: string;
      secondary: string;
      description: string;
    };
    workingStyle: {
      type: string;
      description: string;
      recommendations: string[];
    };
    summary: string;
  }>(),
  personalityAnalysisGeneratedAt: timestamp("personality_analysis_generated_at"),
  
  // Timestamps
  lastUpdated: timestamp("last_updated").defaultNow(),
  lastAnalyzed: timestamp("last_analyzed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  roleIdx: index("music_profiles_role_idx").on(table.role),
  userIdIdx: index("music_profiles_user_id_idx").on(table.userId),
}));

export const insertMusicProfileSchema = createInsertSchema(musicProfiles).omit({
  id: true,
  lastUpdated: true,
  createdAt: true,
});

export type InsertMusicProfile = z.infer<typeof insertMusicProfileSchema>;
export type MusicProfile = typeof musicProfiles.$inferSelect;

/**
 * Music Analyses Table (Unified for All Roles)
 * 
 * Stores the analysis of music preferences for all talent types, including:
 * - Personality traits inferred from music (Big Five)
 * - Musical dimensions (tempo, energy, valence)
 * - Audio feature analysis
 * - Lyrical themes
 * - Working style insights
 */
export const musicAnalyses = pgTable("music_analyses", {
  id: serial("id").primaryKey(),
  profileId: integer("profile_id").notNull().references(() => musicProfiles.id).unique(),
  
  // Big Five personality traits (0-1 scale)
  openness: numeric("openness", { precision: 3, scale: 2 }),
  conscientiousness: numeric("conscientiousness", { precision: 3, scale: 2 }),
  extraversion: numeric("extraversion", { precision: 3, scale: 2 }),
  agreeableness: numeric("agreeableness", { precision: 3, scale: 2 }),
  neuroticism: numeric("neuroticism", { precision: 3, scale: 2 }),
  
  // Musical dimensions
  musicalDimensions: jsonb("musical_dimensions").$type<string[]>().default([]),
  
  // Audio features (averages)
  avgTempo: numeric("avg_tempo", { precision: 5, scale: 2 }),
  avgEnergy: numeric("avg_energy", { precision: 3, scale: 2 }),
  avgValence: numeric("avg_valence", { precision: 3, scale: 2 }),
  avgAcousticness: numeric("avg_acousticness", { precision: 3, scale: 2 }),
  
  // Lyrical themes
  lyricalThemes: jsonb("lyrical_themes").$type<string[]>().default([]),
  
  // Working style insights (from AI analysis)
  workingStyle: jsonb("working_style").$type<{
    type: string;
    description: string;
    recommendations: string[];
    creativeSummary?: string;
  }>(),
  
  // Analysis metadata
  analysisDate: timestamp("analysis_date").defaultNow().notNull(),
  analysisVersion: text("analysis_version").default("2.0"),
  confidenceScore: numeric("confidence_score", { precision: 3, scale: 2 }),
});

export const insertMusicAnalysisSchema = createInsertSchema(musicAnalyses).omit({
  id: true,
  analysisDate: true,
});

export type InsertMusicAnalysis = z.infer<typeof insertMusicAnalysisSchema>;
export type MusicAnalysis = typeof musicAnalyses.$inferSelect;

/**
 * Project Music References Table
 * 
 * Allows clients to specify music references for their project, including:
 * - References to artists that represent the desired commercial feel
 * - References to specific songs that capture the desired mood/tone
 * - General music style preferences for the project
 */
export const projectMusicReferences = pgTable("project_music_references", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id).unique(),
  
  // Music references
  artistReferences: jsonb("artist_references").$type<string[]>().default([]),
  songReferences: jsonb("song_references").$type<{title: string, artist: string, link?: string}[]>().default([]),
  
  // Music style preferences
  musicStyles: jsonb("music_styles").$type<string[]>().default([]),
  musicMood: text("music_mood"),
  musicTempo: text("music_tempo"),
  
  // Free text descriptions
  musicNotes: text("music_notes"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProjectMusicReferenceSchema = createInsertSchema(projectMusicReferences).pick({
  projectId: true,
  artistReferences: true,
  songReferences: true,
  musicStyles: true,
  musicMood: true,
  musicTempo: true,
  musicNotes: true,
});

export type InsertProjectMusicReference = z.infer<typeof insertProjectMusicReferenceSchema>;
export type ProjectMusicReference = typeof projectMusicReferences.$inferSelect;

/**
 * Music Compatibility Score Table
 * 
 * Stores the music-based compatibility scores between talent and projects:
 * - Overall compatibility score
 * - Component scores (personality match, style match, mood match)
 * - Explanation of the compatibility analysis
 */
export const musicCompatibilityScores = pgTable("music_compatibility_scores", {
  id: serial("id").primaryKey(),
  musicProfileId: integer("music_profile_id").notNull().references(() => musicProfiles.id),
  projectId: integer("project_id").notNull().references(() => projects.id),
  
  // Compatibility scores (0-1 scale)
  overallScore: numeric("overall_score", { precision: 3, scale: 2 }),
  personalityMatchScore: numeric("personality_match_score", { precision: 3, scale: 2 }),
  styleMatchScore: numeric("style_match_score", { precision: 3, scale: 2 }),
  moodMatchScore: numeric("mood_match_score", { precision: 3, scale: 2 }),
  
  // Explanation
  compatibilityExplanation: text("compatibility_explanation"),
  
  // Timestamp
  calculatedAt: timestamp("calculated_at").defaultNow().notNull(),
});

export const insertMusicCompatibilityScoreSchema = createInsertSchema(musicCompatibilityScores).omit({
  id: true,
  calculatedAt: true,
});

export type InsertMusicCompatibilityScore = z.infer<typeof insertMusicCompatibilityScoreSchema>;
export type MusicCompatibilityScore = typeof musicCompatibilityScores.$inferSelect;

// Feature flags table
export const featureFlags = pgTable("feature_flags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  enabled: boolean("enabled").default(false),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertFeatureFlagSchema = createInsertSchema(featureFlags).pick({
  name: true,
  enabled: true,
  description: true,
});

export type InsertFeatureFlag = z.infer<typeof insertFeatureFlagSchema>;
export type FeatureFlag = typeof featureFlags.$inferSelect;

// Curation related tables

// Director curation status types
export const curationStatusTypes = ["added", "removed", "unchanged"] as const;
export type CurationStatusType = typeof curationStatusTypes[number];

// Director curation status
export const directorCurationStatus = pgTable("director_curation_status", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  directorName: text("director_name").notNull(),
  status: text("status").$type<CurationStatusType>().notNull(),
  reason: text("reason").notNull(),
  curatorId: integer("curator_id").notNull().references(() => users.id),
  curatedAt: timestamp("curated_at").defaultNow().notNull(),
});

export const insertDirectorCurationStatusSchema = createInsertSchema(directorCurationStatus).pick({
  projectId: true,
  directorId: true,
  directorName: true,
  status: true,
  reason: true,
  curatorId: true,
  curatedAt: true,
});

export type InsertDirectorCurationStatus = z.infer<typeof insertDirectorCurationStatusSchema>;
export type DirectorCurationStatus = typeof directorCurationStatus.$inferSelect;

// Curation notes
export const curationNotes = pgTable("curation_notes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").references(() => directorProfiles.id),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  curatorId: integer("curator_id").notNull().references(() => users.id),
  curatorName: text("curator_name").notNull(),
});

export const insertCurationNoteSchema = createInsertSchema(curationNotes).pick({
  projectId: true,
  directorId: true,
  note: true,
  curatorId: true,
  curatorName: true,
  createdAt: true,
});

export type InsertCurationNote = z.infer<typeof insertCurationNoteSchema>;
export type CurationNote = typeof curationNotes.$inferSelect;

// Curation metrics
export const curationMetrics = pgTable("curation_metrics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id).unique(),
  total: integer("total").notNull().default(0),
  addedCount: integer("added_count").notNull().default(0),
  removedCount: integer("removed_count").notNull().default(0),
  lastCuratedAt: timestamp("last_curated_at"),
  curatorName: text("curator_name"),
});

export const insertCurationMetricsSchema = createInsertSchema(curationMetrics).pick({
  projectId: true,
  total: true,
  addedCount: true,
  removedCount: true,
  lastCuratedAt: true,
  curatorName: true,
});

export type InsertCurationMetrics = z.infer<typeof insertCurationMetricsSchema>;
export type CurationMetrics = typeof curationMetrics.$inferSelect;

// Table for tracking signature requests for BoldSign integration
export const signatureRequests = pgTable("signature_requests", {
  id: serial("id").primaryKey(),
  documentId: text("document_id").notNull().unique(), // BoldSign document ID
  userId: integer("user_id").references(() => users.id).notNull(),
  userType: text("user_type").notNull(), // 'client' or 'director'
  status: text("status").notNull().default("created"), // created, sent, completed, expired, canceled
  embeddedSigningUrl: text("embedded_signing_url"),
  agreementType: text("agreement_type").notNull(), // 'client' or 'director'
  agreementVersion: text("agreement_version"), // Tracks which version of the agreement was signed
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const insertSignatureRequestSchema = createInsertSchema(signatureRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export type InsertSignatureRequest = z.infer<typeof insertSignatureRequestSchema>;
export type SignatureRequest = typeof signatureRequests.$inferSelect;

// ==================== ONESIGNAL NOTIFICATION SYSTEM (ENHANCED) ====================

// Notification categories based on PRD specifications  
export const notificationCategories = ["project_invitation", "availability_request", "project_award", "agreement_signature", "new_message", "portfolio_update", "system_maintenance", "welcome_message"] as const;
export type NotificationCategory = typeof notificationCategories[number];

// Notification priorities
export const notificationPriorities = ["low", "medium", "high", "urgent"] as const;
export type NotificationPriority = typeof notificationPriorities[number];

// Notification channels
export const notificationChannels = ["push", "email", "sms", "in_app"] as const;
export type NotificationChannel = typeof notificationChannels[number];

// Enhanced notification preferences table
export const notificationPreferences = pgTable("notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Channel preferences
  pushEnabled: boolean("push_enabled").default(true),
  emailEnabled: boolean("email_enabled").default(true),
  smsEnabled: boolean("sms_enabled").default(false),
  inAppEnabled: boolean("in_app_enabled").default(true),
  
  // Category-specific preferences (using PRD names)
  projectInvitationsEnabled: boolean("project_invitations_enabled").default(true),
  availabilityRequestsEnabled: boolean("availability_requests_enabled").default(true),
  projectAwardsEnabled: boolean("project_awards_enabled").default(true),
  agreementSignaturesEnabled: boolean("agreement_signatures_enabled").default(true),
  newMessagesEnabled: boolean("new_messages_enabled").default(true),
  portfolioUpdatesEnabled: boolean("portfolio_updates_enabled").default(true),
  systemMaintenanceEnabled: boolean("system_maintenance_enabled").default(true),
  welcomeMessagesEnabled: boolean("welcome_messages_enabled").default(true),
  
  // Quiet hours
  quietHoursEnabled: boolean("quiet_hours_enabled").default(false),
  quietHoursStart: text("quiet_hours_start"),
  quietHoursEnd: text("quiet_hours_end"),
  quietHoursTimezone: text("quiet_hours_timezone"),
  
  // Priority filtering
  minPriorityLevel: text("min_priority_level").$type<NotificationPriority>().default("low"),
  
  // Digest settings
  digestEmailEnabled: boolean("digest_email_enabled").default(false),
  digestFrequency: text("digest_frequency").$type<"daily" | "weekly" | "monthly">().default("weekly"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_notification_preferences_user_id").on(table.userId),
]);

// Enhanced notification templates table
export const notificationTemplates = pgTable("notification_templates", {
  id: serial("id").primaryKey(),
  
  // Template identification
  templateKey: text("template_key").notNull().unique(),
  templateName: text("template_name").notNull(),
  category: text("category").$type<NotificationCategory>().notNull(),
  
  // Multi-channel content
  pushTitle: text("push_title"),
  pushMessage: text("push_message"),
  emailSubject: text("email_subject"),
  emailHtml: text("email_html"),
  emailText: text("email_text"),
  smsMessage: text("sms_message"),
  inAppTitle: text("in_app_title"),
  inAppMessage: text("in_app_message"),
  
  // Template configuration
  supportedChannels: text("supported_channels").array().default([]),
  priority: text("priority").$type<NotificationPriority>().default("medium"),
  variables: jsonb("variables").$type<string[]>().default([]),
  
  // OneSignal specific
  oneSignalHeadings: jsonb("onesignal_headings").$type<Record<string, string>>(),
  oneSignalContents: jsonb("onesignal_contents").$type<Record<string, string>>(),
  oneSignalData: jsonb("onesignal_data").$type<Record<string, any>>(),
  oneSignalButtons: jsonb("onesignal_buttons").$type<Array<{
    id: string,
    text: string,
    url?: string,
    icon?: string
  }>>(),
  
  // Template metadata
  isActive: boolean("is_active").default(true),
  version: text("version").default("1.0"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_notification_templates_category").on(table.category),
  index("idx_notification_templates_key").on(table.templateKey),
]);

export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;
export type NotificationTemplate = typeof notificationTemplates.$inferSelect;

// Notification queue table
export const notificationQueue = pgTable("notification_queue", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  templateId: integer("template_id").references(() => notificationTemplates.id),
  
  // Notification content
  title: text("title").notNull(),
  message: text("message").notNull(),
  category: text("category").$type<NotificationCategory>().notNull(),
  priority: text("priority").$type<NotificationPriority>().notNull(),
  
  // Channels to send to
  channels: text("channels").$type<NotificationChannel>().array().notNull(),
  
  // Metadata
  data: jsonb("data").$type<Record<string, any>>().default({}),
  
  // Scheduling
  scheduledFor: timestamp("scheduled_for").defaultNow().notNull(),
  
  // Status tracking
  status: text("status").default("pending"), // pending, processing, sent, failed, cancelled
  attempts: integer("attempts").default(0),
  maxAttempts: integer("max_attempts").default(3),
  
  // Results
  pushResult: jsonb("push_result"),
  emailResult: jsonb("email_result"),
  smsResult: jsonb("sms_result"),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
  sentAt: timestamp("sent_at"),
  failedAt: timestamp("failed_at"),
});

export const insertNotificationQueueSchema = createInsertSchema(notificationQueue).pick({
  userId: true,
  templateId: true,
  title: true,
  message: true,
  category: true,
  priority: true,
  channels: true,
  data: true,
  scheduledFor: true,
  maxAttempts: true,
});

export type InsertNotificationQueue = z.infer<typeof insertNotificationQueueSchema>;
export type NotificationQueue = typeof notificationQueue.$inferSelect;

// Notification history table
export const notificationHistory = pgTable("notification_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  queueId: integer("queue_id").references(() => notificationQueue.id),
  
  // Notification content
  title: text("title").notNull(),
  message: text("message").notNull(),
  category: text("category").$type<NotificationCategory>().notNull(),
  priority: text("priority").$type<NotificationPriority>().notNull(),
  
  // Channel used
  channel: text("channel").$type<NotificationChannel>().notNull(),
  
  // OneSignal specific tracking
  onesignalNotificationId: text("onesignal_notification_id"),
  onesignalExternalId: text("onesignal_external_id"),
  
  // Delivery status
  status: text("status").notNull(), // sent, delivered, clicked, failed
  
  // Interaction tracking
  read: boolean("read").default(false),
  readAt: timestamp("read_at"),
  clicked: boolean("clicked").default(false),
  clickedAt: timestamp("clicked_at"),
  
  // Metadata
  data: jsonb("data").$type<Record<string, any>>().default({}),
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  deliveredAt: timestamp("delivered_at"),
});

export const insertNotificationHistorySchema = createInsertSchema(notificationHistory).pick({
  userId: true,
  queueId: true,
  title: true,
  message: true,
  category: true,
  priority: true,
  channel: true,
  onesignalNotificationId: true,
  onesignalExternalId: true,
  status: true,
  data: true,
  deliveredAt: true,
});

export type InsertNotificationHistory = z.infer<typeof insertNotificationHistorySchema>;
export type NotificationHistory = typeof notificationHistory.$inferSelect;

// OneSignal player IDs table
export const oneSignalPlayers = pgTable("onesignal_players", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  playerId: text("player_id").notNull().unique(),
  deviceType: text("device_type").notNull(), // ios, android, web
  
  // Device info
  deviceModel: text("device_model"),
  deviceOs: text("device_os"),
  appVersion: text("app_version"),
  
  // Status
  isActive: boolean("is_active").default(true),
  lastSeen: timestamp("last_seen").defaultNow().notNull(),
  
  // Metadata
  timezone: text("timezone"),
  language: text("language"),
  country: text("country"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_onesignal_players_user_id").on(table.userId),
  index("idx_onesignal_players_player_id").on(table.playerId),
]);

export const insertOneSignalPlayerSchema = createInsertSchema(oneSignalPlayers).pick({
  userId: true,
  playerId: true,
  deviceType: true,
  deviceModel: true,
  deviceOs: true,
  appVersion: true,
  isActive: true,
  lastSeen: true,
  timezone: true,
  language: true,
  country: true,
});

export type InsertOneSignalPlayer = z.infer<typeof insertOneSignalPlayerSchema>;
export type OneSignalPlayer = typeof oneSignalPlayers.$inferSelect;

// ==================== WORKFLOW STATUS EXTENSIONS ====================

// Adding workflow status values to existing project status enum
export const PROJECT_STATUS_ADDITIONS = [
  'matching_initiated',
  'admin_review', 
  'admin_curation',
  'availability_pending',
  'availability_check_sent',
  'availability_complete',
  'client_review',
  'shortlist_notified', 
  'treatments_ready',
  'selection_in_progress',
  'winner_selected'
] as const;

// ==================== ESSENTIAL WORKFLOW TABLES ====================

// AI Matching Configurations table (required by workflow)
export const aiMatchingConfigurations = pgTable("ai_matching_configurations", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  batchSize: integer("batch_size").default(20),
  minMatchScore: numeric("min_match_score", { precision: 3, scale: 2 }).default("0.85"),
  dayRateVariance: numeric("day_rate_variance", { precision: 3, scale: 2 }).default("0.15"),
  createdBy: integer("created_by").notNull().references(() => users.id),
  status: text("status").default("pending"), // pending, running, completed, failed
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_ai_matching_project_id").on(table.projectId),
  index("idx_ai_matching_status").on(table.status),
]);

export const insertAiMatchingConfigurationSchema = createInsertSchema(aiMatchingConfigurations).pick({
  projectId: true,
  batchSize: true,
  minMatchScore: true,
  dayRateVariance: true,
  createdBy: true,
  status: true,
});

export type InsertAiMatchingConfiguration = z.infer<typeof insertAiMatchingConfigurationSchema>;
export type AiMatchingConfiguration = typeof aiMatchingConfigurations.$inferSelect;

// =================================================================================
// PHOTOGRAPHER QUESTIONNAIRE SYSTEM (Copy of Director System)
// =================================================================================

// Photographer Basic Info
export const photographerBasicInfo = pgTable("photographer_basic_info", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  profilePhoto: text("profile_photo"),
  eligibleUS: text("eligible_us"),
  eligibilityDetails: text("eligibility_details"),
  yearsExperience: text("years_experience"),
  currentlyRepresented: text("currently_represented"),
  representationDetails: text("representation_details"),
  unionAffiliations: text("union_affiliations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PhotographerBasicInfo = typeof photographerBasicInfo.$inferSelect;
export type InsertPhotographerBasicInfo = typeof photographerBasicInfo.$inferInsert;

export const insertPhotographerBasicInfoSchema = createInsertSchema(photographerBasicInfo).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Photographer Creative Styles
export const photographerCreativeStyles = pgTable("photographer_creative_styles", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  visualStyles: jsonb("visual_styles").$type<string[]>().default([]),
  photographySpecialties: jsonb("photography_specialties").$type<string[]>().default([]),
  technicalSkills: jsonb("technical_skills").$type<string[]>().default([]),
  colorPalettes: jsonb("color_palettes").$type<string[]>().default([]),
  visualInfluences: jsonb("visual_influences").$type<string[]>().default([]),
  influencingPhotographers: jsonb("influencing_photographers").$type<string[]>().default([]),
  referenceLinks: text("reference_links"),
  styleDescription: text("style_description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPhotographerCreativeStyleSchema = createInsertSchema(photographerCreativeStyles).pick({
  photographerId: true,
  visualStyles: true,
  photographySpecialties: true,
  technicalSkills: true,
  colorPalettes: true,
  visualInfluences: true,
  influencingPhotographers: true,
  referenceLinks: true,
  styleDescription: true,
});

export type InsertPhotographerCreativeStyle = z.infer<typeof insertPhotographerCreativeStyleSchema>;
export type PhotographerCreativeStyle = typeof photographerCreativeStyles.$inferSelect;

// Photographer Project Preferences
export const photographerProjectPreferences = pgTable("photographer_project_preferences", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  projectTypeRankings: jsonb("project_type_rankings").$type<Record<ProjectType, number>>().notNull(),
  projectTypesAvoid: jsonb("project_types_avoid").$type<ProjectAvoidance[]>().notNull(),
  productionScenarios: jsonb("production_scenarios").$type<ProductionScenario[]>().notNull(),
});

export const insertPhotographerProjectPreferenceSchema = createInsertSchema(photographerProjectPreferences).pick({
  photographerId: true,
  projectTypeRankings: true,
  projectTypesAvoid: true,
  productionScenarios: true,
});

export type InsertPhotographerProjectPreference = z.infer<typeof insertPhotographerProjectPreferenceSchema>;
export type PhotographerProjectPreference = typeof photographerProjectPreferences.$inferSelect;

// Photographer Working Styles
export const photographerWorkingStyles = pgTable("photographer_working_styles", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  directingStyle: text("directing_style").notNull(),
  talentApproach: text("talent_approach").notNull(),
  clientCollaboration: text("client_collaboration").notNull(),
});

export const insertPhotographerWorkingStyleSchema = createInsertSchema(photographerWorkingStyles).pick({
  photographerId: true,
  directingStyle: true,
  talentApproach: true,
  clientCollaboration: true,
});

export type InsertPhotographerWorkingStyle = z.infer<typeof insertPhotographerWorkingStyleSchema>;
export type PhotographerWorkingStyle = typeof photographerWorkingStyles.$inferSelect;

// Photographer Career Focus
export const photographerCareerFocus = pgTable("photographer_career_focus", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  primaryGoals: jsonb("primary_goals").notNull(),
  brandCategories: jsonb("brand_categories").notNull(),
  collaborationInterests: jsonb("collaboration_interests").notNull(),
  skillDevelopmentAreas: jsonb("skill_development_areas").notNull(),
  fiveYearVision: text("five_year_vision").notNull(),
});

export const insertPhotographerCareerFocusSchema = createInsertSchema(photographerCareerFocus).pick({
  photographerId: true,
  primaryGoals: true,
  brandCategories: true,
  collaborationInterests: true,
  skillDevelopmentAreas: true,
  fiveYearVision: true,
});

export type InsertPhotographerCareerFocus = z.infer<typeof insertPhotographerCareerFocusSchema>;
export type PhotographerCareerFocus = typeof photographerCareerFocus.$inferSelect;

// Photographer Open Ended Responses
export const photographerOpenEndedResponses = pgTable("photographer_open_ended_responses", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  creativeProcessQuestion: text("creative_process_question").notNull(),
  creativeProcessAnswer: text("creative_process_answer").notNull(),
  inspirationQuestion: text("inspiration_question").notNull(),
  inspirationAnswer: text("inspiration_answer").notNull(),
  visionQuestion: text("vision_question").notNull(),
  visionAnswer: text("vision_answer").notNull(),
});

export const insertPhotographerOpenEndedResponseSchema = createInsertSchema(photographerOpenEndedResponses).pick({
  photographerId: true,
  creativeProcessQuestion: true,
  creativeProcessAnswer: true,
  inspirationQuestion: true,
  inspirationAnswer: true,
  visionQuestion: true,
  visionAnswer: true,
});

export type InsertPhotographerOpenEndedResponse = z.infer<typeof insertPhotographerOpenEndedResponseSchema>;
export type PhotographerOpenEndedResponse = typeof photographerOpenEndedResponses.$inferSelect;

// Photographer Main Questionnaire Table
export const photographerQuestionnaires = pgTable("photographer_questionnaires", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").notNull().references(() => photographerProfiles.id),
  basicInfoId: integer("basic_info_id").references(() => photographerBasicInfo.id),
  creativeStyleId: integer("creative_style_id").references(() => photographerCreativeStyles.id),
  projectPreferenceId: integer("project_preference_id").references(() => photographerProjectPreferences.id),
  workingStyleId: integer("working_style_id").references(() => photographerWorkingStyles.id),
  careerFocusId: integer("career_focus_id").references(() => photographerCareerFocus.id),
  openEndedResponseId: integer("open_ended_response_id").references(() => photographerOpenEndedResponses.id),
  professionalLinksData: jsonb("professional_links_data"),
  creativeStyleData: jsonb("creative_style_data"),
  projectPreferencesData: jsonb("project_preferences_data"),
  workingStyleData: jsonb("working_style_data"),
  careerFocusData: jsonb("career_focus_data"),
  availabilityData: jsonb("availability_data"),
  openEndedData: jsonb("open_ended_data"),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  completionPercentage: integer("completion_percentage").default(0),
  embeddings: jsonb("embeddings"),
});

export const insertPhotographerQuestionnaireSchema = createInsertSchema(photographerQuestionnaires).pick({
  photographerId: true,
  creativeStyleId: true,
  projectPreferenceId: true,
  workingStyleId: true,
  careerFocusId: true,
  openEndedResponseId: true,
  professionalLinksData: true,
  projectPreferencesData: true,
  workingStyleData: true,
  completedAt: true,
  completionPercentage: true,
  embeddings: true,
});

export type InsertPhotographerQuestionnaire = z.infer<typeof insertPhotographerQuestionnaireSchema>;
export type PhotographerQuestionnaire = typeof photographerQuestionnaires.$inferSelect;

// =================================================================================
// EDITOR QUESTIONNAIRE SYSTEM (Copy of Director System)
// =================================================================================

// Editor Basic Info
export const editorBasicInfo = pgTable("editor_basic_info", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  fullName: text("full_name"),
  email: text("email"),
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  profilePhoto: text("profile_photo"),
  eligibleUS: text("eligible_us"),
  eligibilityDetails: text("eligibility_details"),
  yearsExperience: text("years_experience"),
  currentlyRepresented: text("currently_represented"),
  representationDetails: text("representation_details"),
  unionAffiliations: text("union_affiliations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type EditorBasicInfo = typeof editorBasicInfo.$inferSelect;
export type InsertEditorBasicInfo = typeof editorBasicInfo.$inferInsert;

export const insertEditorBasicInfoSchema = createInsertSchema(editorBasicInfo).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Editor Creative Styles
export const editorCreativeStyles = pgTable("editor_creative_styles", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  visualStyles: jsonb("visual_styles").$type<string[]>().default([]),
  editingSpecialties: jsonb("editing_specialties").$type<string[]>().default([]),
  softwareProficiency: jsonb("software_proficiency").$type<string[]>().default([]),
  editingPace: jsonb("editing_pace").$type<string[]>().default([]),
  colorPalettes: jsonb("color_palettes").$type<string[]>().default([]),
  visualInfluences: jsonb("visual_influences").$type<string[]>().default([]),
  influencingEditors: jsonb("influencing_editors").$type<string[]>().default([]),
  referenceLinks: text("reference_links"),
  styleDescription: text("style_description"),
  turnaroundSpeed: text("turnaround_speed"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertEditorCreativeStyleSchema = createInsertSchema(editorCreativeStyles).pick({
  editorId: true,
  visualStyles: true,
  editingSpecialties: true,
  softwareProficiency: true,
  editingPace: true,
  colorPalettes: true,
  visualInfluences: true,
  influencingEditors: true,
  referenceLinks: true,
  styleDescription: true,
  turnaroundSpeed: true,
});

export type InsertEditorCreativeStyle = z.infer<typeof insertEditorCreativeStyleSchema>;
export type EditorCreativeStyle = typeof editorCreativeStyles.$inferSelect;

// Editor Project Preferences
export const editorProjectPreferences = pgTable("editor_project_preferences", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  projectTypeRankings: jsonb("project_type_rankings").$type<Record<ProjectType, number>>().notNull(),
  projectTypesAvoid: jsonb("project_types_avoid").$type<ProjectAvoidance[]>().notNull(),
  productionScenarios: jsonb("production_scenarios").$type<ProductionScenario[]>().notNull(),
});

export const insertEditorProjectPreferenceSchema = createInsertSchema(editorProjectPreferences).pick({
  editorId: true,
  projectTypeRankings: true,
  projectTypesAvoid: true,
  productionScenarios: true,
});

export type InsertEditorProjectPreference = z.infer<typeof insertEditorProjectPreferenceSchema>;
export type EditorProjectPreference = typeof editorProjectPreferences.$inferSelect;

// Editor Working Styles
export const editorWorkingStyles = pgTable("editor_working_styles", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  directingStyle: text("directing_style").notNull(),
  talentApproach: text("talent_approach").notNull(),
  clientCollaboration: text("client_collaboration").notNull(),
});

export const insertEditorWorkingStyleSchema = createInsertSchema(editorWorkingStyles).pick({
  editorId: true,
  directingStyle: true,
  talentApproach: true,
  clientCollaboration: true,
});

export type InsertEditorWorkingStyle = z.infer<typeof insertEditorWorkingStyleSchema>;
export type EditorWorkingStyle = typeof editorWorkingStyles.$inferSelect;

// Editor Career Focus
export const editorCareerFocus = pgTable("editor_career_focus", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  primaryGoals: jsonb("primary_goals").notNull(),
  brandCategories: jsonb("brand_categories").notNull(),
  collaborationInterests: jsonb("collaboration_interests").notNull(),
  skillDevelopmentAreas: jsonb("skill_development_areas").notNull(),
  fiveYearVision: text("five_year_vision").notNull(),
});

export const insertEditorCareerFocusSchema = createInsertSchema(editorCareerFocus).pick({
  editorId: true,
  primaryGoals: true,
  brandCategories: true,
  collaborationInterests: true,
  skillDevelopmentAreas: true,
  fiveYearVision: true,
});

export type InsertEditorCareerFocus = z.infer<typeof insertEditorCareerFocusSchema>;
export type EditorCareerFocus = typeof editorCareerFocus.$inferSelect;

// Editor Open Ended Responses
export const editorOpenEndedResponses = pgTable("editor_open_ended_responses", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  creativeProcessQuestion: text("creative_process_question").notNull(),
  creativeProcessAnswer: text("creative_process_answer").notNull(),
  inspirationQuestion: text("inspiration_question").notNull(),
  inspirationAnswer: text("inspiration_answer").notNull(),
  visionQuestion: text("vision_question").notNull(),
  visionAnswer: text("vision_answer").notNull(),
});

export const insertEditorOpenEndedResponseSchema = createInsertSchema(editorOpenEndedResponses).pick({
  editorId: true,
  creativeProcessQuestion: true,
  creativeProcessAnswer: true,
  inspirationQuestion: true,
  inspirationAnswer: true,
  visionQuestion: true,
  visionAnswer: true,
});

export type InsertEditorOpenEndedResponse = z.infer<typeof insertEditorOpenEndedResponseSchema>;
export type EditorOpenEndedResponse = typeof editorOpenEndedResponses.$inferSelect;

// Editor Main Questionnaire Table
export const editorQuestionnaires = pgTable("editor_questionnaires", {
  id: serial("id").primaryKey(),
  editorId: integer("editor_id").notNull().references(() => editorProfiles.id),
  basicInfoId: integer("basic_info_id").references(() => editorBasicInfo.id),
  creativeStyleId: integer("creative_style_id").references(() => editorCreativeStyles.id),
  projectPreferenceId: integer("project_preference_id").references(() => editorProjectPreferences.id),
  workingStyleId: integer("working_style_id").references(() => editorWorkingStyles.id),
  careerFocusId: integer("career_focus_id").references(() => editorCareerFocus.id),
  openEndedResponseId: integer("open_ended_response_id").references(() => editorOpenEndedResponses.id),
  professionalLinksData: jsonb("professional_links_data"),
  creativeStyleData: jsonb("creative_style_data"),
  projectPreferencesData: jsonb("project_preferences_data"),
  workingStyleData: jsonb("working_style_data"),
  careerFocusData: jsonb("career_focus_data"),
  availabilityData: jsonb("availability_data"),
  openEndedData: jsonb("open_ended_data"),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  completionPercentage: integer("completion_percentage").default(0),
  embeddings: jsonb("embeddings"),
});

export const insertEditorQuestionnaireSchema = createInsertSchema(editorQuestionnaires).pick({
  editorId: true,
  creativeStyleId: true,
  projectPreferenceId: true,
  workingStyleId: true,
  careerFocusId: true,
  openEndedResponseId: true,
  professionalLinksData: true,
  projectPreferencesData: true,
  workingStyleData: true,
  completedAt: true,
  completionPercentage: true,
  embeddings: true,
});

export type InsertEditorQuestionnaire = z.infer<typeof insertEditorQuestionnaireSchema>;
export type EditorQuestionnaire = typeof editorQuestionnaires.$inferSelect;

// =================================================================================
// MISSING TABLES (Previously not in schema)
// =================================================================================

// A/B Testing System
export const abTests = pgTable("ab_tests", {
  id: serial("id").primaryKey(),
  testId: varchar("test_id").notNull(),
  name: varchar("name").notNull(),
  testType: varchar("test_type").notNull(),
  variants: jsonb("variants").notNull(),
  targetSegment: varchar("target_segment"),
  duration: integer("duration").notNull(),
  successMetric: varchar("success_metric").notNull(),
  status: varchar("status").default("active"),
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const insertAbTestSchema = createInsertSchema(abTests).omit({
  id: true,
  createdAt: true,
});

export type InsertAbTest = z.infer<typeof insertAbTestSchema>;
export type AbTest = typeof abTests.$inferSelect;

// Admin Action Logs
export const adminActionLogs = pgTable("admin_action_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  userEmail: text("user_email").notNull(),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: integer("resource_id").notNull(),
  projectId: integer("project_id").notNull(),
  changes: jsonb("changes").notNull().default({}),
  reason: text("reason"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAdminActionLogSchema = createInsertSchema(adminActionLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAdminActionLog = z.infer<typeof insertAdminActionLogSchema>;
export type AdminActionLog = typeof adminActionLogs.$inferSelect;

// Client Selections
export const clientSelections = pgTable("client_selections", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  talentId: integer("talent_id").notNull(),
  talentRole: text("talent_role").notNull(),
  selectionPhase: text("selection_phase").notNull(),
  status: text("status").notNull().default("pending"),
  clientRating: integer("client_rating"),
  clientFeedback: text("client_feedback"),
  pitchScheduledAt: timestamp("pitch_scheduled_at"),
  pitchCompletedAt: timestamp("pitch_completed_at"),
  selectionReason: text("selection_reason"),
  rejectionReason: text("rejection_reason"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertClientSelectionSchema = createInsertSchema(clientSelections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClientSelection = z.infer<typeof insertClientSelectionSchema>;
export type ClientSelection = typeof clientSelections.$inferSelect;

// Notification Events
export const notificationEvents = pgTable("notification_events", {
  id: serial("id").primaryKey(),
  eventType: varchar("event_type").notNull(),
  notificationId: varchar("notification_id").notNull(),
  userId: integer("user_id"),
  playerId: varchar("player_id"),
  externalUserId: varchar("external_user_id"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNotificationEventSchema = createInsertSchema(notificationEvents).omit({
  id: true,
  timestamp: true,
  createdAt: true,
});

export type InsertNotificationEvent = z.infer<typeof insertNotificationEventSchema>;
export type NotificationEvent = typeof notificationEvents.$inferSelect;

// Photographer Questionnaire Responses
export const photographerQuestionnaireResponses = pgTable("photographer_questionnaire_responses", {
  id: serial("id").primaryKey(),
  photographerId: integer("photographer_id").references(() => photographerProfiles.id),
  questionnaireType: text("questionnaire_type").notNull(),
  responses: jsonb("responses").notNull(),
  completionStatus: text("completion_status").default("incomplete"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPhotographerQuestionnaireResponseSchema = createInsertSchema(photographerQuestionnaireResponses).omit({
  id: true,
  startedAt: true,
  updatedAt: true,
});

export type InsertPhotographerQuestionnaireResponse = z.infer<typeof insertPhotographerQuestionnaireResponseSchema>;
export type PhotographerQuestionnaireResponse = typeof photographerQuestionnaireResponses.$inferSelect;

// Process Metrics
export const processMetrics = pgTable("process_metrics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  phase: text("phase").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  durationMinutes: integer("duration_minutes"),
  slaTargetMinutes: integer("sla_target_minutes"),
  slaStatus: text("sla_status").default("on_track"),
  participantCount: integer("participant_count"),
  responseRate: real("response_rate"),
  qualityScore: real("quality_score"),
  bottlenecks: jsonb("bottlenecks").default([]),
  improvements: text("improvements"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProcessMetricSchema = createInsertSchema(processMetrics).omit({
  id: true,
  createdAt: true,
});

export type InsertProcessMetric = z.infer<typeof insertProcessMetricSchema>;
export type ProcessMetric = typeof processMetrics.$inferSelect;

// Process Notifications
export const processNotifications = pgTable("process_notifications", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  recipientId: integer("recipient_id").notNull(),
  recipientType: text("recipient_type").notNull(),
  notificationType: text("notification_type").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  emailTemplate: text("email_template"),
  status: text("status").notNull().default("pending"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  responseDeadline: timestamp("response_deadline"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProcessNotificationSchema = createInsertSchema(processNotifications).omit({
  id: true,
  createdAt: true,
});

export type InsertProcessNotification = z.infer<typeof insertProcessNotificationSchema>;
export type ProcessNotification = typeof processNotifications.$inferSelect;

// Tag Assignments (Junction table for tag relationships)
export const tagAssignments = pgTable("tag_assignments", {
  id: serial("id").primaryKey(),
  tagId: integer("tag_id").notNull().references(() => tags.id),
  userId: integer("user_id").notNull().references(() => users.id),
  role: varchar("role").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTagAssignmentSchema = createInsertSchema(tagAssignments).omit({
  id: true,
  createdAt: true,
});

export type InsertTagAssignment = z.infer<typeof insertTagAssignmentSchema>;
export type TagAssignment = typeof tagAssignments.$inferSelect;

// Talent Interests
export const talentInterests = pgTable("talent_interests", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  talentId: integer("talent_id").notNull(),
  talentRole: text("talent_role").notNull(),
  interestStatus: text("interest_status").notNull().default("pending"),
  availabilityStatus: text("availability_status").notNull().default("pending"),
  responseDate: timestamp("response_date"),
  availableFrom: date("available_from"),
  availableTo: date("available_to"),
  rateQuote: integer("rate_quote"),
  additionalNotes: text("additional_notes"),
  invitationSentAt: timestamp("invitation_sent_at"),
  remindersSent: integer("reminders_sent").default(0),
  lastReminderAt: timestamp("last_reminder_at"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTalentInterestSchema = createInsertSchema(talentInterests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTalentInterest = z.infer<typeof insertTalentInterestSchema>;
export type TalentInterest = typeof talentInterests.$inferSelect;

// User Engagement Events
export const userEngagementEvents = pgTable("user_engagement_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  action: varchar("action").notNull(),
  metadata: jsonb("metadata").default({}),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  sessionId: varchar("session_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserEngagementEventSchema = createInsertSchema(userEngagementEvents).omit({
  id: true,
  timestamp: true,
  createdAt: true,
});

export type InsertUserEngagementEvent = z.infer<typeof insertUserEngagementEventSchema>;
export type UserEngagementEvent = typeof userEngagementEvents.$inferSelect;

// Workflow Phases
export const workflowPhases = pgTable("workflow_phases", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  phase: text("phase").notNull(),
  status: text("status").notNull().default("pending"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  assignedTo: integer("assigned_to").references(() => users.id),
  notes: text("notes"),
  metadata: jsonb("metadata").default({}),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWorkflowPhaseSchema = createInsertSchema(workflowPhases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWorkflowPhase = z.infer<typeof insertWorkflowPhaseSchema>;
export type WorkflowPhase = typeof workflowPhases.$inferSelect;

// =================================================================================
// AI Field Enhancement System Types & Schema
// =================================================================================

// Source citation for AI-generated content
export type SourceSpan = {
  page: number;
  quote: string;
  start?: number; // Optional character position
  end?: number;   // Optional character position
};

// AI metadata for enhanced fields
export type FieldAIMeta = {
  confidence: number;              // 0..1 confidence score
  sourceSpans: SourceSpan[];       // Citations from source document
  model: string;                   // AI model used (e.g., "gpt-5-mini")
  promptVersion: string;           // Prompt version for tracking
  lastSuggestion?: {
    mode: "questions" | "suggestion";
    value?: string;
    questions?: Array<{ id: string; text: string; suggestion?: string }>;
    diff?: { before: string; after: string };
    createdAt: string;
  };
  lastSuggestedAt?: string;        // ISO timestamp
  lastFinalizedAt?: string;        // ISO timestamp
  status?: 'ok' | 'needs_citation' | 'incomplete';
  notes?: string;
};

// Field history for audit trail and undo functionality
export type FieldHistoryItem = {
  id: string;
  briefId: number;                 // Reference to project ID
  fieldKey: string;               // Field name (e.g., "businessGoals", "targetAudience")
  previousValue: any;             // Previous field value
  newValue: any;                  // New field value after AI enhancement
  sourceSpans: SourceSpan[];      // Citations used for the change
  actor: {
    type: 'user' | 'ai';
    id?: string;                  // User ID if actor is user
  };
  createdAt: string;              // ISO timestamp
};

// Brief Field History table for audit trail
export const briefFieldHistory = pgTable("brief_field_history", {
  id: serial("id").primaryKey(),
  briefId: integer("brief_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  fieldKey: text("field_key").notNull(),
  previousValue: jsonb("previous_value"),
  newValue: jsonb("new_value").notNull(),
  sourceSpans: jsonb("source_spans").$type<SourceSpan[]>().notNull().default([]),
  actorType: text("actor_type").$type<"user" | "ai">().notNull(),
  actorId: text("actor_id"), // User ID if actor is user
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_brief_field_history_brief_field").on(table.briefId, table.fieldKey),
  index("idx_brief_field_history_created_at").on(table.createdAt),
]);

export const insertBriefFieldHistorySchema = createInsertSchema(briefFieldHistory).pick({
  briefId: true,
  fieldKey: true,
  previousValue: true,
  newValue: true,
  sourceSpans: true,
  actorType: true,
  actorId: true,
});

export type InsertBriefFieldHistory = z.infer<typeof insertBriefFieldHistorySchema>;
export type BriefFieldHistory = typeof briefFieldHistory.$inferSelect;

// =================================================================================
// Relations - Critical for database queries to work
// =================================================================================

export const availabilityChecksRelations = relations(availabilityChecks, ({ one, many }) => ({
  project: one(projects, {
    fields: [availabilityChecks.projectId],
    references: [projects.id],
  }),
  directorProfile: one(directorProfiles, {
    fields: [availabilityChecks.directorId],
    references: [directorProfiles.id],
  }),
  notificationLogs: many(availabilityNotificationLogs),
  emails: many(availabilityCheckEmails),
}));

export const availabilityNotificationLogsRelations = relations(availabilityNotificationLogs, ({ one }) => ({
  availabilityCheck: one(availabilityChecks, {
    fields: [availabilityNotificationLogs.availabilityCheckId],
    references: [availabilityChecks.id],
  }),
  sequenceStep: one(availabilityCheckSequenceSteps, {
    fields: [availabilityNotificationLogs.sequenceStepId],
    references: [availabilityCheckSequenceSteps.id],
  }),
}));

export const availabilityCheckEmailsRelations = relations(availabilityCheckEmails, ({ one }) => ({
  availabilityCheck: one(availabilityChecks, {
    fields: [availabilityCheckEmails.availabilityCheckId],
    references: [availabilityChecks.id],
  }),
  template: one(availabilityEmailTemplates, {
    fields: [availabilityCheckEmails.templateId],
    references: [availabilityEmailTemplates.id],
  }),
}));

// Brief Field History Relations
export const briefFieldHistoryRelations = relations(briefFieldHistory, ({ one }) => ({
  project: one(projects, {
    fields: [briefFieldHistory.briefId],
    references: [projects.id],
  }),
}));
