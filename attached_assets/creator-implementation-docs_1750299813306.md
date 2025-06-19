# Creator Feature Implementation Documentation

## Table of Contents

1. [Database Schema Implementation](./01-database-schema.md)
2. [API Routes and Handlers](./02-api-routes.md)
3. [Creator Onboarding Flow](./03-creator-onboarding.md)
4. [Creator Profile Management](./04-creator-profile.md)
5. [Content Portfolio System](./05-content-portfolio.md)
6. [AI Matching System](./06-ai-matching.md)
7. [Package Builder](./07-package-builder.md)
8. [Analytics Integration](./08-analytics-integration.md)
9. [Creator Dashboard](./09-creator-dashboard.md)
10. [Brand Discovery Interface](./10-brand-discovery.md)

---

## Overview

This documentation provides step-by-step implementation guides for adding creator functionality to the distinkt platform. Each section includes:

- Detailed requirements
- Database schemas
- Sample code
- UI components
- Integration points
- Testing guidelines

**IMPORTANT**: Follow these documents in order. Do not skip steps or make assumptions about implementation details not explicitly stated.

## Key Principles

1. **Reuse Existing Infrastructure**: Leverage existing authentication, messaging, and project systems
2. **Progressive Enhancement**: Build creator features on top of existing director/photographer workflows
3. **Data-Driven Matching**: Collect comprehensive data for AI-powered matching
4. **Scalable Architecture**: Design for thousands of creators and hundreds of concurrent projects

## Technology Stack

- **Database**: PostgreSQL with Drizzle ORM
- **Backend**: Node.js/Express
- **Frontend**: React with TypeScript
- **Authentication**: Existing Replit Auth + Provider Auth system
- **File Storage**: Existing file upload system
- **AI**: OpenAI for matching and analysis

## Implementation Timeline

- Phase 1: Core creator profiles and onboarding (Files 1-4)
- Phase 2: Portfolio and package management (Files 5, 7)
- Phase 3: AI matching and analytics (Files 6, 8)
- Phase 4: Dashboard and discovery (Files 9-10)

---

# 01-database-schema.md

## Creator Database Schema Implementation

### Overview

This document provides the complete database schema for creator features. Copy these schemas exactly as written.

### Step 1: Update User Roles

**File**: `db/schema.ts`

**Action**: Update the existing userRoles constant

```typescript
// REPLACE the existing userRoles constant with:
export const userRoles = ["director", "photographer", "editor", "creator", "client", "admin", "team_member"] as const;
export type UserRole = typeof userRoles[number];
```

### Step 2: Create Creator Profile Table

**File**: `db/schema.ts`

**Action**: Add after the editor profiles table

```typescript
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
  
  // Creator classification
  experienceLevel: text("experience_level").$type<"micro" | "emerging" | "established" | "top_tier">().default("emerging"),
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
});

export const insertCreatorProfileSchema = createInsertSchema(creatorProfiles).pick({
  userId: true,
  displayName: true,
  bio: true,
  shortBio: true,
  location: true,
  website: true,
  availableForWork: true,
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
}).extend({
  // Validations
  shortBio: z.string().max(150).optional(),
  website: z.string().url().optional().or(z.literal("")),
  mediaKitUrl: z.string().url().optional().or(z.literal("")),
  rateCardUrl: z.string().url().optional().or(z.literal("")),
});

export type InsertCreatorProfile = z.infer<typeof insertCreatorProfileSchema>;
export type CreatorProfile = typeof creatorProfiles.$inferSelect;
```

### Step 3: Creator Social Media Accounts Table

**File**: `db/schema.ts`

**Action**: Add after creator profiles table

```typescript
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
  // Ensure unique platform accounts per creator
  index("idx_creator_platform_unique").on(table.creatorId, table.platform),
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
```

### Step 4: Creator Content Packages Table

**File**: `db/schema.ts`

**Action**: Add after social accounts table

```typescript
// Creator content packages
export const creatorContentPackages = pgTable("creator_content_packages", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Package details
  packageName: text("package_name").notNull(),
  packageType: text("package_type").$type<"standard" | "custom" | "campaign">().default("standard"),
  description: text("description"),
  
  // Deliverables
  deliverables: jsonb("deliverables").$type<{
    platform: string,
    contentType: "video" | "story" | "post" | "reel" | "carousel" | "live",
    quantity: number,
    duration?: string, // For videos
    specifications: string,
    includedRevisions: number
  }[]>().notNull(),
  
  // Pricing
  basePrice: integer("base_price").notNull(), // in cents
  rushDeliveryAvailable: boolean("rush_delivery_available").default(false),
  rushDeliveryPrice: integer("rush_delivery_price"), // Additional cost in cents
  
  // Usage rights
  usageRights: text("usage_rights").$type<"organic_only" | "paid_ads_30days" | "paid_ads_90days" | "paid_ads_unlimited" | "full_buyout">().notNull(),
  exclusivityPeriod: integer("exclusivity_period_days").default(0),
  whitelistingIncluded: boolean("whitelisting_included").default(false),
  whitelistingDuration: integer("whitelisting_duration_days"),
  
  // Terms
  turnaroundDays: integer("turnaround_days").notNull(),
  maxRevisions: integer("max_revisions").default(2),
  rawFilesIncluded: boolean("raw_files_included").default(false),
  
  // Performance bonuses
  performanceBonuses: jsonb("performance_bonuses").$type<{
    metric: "views" | "engagement" | "clicks" | "conversions",
    threshold: number,
    bonusAmount: number, // in cents
    description: string
  }[]>().default([]),
  
  // Availability
  isActive: boolean("is_active").default(true),
  validFrom: timestamp("valid_from").defaultNow(),
  validUntil: timestamp("valid_until"),
  maxMonthlyOrders: integer("max_monthly_orders"), // Rate limiting
  currentMonthOrders: integer("current_month_orders").default(0),
  
  // Stats
  timesOrdered: integer("times_ordered").default(0),
  avgRating: numeric("avg_rating", { precision: 3, scale: 2 }),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCreatorContentPackageSchema = createInsertSchema(creatorContentPackages).pick({
  creatorId: true,
  packageName: true,
  packageType: true,
  description: true,
  deliverables: true,
  basePrice: true,
  rushDeliveryAvailable: true,
  rushDeliveryPrice: true,
  usageRights: true,
  exclusivityPeriod: true,
  whitelistingIncluded: true,
  whitelistingDuration: true,
  turnaroundDays: true,
  maxRevisions: true,
  rawFilesIncluded: true,
  performanceBonuses: true,
  isActive: true,
  validFrom: true,
  validUntil: true,
  maxMonthlyOrders: true,
}).extend({
  packageName: z.string().min(3).max(100),
  basePrice: z.number().min(5000), // Minimum $50
  turnaroundDays: z.number().min(1).max(30),
});

export type InsertCreatorContentPackage = z.infer<typeof insertCreatorContentPackageSchema>;
export type CreatorContentPackage = typeof creatorContentPackages.$inferSelect;
```

### Step 5: Creator Portfolio Items Table

**File**: `db/schema.ts`

**Action**: Add after packages table

```typescript
// Creator portfolio items
export const creatorPortfolioItems = pgTable("creator_portfolio_items", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Content identification
  title: text("title").notNull(),
  description: text("description"),
  contentUrl: text("content_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  
  // Platform details
  platform: text("platform").$type<"tiktok" | "youtube" | "instagram" | "twitter" | "multi_platform">().notNull(),
  platformContentId: text("platform_content_id"), // Original platform ID
  platformUrl: text("platform_url"), // Link to original post
  
  // Content classification
  contentType: text("content_type").$type<"sponsored" | "organic" | "campaign" | "spec">().notNull(),
  format: text("format").$type<"video" | "image" | "carousel" | "story" | "reel">().notNull(),
  duration: integer("duration_seconds"), // For videos
  
  // Brand collaboration
  brandName: text("brand_name"),
  brandLogo: text("brand_logo"),
  campaignName: text("campaign_name"),
  campaignObjective: text("campaign_objective"),
  isSponsoredContent: boolean("is_sponsored_content").default(false),
  
  // Performance metrics
  views: integer("views").default(0),
  likes: integer("likes").default(0),
  comments: integer("comments").default(0),
  shares: integer("shares").default(0),
  saves: integer("saves").default(0),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }),
  clickThroughRate: numeric("click_through_rate", { precision: 5, scale: 2 }),
  conversionRate: numeric("conversion_rate", { precision: 5, scale: 2 }),
  
  // ROI metrics (if available)
  campaignROI: numeric("campaign_roi", { precision: 10, scale: 2 }),
  salesGenerated: integer("sales_generated"), // in cents
  
  // Content analysis (AI-generated)
  contentTone: text("content_tone").array(), // ["humorous", "educational", "inspiring"]
  visualStyle: text("visual_style").array(), // ["minimalist", "colorful", "cinematic"]
  targetAudience: text("target_audience"),
  keyMessages: text("key_messages").array(),
  
  // Categorization
  contentCategories: text("content_categories").array().notNull(),
  hashtags: text("hashtags").array().default([]),
  mentions: text("mentions").array().default([]),
  products: text("products").array().default([]), // Featured products
  
  // Display settings
  featured: boolean("featured").default(false),
  hideFromPortfolio: boolean("hide_from_portfolio").default(false),
  displayOrder: integer("display_order").default(0),
  
  // Dates
  publishedAt: timestamp("published_at").notNull(),
  metricsUpdatedAt: timestamp("metrics_updated_at"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_portfolio_featured").on(table.creatorId, table.featured),
  index("idx_creator_portfolio_brand").on(table.brandName),
]);

export const insertCreatorPortfolioItemSchema = createInsertSchema(creatorPortfolioItems).pick({
  creatorId: true,
  title: true,
  description: true,
  contentUrl: true,
  thumbnailUrl: true,
  platform: true,
  platformContentId: true,
  platformUrl: true,
  contentType: true,
  format: true,
  duration: true,
  brandName: true,
  brandLogo: true,
  campaignName: true,
  campaignObjective: true,
  isSponsoredContent: true,
  views: true,
  likes: true,
  comments: true,
  shares: true,
  saves: true,
  engagementRate: true,
  clickThroughRate: true,
  conversionRate: true,
  campaignROI: true,
  salesGenerated: true,
  contentTone: true,
  visualStyle: true,
  targetAudience: true,
  keyMessages: true,
  contentCategories: true,
  hashtags: true,
  mentions: true,
  products: true,
  featured: true,
  hideFromPortfolio: true,
  displayOrder: true,
  publishedAt: true,
}).extend({
  contentUrl: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  platformUrl: z.string().url().optional(),
  brandLogo: z.string().url().optional(),
});

export type InsertCreatorPortfolioItem = z.infer<typeof insertCreatorPortfolioItemSchema>;
export type CreatorPortfolioItem = typeof creatorPortfolioItems.$inferSelect;
```

### Step 6: Creator Analytics History Table

**File**: `db/schema.ts`

**Action**: Add after portfolio items table

```typescript
// Creator analytics history
export const creatorAnalyticsHistory = pgTable("creator_analytics_history", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  
  // Snapshot identification
  snapshotDate: date("snapshot_date").notNull(),
  snapshotType: text("snapshot_type").$type<"daily" | "weekly" | "monthly">().default("daily"),
  
  // Aggregate metrics
  totalFollowers: integer("total_followers").notNull(),
  totalFollowing: integer("total_following").default(0),
  totalPosts: integer("total_posts").default(0),
  totalEngagement: integer("total_engagement").default(0),
  avgEngagementRate: numeric("avg_engagement_rate", { precision: 5, scale: 2 }),
  
  // Platform breakdown
  platformMetrics: jsonb("platform_metrics").$type<Record<string, {
    followers: number,
    following: number,
    posts: number,
    engagement: number,
    engagementRate: number,
    avgViews: number,
    avgLikes: number,
    avgComments: number,
    avgShares: number,
    topPostUrl?: string,
    topPostEngagement?: number
  }>>().notNull(),
  
  // Growth metrics
  followerGrowth: integer("follower_growth"), // Absolute change
  followerGrowthRate: numeric("follower_growth_rate", { precision: 5, scale: 2 }), // Percentage
  engagementGrowth: integer("engagement_growth"),
  engagementGrowthRate: numeric("engagement_growth_rate", { precision: 5, scale: 2 }),
  
  // Content performance
  postsPublished: integer("posts_published").default(0),
  avgPostEngagement: numeric("avg_post_engagement", { precision: 10, scale: 2 }),
  viralPosts: integer("viral_posts").default(0), // Posts exceeding 5x avg engagement
  
  // Audience insights evolution
  audienceGenderShift: jsonb("audience_gender_shift").$type<Record<string, number>>(),
  audienceAgeShift: jsonb("audience_age_shift").$type<Record<string, number>>(),
  newTopCountries: text("new_top_countries").array(),
  newTopInterests: text("new_top_interests").array(),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  // Unique snapshot per creator per date
  index("idx_creator_analytics_unique").on(table.creatorId, table.snapshotDate),
  index("idx_creator_analytics_date").on(table.snapshotDate),
]);

export const insertCreatorAnalyticsHistorySchema = createInsertSchema(creatorAnalyticsHistory).pick({
  creatorId: true,
  snapshotDate: true,
  snapshotType: true,
  totalFollowers: true,
  totalFollowing: true,
  totalPosts: true,
  totalEngagement: true,
  avgEngagementRate: true,
  platformMetrics: true,
  followerGrowth: true,
  followerGrowthRate: true,
  engagementGrowth: true,
  engagementGrowthRate: true,
  postsPublished: true,
  avgPostEngagement: true,
  viralPosts: true,
  audienceGenderShift: true,
  audienceAgeShift: true,
  newTopCountries: true,
  newTopInterests: true,
});

export type InsertCreatorAnalyticsHistory = z.infer<typeof insertCreatorAnalyticsHistorySchema>;
export type CreatorAnalyticsHistory = typeof creatorAnalyticsHistory.$inferSelect;
```

### Step 7: Update Projects Table

**File**: `db/schema.ts`

**Action**: Add these fields to the existing projects table

```typescript
// Add these fields to the existing projects table:
creatorFriendly: boolean("creator_friendly").default(false),
acceptsCreators: boolean("accepts_creators").default(false),
creatorBudgetMin: integer("creator_budget_min"),
creatorBudgetMax: integer("creator_budget_max"),
socialMediaDeliverables: jsonb("social_media_deliverables").$type<{
  platform: string,
  format: string,
  quantity: number,
  specs: string,
  deadline: string
}[]>(),
quickTurnaround: boolean("quick_turnaround").default(false),
contentUsageRights: text("content_usage_rights"),
performanceIncentives: jsonb("performance_incentives").$type<{
  metric: string,
  target: number,
  bonus: number
}[]>(),
creatorBriefUrl: text("creator_brief_url"),
hashtagRequirements: text("hashtag_requirements").array(),
mentionRequirements: text("mention_requirements").array(),
```

### Step 8: Creator-Specific Junction Tables

**File**: `db/schema.ts`

**Action**: Add after analytics history table

```typescript
// Creator tags junction table
export const creatorTags = pgTable("creator_tags", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id),
  addedAt: timestamp("added_at").defaultNow().notNull(),
}, (table) => [
  index("idx_creator_tags_unique").on(table.creatorId, table.tagId),
]);

// Creator project matches
export const creatorProjectMatches = pgTable("creator_project_matches", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  
  // Match scores (0-1 scale)
  audienceMatchScore: numeric("audience_match_score", { precision: 3, scale: 2 }),
  styleMatchScore: numeric("style_match_score", { precision: 3, scale: 2 }),
  nicheMatchScore: numeric("niche_match_score", { precision: 3, scale: 2 }),
  engagementMatchScore: numeric("engagement_match_score", { precision: 3, scale: 2 }),
  budgetMatchScore: numeric("budget_match_score", { precision: 3, scale: 2 }),
  overallMatchScore: numeric("overall_match_score", { precision: 3, scale: 2 }).notNull(),
  
  // Match reasoning
  matchReasoning: text("match_reasoning"),
  matchFactors: jsonb("match_factors").$type<{
    positive: string[],
    negative: string[],
    opportunities: string[]
  }>(),
  
  // Recommendation tier
  recommendationTier: text("recommendation_tier").$type<"perfect" | "strong" | "good" | "possible">().notNull(),
  
  // Creator interest
  creatorInterested: boolean("creator_interested"),
  creatorResponseDate: timestamp("creator_response_date"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  createdBy: integer("created_by").references(() => users.id),
}, (table) => [
  index("idx_creator_matches_project").on(table.projectId, table.overallMatchScore),
  index("idx_creator_matches_unique").on(table.projectId, table.creatorId),
]);

// Creator shortlists (similar to director shortlists)
export const creatorShortlists = pgTable("creator_shortlists", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  creatorId: integer("creator_id").notNull().references(() => creatorProfiles.id),
  matchId: integer("match_id").references(() => creatorProjectMatches.id),
  
  // Selection tracking
  addedBy: integer("added_by").notNull().references(() => users.id),
  addedAt: timestamp("added_at").defaultNow().notNull(),
  
  // Creator commitment
  commitmentConfirmed: boolean("commitment_confirmed").default(false),
  commitmentDate: timestamp("commitment_date"),
  proposalDeadline: timestamp("proposal_deadline"),
  
  // Selection status
  isSelected: boolean("is_selected").default(false),
  selectionDate: timestamp("selection_date"),
  selectionNotes: text("selection_notes"),
  
  // Package selection
  selectedPackageId: integer("selected_package_id").references(() => creatorContentPackages.id),
  customPackageDetails: jsonb("custom_package_details"),
  agreedPrice: integer("agreed_price"), // in cents
  
  // Performance tracking
  contentDelivered: boolean("content_delivered").default(false),
  deliveryDate: timestamp("delivery_date"),
  performanceMetrics: jsonb("performance_metrics"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

### Step 9: Platform API Configuration Table

**File**: `db/schema.ts`

**Action**: Add for managing platform integrations

```typescript
// Platform API configurations
export const platformApiConfigs = pgTable("platform_api_configs", {
  id: serial("id").primaryKey(),
  platform: text("platform").notNull().unique(),
  
  // API credentials (encrypted)
  apiKey: text("api_key"),
  apiSecret: text("api_secret"),
  clientId: text("client_id"),
  clientSecret: text("client_secret"),
  
  // OAuth configuration
  authorizationUrl: text("authorization_url"),
  tokenUrl: text("token_url"),
  redirectUri: text("redirect_uri"),
  scopes: text("scopes").array().default([]),
  
  // Webhook configuration
  webhookUrl: text("webhook_url"),
  webhookSecret: text("webhook_secret"),
  webhookEvents: text("webhook_events").array().default([]),
  
  // Rate limiting
  rateLimitPerHour: integer("rate_limit_per_hour").default(1000),
  rateLimitPerDay: integer("rate_limit_per_day").default(10000),
  currentHourlyUsage: integer("current_hourly_usage").default(0),
  currentDailyUsage: integer("current_daily_usage").default(0),
  rateLimitResetAt: timestamp("rate_limit_reset_at"),
  
  // Health and status
  isActive: boolean("is_active").default(true),
  lastHealthCheck: timestamp("last_health_check"),
  healthCheckStatus: text("health_check_status").$type<"healthy" | "degraded" | "down">().default("healthy"),
  lastError: text("last_error"),
  
  // Metadata
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

### Step 10: Migration Script

**File**: `db/migrations/add-creator-tables.sql`

**Action**: Create migration file

```sql
-- Add creator role to users
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'creator';

-- Create all creator tables
-- Copy the CREATE TABLE statements from Drizzle's generated SQL

-- Add indexes
CREATE INDEX idx_creator_profiles_user_id ON creator_profiles(user_id);
CREATE INDEX idx_creator_profiles_platform ON creator_profiles(primary_platform);
CREATE INDEX idx_creator_profiles_available ON creator_profiles(available_for_work);
CREATE INDEX idx_creator_social_accounts_creator ON creator_social_accounts(creator_id);
CREATE INDEX idx_creator_portfolio_items_creator ON creator_portfolio_items(creator_id);
CREATE INDEX idx_creator_packages_active ON creator_content_packages(creator_id, is_active);

-- Add full-text search
CREATE INDEX idx_creator_profiles_search ON creator_profiles USING gin(
  to_tsvector('english', 
    coalesce(display_name, '') || ' ' || 
    coalesce(bio, '') || ' ' || 
    coalesce(array_to_string(content_niche, ' '), '')
  )
);
```

---

# 02-api-routes.md

## Creator API Routes Implementation

### Overview

This document provides all API routes needed for creator functionality. Follow the exact structure and validation rules.

### Step 1: Creator Profile Routes

**File**: `server/api/creators/profile.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorProfiles, creatorSocialAccounts, users } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';

const router = Router();

// Get creator profile
router.get('/profile', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    const profile = await db.query.creatorProfiles.findFirst({
      where: eq(creatorProfiles.userId, userId),
      with: {
        socialAccounts: true,
      },
    });
    
    if (!profile) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }
    
    // Calculate profile completeness
    const completeness = calculateProfileCompleteness(profile);
    
    res.json({
      profile: {
        ...profile,
        profileCompleteness: completeness,
      },
    });
  } catch (error) {
    console.error('Error fetching creator profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Create creator profile
const createProfileSchema = z.object({
  displayName: z.string().min(2).max(50),
  bio: z.string().max(500).optional(),
  shortBio: z.string().max(150).optional(),
  location: z.string().optional(),
  primaryPlatform: z.enum(['tiktok', 'youtube', 'instagram', 'multi_platform']),
  contentNiche: z.array(z.string()).min(1).max(5),
  experienceLevel: z.enum(['micro', 'emerging', 'established', 'top_tier']).optional(),
  languages: z.array(z.string()).min(1),
  turnaroundTime: z.enum(['24-48h', '3-5days', '1week', '2weeks']).optional(),
  responseTime: z.enum(['instant', 'same_day', '24h', '48h']).optional(),
});

router.post('/profile', requireAuth, validateRequest(createProfileSchema), async (req, res) => {
  try {
    const userId = req.user!.id;
    const data = req.validatedData;
    
    // Check if profile already exists
    const existing = await db.query.creatorProfiles.findFirst({
      where: eq(creatorProfiles.userId, userId),
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Creator profile already exists' });
    }
    
    // Update user role to creator
    await db.update(users)
      .set({ role: 'creator' })
      .where(eq(users.id, userId));
    
    // Create profile
    const [profile] = await db.insert(creatorProfiles)
      .values({
        userId,
        ...data,
        profileCompleteness: 20, // Basic info complete
      })
      .returning();
    
    res.status(201).json({ profile });
  } catch (error) {
    console.error('Error creating creator profile:', error);
    res.status(500).json({ error: 'Failed to create profile' });
  }
});

// Update creator profile
const updateProfileSchema = createProfileSchema.partial().extend({
  website: z.string().url().optional().or(z.literal('')),
  availableForWork: z.boolean().optional(),
  baseContentRate: z.number().min(0).optional(),
  preferredDealStructure: z.enum(['per_post', 'package', 'campaign', 'flexible']).optional(),
  minProjectBudget: z.number().min(0).optional(),
  commercialExperience: z.boolean().optional(),
  traditionalMediaInterest: z.boolean().optional(),
  availableRegions: z.array(z.string()).optional(),
  travelWillingness: z.enum(['local_only', 'regional', 'national', 'international']).optional(),
  remoteContentCapable: z.boolean().optional(),
  preferredBrands: z.array(z.string()).optional(),
  avoidBrands: z.array(z.string()).optional(),
});

router.patch('/profile', requireAuth, validateRequest(updateProfileSchema), async (req, res) => {
  try {
    const userId = req.user!.id;
    const updates = req.validatedData;
    
    const [updated] = await db.update(creatorProfiles)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(creatorProfiles.userId, userId))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }
    
    // Recalculate completeness
    const completeness = calculateProfileCompleteness(updated);
    await db.update(creatorProfiles)
      .set({ profileCompleteness: completeness })
      .where(eq(creatorProfiles.id, updated.id));
    
    res.json({ 
      profile: {
        ...updated,
        profileCompleteness: completeness,
      },
    });
  } catch (error) {
    console.error('Error updating creator profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Helper function to calculate profile completeness
function calculateProfileCompleteness(profile: any): number {
  let score = 0;
  const weights = {
    basicInfo: 20,
    bio: 10,
    socialAccounts: 20,
    portfolio: 20,
    packages: 15,
    audience: 15,
  };
  
  // Basic info
  if (profile.displayName && profile.primaryPlatform && profile.contentNiche?.length > 0) {
    score += weights.basicInfo;
  }
  
  // Bio
  if (profile.bio && profile.shortBio) {
    score += weights.bio;
  }
  
  // Social accounts (check separately)
  if (profile.socialAccounts?.length > 0) {
    score += weights.socialAccounts;
  }
  
  // Add other checks...
  
  return Math.min(score, 100);
}

export default router;
```

### Step 2: Social Account Management Routes

**File**: `server/api/creators/social-accounts.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorProfiles, creatorSocialAccounts } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireCreator } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';
import { encryptToken, decryptToken } from '../../utils/encryption';
import { fetchPlatformMetrics } from '../../services/social-platforms';

const router = Router();

// List connected accounts
router.get('/social-accounts', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    
    const accounts = await db.query.creatorSocialAccounts.findMany({
      where: eq(creatorSocialAccounts.creatorId, creatorProfile.id),
      columns: {
        accessToken: false,
        refreshToken: false,
      },
    });
    
    res.json({ accounts });
  } catch (error) {
    console.error('Error fetching social accounts:', error);
    res.status(500).json({ error: 'Failed to fetch social accounts' });
  }
});

// Connect social account
const connectAccountSchema = z.object({
  platform: z.enum(['tiktok', 'youtube', 'instagram', 'twitter', 'linkedin', 'facebook']),
  username: z.string().min(1),
  profileUrl: z.string().url(),
  platformUserId: z.string().optional(),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  tokenExpiry: z.string().datetime().optional(),
});

router.post('/social-accounts/connect', requireAuth, requireCreator, validateRequest(connectAccountSchema), async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const data = req.validatedData;
    
    // Check if account already connected
    const existing = await db.query.creatorSocialAccounts.findFirst({
      where: and(
        eq(creatorSocialAccounts.creatorId, creatorProfile.id),
        eq(creatorSocialAccounts.platform, data.platform)
      ),
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Account already connected for this platform' });
    }
    
    // Encrypt tokens if provided
    const encryptedData = {
      ...data,
      accessToken: data.accessToken ? encryptToken(data.accessToken) : null,
      refreshToken: data.refreshToken ? encryptToken(data.refreshToken) : null,
    };
    
    // Fetch initial metrics if we have access token
    let metrics = {};
    if (data.accessToken) {
      try {
        metrics = await fetchPlatformMetrics(data.platform, data.accessToken);
      } catch (error) {
        console.error('Failed to fetch initial metrics:', error);
      }
    }
    
    const [account] = await db.insert(creatorSocialAccounts)
      .values({
        creatorId: creatorProfile.id,
        ...encryptedData,
        ...metrics,
      })
      .returning();
    
    // Update creator profile with aggregated metrics
    await updateCreatorAggregateMetrics(creatorProfile.id);
    
    res.status(201).json({ 
      account: {
        ...account,
        accessToken: undefined,
        refreshToken: undefined,
      },
    });
  } catch (error) {
    console.error('Error connecting social account:', error);
    res.status(500).json({ error: 'Failed to connect social account' });
  }
});

// Sync account metrics
router.post('/social-accounts/:accountId/sync', requireAuth, requireCreator, async (req, res) => {
  try {
    const { accountId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const account = await db.query.creatorSocialAccounts.findFirst({
      where: and(
        eq(creatorSocialAccounts.id, parseInt(accountId)),
        eq(creatorSocialAccounts.creatorId, creatorProfile.id)
      ),
    });
    
    if (!account) {
      return res.status(404).json({ error: 'Social account not found' });
    }
    
    if (!account.accessToken) {
      return res.status(400).json({ error: 'No access token available for sync' });
    }
    
    try {
      // Decrypt token and fetch metrics
      const accessToken = decryptToken(account.accessToken);
      const metrics = await fetchPlatformMetrics(account.platform, accessToken);
      
      // Update account
      await db.update(creatorSocialAccounts)
        .set({
          ...metrics,
          lastSyncedAt: new Date(),
          syncAttempts: 0,
          lastSyncError: null,
        })
        .where(eq(creatorSocialAccounts.id, account.id));
      
      // Update aggregate metrics
      await updateCreatorAggregateMetrics(creatorProfile.id);
      
      res.json({ success: true, metrics });
    } catch (syncError: any) {
      // Log sync error
      await db.update(creatorSocialAccounts)
        .set({
          lastSyncError: syncError.message,
          syncAttempts: account.syncAttempts + 1,
        })
        .where(eq(creatorSocialAccounts.id, account.id));
      
      throw syncError;
    }
  } catch (error) {
    console.error('Error syncing social account:', error);
    res.status(500).json({ error: 'Failed to sync social account' });
  }
});

// Disconnect social account
router.delete('/social-accounts/:accountId', requireAuth, requireCreator, async (req, res) => {
  try {
    const { accountId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const deleted = await db.delete(creatorSocialAccounts)
      .where(and(
        eq(creatorSocialAccounts.id, parseInt(accountId)),
        eq(creatorSocialAccounts.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Social account not found' });
    }
    
    // Update aggregate metrics
    await updateCreatorAggregateMetrics(creatorProfile.id);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error disconnecting social account:', error);
    res.status(500).json({ error: 'Failed to disconnect social account' });
  }
});

// Helper to update creator aggregate metrics
async function updateCreatorAggregateMetrics(creatorId: number) {
  const accounts = await db.query.creatorSocialAccounts.findMany({
    where: eq(creatorSocialAccounts.creatorId, creatorId),
  });
  
  const totalFollowers = accounts.reduce((sum, acc) => sum + (acc.followers || 0), 0);
  const totalEngagement = accounts.reduce((sum, acc) => {
    const engagement = (acc.avgLikes || 0) + (acc.avgComments || 0) + (acc.avgShares || 0);
    return sum + engagement;
  }, 0);
  
  const avgEngagementRate = accounts.length > 0
    ? accounts.reduce((sum, acc) => sum + parseFloat(acc.engagementRate || '0'), 0) / accounts.length
    : 0;
  
  await db.update(creatorProfiles)
    .set({
      totalFollowers,
      avgEngagementRate: avgEngagementRate.toString(),
      updatedAt: new Date(),
    })
    .where(eq(creatorProfiles.id, creatorId));
}

export default router;
```

### Step 3: Content Package Routes

**File**: `server/api/creators/packages.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorContentPackages } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import { requireAuth, requireCreator } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';

const router = Router();

// List creator's packages
router.get('/packages', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    
    const packages = await db.query.creatorContentPackages.findMany({
      where: eq(creatorContentPackages.creatorId, creatorProfile.id),
      orderBy: (packages, { asc }) => [asc(packages.displayOrder)],
    });
    
    res.json({ packages });
  } catch (error) {
    console.error('Error fetching packages:', error);
    res.status(500).json({ error: 'Failed to fetch packages' });
  }
});

// Create package
const createPackageSchema = z.object({
  packageName: z.string().min(3).max(100),
  packageType: z.enum(['standard', 'custom', 'campaign']).default('standard'),
  description: z.string().max(500).optional(),
  deliverables: z.array(z.object({
    platform: z.string(),
    contentType: z.enum(['video', 'story', 'post', 'reel', 'carousel', 'live']),
    quantity: z.number().min(1),
    duration: z.string().optional(),
    specifications: z.string(),
    includedRevisions: z.number().min(0).default(1),
  })).min(1),
  basePrice: z.number().min(5000), // $50 minimum
  rushDeliveryAvailable: z.boolean().default(false),
  rushDeliveryPrice: z.number().optional(),
  usageRights: z.enum(['organic_only', 'paid_ads_30days', 'paid_ads_90days', 'paid_ads_unlimited', 'full_buyout']),
  exclusivityPeriod: z.number().min(0).default(0),
  whitelistingIncluded: z.boolean().default(false),
  whitelistingDuration: z.number().optional(),
  turnaroundDays: z.number().min(1).max(30),
  maxRevisions: z.number().min(0).max(10).default(2),
  rawFilesIncluded: z.boolean().default(false),
  performanceBonuses: z.array(z.object({
    metric: z.enum(['views', 'engagement', 'clicks', 'conversions']),
    threshold: z.number(),
    bonusAmount: z.number(),
    description: z.string(),
  })).optional(),
});

router.post('/packages', requireAuth, requireCreator, validateRequest(createPackageSchema), async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const data = req.validatedData;
    
    // Validate rush delivery price if enabled
    if (data.rushDeliveryAvailable && !data.rushDeliveryPrice) {
      return res.status(400).json({ 
        error: 'Rush delivery price required when rush delivery is available' 
      });
    }
    
    const [package] = await db.insert(creatorContentPackages)
      .values({
        creatorId: creatorProfile.id,
        ...data,
      })
      .returning();
    
    res.status(201).json({ package });
  } catch (error) {
    console.error('Error creating package:', error);
    res.status(500).json({ error: 'Failed to create package' });
  }
});

// Update package
router.patch('/packages/:packageId', requireAuth, requireCreator, validateRequest(createPackageSchema.partial()), async (req, res) => {
  try {
    const { packageId } = req.params;
    const creatorProfile = req.creatorProfile!;
    const updates = req.validatedData;
    
    const [updated] = await db.update(creatorContentPackages)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(
        eq(creatorContentPackages.id, parseInt(packageId)),
        eq(creatorContentPackages.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: 'Package not found' });
    }
    
    res.json({ package: updated });
  } catch (error) {
    console.error('Error updating package:', error);
    res.status(500).json({ error: 'Failed to update package' });
  }
});

// Toggle package active status
router.patch('/packages/:packageId/toggle', requireAuth, requireCreator, async (req, res) => {
  try {
    const { packageId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const package = await db.query.creatorContentPackages.findFirst({
      where: and(
        eq(creatorContentPackages.id, parseInt(packageId)),
        eq(creatorContentPackages.creatorId, creatorProfile.id)
      ),
    });
    
    if (!package) {
      return res.status(404).json({ error: 'Package not found' });
    }
    
    const [updated] = await db.update(creatorContentPackages)
      .set({
        isActive: !package.isActive,
        updatedAt: new Date(),
      })
      .where(eq(creatorContentPackages.id, package.id))
      .returning();
    
    res.json({ package: updated });
  } catch (error) {
    console.error('Error toggling package status:', error);
    res.status(500).json({ error: 'Failed to toggle package status' });
  }
});

// Delete package
router.delete('/packages/:packageId', requireAuth, requireCreator, async (req, res) => {
  try {
    const { packageId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const deleted = await db.delete(creatorContentPackages)
      .where(and(
        eq(creatorContentPackages.id, parseInt(packageId)),
        eq(creatorContentPackages.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Package not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting package:', error);
    res.status(500).json({ error: 'Failed to delete package' });
  }
});

export default router;
```

### Step 4: Portfolio Management Routes

**File**: `server/api/creators/portfolio.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorPortfolioItems } from '@db/schema';
import { eq, and, desc, sql } from 'drizzle-orm';
import { requireAuth, requireCreator } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';
import { analyzeContent } from '../../services/content-analysis';

const router = Router();

// List portfolio items
router.get('/portfolio', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const { featured, platform, contentType, limit = 20, offset = 0 } = req.query;
    
    let query = db.select().from(creatorPortfolioItems)
      .where(eq(creatorPortfolioItems.creatorId, creatorProfile.id));
    
    // Apply filters
    const conditions = [eq(creatorPortfolioItems.creatorId, creatorProfile.id)];
    
    if (featured === 'true') {
      conditions.push(eq(creatorPortfolioItems.featured, true));
    }
    
    if (platform) {
      conditions.push(eq(creatorPortfolioItems.platform, platform as any));
    }
    
    if (contentType) {
      conditions.push(eq(creatorPortfolioItems.contentType, contentType as any));
    }
    
    const items = await db.query.creatorPortfolioItems.findMany({
      where: and(...conditions),
      orderBy: [
        desc(creatorPortfolioItems.featured),
        desc(creatorPortfolioItems.displayOrder),
        desc(creatorPortfolioItems.publishedAt),
      ],
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
    
    // Get total count
    const [{ count }] = await db.select({ count: sql`count(*)` })
      .from(creatorPortfolioItems)
      .where(and(...conditions));
    
    res.json({
      items,
      total: Number(count),
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
  } catch (error) {
    console.error('Error fetching portfolio:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
});

// Add portfolio item
const createPortfolioItemSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  contentUrl: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  platform: z.enum(['tiktok', 'youtube', 'instagram', 'twitter', 'multi_platform']),
  platformContentId: z.string().optional(),
  platformUrl: z.string().url().optional(),
  contentType: z.enum(['sponsored', 'organic', 'campaign', 'spec']),
  format: z.enum(['video', 'image', 'carousel', 'story', 'reel']),
  duration: z.number().optional(),
  brandName: z.string().optional(),
  brandLogo: z.string().url().optional(),
  campaignName: z.string().optional(),
  isSponsoredContent: z.boolean().default(false),
  contentCategories: z.array(z.string()).min(1),
  hashtags: z.array(z.string()).optional(),
  publishedAt: z.string().datetime(),
});

router.post('/portfolio', requireAuth, requireCreator, validateRequest(createPortfolioItemSchema), async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const data = req.validatedData;
    
    // Analyze content if video URL provided
    let contentAnalysis = {};
    if (data.format === 'video' && data.contentUrl) {
      try {
        contentAnalysis = await analyzeContent(data.contentUrl);
      } catch (error) {
        console.error('Content analysis failed:', error);
      }
    }
    
    const [item] = await db.insert(creatorPortfolioItems)
      .values({
        creatorId: creatorProfile.id,
        ...data,
        ...contentAnalysis,
      })
      .returning();
    
    res.status(201).json({ item });
  } catch (error) {
    console.error('Error creating portfolio item:', error);
    res.status(500).json({ error: 'Failed to create portfolio item' });
  }
});

// Update portfolio item
router.patch('/portfolio/:itemId', requireAuth, requireCreator, validateRequest(createPortfolioItemSchema.partial()), async (req, res) => {
  try {
    const { itemId } = req.params;
    const creatorProfile = req.creatorProfile!;
    const updates = req.validatedData;
    
    const [updated] = await db.update(creatorPortfolioItems)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(
        eq(creatorPortfolioItems.id, parseInt(itemId)),
        eq(creatorPortfolioItems.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }
    
    res.json({ item: updated });
  } catch (error) {
    console.error('Error updating portfolio item:', error);
    res.status(500).json({ error: 'Failed to update portfolio item' });
  }
});

// Update metrics for portfolio item
router.post('/portfolio/:itemId/metrics', requireAuth, requireCreator, async (req, res) => {
  try {
    const { itemId } = req.params;
    const creatorProfile = req.creatorProfile!;
    const { views, likes, comments, shares, saves } = req.body;
    
    // Calculate engagement rate
    const totalEngagement = (likes || 0) + (comments || 0) + (shares || 0) + (saves || 0);
    const engagementRate = views > 0 ? (totalEngagement / views) * 100 : 0;
    
    const [updated] = await db.update(creatorPortfolioItems)
      .set({
        views,
        likes,
        comments,
        shares,
        saves,
        engagementRate: engagementRate.toFixed(2),
        metricsUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(
        eq(creatorPortfolioItems.id, parseInt(itemId)),
        eq(creatorPortfolioItems.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }
    
    res.json({ item: updated });
  } catch (error) {
    console.error('Error updating portfolio metrics:', error);
    res.status(500).json({ error: 'Failed to update metrics' });
  }
});

// Toggle featured status
router.patch('/portfolio/:itemId/featured', requireAuth, requireCreator, async (req, res) => {
  try {
    const { itemId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const item = await db.query.creatorPortfolioItems.findFirst({
      where: and(
        eq(creatorPortfolioItems.id, parseInt(itemId)),
        eq(creatorPortfolioItems.creatorId, creatorProfile.id)
      ),
    });
    
    if (!item) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }
    
    const [updated] = await db.update(creatorPortfolioItems)
      .set({
        featured: !item.featured,
        updatedAt: new Date(),
      })
      .where(eq(creatorPortfolioItems.id, item.id))
      .returning();
    
    res.json({ item: updated });
  } catch (error) {
    console.error('Error toggling featured status:', error);
    res.status(500).json({ error: 'Failed to toggle featured status' });
  }
});

// Delete portfolio item
router.delete('/portfolio/:itemId', requireAuth, requireCreator, async (req, res) => {
  try {
    const { itemId } = req.params;
    const creatorProfile = req.creatorProfile!;
    
    const deleted = await db.delete(creatorPortfolioItems)
      .where(and(
        eq(creatorPortfolioItems.id, parseInt(itemId)),
        eq(creatorPortfolioItems.creatorId, creatorProfile.id)
      ))
      .returning();
    
    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting portfolio item:', error);
    res.status(500).json({ error: 'Failed to delete portfolio item' });
  }
});

export default router;
```

### Step 5: Creator Discovery Routes (For Brands)

**File**: `server/api/creators/discovery.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorProfiles, creatorSocialAccounts, creatorPortfolioItems } from '@db/schema';
import { eq, and, or, gte, lte, inArray, sql, desc, asc } from 'drizzle-orm';
import { requireAuth, requireClient } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';

const router = Router();

// Search creators
const searchCreatorsSchema = z.object({
  // Search query
  query: z.string().optional(),
  
  // Filters
  platforms: z.array(z.enum(['tiktok', 'youtube', 'instagram', 'multi_platform'])).optional(),
  contentNiches: z.array(z.string()).optional(),
  experienceLevels: z.array(z.enum(['micro', 'emerging', 'established', 'top_tier'])).optional(),
  
  // Audience filters
  minFollowers: z.number().optional(),
  maxFollowers: z.number().optional(),
  minEngagementRate: z.number().optional(),
  audienceGender: z.enum(['male_majority', 'female_majority', 'balanced']).optional(),
  audienceAgeRanges: z.array(z.string()).optional(),
  audienceCountries: z.array(z.string()).optional(),
  
  // Work preferences
  turnaroundTimes: z.array(z.enum(['24-48h', '3-5days', '1week', '2weeks'])).optional(),
  languages: z.array(z.string()).optional(),
  
  // Budget
  maxRate: z.number().optional(),
  
  // Location
  regions: z.array(z.string()).optional(),
  remoteCapable: z.boolean().optional(),
  
  // Sorting
  sortBy: z.enum(['relevance', 'followers', 'engagement', 'recent']).default('relevance'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  
  // Pagination
  limit: z.number().min(1).max(100).default(20),
  offset: z.number().min(0).default(0),
});

router.post('/search', requireAuth, requireClient, validateRequest(searchCreatorsSchema), async (req, res) => {
  try {
    const filters = req.validatedData;
    
    // Build query conditions
    const conditions = [
      eq(creatorProfiles.availableForWork, true),
    ];
    
    // Text search
    if (filters.query) {
      conditions.push(
        or(
          sql`${creatorProfiles.displayName} ILIKE ${`%${filters.query}%`}`,
          sql`${creatorProfiles.bio} ILIKE ${`%${filters.query}%`}`,
          sql`array_to_string(${creatorProfiles.contentNiche}, ' ') ILIKE ${`%${filters.query}%`}`
        )!
      );
    }
    
    // Platform filter
    if (filters.platforms?.length) {
      conditions.push(inArray(creatorProfiles.primaryPlatform, filters.platforms));
    }
    
    // Niche filter
    if (filters.contentNiches?.length) {
      conditions.push(
        sql`${creatorProfiles.contentNiche} && ${filters.contentNiches}`
      );
    }
    
    // Experience level filter
    if (filters.experienceLevels?.length) {
      conditions.push(inArray(creatorProfiles.experienceLevel, filters.experienceLevels));
    }
    
    // Follower range
    if (filters.minFollowers) {
      conditions.push(gte(creatorProfiles.totalFollowers, filters.minFollowers));
    }
    if (filters.maxFollowers) {
      conditions.push(lte(creatorProfiles.totalFollowers, filters.maxFollowers));
    }
    
    // Engagement rate
    if (filters.minEngagementRate) {
      conditions.push(gte(creatorProfiles.avgEngagementRate, filters.minEngagementRate.toString()));
    }
    
    // Turnaround time
    if (filters.turnaroundTimes?.length) {
      conditions.push(inArray(creatorProfiles.turnaroundTime, filters.turnaroundTimes));
    }
    
    // Languages
    if (filters.languages?.length) {
      conditions.push(
        sql`${creatorProfiles.languages} && ${filters.languages}`
      );
    }
    
    // Budget
    if (filters.maxRate) {
      conditions.push(lte(creatorProfiles.baseContentRate, filters.maxRate));
    }
    
    // Location
    if (filters.remoteCapable !== undefined) {
      conditions.push(eq(creatorProfiles.remoteContentCapable, filters.remoteCapable));
    }
    
    // Build order by
    let orderBy;
    switch (filters.sortBy) {
      case 'followers':
        orderBy = filters.sortOrder === 'asc' 
          ? asc(creatorProfiles.totalFollowers)
          : desc(creatorProfiles.totalFollowers);
        break;
      case 'engagement':
        orderBy = filters.sortOrder === 'asc'
          ? asc(creatorProfiles.avgEngagementRate)
          : desc(creatorProfiles.avgEngagementRate);
        break;
      case 'recent':
        orderBy = desc(creatorProfiles.createdAt);
        break;
      default:
        // Relevance - would need full-text search or AI scoring
        orderBy = desc(creatorProfiles.totalFollowers);
    }
    
    // Execute query
    const creators = await db.query.creatorProfiles.findMany({
      where: and(...conditions),
      with: {
        socialAccounts: {
          columns: {
            platform: true,
            username: true,
            followers: true,
            isVerified: true,
          },
        },
      },
      orderBy,
      limit: filters.limit,
      offset: filters.offset,
    });
    
    // Get total count
    const [{ count }] = await db.select({ count: sql`count(*)` })
      .from(creatorProfiles)
      .where(and(...conditions));
    
    // Get sample content for each creator
    const creatorsWithContent = await Promise.all(
      creators.map(async (creator) => {
        const topContent = await db.query.creatorPortfolioItems.findMany({
          where: and(
            eq(creatorPortfolioItems.creatorId, creator.id),
            eq(creatorPortfolioItems.featured, true)
          ),
          limit: 3,
          orderBy: desc(creatorPortfolioItems.engagementRate),
        });
        
        return {
          ...creator,
          topContent,
        };
      })
    );
    
    res.json({
      creators: creatorsWithContent,
      total: Number(count),
      limit: filters.limit,
      offset: filters.offset,
    });
  } catch (error) {
    console.error('Error searching creators:', error);
    res.status(500).json({ error: 'Failed to search creators' });
  }
});

// Get creator details
router.get('/:creatorId', requireAuth, async (req, res) => {
  try {
    const { creatorId } = req.params;
    
    const creator = await db.query.creatorProfiles.findFirst({
      where: eq(creatorProfiles.id, parseInt(creatorId)),
      with: {
        socialAccounts: {
          columns: {
            accessToken: false,
            refreshToken: false,
          },
        },
      },
    });
    
    if (!creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    
    // Get portfolio highlights
    const portfolio = await db.query.creatorPortfolioItems.findMany({
      where: eq(creatorPortfolioItems.creatorId, creator.id),
      orderBy: [
        desc(creatorPortfolioItems.featured),
        desc(creatorPortfolioItems.engagementRate),
      ],
      limit: 12,
    });
    
    // Get packages
    const packages = await db.query.creatorContentPackages.findMany({
      where: and(
        eq(creatorContentPackages.creatorId, creator.id),
        eq(creatorContentPackages.isActive, true)
      ),
    });
    
    res.json({
      creator,
      portfolio,
      packages,
    });
  } catch (error) {
    console.error('Error fetching creator details:', error);
    res.status(500).json({ error: 'Failed to fetch creator details' });
  }
});

// Get creator availability
router.get('/:creatorId/availability', requireAuth, requireClient, async (req, res) => {
  try {
    const { creatorId } = req.params;
    const { startDate, endDate } = req.query;
    
    const creator = await db.query.creatorProfiles.findFirst({
      where: eq(creatorProfiles.id, parseInt(creatorId)),
      columns: {
        id: true,
        availableForWork: true,
        turnaroundTime: true,
        responseTime: true,
      },
    });
    
    if (!creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    
    // TODO: Check calendar/booking conflicts
    
    res.json({
      available: creator.availableForWork,
      turnaroundTime: creator.turnaroundTime,
      responseTime: creator.responseTime,
      conflicts: [], // Would include booked dates
    });
  } catch (error) {
    console.error('Error checking creator availability:', error);
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

export default router;
```

### Step 6: Analytics Routes

**File**: `server/api/creators/analytics.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { creatorAnalyticsHistory, creatorPortfolioItems } from '@db/schema';
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm';
import { requireAuth, requireCreator } from '../../middleware/auth';
import { startOfDay, subDays, format } from 'date-fns';

const router = Router();

// Get analytics overview
router.get('/overview', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const { period = '30days' } = req.query;
    
    // Calculate date range
    let startDate;
    switch (period) {
      case '7days':
        startDate = subDays(new Date(), 7);
        break;
      case '30days':
        startDate = subDays(new Date(), 30);
        break;
      case '90days':
        startDate = subDays(new Date(), 90);
        break;
      default:
        startDate = subDays(new Date(), 30);
    }
    
    // Get latest snapshot
    const latestSnapshot = await db.query.creatorAnalyticsHistory.findFirst({
      where: eq(creatorAnalyticsHistory.creatorId, creatorProfile.id),
      orderBy: desc(creatorAnalyticsHistory.snapshotDate),
    });
    
    // Get historical data for comparison
    const historicalData = await db.query.creatorAnalyticsHistory.findMany({
      where: and(
        eq(creatorAnalyticsHistory.creatorId, creatorProfile.id),
        gte(creatorAnalyticsHistory.snapshotDate, format(startDate, 'yyyy-MM-dd'))
      ),
      orderBy: asc(creatorAnalyticsHistory.snapshotDate),
    });
    
    // Calculate growth metrics
    const oldestSnapshot = historicalData[0];
    const growth = oldestSnapshot && latestSnapshot ? {
      followers: {
        absolute: latestSnapshot.totalFollowers - oldestSnapshot.totalFollowers,
        percentage: ((latestSnapshot.totalFollowers - oldestSnapshot.totalFollowers) / oldestSnapshot.totalFollowers) * 100,
      },
      engagement: {
        absolute: parseFloat(latestSnapshot.avgEngagementRate || '0') - parseFloat(oldestSnapshot.avgEngagementRate || '0'),
        percentage: oldestSnapshot.avgEngagementRate && parseFloat(oldestSnapshot.avgEngagementRate) > 0
          ? ((parseFloat(latestSnapshot.avgEngagementRate || '0') - parseFloat(oldestSnapshot.avgEngagementRate)) / parseFloat(oldestSnapshot.avgEngagementRate)) * 100
          : 0,
      },
    } : null;
    
    // Get content performance
    const contentStats = await db.select({
      totalContent: sql`count(*)`,
      avgEngagement: sql`avg(${creatorPortfolioItems.engagementRate})`,
      totalViews: sql`sum(${creatorPortfolioItems.views})`,
      sponsoredContent: sql`count(*) filter (where ${creatorPortfolioItems.isSponsoredContent} = true)`,
    })
    .from(creatorPortfolioItems)
    .where(eq(creatorPortfolioItems.creatorId, creatorProfile.id));
    
    res.json({
      current: latestSnapshot ? {
        totalFollowers: latestSnapshot.totalFollowers,
        avgEngagementRate: latestSnapshot.avgEngagementRate,
        platformBreakdown: latestSnapshot.platformMetrics,
      } : null,
      growth,
      contentStats: contentStats[0],
      historicalData: historicalData.map(snapshot => ({
        date: snapshot.snapshotDate,
        followers: snapshot.totalFollowers,
        engagement: snapshot.avgEngagementRate,
      })),
    });
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Get platform-specific analytics
router.get('/platforms', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    
    // Get latest snapshot with platform breakdown
    const latestSnapshot = await db.query.creatorAnalyticsHistory.findFirst({
      where: eq(creatorAnalyticsHistory.creatorId, creatorProfile.id),
      orderBy: desc(creatorAnalyticsHistory.snapshotDate),
    });
    
    if (!latestSnapshot || !latestSnapshot.platformMetrics) {
      return res.json({ platforms: {} });
    }
    
    // Get historical platform data (last 30 days)
    const historicalData = await db.query.creatorAnalyticsHistory.findMany({
      where: and(
        eq(creatorAnalyticsHistory.creatorId, creatorProfile.id),
        gte(creatorAnalyticsHistory.snapshotDate, format(subDays(new Date(), 30), 'yyyy-MM-dd'))
      ),
      orderBy: asc(creatorAnalyticsHistory.snapshotDate),
    });
    
    // Process platform trends
    const platformTrends: Record<string, any> = {};
    
    Object.keys(latestSnapshot.platformMetrics).forEach(platform => {
      const platformHistory = historicalData.map(snapshot => ({
        date: snapshot.snapshotDate,
        ...(snapshot.platformMetrics as any)[platform],
      }));
      
      platformTrends[platform] = {
        current: (latestSnapshot.platformMetrics as any)[platform],
        history: platformHistory,
      };
    });
    
    res.json({ platforms: platformTrends });
  } catch (error) {
    console.error('Error fetching platform analytics:', error);
    res.status(500).json({ error: 'Failed to fetch platform analytics' });
  }
});

// Get content performance analytics
router.get('/content-performance', requireAuth, requireCreator, async (req, res) => {
  try {
    const creatorProfile = req.creatorProfile!;
    const { period = '30days', groupBy = 'category' } = req.query;
    
    // Calculate date range
    let startDate;
    switch (period) {
      case '7days':
        startDate = subDays(new Date(), 7);
        break;
      case '30days':
        startDate = subDays(new Date(), 30);
        break;
      case '90days':
        startDate = subDays(new Date(), 90);
        break;
      case 'all':
        startDate = new Date('2020-01-01');
        break;
      default:
        startDate = subDays(new Date(), 30);
    }
    
    // Get content performance grouped by requested dimension
    let groupColumn;
    switch (groupBy) {
      case 'platform':
        groupColumn = creatorPortfolioItems.platform;
        break;
      case 'type':
        groupColumn = creatorPortfolioItems.contentType;
        break;
      case 'brand':
        groupColumn = creatorPortfolioItems.brandName;
        break;
      default:
        groupColumn = sql`${creatorPortfolioItems.contentCategories}[1]`; // First category
    }
    
    const performance = await db.select({
      group: groupColumn,
      count: sql`count(*)`,
      avgViews: sql`avg(${creatorPortfolioItems.views})`,
      avgEngagement: sql`avg(${creatorPortfolioItems.engagementRate})`,
      totalViews: sql`sum(${creatorPortfolioItems.views})`,
      totalEngagement: sql`sum(${creatorPortfolioItems.likes} + ${creatorPortfolioItems.comments} + ${creatorPortfolioItems.shares})`,
    })
    .from(creatorPortfolioItems)
    .where(and(
      eq(creatorPortfolioItems.creatorId, creatorProfile.id),
      gte(creatorPortfolioItems.publishedAt, startDate)
    ))
    .groupBy(groupColumn)
    .orderBy(desc(sql`avg(${creatorPortfolioItems.engagementRate})`));
    
    // Get top performing content
    const topContent = await db.query.creatorPortfolioItems.findMany({
      where: and(
        eq(creatorPortfolioItems.creatorId, creatorProfile.id),
        gte(creatorPortfolioItems.publishedAt, startDate)
      ),
      orderBy: desc(creatorPortfolioItems.engagementRate),
      limit: 10,
    });
    
    res.json({
      performance,
      topContent,
      period,
      groupBy,
    });
  } catch (error) {
    console.error('Error fetching content performance:', error);
    res.status(500).json({ error: 'Failed to fetch content performance' });
  }
});

// Record analytics snapshot (called by cron job)
router.post('/snapshot', requireAuth, async (req, res) => {
  // This would typically be called by a cron job with admin auth
  // For now, we'll allow creators to trigger their own snapshot
  
  try {
    const creatorProfile = req.creatorProfile!;
    
    // Aggregate current metrics from social accounts
    const socialAccounts = await db.query.creatorSocialAccounts.findMany({
      where: eq(creatorSocialAccounts.creatorId, creatorProfile.id),
    });
    
    if (socialAccounts.length === 0) {
      return res.status(400).json({ error: 'No social accounts connected' });
    }
    
    // Calculate platform metrics
    const platformMetrics: Record<string, any> = {};
    let totalFollowers = 0;
    let totalEngagement = 0;
    let totalPosts = 0;
    
    socialAccounts.forEach(account => {
      const engagement = (account.avgLikes || 0) + (account.avgComments || 0) + (account.avgShares || 0);
      
      platformMetrics[account.platform] = {
        followers: account.followers || 0,
        following: account.following || 0,
        posts: account.totalPosts || 0,
        engagement,
        engagementRate: parseFloat(account.engagementRate || '0'),
        avgViews: account.avgViews || 0,
        avgLikes: account.avgLikes || 0,
        avgComments: account.avgComments || 0,
        avgShares: account.avgShares || 0,
      };
      
      totalFollowers += account.followers || 0;
      totalEngagement += engagement;
      totalPosts += account.totalPosts || 0;
    });
    
    const avgEngagementRate = socialAccounts.length > 0
      ? socialAccounts.reduce((sum, acc) => sum + parseFloat(acc.engagementRate || '0'), 0) / socialAccounts.length
      : 0;
    
    // Get previous snapshot for growth calculation
    const previousSnapshot = await db.query.creatorAnalyticsHistory.findFirst({
      where: eq(creatorAnalyticsHistory.creatorId, creatorProfile.id),
      orderBy: desc(creatorAnalyticsHistory.snapshotDate),
    });
    
    // Calculate growth
    const followerGrowth = previousSnapshot ? totalFollowers - previousSnapshot.totalFollowers : 0;
    const followerGrowthRate = previousSnapshot && previousSnapshot.totalFollowers > 0
      ? ((followerGrowth / previousSnapshot.totalFollowers) * 100)
      : 0;
    
    // Create snapshot
    const [snapshot] = await db.insert(creatorAnalyticsHistory)
      .values({
        creatorId: creatorProfile.id,
        snapshotDate: format(new Date(), 'yyyy-MM-dd'),
        snapshotType: 'daily',
        totalFollowers,
        totalPosts,
        totalEngagement,
        avgEngagementRate: avgEngagementRate.toFixed(2),
        platformMetrics,
        followerGrowth,
        followerGrowthRate: followerGrowthRate.toFixed(2),
      })
      .returning();
    
    res.json({ snapshot });
  } catch (error) {
    console.error('Error creating analytics snapshot:', error);
    res.status(500).json({ error: 'Failed to create snapshot' });
  }
});

export default router;
```

### Step 7: Main Router Integration

**File**: `server/api/index.ts`

**Action**: Add creator routes to main API router

```typescript
import { Router } from 'express';
// ... existing imports ...
import creatorProfileRoutes from './creators/profile';
import creatorSocialRoutes from './creators/social-accounts';
import creatorPackageRoutes from './creators/packages';
import creatorPortfolioRoutes from './creators/portfolio';
import creatorDiscoveryRoutes from './creators/discovery';
import creatorAnalyticsRoutes from './creators/analytics';

const router = Router();

// ... existing routes ...

// Creator routes
router.use('/creators', creatorProfileRoutes);
router.use('/creators', creatorSocialRoutes);
router.use('/creators', creatorPackageRoutes);
router.use('/creators', creatorPortfolioRoutes);
router.use('/creators/discovery', creatorDiscoveryRoutes);
router.use('/creators/analytics', creatorAnalyticsRoutes);

export default router;
```

---

# 03-creator-onboarding.md

## Creator Onboarding Flow Implementation

### Overview

This document details the step-by-step onboarding process for creators, including UI components and business logic.

### Onboarding Steps

1. **Account Creation** - Basic user registration
2. **Role Selection** - Choose creator role
3. **Profile Setup** - Basic creator information
4. **Platform Connection** - Connect social media accounts
5. **Audience Verification** - Validate follower counts
6. **Content Showcase** - Select portfolio pieces
7. **Package Creation** - Set up service offerings
8. **Agreement Signing** - Accept terms

### Step 1: Role Selection Component

**File**: `client/src/components/onboarding/RoleSelection.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, Camera, Edit, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

export function RoleSelection() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [isLoading, setIsLoading] = React.useState(false);

  const roles = [
    {
      id: 'director',
      title: 'Director',
      description: 'Create commercials, brand films, and video content',
      icon: Video,
      path: '/onboarding/director',
    },
    {
      id: 'photographer',
      title: 'Photographer',
      description: 'Shoot campaigns, products, and brand imagery',
      icon: Camera,
      path: '/onboarding/photographer',
    },
    {
      id: 'editor',
      title: 'Editor',
      description: 'Edit commercials, social content, and brand videos',
      icon: Edit,
      path: '/onboarding/editor',
    },
    {
      id: 'creator',
      title: 'Content Creator',
      description: 'Create social media content and influence audiences',
      icon: Sparkles,
      path: '/onboarding/creator',
      isNew: true,
    },
  ];

  const handleRoleSelect = async (role: string, path: string) => {
    setIsLoading(true);
    try {
      await api.patch('/auth/user', { role });
      await updateUser({ ...user!, role });
      navigate(path);
    } catch (error) {
      console.error('Failed to update role:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Welcome to distinkt</h1>
        <p className="text-gray-600">What type of creative professional are you?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {roles.map((role) => {
          const Icon = role.icon;
          return (
            <Card
              key={role.id}
              className="relative cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => handleRoleSelect(role.id, role.path)}
            >
              {role.isNew && (
                <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                  New
                </div>
              )}
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <Icon className="h-8 w-8 text-primary" />
                  <CardTitle>{role.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription>{role.description}</CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
```

### Step 2: Creator Profile Setup

**File**: `client/src/components/onboarding/creator/ProfileSetup.tsx`

```typescript
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

const profileSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  shortBio: z.string().max(150, 'Short bio must be less than 150 characters').optional(),
  location: z.string().optional(),
  primaryPlatform: z.enum(['tiktok', 'youtube', 'instagram', 'multi_platform']),
  contentNiche: z.array(z.string()).min(1, 'Select at least one niche'),
  experienceLevel: z.enum(['micro', 'emerging', 'established', 'top_tier']),
  languages: z.array(z.string()).min(1, 'Select at least one language'),
  turnaroundTime: z.enum(['24-48h', '3-5days', '1week', '2weeks']),
  responseTime: z.enum(['instant', 'same_day', '24h', '48h']),
});

type ProfileFormData = z.infer<typeof profileSchema>;

const CONTENT_NICHES = [
  'Beauty',
  'Fashion',
  'Lifestyle',
  'Tech',
  'Gaming',
  'Food',
  'Travel',
  'Fitness',
  'Comedy',
  'Education',
  'Finance',
  'Parenting',
  'Pets',
  'Home & DIY',
  'Art & Design',
];

const LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Italian',
  'Portuguese',
  'Chinese',
  'Japanese',
  'Korean',
  'Arabic',
];

export function CreatorProfileSetup() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      experienceLevel: 'emerging',
      turnaroundTime: '3-5days',
      responseTime: '24h',
      languages: ['English'],
      contentNiche: [],
    },
  });

  const onSubmit = async (data: ProfileFormData) => {
    setIsLoading(true);
    try {
      await api.post('/creators/profile', data);
      toast({
        title: 'Profile created!',
        description: 'Let\'s connect your social media accounts',
      });
      navigate('/onboarding/creator/connect-platforms');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>Create Your Creator Profile</CardTitle>
          <CardDescription>
            Tell brands about yourself and what makes you unique
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Display Name */}
            <div>
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                {...register('displayName')}
                placeholder="How you want to be known"
              />
              {errors.displayName && (
                <p className="text-sm text-red-500 mt-1">{errors.displayName.message}</p>
              )}
            </div>

            {/* Bio */}
            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                {...register('bio')}
                placeholder="Tell brands about yourself, your content style, and what you're passionate about"
                rows={4}
              />
              <p className="text-sm text-gray-500 mt-1">
                {watch('bio')?.length || 0}/500 characters
              </p>
            </div>

            {/* Short Bio */}
            <div>
              <Label htmlFor="shortBio">Short Bio</Label>
              <Input
                id="shortBio"
                {...register('shortBio')}
                placeholder="A brief tagline that appears on your card"
                maxLength={150}
              />
              <p className="text-sm text-gray-500 mt-1">
                {watch('shortBio')?.length || 0}/150 characters
              </p>
            </div>

            {/* Location */}
            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="City, Country"
              />
            </div>

            {/* Primary Platform */}
            <div>
              <Label htmlFor="primaryPlatform">Primary Platform</Label>
              <Select
                onValueChange={(value) => setValue('primaryPlatform', value as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Where you're most active" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="multi_platform">Multi-Platform</SelectItem>
                </SelectContent>
              </Select>
              {errors.primaryPlatform && (
                <p className="text-sm text-red-500 mt-1">{errors.primaryPlatform.message}</p>
              )}
            </div>

            {/* Content Niches */}
            <div>
              <Label>Content Niches</Label>
              <MultiSelect
                options={CONTENT_NICHES.map(niche => ({ label: niche, value: niche }))}
                value={watch('contentNiche')}
                onChange={(values) => setValue('contentNiche', values)}
                placeholder="Select your content categories"
              />
              {errors.contentNiche && (
                <p className="text-sm text-red-500 mt-1">{errors.contentNiche.message}</p>
              )}
            </div>

            {/* Experience Level */}
            <div>
              <Label htmlFor="experienceLevel">Experience Level</Label>
              <Select
                onValueChange={(value) => setValue('experienceLevel', value as any)}
                defaultValue="emerging"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="micro">Micro (Under 10K followers)</SelectItem>
                  <SelectItem value="emerging">Emerging (10K-100K followers)</SelectItem>
                  <SelectItem value="established">Established (100K-1M followers)</SelectItem>
                  <SelectItem value="top_tier">Top Tier (1M+ followers)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Languages */}
            <div>
              <Label>Languages</Label>
              <MultiSelect
                options={LANGUAGES.map(lang => ({ label: lang, value: lang }))}
                value={watch('languages')}
                onChange={(values) => setValue('languages', values)}
                placeholder="Languages you create content in"
              />
              {errors.languages && (
                <p className="text-sm text-red-500 mt-1">{errors.languages.message}</p>
              )}
            </div>

            {/* Turnaround Time */}
            <div>
              <Label htmlFor="turnaroundTime">Typical Turnaround Time</Label>
              <Select
                onValueChange={(value) => setValue('turnaroundTime', value as any)}
                defaultValue="3-5days"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24-48h">24-48 hours</SelectItem>
                  <SelectItem value="3-5days">3-5 days</SelectItem>
                  <SelectItem value="1week">1 week</SelectItem>
                  <SelectItem value="2weeks">2 weeks</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Response Time */}
            <div>
              <Label htmlFor="responseTime">Response Time</Label>
              <Select
                onValueChange={(value) => setValue('responseTime', value as any)}
                defaultValue="24h"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instant">Instant (within 1 hour)</SelectItem>
                  <SelectItem value="same_day">Same day</SelectItem>
                  <SelectItem value="24h">Within 24 hours</SelectItem>
                  <SelectItem value="48h">Within 48 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Creating Profile...' : 'Continue to Platform Connection'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
```

### Step 3: Platform Connection Component

**File**: `client/src/components/onboarding/creator/PlatformConnection.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Instagram, Youtube, Music2, Twitter, Linkedin, Facebook, Check, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

interface Platform {
  id: string;
  name: string;
  icon: any;
  color: string;
  authUrl?: string;
  requiresManual: boolean;
}

const PLATFORMS: Platform[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    icon: Music2,
    color: 'bg-black',
    requiresManual: true, // TikTok API requires approval
  },
  {
    id: 'instagram',
    name: 'Instagram',
    icon: Instagram,
    color: 'bg-gradient-to-br from-purple-600 to-pink-600',
    authUrl: '/api/auth/instagram',
    requiresManual: false,
  },
  {
    id: 'youtube',
    name: 'YouTube',
    icon: Youtube,
    color: 'bg-red-600',
    authUrl: '/api/auth/youtube',
    requiresManual: false,
  },
  {
    id: 'twitter',
    name: 'Twitter',
    icon: Twitter,
    color: 'bg-blue-500',
    requiresManual: true,
  },
];

export function PlatformConnection() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [connectedPlatforms, setConnectedPlatforms] = React.useState<string[]>([]);
  const [manualForm, setManualForm] = React.useState<{ platform: string; username: string; url: string }>({
    platform: '',
    username: '',
    url: '',
  });
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    fetchConnectedAccounts();
  }, []);

  const fetchConnectedAccounts = async () => {
    try {
      const response = await api.get('/creators/social-accounts');
      setConnectedPlatforms(response.data.accounts.map((acc: any) => acc.platform));
    } catch (error) {
      console.error('Failed to fetch connected accounts:', error);
    }
  };

  const handleOAuthConnect = (platform: Platform) => {
    if (platform.authUrl) {
      // Store return URL
      localStorage.setItem('oauth_return_url', window.location.pathname);
      window.location.href = platform.authUrl;
    }
  };

  const handleManualConnect = async () => {
    if (!manualForm.platform || !manualForm.username || !manualForm.url) {
      toast({
        title: 'Missing information',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/creators/social-accounts/connect', {
        platform: manualForm.platform,
        username: manualForm.username,
        profileUrl: manualForm.url,
      });
      
      await fetchConnectedAccounts();
      setManualForm({ platform: '', username: '', url: '' });
      
      toast({
        title: 'Account connected!',
        description: `${manualForm.platform} account has been connected`,
      });
    } catch (error) {
      toast({
        title: 'Connection failed',
        description: 'Please check your information and try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinue = () => {
    if (connectedPlatforms.length === 0) {
      toast({
        title: 'No platforms connected',
        description: 'Please connect at least one social media account',
        variant: 'destructive',
      });
      return;
    }
    navigate('/onboarding/creator/portfolio');
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Connect Your Social Media</h1>
        <p className="text-gray-600">
          Connect your accounts to showcase your reach and import your best content
        </p>
      </div>

      {/* OAuth Platforms */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Quick Connect</CardTitle>
          <CardDescription>
            Click to connect your accounts automatically
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {PLATFORMS.filter(p => !p.requiresManual).map((platform) => {
              const Icon = platform.icon;
              const isConnected = connectedPlatforms.includes(platform.id);
              
              return (
                <button
                  key={platform.id}
                  onClick={() => !isConnected && handleOAuthConnect(platform)}
                  disabled={isConnected}
                  className={`
                    relative p-4 rounded-lg text-white flex flex-col items-center space-y-2
                    ${isConnected ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90 cursor-pointer'}
                    ${platform.color}
                  `}
                >
                  {isConnected && (
                    <div className="absolute -top-2 -right-2 bg-green-500 rounded-full p-1">
                      <Check className="h-4 w-4" />
                    </div>
                  )}
                  <Icon className="h-8 w-8" />
                  <span className="text-sm font-medium">{platform.name}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Manual Connection */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Manual Connection</CardTitle>
          <CardDescription>
            For platforms that require manual entry
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              We'll verify your account ownership and fetch your metrics within 24 hours
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <Label>Platform</Label>
              <select
                className="w-full p-2 border rounded-md"
                value={manualForm.platform}
                onChange={(e) => setManualForm({ ...manualForm, platform: e.target.value })}
              >
                <option value="">Select platform</option>
                {PLATFORMS.filter(p => p.requiresManual).map(platform => (
                  <option key={platform.id} value={platform.id}>
                    {platform.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label>Username</Label>
              <Input
                placeholder="@username"
                value={manualForm.username}
                onChange={(e) => setManualForm({ ...manualForm, username: e.target.value })}
              />
            </div>

            <div>
              <Label>Profile URL</Label>
              <Input
                type="url"
                placeholder="https://..."
                value={manualForm.url}
                onChange={(e) => setManualForm({ ...manualForm, url: e.target.value })}
              />
            </div>

            <Button
              onClick={handleManualConnect}
              disabled={isLoading || !manualForm.platform}
              className="w-full"
            >
              {isLoading ? 'Connecting...' : 'Connect Account'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Connected Accounts Summary */}
      {connectedPlatforms.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Connected Accounts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {connectedPlatforms.map(platform => {
                const platformInfo = PLATFORMS.find(p => p.id === platform);
                return platformInfo ? (
                  <div
                    key={platform}
                    className="flex items-center space-x-2 bg-gray-100 px-3 py-1 rounded-full"
                  >
                    <platformInfo.icon className="h-4 w-4" />
                    <span className="text-sm">{platformInfo.name}</span>
                  </div>
                ) : null;
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Continue Button */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button onClick={handleContinue}>
          Continue to Portfolio
        </Button>
      </div>
    </div>
  );
}
```

### Step 4: Portfolio Selection Component

**File**: `client/src/components/onboarding/creator/PortfolioSelection.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, X, ExternalLink, Upload, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

interface PortfolioItem {
  id?: number;
  title: string;
  contentUrl: string;
  platform: string;
  contentType: 'sponsored' | 'organic' | 'campaign';
  description?: string;
  metrics?: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

export function PortfolioSelection() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [portfolioItems, setPortfolioItems] = React.useState<PortfolioItem[]>([]);
  const [importedContent, setImportedContent] = React.useState<any[]>([]);
  const [isImporting, setIsImporting] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [currentItem, setCurrentItem] = React.useState<PortfolioItem>({
    title: '',
    contentUrl: '',
    platform: '',
    contentType: 'organic',
  });

  React.useEffect(() => {
    importRecentContent();
  }, []);

  const importRecentContent = async () => {
    setIsImporting(true);
    try {
      const response = await api.get('/creators/import-content');
      setImportedContent(response.data.content);
    } catch (error) {
      console.error('Failed to import content:', error);
    } finally {
      setIsImporting(false);
    }
  };

  const handleAddItem = () => {
    if (!currentItem.title || !currentItem.contentUrl) {
      toast({
        title: 'Missing information',
        description: 'Please provide a title and URL',
        variant: 'destructive',
      });
      return;
    }

    setPortfolioItems([...portfolioItems, currentItem]);
    setCurrentItem({
      title: '',
      contentUrl: '',
      platform: '',
      contentType: 'organic',
    });
  };

  const handleRemoveItem = (index: number) => {
    setPortfolioItems(portfolioItems.filter((_, i) => i !== index));
  };

  const handleImportItem = (item: any) => {
    const portfolioItem: PortfolioItem = {
      title: item.caption || 'Untitled',
      contentUrl: item.url,
      platform: item.platform,
      contentType: item.isSponsored ? 'sponsored' : 'organic',
      metrics: {
        views: item.views || 0,
        likes: item.likes || 0,
        comments: item.comments || 0,
        shares: item.shares || 0,
      },
    };
    setPortfolioItems([...portfolioItems, portfolioItem]);
  };

  const handleSave = async () => {
    if (portfolioItems.length === 0) {
      toast({
        title: 'No portfolio items',
        description: 'Please add at least one piece of content',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      // Save each portfolio item
      for (const item of portfolioItems) {
        await api.post('/creators/portfolio', {
          ...item,
          publishedAt: new Date().toISOString(),
          contentCategories: ['general'], // Would be determined by AI
        });
      }

      toast({
        title: 'Portfolio saved!',
        description: 'Your best work has been showcased',
      });
      navigate('/onboarding/creator/packages');
    } catch (error) {
      toast({
        title: 'Save failed',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Showcase Your Best Work</h1>
        <p className="text-gray-600">
          Add examples of your content that demonstrate your style and performance
        </p>
      </div>

      {/* Import from Connected Accounts */}
      {importedContent.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Import Recent Content</CardTitle>
            <CardDescription>
              Select from your recent posts to add to your portfolio
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isImporting ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {importedContent.slice(0, 6).map((item, index) => (
                  <div
                    key={index}
                    className="relative group cursor-pointer"
                    onClick={() => handleImportItem(item)}
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.caption}
                      className="w-full aspect-square object-cover rounded-lg"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                      <Plus className="h-8 w-8 text-white" />
                    </div>
                    <div className="mt-2">
                      <p className="text-sm font-medium truncate">{item.caption}</p>
                      <p className="text-xs text-gray-500">
                        {item.views?.toLocaleString()} views
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Manual Add */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add Content Manually</CardTitle>
          <CardDescription>
            Add specific pieces you want to highlight
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input
                placeholder="Give this content a title"
                value={currentItem.title}
                onChange={(e) => setCurrentItem({ ...currentItem, title: e.target.value })}
              />
            </div>

            <div>
              <Label>Content URL</Label>
              <Input
                type="url"
                placeholder="https://..."
                value={currentItem.contentUrl}
                onChange={(e) => setCurrentItem({ ...currentItem, contentUrl: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Platform</Label>
                <select
                  className="w-full p-2 border rounded-md"
                  value={currentItem.platform}
                  onChange={(e) => setCurrentItem({ ...currentItem, platform: e.target.value })}
                >
                  <option value="">Select platform</option>
                  <option value="tiktok">TikTok</option>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="twitter">Twitter</option>
                </select>
              </div>

              <div>
                <Label>Content Type</Label>
                <select
                  className="w-full p-2 border rounded-md"
                  value={currentItem.contentType}
                  onChange={(e) => setCurrentItem({ ...currentItem, contentType: e.target.value as any })}
                >
                  <option value="organic">Organic</option>
                  <option value="sponsored">Sponsored</option>
                  <option value="campaign">Campaign</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Description (Optional)</Label>
              <Textarea
                placeholder="Describe this content and what made it successful"
                value={currentItem.description}
                onChange={(e) => setCurrentItem({ ...currentItem, description: e.target.value })}
                rows={3}
              />
            </div>

            <Button onClick={handleAddItem} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add to Portfolio
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Current Portfolio */}
      {portfolioItems.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Your Portfolio ({portfolioItems.length} items)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {portfolioItems.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{item.title}</h4>
                    <p className="text-sm text-gray-500">
                      {item.platform} • {item.contentType}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <a
                      href={item.contentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-gray-100 rounded"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      onClick={() => handleRemoveItem(index)}
                      className="p-2 hover:bg-gray-100 rounded"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button onClick={handleSave} disabled={isSaving || portfolioItems.length === 0}>
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            'Continue to Packages'
          )}
        </Button>
      </div>
    </div>
  );
}
```

### Step 5: Package Creation Component

**File**: `client/src/components/onboarding/creator/PackageCreation.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, Package, Zap, DollarSign, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

const deliverableSchema = z.object({
  platform: z.string(),
  contentType: z.enum(['video', 'story', 'post', 'reel', 'carousel', 'live']),
  quantity: z.number().min(1),
  duration: z.string().optional(),
  specifications: z.string(),
  includedRevisions: z.number().min(0).default(1),
});

const packageSchema = z.object({
  packageName: z.string().min(3, 'Package name must be at least 3 characters'),
  description: z.string().optional(),
  deliverables: z.array(deliverableSchema).min(1, 'Add at least one deliverable'),
  basePrice: z.number().min(5000, 'Minimum price is $50'),
  turnaroundDays: z.number().min(1).max(30),
  usageRights: z.enum(['organic_only', 'paid_ads_30days', 'paid_ads_90days', 'paid_ads_unlimited', 'full_buyout']),
  rushDeliveryAvailable: z.boolean(),
  rushDeliveryPrice: z.number().optional(),
});

type PackageFormData = z.infer<typeof packageSchema>;

const STARTER_PACKAGES = [
  {
    name: 'Social Media Starter',
    description: 'Perfect for brands new to creator partnerships',
    deliverables: [
      {
        platform: 'instagram',
        contentType: 'post' as const,
        quantity: 1,
        specifications: 'Feed post with caption',
        includedRevisions: 1,
      },
      {
        platform: 'instagram',
        contentType: 'story' as const,
        quantity: 3,
        specifications: 'Story slides with swipe-up',
        includedRevisions: 1,
      },
    ],
    basePrice: 25000, // $250
    turnaroundDays: 5,
    usageRights: 'organic_only' as const,
  },
  {
    name: 'TikTok Bundle',
    description: 'Viral-ready TikTok content package',
    deliverables: [
      {
        platform: 'tiktok',
        contentType: 'video' as const,
        quantity: 3,
        duration: '15-60 seconds',
        specifications: 'Trending audio, branded hashtags',
        includedRevisions: 2,
      },
    ],
    basePrice: 50000, // $500
    turnaroundDays: 7,
    usageRights: 'paid_ads_30days' as const,
  },
];

export function PackageCreation() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [savedPackages, setSavedPackages] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PackageFormData>({
    resolver: zodResolver(packageSchema),
    defaultValues: {
      deliverables: [
        {
          platform: '',
          contentType: 'post',
          quantity: 1,
          specifications: '',
          includedRevisions: 1,
        },
      ],
      rushDeliveryAvailable: false,
      turnaroundDays: 5,
      usageRights: 'organic_only',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'deliverables',
  });

  const rushDeliveryAvailable = watch('rushDeliveryAvailable');

  const onSubmit = async (data: PackageFormData) => {
    setIsLoading(true);
    try {
      const response = await api.post('/creators/packages', data);
      setSavedPackages([...savedPackages, response.data.package]);
      reset();
      toast({
        title: 'Package created!',
        description: 'You can create more packages or continue',
      });
    } catch (error) {
      toast({
        title: 'Failed to create package',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadStarterPackage = (starterPackage: typeof STARTER_PACKAGES[0]) => {
    setValue('packageName', starterPackage.name);
    setValue('description', starterPackage.description);
    setValue('deliverables', starterPackage.deliverables);
    setValue('basePrice', starterPackage.basePrice);
    setValue('turnaroundDays', starterPackage.turnaroundDays);
    setValue('usageRights', starterPackage.usageRights);
  };

  const handleContinue = () => {
    if (savedPackages.length === 0) {
      toast({
        title: 'No packages created',
        description: 'Please create at least one package',
        variant: 'destructive',
      });
      return;
    }
    navigate('/onboarding/creator/agreement');
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Create Your Service Packages</h1>
        <p className="text-gray-600">
          Define what you offer to brands with clear deliverables and pricing
        </p>
      </div>

      {/* Starter Templates */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Quick Start Templates</CardTitle>
          <CardDescription>
            Use these templates as a starting point
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {STARTER_PACKAGES.map((pkg, index) => (
              <div
                key={index}
                className="p-4 border rounded-lg cursor-pointer hover:border-primary"
                onClick={() => loadStarterPackage(pkg)}
              >
                <h4 className="font-medium mb-1">{pkg.name}</h4>
                <p className="text-sm text-gray-500 mb-2">{pkg.description}</p>
                <p className="text-sm font-medium">${pkg.basePrice / 100}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Package Form */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Package Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Package Name */}
            <div>
              <Label htmlFor="packageName">Package Name</Label>
              <Input
                id="packageName"
                {...register('packageName')}
                placeholder="e.g., Instagram Engagement Bundle"
              />
              {errors.packageName && (
                <p className="text-sm text-red-500 mt-1">{errors.packageName.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Describe what's included and what makes this package special"
                rows={3}
              />
            </div>

            {/* Deliverables */}
            <div>
              <Label>Deliverables</Label>
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="p-4 border rounded-lg space-y-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">Deliverable {index + 1}</span>
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => remove(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>Platform</Label>
                        <select
                          className="w-full p-2 border rounded-md"
                          {...register(`deliverables.${index}.platform`)}
                        >
                          <option value="">Select platform</option>
                          <option value="instagram">Instagram</option>
                          <option value="tiktok">TikTok</option>
                          <option value="youtube">YouTube</option>
                          <option value="twitter">Twitter</option>
                        </select>
                      </div>

                      <div>
                        <Label>Content Type</Label>
                        <select
                          className="w-full p-2 border rounded-md"
                          {...register(`deliverables.${index}.contentType`)}
                        >
                          <option value="post">Post</option>
                          <option value="story">Story</option>
                          <option value="video">Video</option>
                          <option value="reel">Reel</option>
                          <option value="carousel">Carousel</option>
                          <option value="live">Live</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          {...register(`deliverables.${index}.quantity`, { valueAsNumber: true })}
                        />
                      </div>

                      <div>
                        <Label>Duration (if video)</Label>
                        <Input
                          {...register(`deliverables.${index}.duration`)}
                          placeholder="e.g., 30-60 sec"
                        />
                      </div>

                      <div>
                        <Label>Revisions</Label>
                        <Input
                          type="number"
                          min="0"
                          {...register(`deliverables.${index}.includedRevisions`, { valueAsNumber: true })}
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Specifications</Label>
                      <Input
                        {...register(`deliverables.${index}.specifications`)}
                        placeholder="e.g., Includes caption, hashtags, and product tags"
                      />
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => append({
                    platform: '',
                    contentType: 'post',
                    quantity: 1,
                    specifications: '',
                    includedRevisions: 1,
                  })}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Deliverable
                </Button>
              </div>
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="basePrice">Base Price ($)</Label>
                <Input
                  id="basePrice"
                  type="number"
                  min="50"
                  step="10"
                  {...register('basePrice', {
                    valueAsNumber: true,
                    setValueAs: (v) => v * 100, // Convert to cents
                  })}
                  placeholder="250"
                />
                {errors.basePrice && (
                  <p className="text-sm text-red-500 mt-1">{errors.basePrice.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="turnaroundDays">Turnaround Time (days)</Label>
                <Input
                  id="turnaroundDays"
                  type="number"
                  min="1"
                  max="30"
                  {...register('turnaroundDays', { valueAsNumber: true })}
                />
              </div>
            </div>

            {/* Usage Rights */}
            <div>
              <Label>Usage Rights</Label>
              <Select
                onValueChange={(value) => setValue('usageRights', value as any)}
                defaultValue="organic_only"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="organic_only">Organic Only</SelectItem>
                  <SelectItem value="paid_ads_30days">Paid Ads (30 days)</SelectItem>
                  <SelectItem value="paid_ads_90days">Paid Ads (90 days)</SelectItem>
                  <SelectItem value="paid_ads_unlimited">Paid Ads (Unlimited)</SelectItem>
                  <SelectItem value="full_buyout">Full Buyout</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Rush Delivery */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="rushDelivery"
                  {...register('rushDeliveryAvailable')}
                  className="rounded"
                />
                <Label htmlFor="rushDelivery">Offer rush delivery</Label>
              </div>

              {rushDeliveryAvailable && (
                <div>
                  <Label htmlFor="rushDeliveryPrice">Rush Delivery Fee ($)</Label>
                  <Input
                    id="rushDeliveryPrice"
                    type="number"
                    min="0"
                    step="10"
                    {...register('rushDeliveryPrice', {
                      valueAsNumber: true,
                      setValueAs: (v) => v * 100,
                    })}
                    placeholder="100"
                  />
                </div>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Creating Package...' : 'Create Package'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Saved Packages */}
      {savedPackages.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Your Packages ({savedPackages.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {savedPackages.map((pkg, index) => (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">{pkg.packageName}</h4>
                      <p className="text-sm text-gray-500">{pkg.description}</p>
                      <p className="text-sm mt-1">
                        {pkg.deliverables.length} deliverables • {pkg.turnaroundDays} days
                      </p>
                    </div>
                    <p className="font-medium">${pkg.basePrice / 100}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button onClick={handleContinue}>
          Continue to Agreement
        </Button>
      </div>
    </div>
  );
}
```

### Step 6: Agreement Component

**File**: `client/src/components/onboarding/creator/Agreement.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, Download, ExternalLink } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

export function CreatorAgreement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [agreed, setAgreed] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [agreementUrl, setAgreementUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchAgreement();
  }, []);

  const fetchAgreement = async () => {
    try {
      const response = await api.get('/agreements/creator');
      setAgreementUrl(response.data.url);
    } catch (error) {
      console.error('Failed to fetch agreement:', error);
    }
  };

  const handleAccept = async () => {
    if (!agreed) {
      toast({
        title: 'Agreement required',
        description: 'Please read and accept the agreement to continue',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      await api.post('/creators/accept-agreement');
      
      toast({
        title: 'Welcome to distinkt!',
        description: 'Your creator account is now active',
      });
      
      // Mark onboarding complete and redirect to dashboard
      navigate('/creator/dashboard');
    } catch (error) {
      toast({
        title: 'Failed to accept agreement',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Creator Agreement</h1>
        <p className="text-gray-600">
          Review and accept our creator agreement to start working with brands
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Key Terms</CardTitle>
          <CardDescription>
            Important points from our creator agreement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertDescription>
                <strong>Commission Structure:</strong> distinkt charges a 20% platform fee on all creator bookings
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <h4 className="font-medium">Your Responsibilities:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>Deliver content on time and as specified</li>
                <li>Maintain authenticity and disclose sponsored content</li>
                <li>Respect brand guidelines and confidentiality</li>
                <li>Respond to inquiries within your stated timeframe</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Platform Benefits:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>Secure payment processing and escrow</li>
                <li>Legal protection and dispute resolution</li>
                <li>Access to premium brand opportunities</li>
                <li>Analytics and growth tools</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Content Rights:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>You retain ownership of your content</li>
                <li>Brands receive usage rights as specified in each package</li>
                <li>distinkt may showcase your work in our portfolio (with permission)</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Full Agreement */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Full Agreement</CardTitle>
          <CardDescription>
            Please read the complete creator agreement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96 w-full rounded-md border p-4">
            <div className="space-y-4 text-sm">
              <h3 className="font-bold">CREATOR SERVICES AGREEMENT</h3>
              
              <p>
                This Creator Services Agreement ("Agreement") is entered into between distinkt, Inc. 
                ("Platform," "we," "us," or "our") and you ("Creator," "you," or "your").
              </p>

              <h4 className="font-semibold">1. SERVICES</h4>
              <p>
                1.1 Platform Services. We provide a technology platform that connects creators with 
                brands and agencies seeking content creation services.
              </p>
              <p>
                1.2 Creator Services. You agree to provide content creation services to clients 
                who book your services through the Platform.
              </p>

              <h4 className="font-semibold">2. CREATOR OBLIGATIONS</h4>
              <p>
                2.1 You represent and warrant that:
                - All information in your profile is accurate and current
                - You have the right to perform the services offered
                - Your content will be original and not infringe any third-party rights
                - You will comply with all applicable laws and regulations
              </p>

              <h4 className="font-semibold">3. PAYMENT TERMS</h4>
              <p>
                3.1 Platform Fee. distinkt charges a 20% platform fee on all bookings.
              </p>
              <p>
                3.2 Payment Processing. Payments are processed within 7 business days after 
                client approval of delivered content.
              </p>

              <h4 className="font-semibold">4. CONTENT RIGHTS</h4>
              <p>
                4.1 Your Content. You retain all rights to your content, subject to the usage 
                rights granted to clients.
              </p>
              <p>
                4.2 Usage Rights. Clients receive the usage rights specified in each booking.
              </p>

              <h4 className="font-semibold">5. CONFIDENTIALITY</h4>
              <p>
                You agree to maintain the confidentiality of all client information and not 
                disclose any confidential information without prior written consent.
              </p>

              <h4 className="font-semibold">6. TERM AND TERMINATION</h4>
              <p>
                This Agreement remains in effect until terminated by either party with 30 days 
                written notice.
              </p>

              {/* Add more sections as needed */}
            </div>
          </ScrollArea>

          <div className="flex items-center justify-between mt-4">
            <Button variant="outline" asChild>
              <a href={agreementUrl || '#'} download>
                <Download className="h-4 w-4 mr-2" />
                Download PDF
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={agreementUrl || '#'} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                View Full Agreement
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Accept Agreement */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="agree"
              checked={agreed}
              onCheckedChange={(checked) => setAgreed(checked as boolean)}
            />
            <label htmlFor="agree" className="text-sm">
              I have read, understood, and agree to the Creator Services Agreement and 
              acknowledge that clicking "Complete Onboarding" constitutes my electronic 
              signature.
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => navigate(-1)}>
          Back
        </Button>
        <Button 
          onClick={handleAccept} 
          disabled={!agreed || isLoading}
          size="lg"
        >
          {isLoading ? 'Setting up your account...' : 'Complete Onboarding'}
        </Button>
      </div>
    </div>
  );
}
```

---

# 04-creator-profile.md

## Creator Profile Management

### Overview

This document covers the creator profile page, editing functionality, and public profile view.

### Creator Profile View Component

**File**: `client/src/pages/creator/Profile.tsx`

```typescript
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { 
  Edit, 
  Globe, 
  MapPin, 
  Languages, 
  Clock, 
  DollarSign, 
  Users, 
  TrendingUp,
  Instagram,
  Youtube,
  Music2,
  Twitter,
  ExternalLink,
  CheckCircle,
  Package
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { formatNumber } from '@/lib/utils';
import { CreatorPortfolioGrid } from '@/components/creator/PortfolioGrid';
import { CreatorPackageList } from '@/components/creator/PackageList';
import { CreatorAnalyticsSummary } from '@/components/creator/AnalyticsSummary';

interface CreatorProfileData {
  profile: any;
  socialAccounts: any[];
  portfolio: any[];
  packages: any[];
  analytics: any;
}

export function CreatorProfile() {
  const { creatorId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [data, setData] = React.useState<CreatorProfileData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const isOwnProfile = !creatorId || user?.id === parseInt(creatorId);

  React.useEffect(() => {
    fetchProfileData();
  }, [creatorId]);

  const fetchProfileData = async () => {
    setIsLoading(true);
    try {
      const endpoint = creatorId 
        ? `/creators/discovery/${creatorId}`
        : '/creators/profile';
      
      const response = await api.get(endpoint);
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!data) {
    return <div>Profile not found</div>;
  }

  const { profile, socialAccounts, portfolio, packages } = data;

  const platformIcons: Record<string, any> = {
    instagram: Instagram,
    youtube: Youtube,
    tiktok: Music2,
    twitter: Twitter,
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={profile.photoUrl} />
              <AvatarFallback>{profile.displayName[0]}</AvatarFallback>
            </Avatar>
            
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h1 className="text-3xl font-bold">{profile.displayName}</h1>
                {profile.verifiedStatus?.instagram && (
                  <CheckCircle className="h-6 w-6 text-blue-500" />
                )}
              </div>
              
              <p className="text-gray-600 mb-3">{profile.shortBio}</p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <Badge variant="secondary">
                  <MapPin className="h-3 w-3 mr-1" />
                  {profile.location}
                </Badge>
                <Badge variant="secondary">
                  <Users className="h-3 w-3 mr-1" />
                  {formatNumber(profile.totalFollowers)} followers
                </Badge>
                <Badge variant="secondary">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {profile.avgEngagementRate}% engagement
                </Badge>
              </div>

              <div className="flex items-center space-x-3">
                {socialAccounts.map((account: any) => {
                  const Icon = platformIcons[account.platform] || Globe;
                  return (
                    <a
                      key={account.id}
                      href={account.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-gray-100 rounded-lg transition"
                    >
                      <Icon className="h-5 w-5" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {isOwnProfile && (
            <Button onClick={() => navigate('/creator/profile/edit')}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>

        {/* Profile Completeness (own profile only) */}
        {isOwnProfile && profile.profileCompleteness < 100 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-lg">Complete Your Profile</CardTitle>
              <CardDescription>
                A complete profile gets 3x more brand inquiries
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={profile.profileCompleteness} className="mb-2" />
              <p className="text-sm text-gray-600">
                {profile.profileCompleteness}% complete
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="about" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full max-w-2xl">
          <TabsTrigger value="about">About</TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="packages">Packages</TabsTrigger>
          {isOwnProfile && <TabsTrigger value="analytics">Analytics</TabsTrigger>}
        </TabsList>

        {/* About Tab */}
        <TabsContent value="about" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium mb-2">Bio</h3>
                <p className="text-gray-600 whitespace-pre-wrap">{profile.bio}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-2">Content Niches</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.contentNiche.map((niche: string) => (
                      <Badge key={niche} variant="outline">{niche}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-2">Languages</h3>
                  <div className="flex flex-wrap gap-2">
                    {profile.languages.map((lang: string) => (
                      <Badge key={lang} variant="outline">
                        <Languages className="h-3 w-3 mr-1" />
                        {lang}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-2">Work Preferences</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Response Time</span>
                      <span className="font-medium">
                        <Clock className="h-3 w-3 inline mr-1" />
                        {profile.responseTime.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Turnaround</span>
                      <span className="font-medium">{profile.turnaroundTime}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Travel</span>
                      <span className="font-medium">
                        {profile.travelWillingness.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-medium mb-2">Experience</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Level</span>
                      <Badge>{profile.experienceLevel}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Brand Deals</span>
                      <span className="font-medium">{profile.completedBrandDeals}</span>
                    </div>
                    {profile.commercialExperience && (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Commercial</span>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Audience Demographics */}
              {profile.audienceDemographics && (
                <div>
                  <h3 className="font-medium mb-3">Audience Demographics</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Age Distribution */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">Age Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {Object.entries(profile.audienceDemographics.ageRanges || {}).map(([age, percentage]) => (
                            <div key={age} className="flex items-center justify-between text-sm">
                              <span className="text-gray-600">{age}</span>
                              <span className="font-medium">{percentage}%</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Gender Split */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">Gender Split</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {Object.entries(profile.audienceDemographics.genderSplit || {}).map(([gender, percentage]) => (
                            <div key={gender} className="flex items-center justify-between text-sm">
                              <span className="text-gray-600 capitalize">{gender}</span>
                              <span className="font-medium">{percentage}%</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Top Locations */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">Top Locations</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-1">
                          {profile.audienceDemographics.topCountries?.slice(0, 5).map((country: string) => (
                            <p key={country} className="text-sm">{country}</p>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Portfolio Tab */}
        <TabsContent value="portfolio">
          <CreatorPortfolioGrid 
            items={portfolio} 
            isOwner={isOwnProfile}
            onUpdate={fetchProfileData}
          />
        </TabsContent>

        {/* Packages Tab */}
        <TabsContent value="packages">
          <CreatorPackageList 
            packages={packages}
            isOwner={isOwnProfile}
            creatorId={profile.id}
          />
        </TabsContent>

        {/* Analytics Tab (own profile only) */}
        {isOwnProfile && (
          <TabsContent value="analytics">
            <CreatorAnalyticsSummary creatorId={profile.id} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
```

### Profile Edit Component

**File**: `client/src/pages/creator/ProfileEdit.tsx`

```typescript
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Save, ArrowLeft, Upload, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

const profileSchema = z.object({
  // Basic Info
  displayName: z.string().min(2).max(50),
  bio: z.string().max(500).optional(),
  shortBio: z.string().max(150).optional(),
  location: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  
  // Professional Info
  contentNiche: z.array(z.string()).min(1),
  secondaryNiches: z.array(z.string()).optional(),
  experienceLevel: z.enum(['micro', 'emerging', 'established', 'top_tier']),
  languages: z.array(z.string()).min(1),
  captionLanguages: z.array(z.string()).optional(),
  
  // Work Preferences
  availableForWork: z.boolean(),
  turnaroundTime: z.enum(['24-48h', '3-5days', '1week', '2weeks']),
  responseTime: z.enum(['instant', 'same_day', '24h', '48h']),
  remoteContentCapable: z.boolean(),
  travelWillingness: z.enum(['local_only', 'regional', 'national', 'international']),
  availableRegions: z.array(z.string()).optional(),
  
  // Pricing
  baseContentRate: z.number().min(0).optional(),
  preferredDealStructure: z.enum(['per_post', 'package', 'campaign', 'flexible']),
  minProjectBudget: z.number().min(0).optional(),
  
  // Brand Preferences
  preferredBrands: z.array(z.string()).optional(),
  avoidBrands: z.array(z.string()).optional(),
  
  // Career Goals
  commercialExperience: z.boolean(),
  traditionalMediaInterest: z.boolean(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

const CONTENT_NICHES = [
  'Beauty', 'Fashion', 'Lifestyle', 'Tech', 'Gaming',
  'Food', 'Travel', 'Fitness', 'Comedy', 'Education',
  'Finance', 'Parenting', 'Pets', 'Home & DIY', 'Art & Design'
];

const LANGUAGES = [
  'English', 'Spanish', 'French', 'German', 'Italian',
  'Portuguese', 'Chinese', 'Japanese', 'Korean', 'Arabic'
];

const REGIONS = [
  'North America', 'South America', 'Europe', 'Asia',
  'Africa', 'Australia', 'Middle East'
];

export function CreatorProfileEdit() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [profile, setProfile] = React.useState<any>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    watch,
    reset,
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
  });

  React.useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/creators/profile');
      const data = response.data.profile;
      setProfile(data);
      
      // Reset form with fetched data
      reset({
        ...data,
        baseContentRate: data.baseContentRate ? data.baseContentRate / 100 : undefined,
        minProjectBudget: data.minProjectBudget ? data.minProjectBudget / 100 : undefined,
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      toast({
        title: 'Error loading profile',
        description: 'Please try again',
        variant: 'destructive',
      });
    }
  };

  const onSubmit = async (data: ProfileFormData) => {
    setIsLoading(true);
    try {
      // Convert prices to cents
      const submitData = {
        ...data,
        baseContentRate: data.baseContentRate ? data.baseContentRate * 100 : undefined,
        minProjectBudget: data.minProjectBudget ? data.minProjectBudget * 100 : undefined,
      };

      await api.patch('/creators/profile', submitData);
      
      toast({
        title: 'Profile updated!',
        description: 'Your changes have been saved',
      });
      
      navigate('/creator/profile');
    } catch (error) {
      toast({
        title: 'Update failed',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!profile) {
    return <div>Loading...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Edit Profile</h1>
          <p className="text-gray-600">Update your creator profile information</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/creator/profile')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Profile
        </Button>
      </div>

      {/* Unsaved Changes Alert */}
      {isDirty && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            You have unsaved changes. Don't forget to save before leaving!
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <Tabs defaultValue="basic" className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="professional">Professional</TabsTrigger>
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
          </TabsList>

          {/* Basic Info Tab */}
          <TabsContent value="basic">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  How you appear to brands on the platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    {...register('displayName')}
                    placeholder="Your creator name"
                  />
                  {errors.displayName && (
                    <p className="text-sm text-red-500 mt-1">{errors.displayName.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    {...register('bio')}
                    placeholder="Tell brands about yourself and your content"
                    rows={4}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    {watch('bio')?.length || 0}/500 characters
                  </p>
                </div>

                <div>
                  <Label htmlFor="shortBio">Short Bio</Label>
                  <Input
                    id="shortBio"
                    {...register('shortBio')}
                    placeholder="A brief tagline (appears on your card)"
                    maxLength={150}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    {watch('shortBio')?.length || 0}/150 characters
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      {...register('location')}
                      placeholder="City, Country"
                    />
                  </div>

                  <div>
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      {...register('website')}
                      placeholder="https://..."
                      type="url"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Professional Tab */}
          <TabsContent value="professional">
            <Card>
              <CardHeader>
                <CardTitle>Professional Details</CardTitle>
                <CardDescription>
                  Your content expertise and experience
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label>Primary Content Niches</Label>
                  <MultiSelect
                    options={CONTENT_NICHES.map(n => ({ label: n, value: n }))}
                    value={watch('contentNiche') || []}
                    onChange={(values) => setValue('contentNiche', values)}
                    placeholder="Select your main niches"
                  />
                  {errors.contentNiche && (
                    <p className="text-sm text-red-500 mt-1">{errors.contentNiche.message}</p>
                  )}
                </div>

                <div>
                  <Label>Secondary Niches</Label>
                  <MultiSelect
                    options={CONTENT_NICHES.map(n => ({ label: n, value: n }))}
                    value={watch('secondaryNiches') || []}
                    onChange={(values) => setValue('secondaryNiches', values)}
                    placeholder="Other content areas you cover"
                  />
                </div>

                <div>
                  <Label>Experience Level</Label>
                  <Select
                    value={watch('experienceLevel')}
                    onValueChange={(value) => setValue('experienceLevel', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="micro">Micro (Under 10K followers)</SelectItem>
                      <SelectItem value="emerging">Emerging (10K-100K)</SelectItem>
                      <SelectItem value="established">Established (100K-1M)</SelectItem>
                      <SelectItem value="top_tier">Top Tier (1M+)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Content Languages</Label>
                  <MultiSelect
                    options={LANGUAGES.map(l => ({ label: l, value: l }))}
                    value={watch('languages') || []}
                    onChange={(values) => setValue('languages', values)}
                    placeholder="Languages you create content in"
                  />
                </div>

                <div>
                  <Label>Caption Languages</Label>
                  <MultiSelect
                    options={LANGUAGES.map(l => ({ label: l, value: l }))}
                    value={watch('captionLanguages') || []}
                    onChange={(values) => setValue('captionLanguages', values)}
                    placeholder="Languages for captions/subtitles"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Commercial Experience</Label>
                      <p className="text-sm text-gray-500">
                        I have worked on commercial productions
                      </p>
                    </div>
                    <Switch
                      checked={watch('commercialExperience')}
                      onCheckedChange={(checked) => setValue('commercialExperience', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Traditional Media Interest</Label>
                      <p className="text-sm text-gray-500">
                        I'm interested in TV/film opportunities
                      </p>
                    </div>
                    <Switch
                      checked={watch('traditionalMediaInterest')}
                      onCheckedChange={(checked) => setValue('traditionalMediaInterest', checked)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Work Preferences Tab */}
          <TabsContent value="preferences">
            <Card>
              <CardHeader>
                <CardTitle>Work Preferences</CardTitle>
                <CardDescription>
                  How you prefer to work with brands
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Available for Work</Label>
                    <p className="text-sm text-gray-500">
                      Show your profile to brands looking for creators
                    </p>
                  </div>
                  <Switch
                    checked={watch('availableForWork')}
                    onCheckedChange={(checked) => setValue('availableForWork', checked)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Response Time</Label>
                    <Select
                      value={watch('responseTime')}
                      onValueChange={(value) => setValue('responseTime', value as any)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="instant">Within 1 hour</SelectItem>
                        <SelectItem value="same_day">Same day</SelectItem>
                        <SelectItem value="24h">Within 24 hours</SelectItem>
                        <SelectItem value="48h">Within 48 hours</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Typical Turnaround</Label>
                    <Select
                      value={watch('turnaroundTime')}
                      onValueChange={(value) => setValue('turnaroundTime', value as any)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="24-48h">24-48 hours</SelectItem>
                        <SelectItem value="3-5days">3-5 days</SelectItem>
                        <SelectItem value="1week">1 week</SelectItem>
                        <SelectItem value="2weeks">2 weeks</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <Label>Remote Content Creation</Label>
                      <p className="text-sm text-gray-500">
                        I can create content without in-person shoots
                      </p>
                    </div>
                    <Switch
                      checked={watch('remoteContentCapable')}
                      onCheckedChange={(checked) => setValue('remoteContentCapable', checked)}
                    />
                  </div>
                </div>

                <div>
                  <Label>Travel Willingness</Label>
                  <Select
                    value={watch('travelWillingness')}
                    onValueChange={(value) => setValue('travelWillingness', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="local_only">Local only</SelectItem>
                      <SelectItem value="regional">Regional (within country)</SelectItem>
                      <SelectItem value="national">National</SelectItem>
                      <SelectItem value="international">International</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Available Regions</Label>
                  <MultiSelect
                    options={REGIONS.map(r => ({ label: r, value: r }))}
                    value={watch('availableRegions') || []}
                    onChange={(values) => setValue('availableRegions', values)}
                    placeholder="Where you can work"
                  />
                </div>

                <div>
                  <Label>Preferred Brands</Label>
                  <Textarea
                    {...register('preferredBrands')}
                    placeholder="List brands or industries you'd love to work with (comma-separated)"
                    rows={2}
                  />
                </div>

                <div>
                  <Label>Brands to Avoid</Label>
                  <Textarea
                    {...register('avoidBrands')}
                    placeholder="Competitor exclusions or brands you won't work with (comma-separated)"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pricing Tab */}
          <TabsContent value="pricing">
            <Card>
              <CardHeader>
                <CardTitle>Pricing & Packages</CardTitle>
                <CardDescription>
                  Set your rates and preferred deal structures
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <Label>Preferred Deal Structure</Label>
                  <Select
                    value={watch('preferredDealStructure')}
                    onValueChange={(value) => setValue('preferredDealStructure', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="per_post">Per Post</SelectItem>
                      <SelectItem value="package">Package Deals</SelectItem>
                      <SelectItem value="campaign">Campaign-based</SelectItem>
                      <SelectItem value="flexible">Flexible</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="baseContentRate">Base Content Rate ($)</Label>
                  <Input
                    id="baseContentRate"
                    type="number"
                    min="0"
                    step="50"
                    {...register('baseContentRate', { valueAsNumber: true })}
                    placeholder="Starting price per piece of content"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    This helps brands understand your pricing range
                  </p>
                </div>

                <div>
                  <Label htmlFor="minProjectBudget">Minimum Project Budget ($)</Label>
                  <Input
                    id="minProjectBudget"
                    type="number"
                    min="0"
                    step="100"
                    {...register('minProjectBudget', { valueAsNumber: true })}
                    placeholder="Smallest project you'll consider"
                  />
                </div>

                <Alert>
                  <AlertDescription>
                    You can create detailed packages with specific deliverables and pricing 
                    in the Packages section of your profile.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Save Button */}
        <div className="flex justify-end mt-8">
          <Button type="submit" disabled={isLoading || !isDirty} size="lg">
            {isLoading ? 'Saving...' : 'Save Changes'}
            <Save className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </form>
    </div>
  );
}
```

---

# 05-content-portfolio.md

## Content Portfolio System

### Overview

This document covers the portfolio management system, including content upload, organization, and analytics tracking.

### Portfolio Grid Component

**File**: `client/src/components/creator/PortfolioGrid.tsx`

```typescript
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Play, 
  Heart, 
  MessageCircle, 
  Share2, 
  Eye, 
  MoreVertical,
  Plus,
  Star,
  TrendingUp,
  ExternalLink,
  Edit,
  Trash2,
  BarChart
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatNumber, formatEngagement } from '@/lib/utils';
import { PortfolioItemModal } from './PortfolioItemModal';
import { AddPortfolioItemModal } from './AddPortfolioItemModal';

interface PortfolioItem {
  id: number;
  title: string;
  contentUrl: string;
  thumbnailUrl?: string;
  platform: string;
  contentType: string;
  format: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementRate: string;
  brandName?: string;
  featured: boolean;
  publishedAt: string;
}

interface PortfolioGridProps {
  items: PortfolioItem[];
  isOwner: boolean;
  onUpdate?: () => void;
}

export function CreatorPortfolioGrid({ items, isOwner, onUpdate }: PortfolioGridProps) {
  const [selectedItem, setSelectedItem] = React.useState<PortfolioItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');

  const handleEdit = (item: PortfolioItem) => {
    // Open edit modal
    console.log('Edit item:', item);
  };

  const handleDelete = async (item: PortfolioItem) => {
    if (!confirm('Are you sure you want to delete this portfolio item?')) return;
    
    try {
      await api.delete(`/creators/portfolio/${item.id}`);
      onUpdate?.();
    } catch (error) {
      console.error('Failed to delete item:', error);
    }
  };

  const handleToggleFeatured = async (item: PortfolioItem) => {
    try {
      await api.patch(`/creators/portfolio/${item.id}/featured`);
      onUpdate?.();
    } catch (error) {
      console.error('Failed to toggle featured:', error);
    }
  };

  const platformColors: Record<string, string> = {
    tiktok: 'bg-black text-white',
    instagram: 'bg-gradient-to-br from-purple-600 to-pink-600 text-white',
    youtube: 'bg-red-600 text-white',
    twitter: 'bg-blue-500 text-white',
  };

  const contentTypeIcons: Record<string, any> = {
    video: Play,
    image: null,
    carousel: null,
    story: null,
    reel: Play,
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Portfolio</h2>
          <p className="text-gray-600">
            {items.length} pieces • {items.filter(i => i.featured).length} featured
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {isOwner && (
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Content
            </Button>
          )}
        </div>
      </div>

      {/* Portfolio Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => {
          const Icon = contentTypeIcons[item.format];
          
          return (
            <Card 
              key={item.id} 
              className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setSelectedItem(item)}
            >
              {/* Thumbnail */}
              <div className="relative aspect-square bg-gray-100">
                {item.thumbnailUrl ? (
                  <img
                    src={item.thumbnailUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Play className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                
                {/* Overlay badges */}
                <div className="absolute top-2 left-2 right-2 flex items-start justify-between">
                  <div className="flex flex-wrap gap-2">
                    <Badge className={platformColors[item.platform] || 'bg-gray-800 text-white'}>
                      {item.platform}
                    </Badge>
                    {item.featured && (
                      <Badge variant="secondary">
                        <Star className="h-3 w-3 mr-1" />
                        Featured
                      </Badge>
                    )}
                  </div>
                  
                  {isOwner && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="bg-white/80 hover:bg-white">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFeatured(item);
                        }}>
                          <Star className="h-4 w-4 mr-2" />
                          {item.featured ? 'Unfeature' : 'Feature'}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(item);
                        }}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => {
                          e.stopPropagation();
                          window.open(item.contentUrl, '_blank');
                        }}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          View Original
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(item);
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {/* Play icon for videos */}
                {Icon && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black/50 rounded-full p-3">
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                  </div>
                )}
              </div>

              {/* Content Info */}
              <CardContent className="p-4">
                <h3 className="font-medium line-clamp-2 mb-2">{item.title}</h3>
                
                {item.brandName && (
                  <p className="text-sm text-gray-600 mb-3">
                    {item.brandName} • {item.contentType}
                  </p>
                )}

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center space-x-1">
                    <Eye className="h-4 w-4 text-gray-400" />
                    <span>{formatNumber(item.views)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <TrendingUp className="h-4 w-4 text-gray-400" />
                    <span>{formatEngagement(item.engagementRate)}%</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Heart className="h-4 w-4 text-gray-400" />
                    <span>{formatNumber(item.likes)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MessageCircle className="h-4 w-4 text-gray-400" />
                    <span>{formatNumber(item.comments)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {items.length === 0 && (
        <Card className="p-12 text-center">
          <div className="max-w-sm mx-auto">
            <BarChart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No portfolio items yet</h3>
            <p className="text-gray-600 mb-4">
              {isOwner 
                ? "Add your best content to showcase your work to brands"
                : "This creator hasn't added any portfolio items yet"}
            </p>
            {isOwner && (
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Item
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Modals */}
      {selectedItem && (
        <PortfolioItemModal
          item={selectedItem}
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          isOwner={isOwner}
        />
      )}

      {isOwner && (
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            setIsAddModalOpen(false);
            onUpdate?.();
          }}
        />
      )}
    </div>
  );
}
```

### Add Portfolio Item Modal

**File**: `client/src/components/creator/AddPortfolioItemModal.tsx`

```typescript
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, Link, Loader2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  contentUrl: z.string().url('Must be a valid URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  platform: z.enum(['tiktok', 'youtube', 'instagram', 'twitter', 'multi_platform']),
  contentType: z.enum(['sponsored', 'organic', 'campaign', 'spec']),
  format: z.enum(['video', 'image', 'carousel', 'story', 'reel']),
  brandName: z.string().optional(),
  campaignName: z.string().optional(),
  contentCategories: z.array(z.string()).min(1, 'Select at least one category'),
  hashtags: z.array(z.string()).optional(),
  publishedAt: z.string(),
  // Metrics (optional for manual entry)
  views: z.number().optional(),
  likes: z.number().optional(),
  comments: z.number().optional(),
  shares: z.number().optional(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CONTENT_CATEGORIES = [
  'Tutorial',
  'Review',
  'Unboxing',
  'Lifestyle',
  'Comedy',
  'Educational',
  'Behind the Scenes',
  'Product Demo',
  'Testimonial',
  'Challenge',
  'Transformation',
  'Story Time',
  'GRWM',
  'Haul',
  'Other',
];

export function AddPortfolioItemModal({ isOpen, onClose, onSuccess }: AddPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [importUrl, setImportUrl] = React.useState('');
  const [isImporting, setIsImporting] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      contentType: 'organic',
      format: 'video',
      publishedAt: new Date().toISOString().split('T')[0],
      contentCategories: [],
    },
  });

  const handleImport = async () => {
    if (!importUrl) return;

    setIsImporting(true);
    try {
      // This would call an API to fetch content details from the URL
      const response = await api.post('/creators/import-content', { url: importUrl });
      const data = response.data;

      // Populate form with imported data
      setValue('title', data.title || '');
      setValue('contentUrl', data.url);
      setValue('thumbnailUrl', data.thumbnailUrl || '');
      setValue('platform', data.platform);
      setValue('views', data.views || 0);
      setValue('likes', data.likes || 0);
      setValue('comments', data.comments || 0);
      setValue('shares', data.shares || 0);

      toast({
        title: 'Content imported!',
        description: 'Review the details and make any necessary adjustments',
      });
    } catch (error) {
      toast({
        title: 'Import failed',
        description: 'Could not fetch content details. Please enter manually.',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsLoading(true);
    try {
      // Process hashtags from comma-separated string to array
      const hashtags = data.hashtags?.length 
        ? data.hashtags[0].split(',').map(tag => tag.trim().replace(/^#/, ''))
        : [];

      await api.post('/creators/portfolio', {
        ...data,
        hashtags,
        publishedAt: new Date(data.publishedAt).toISOString(),
      });

      toast({
        title: 'Portfolio item added!',
        description: 'Your content has been added to your portfolio',
      });

      reset();
      onSuccess();
    } catch (error) {
      toast({
        title: 'Failed to add item',
        description: 'Please try again',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Portfolio Item</DialogTitle>
          <DialogDescription>
            Showcase your best content to attract brand partnerships
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="manual" className="mt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="import">Import from URL</TabsTrigger>
            <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          </TabsList>

          {/* Import Tab */}
          <TabsContent value="import" className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Paste a link to your content and we'll automatically fetch the details
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div>
                <Label>Content URL</Label>
                <div className="flex space-x-2">
                  <Input
                    placeholder="https://www.tiktok.com/@username/video/..."
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                  />
                  <Button onClick={handleImport} disabled={isImporting || !importUrl}>
                    {isImporting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      'Import'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Manual Entry Tab */}
          <TabsContent value="manual">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    {...register('title')}
                    placeholder="Give your content a descriptive title"
                  />
                  {errors.title && (
                    <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    {...register('description')}
                    placeholder="What made this content successful?"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="contentUrl">Content URL</Label>
                  <Input
                    id="contentUrl"
                    {...register('contentUrl')}
                    placeholder="https://..."
                    type="url"
                  />
                  {errors.contentUrl && (
                    <p className="text-sm text-red-500 mt-1">{errors.contentUrl.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="thumbnailUrl">Thumbnail URL (Optional)</Label>
                  <Input
                    id="thumbnailUrl"
                    {...register('thumbnailUrl')}
                    placeholder="https://..."
                    type="url"
                  />
                </div>
              </div>

              {/* Platform & Type */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Platform</Label>
                  <Select
                    onValueChange={(value) => setValue('platform', value as any)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="twitter">Twitter</SelectItem>
                      <SelectItem value="multi_platform">Multi-Platform</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.platform && (
                    <p className="text-sm text-red-500 mt-1">{errors.platform.message}</p>
                  )}
                </div>

                <div>
                  <Label>Format</Label>
                  <Select
                    onValueChange={(value) => setValue('format', value as any)}
                    defaultValue="video"
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                      <SelectItem value="carousel">Carousel</SelectItem>
                      <SelectItem value="story">Story</SelectItem>
                      <SelectItem value="reel">Reel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Content Type</Label>
                  <Select
                    onValueChange={(value) => setValue('contentType', value as any)}
                    defaultValue="organic"
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="organic">Organic</SelectItem>
                      <SelectItem value="sponsored">Sponsored</SelectItem>
                      <SelectItem value="campaign">Campaign</SelectItem>
                      <SelectItem value="spec">Spec Work</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="publishedAt">Published Date</Label>
                  <Input
                    id="publishedAt"
                    type="date"
                    {...register('publishedAt')}
                  />
                </div>
              </div>

              {/* Brand Info (if sponsored) */}
              {watch('contentType') !== 'organic' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="brandName">Brand Name</Label>
                    <Input
                      id="brandName"
                      {...register('brandName')}
                      placeholder="Which brand?"
                    />
                  </div>
                  <div>
                    <Label htmlFor="campaignName">Campaign Name</Label>
                    <Input
                      id="campaignName"
                      {...register('campaignName')}
                      placeholder="Campaign title"
                    />
                  </div>
                </div>
              )}

              {/* Categories */}
              <div>
                <Label>Content Categories</Label>
                <MultiSelect
                  options={CONTENT_CATEGORIES.map(cat => ({ label: cat, value: cat }))}
                  value={watch('contentCategories') || []}
                  onChange={(values) => setValue('contentCategories', values)}
                  placeholder="Select categories"
                />
                {errors.contentCategories && (
                  <p className="text-sm text-red-500 mt-1">{errors.contentCategories.message}</p>
                )}
              </div>

              {/* Hashtags */}
              <div>
                <Label htmlFor="hashtags">Hashtags</Label>
                <Input
                  id="hashtags"
                  {...register('hashtags.0')}
                  placeholder="#fashion #ootd #sponsored (comma-separated)"
                />
              </div>

              {/* Metrics (Optional) */}
              <div>
                <h3 className="font-medium mb-3">Performance Metrics (Optional)</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <Label htmlFor="views">Views</Label>
                    <Input
                      id="views"
                      type="number"
                      {...register('views', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="likes">Likes</Label>
                    <Input
                      id="likes"
                      type="number"
                      {...register('likes', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="comments">Comments</Label>
                    <Input
                      id="comments"
                      type="number"
                      {...register('comments', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="shares">Shares</Label>
                    <Input
                      id="shares"
                      type="number"
                      {...register('shares', { valueAsNumber: true })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  We'll calculate engagement rate automatically
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    'Add to Portfolio'
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
```

### Portfolio Item Detail Modal

**File**: `client/src/components/creator/PortfolioItemModal.tsx`

```typescript
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Eye, 
  Heart, 
  MessageCircle, 
  Share2, 
  TrendingUp,
  Calendar,
  Building,
  Hash,
  ExternalLink,
  Star,
  BarChart3,
  DollarSign,
  Target
} from 'lucide-react';
import { formatNumber, formatEngagement, formatDate } from '@/lib/utils';

interface PortfolioItemModalProps {
  item: any;
  isOpen: boolean;
  onClose: () => void;
  isOwner: boolean;
}

export function PortfolioItemModal({ item, isOpen, onClose, isOwner }: PortfolioItemModalProps) {
  const engagementData = [
    { label: 'Views', value: item.views, icon: Eye },
    { label: 'Likes', value: item.likes, icon: Heart },
    { label: 'Comments', value: item.comments, icon: MessageCircle },
    { label: 'Shares', value: item.shares, icon: Share2 },
  ];

  const totalEngagement = item.likes + item.comments + item.shares;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{item.title}</span>
            {item.featured && (
              <Badge variant="secondary">
                <Star className="h-3 w-3 mr-1" />
                Featured
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column - Media */}
          <div className="space-y-4">
            {/* Thumbnail/Preview */}
            <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
              {item.thumbnailUrl ? (
                <img
                  src={item.thumbnailUrl}
                  alt={item.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BarChart3 className="h-12 w-12 text-gray-400" />
                </div>
              )}
            </div>

            {/* View Original Button */}
            <Button className="w-full" variant="outline" asChild>
              <a href={item.contentUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                View Original Content
              </a>
            </Button>

            {/* Basic Info */}
            <Card>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Platform</span>
                  <Badge>{item.platform}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Type</span>
                  <span className="text-sm font-medium">{item.contentType}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Format</span>
                  <span className="text-sm font-medium">{item.format}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Published</span>
                  <span className="text-sm font-medium">
                    <Calendar className="h-3 w-3 inline mr-1" />
                    {formatDate(item.publishedAt)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Details */}
          <div className="space-y-4">
            <Tabs defaultValue="performance">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="performance">Performance</TabsTrigger>
                <TabsTrigger value="details">Details</TabsTrigger>
              </TabsList>

              <TabsContent value="performance" className="space-y-4">
                {/* Overall Performance */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Overall Performance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center mb-6">
                      <div className="text-3xl font-bold text-primary">
                        {formatEngagement(item.engagementRate)}%
                      </div>
                      <p className="text-sm text-gray-600">Engagement Rate</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {engagementData.map((metric) => {
                        const Icon = metric.icon;
                        return (
                          <div key={metric.label} className="text-center">
                            <div className="flex items-center justify-center mb-1">
                              <Icon className="h-4 w-4 text-gray-400 mr-1" />
                              <span className="text-lg font-semibold">
                                {formatNumber(metric.value)}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600">{metric.label}</p>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Engagement Breakdown */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Engagement Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Likes</span>
                          <span className="text-sm font-medium">
                            {((item.likes / totalEngagement) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-pink-500 h-2 rounded-full"
                            style={{ width: `${(item.likes / totalEngagement) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Comments</span>
                          <span className="text-sm font-medium">
                            {((item.comments / totalEngagement) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full"
                            style={{ width: `${(item.comments / totalEngagement) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Shares</span>
                          <span className="text-sm font-medium">
                            {((item.shares / totalEngagement) * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full"
                            style={{ width: `${(item.shares / totalEngagement) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* ROI Metrics (if available) */}
                {(item.campaignROI || item.salesGenerated) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Business Impact</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4">
                        {item.campaignROI && (
                          <div className="text-center">
                            <Target className="h-5 w-5 text-gray-400 mx-auto mb-1" />
                            <div className="text-lg font-semibold">
                              {item.campaignROI}%
                            </div>
                            <p className="text-xs text-gray-600">ROI</p>
                          </div>
                        )}
                        {item.salesGenerated && (
                          <div className="text-center">
                            <DollarSign className="h-5 w-5 text-gray-400 mx-auto mb-1" />
                            <div className="text-lg font-semibold">
                              ${(item.salesGenerated / 100).toLocaleString()}
                            </div>
                            <p className="text-xs text-gray-600">Sales</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="details" className="space-y-4">
                {/* Description */}
                {item.description && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm whitespace-pre-wrap">{item.description}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Brand & Campaign */}
                {item.brandName && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Brand Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Brand</span>
                        <span className="text-sm font-medium">
                          <Building className="h-3 w-3 inline mr-1" />
                          {item.brandName}
                        </span>
                      </div>
                      {item.campaignName && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Campaign</span>
                          <span className="text-sm font-medium">{item.campaignName}</span>
                        </div>
                      )}
                      {item.campaignObjective && (
                        <div>
                          <span className="text-sm text-gray-600">Objective</span>
                          <p className="text-sm font-medium mt-1">{item.campaignObjective}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Categories & Tags */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Categories & Tags</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {item.contentCategories?.length > 0 && (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">Categories</p>
                        <div className="flex flex-wrap gap-2">
                          {item.contentCategories.map((cat: string) => (
                            <Badge key={cat} variant="secondary">{cat}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {item.hashtags?.length > 0 && (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">Hashtags</p>
                        <div className="flex flex-wrap gap-2">
                          {item.hashtags.map((tag: string) => (
                            <Badge key={tag} variant="outline">
                              <Hash className="h-3 w-3 mr-1" />
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* AI Analysis (if available) */}
                {(item.contentTone || item.visualStyle) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Content Analysis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {item.contentTone && (
                        <div>
                          <p className="text-sm text-gray-600 mb-2">Tone</p>
                          <div className="flex flex-wrap gap-2">
                            {item.contentTone.map((tone: string) => (
                              <Badge key={tone} variant="outline">{tone}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {item.visualStyle && (
                        <div>
                          <p className="text-sm text-gray-600 mb-2">Visual Style</p>
                          <div className="flex flex-wrap gap-2">
                            {item.visualStyle.map((style: string) => (
                              <Badge key={style} variant="outline">{style}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {item.targetAudience && (
                        <div>
                          <p className="text-sm text-gray-600">Target Audience</p>
                          <p className="text-sm font-medium mt-1">{item.targetAudience}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
```

---

# 06-ai-matching.md

## AI Matching System for Creators

### Overview

This document covers the AI-powered matching system that connects creators with relevant brand opportunities.

### AI Matching Service

**File**: `server/services/creator-matching.service.ts`

```typescript
import { OpenAI } from 'openai';
import { db } from '@db';
import { 
  creatorProfiles, 
  creatorSocialAccounts, 
  creatorPortfolioItems,
  creatorContentPackages,
  projects,
  creatorProjectMatches 
} from '@db/schema';
import { eq, and, gte, lte, inArray, sql } from 'drizzle-orm';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface CreatorMatchingCriteria {
  projectId: number;
  projectDetails: any;
  targetAudience?: {
    demographics?: {
      age?: string[];
      gender?: string;
      location?: string[];
    };
    interests?: string[];
  };
  contentRequirements?: {
    platforms: string[];
    formats: string[];
    style?: string[];
    tone?: string[];
  };
  budget?: {
    min: number;
    max: number;
  };
}

export class CreatorMatchingService {
  async matchCreatorsToProject(criteria: CreatorMatchingCriteria) {
    console.log('Starting creator matching for project:', criteria.projectId);

    // 1. Get initial pool of creators
    const creatorPool = await this.getCreatorPool(criteria);
    console.log(`Found ${creatorPool.length} potential creators`);

    // 2. Score each creator
    const scoredCreators = await Promise.all(
      creatorPool.map(creator => this.scoreCreator(creator, criteria))
    );

    // 3. Filter and sort by score
    const matches = scoredCreators
      .filter(match => match.overallScore >= 0.6) // 60% minimum match
      .sort((a, b) => b.overallScore - a.overallScore)
      .slice(0, 50); // Top 50 matches

    // 4. Save matches to database
    await this.saveMatches(criteria.projectId, matches);

    return matches;
  }

  private async getCreatorPool(criteria: CreatorMatchingCriteria) {
    const conditions = [
      eq(creatorProfiles.availableForWork, true),
    ];

    // Filter by budget if specified
    if (criteria.budget) {
      if (criteria.budget.max) {
        conditions.push(lte(creatorProfiles.baseContentRate, criteria.budget.max));
      }
    }

    // Get creators with their social accounts and recent portfolio
    const creators = await db.query.creatorProfiles.findMany({
      where: and(...conditions),
      with: {
        socialAccounts: true,
        portfolioItems: {
          orderBy: (items, { desc }) => [desc(items.publishedAt)],
          limit: 10,
        },
        contentPackages: {
          where: eq(creatorContentPackages.isActive, true),
        },
      },
    });

    return creators;
  }

  private async scoreCreator(creator: any, criteria: CreatorMatchingCriteria) {
    const scores = {
      audienceMatch: 0,
      styleMatch: 0,
      nicheMatch: 0,
      engagementMatch: 0,
      budgetMatch: 0,
    };

    // 1. Audience Match Score
    scores.audienceMatch = this.calculateAudienceMatch(
      creator.audienceDemographics,
      criteria.targetAudience
    );

    // 2. Style Match Score (using AI)
    scores.styleMatch = await this.calculateStyleMatch(
      creator.portfolioItems,
      criteria.contentRequirements
    );

    // 3. Niche Match Score
    scores.nicheMatch = this.calculateNicheMatch(
      creator.contentNiche,
      criteria.projectDetails
    );

    // 4. Engagement Match Score
    scores.engagementMatch = this.calculateEngagementScore(
      creator.avgEngagementRate,
      creator.totalFollowers
    );

    // 5. Budget Match Score
    scores.budgetMatch = this.calculateBudgetMatch(
      creator.baseContentRate,
      creator.contentPackages,
      criteria.budget
    );

    // Calculate weighted overall score
    const weights = {
      audienceMatch: 0.3,
      styleMatch: 0.25,
      nicheMatch: 0.2,
      engagementMatch: 0.15,
      budgetMatch: 0.1,
    };

    const overallScore = Object.entries(scores).reduce(
      (total, [key, score]) => total + score * weights[key as keyof typeof weights],
      0
    );

    // Generate match reasoning
    const reasoning = await this.generateMatchReasoning(creator, criteria, scores);

    return {
      creatorId: creator.id,
      creator,
      ...scores,
      overallScore,
      matchReasoning: reasoning.summary,
      matchFactors: reasoning.factors,
      recommendationTier: this.getRecommendationTier(overallScore),
    };
  }

  private calculateAudienceMatch(
    creatorAudience: any,
    targetAudience?: any
  ): number {
    if (!targetAudience || !creatorAudience) return 0.5; // Neutral score if no data

    let score = 0;
    let factors = 0;

    // Age match
    if (targetAudience.demographics?.age && creatorAudience.ageRanges) {
      const targetAges = targetAudience.demographics.age;
      const creatorAges = creatorAudience.ageRanges;
      
      let ageScore = 0;
      targetAges.forEach((range: string) => {
        if (creatorAges[range]) {
          ageScore += creatorAges[range] / 100;
        }
      });
      
      score += ageScore / targetAges.length;
      factors++;
    }

    // Gender match
    if (targetAudience.demographics?.gender && creatorAudience.genderSplit) {
      const targetGender = targetAudience.demographics.gender;
      const genderScore = (creatorAudience.genderSplit[targetGender] || 0) / 100;
      score += genderScore;
      factors++;
    }

    // Location match
    if (targetAudience.demographics?.location && creatorAudience.topCountries) {
      const targetLocations = targetAudience.demographics.location;
      const matchingLocations = creatorAudience.topCountries.filter(
        (country: string) => targetLocations.includes(country)
      );
      
      const locationScore = matchingLocations.length / Math.min(3, targetLocations.length);
      score += locationScore;
      factors++;
    }

    return factors > 0 ? score / factors : 0.5;
  }

  private async calculateStyleMatch(
    portfolioItems: any[],
    contentRequirements?: any
  ): Promise<number> {
    if (!contentRequirements || portfolioItems.length === 0) return 0.5;

    // Extract style attributes from portfolio
    const portfolioStyles = portfolioItems
      .flatMap(item => item.visualStyle || [])
      .filter(Boolean);
    
    const portfolioTones = portfolioItems
      .flatMap(item => item.contentTone || [])
      .filter(Boolean);

    // Use AI to compare styles
    try {
      const prompt = `
        Compare the following creator content attributes with brand requirements:
        
        Creator's visual styles: ${portfolioStyles.join(', ')}
        Creator's content tones: ${portfolioTones.join(', ')}
        
        Brand requirements:
        Platforms: ${contentRequirements.platforms?.join(', ') || 'Any'}
        Formats: ${contentRequirements.formats?.join(', ') || 'Any'}
        Desired style: ${contentRequirements.style?.join(', ') || 'Not specified'}
        Desired tone: ${contentRequirements.tone?.join(', ') || 'Not specified'}
        
        Rate the style match from 0 to 1 (where 1 is perfect match).
        Return only a number.
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 10,
      });

      const score = parseFloat(response.choices[0].message.content || '0.5');
      return Math.min(Math.max(score, 0), 1);
    } catch (error) {
      console.error('Error calculating style match:', error);
      return 0.5;
    }
  }

  private calculateNicheMatch(
    creatorNiches: string[],
    projectDetails: any
  ): number {
    if (!creatorNiches || creatorNiches.length === 0) return 0;

    // Extract project keywords (from title, description, objectives)
    const projectKeywords = [
      ...(projectDetails.title?.toLowerCase().split(' ') || []),
      ...(projectDetails.description?.toLowerCase().split(' ') || []),
      ...(projectDetails.campaignObjectives?.toLowerCase().split(' ') || []),
    ].filter(word => word.length > 3);

    // Check niche overlap
    let matchCount = 0;
    creatorNiches.forEach(niche => {
      const nicheLower = niche.toLowerCase();
      if (projectKeywords.some(keyword => nicheLower.includes(keyword))) {
        matchCount++;
      }
    });

    // Also check if project type matches creator's niche
    const projectTypes = projectDetails.projectType || [];
    projectTypes.forEach((type: string) => {
      if (creatorNiches.some(niche => 
        niche.toLowerCase().includes(type.toLowerCase()) ||
        type.toLowerCase().includes(niche.toLowerCase())
      )) {
        matchCount += 0.5;
      }
    });

    return Math.min(matchCount / creatorNiches.length, 1);
  }

  private calculateEngagementScore(
    engagementRate: string,
    totalFollowers: number
  ): number {
    const rate = parseFloat(engagementRate || '0');
    
    // Industry benchmarks by follower tier
    const benchmarks = {
      micro: { min: 10000, max: 100000, targetRate: 5 },
      mid: { min: 100000, max: 500000, targetRate: 3 },
      macro: { min: 500000, max: 1000000, targetRate: 2 },
      mega: { min: 1000000, max: Infinity, targetRate: 1.5 },
    };

    let targetRate = 3; // Default
    for (const [tier, config] of Object.entries(benchmarks)) {
      if (totalFollowers >= config.min && totalFollowers < config.max) {
        targetRate = config.targetRate;
        break;
      }
    }

    // Score based on how close to or above benchmark
    if (rate >= targetRate) {
      return Math.min(rate / targetRate, 1.5) / 1.5; // Cap at 150% = 1.0
    } else {
      return rate / targetRate; // Linear decrease below benchmark
    }
  }

  private calculateBudgetMatch(
    creatorRate: number | null,
    packages: any[],
    projectBudget?: { min: number; max: number }
  ): number {
    if (!projectBudget) return 1; // No budget constraint = perfect match

    // Get creator's price range
    const packagePrices = packages.map(pkg => pkg.basePrice).filter(Boolean);
    const minCreatorPrice = Math.min(creatorRate || Infinity, ...packagePrices);
    const maxCreatorPrice = Math.max(creatorRate || 0, ...packagePrices);

    // Check if creator's prices fit within budget
    if (minCreatorPrice <= projectBudget.max && maxCreatorPrice >= projectBudget.min) {
      // Calculate how well centered the creator's range is within budget
      const budgetCenter = (projectBudget.min + projectBudget.max) / 2;
      const creatorCenter = (minCreatorPrice + maxCreatorPrice) / 2;
      const maxDeviation = (projectBudget.max - projectBudget.min) / 2;
      const actualDeviation = Math.abs(budgetCenter - creatorCenter);
      
      return 1 - (actualDeviation / maxDeviation) * 0.5; // 50% penalty at max deviation
    }

    // Penalize based on how far outside budget
    if (minCreatorPrice > projectBudget.max) {
      const overagePercent = (minCreatorPrice - projectBudget.max) / projectBudget.max;
      return Math.max(0, 0.5 - overagePercent); // Steep penalty for over budget
    }

    return 0.7; // Slight penalty if creator is below budget minimum
  }

  private async generateMatchReasoning(
    creator: any,
    criteria: CreatorMatchingCriteria,
    scores: any
  ) {
    const factors = {
      positive: [],
      negative: [],
      opportunities: [],
    };

    // Analyze each score component
    if (scores.audienceMatch > 0.7) {
      factors.positive.push('Strong audience alignment with target demographics');
    } else if (scores.audienceMatch < 0.4) {
      factors.negative.push('Limited audience overlap with target demographics');
    }

    if (scores.styleMatch > 0.7) {
      factors.positive.push('Content style matches brand requirements');
    }

    if (scores.engagementMatch > 0.8) {
      factors.positive.push('Exceptional engagement rates for their follower tier');
    }

    if (scores.nicheMatch > 0.6) {
      factors.positive.push(`Experienced in ${creator.contentNiche.join(', ')}`);
    }

    // Opportunities
    if (creator.commercialExperience) {
      factors.opportunities.push('Has commercial production experience');
    }

    if (creator.verifiedStatus?.instagram || creator.verifiedStatus?.tiktok) {
      factors.opportunities.push('Verified creator with established credibility');
    }

    // Generate summary using AI
    const summary = await this.generateAISummary(creator, criteria, scores, factors);

    return {
      summary,
      factors,
    };
  }

  private async generateAISummary(
    creator: any,
    criteria: any,
    scores: any,
    factors: any
  ): Promise<string> {
    try {
      const prompt = `
        Summarize why this creator is a match for the brand project in 1-2 sentences:
        
        Creator: ${creator.displayName}
        Followers: ${creator.totalFollowers}
        Engagement: ${creator.avgEngagementRate}%
        Niches: ${creator.contentNiche.join(', ')}
        
        Match Scores:
        - Audience: ${(scores.audienceMatch * 100).toFixed(0)}%
        - Style: ${(scores.styleMatch * 100).toFixed(0)}%
        - Niche: ${(scores.nicheMatch * 100).toFixed(0)}%
        - Engagement: ${(scores.engagementMatch * 100).toFixed(0)}%
        
        Key factors: ${factors.positive.join('; ')}
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 100,
      });

      return response.choices[0].message.content || 'Strong match based on audience and content alignment.';
    } catch (error) {
      console.error('Error generating AI summary:', error);
      return 'Strong match based on multiple alignment factors.';
    }
  }

  private getRecommendationTier(score: number): string {
    if (score >= 0.85) return 'perfect';
    if (score >= 0.75) return 'strong';
    if (score >= 0.65) return 'good';
    return 'possible';
  }

  private async saveMatches(projectId: number, matches: any[]) {
    // Save all matches to database
    const matchRecords = matches.map(match => ({
      projectId,
      creatorId: match.creatorId,
      audienceMatchScore: match.audienceMatch.toString(),
      styleMatchScore: match.styleMatch.toString(),
      nicheMatchScore: match.nicheMatch.toString(),
      engagementMatchScore: match.engagementMatch.toString(),
      budgetMatchScore: match.budgetMatch.toString(),
      overallMatchScore: match.overallScore.toString(),
      matchReasoning: match.matchReasoning,
      matchFactors: match.matchFactors,
      recommendationTier: match.recommendationTier,
    }));

    await db.insert(creatorProjectMatches).values(matchRecords);
  }

  // Enhanced matching with platform-specific requirements
  async matchWithPlatformRequirements(criteria: CreatorMatchingCriteria & {
    platformRequirements?: {
      tiktok?: { minFollowers: number; minEngagement: number };
      instagram?: { minFollowers: number; minEngagement: number };
      youtube?: { minSubscribers: number; minViews: number };
    }
  }) {
    const creators = await this.getCreatorPool(criteria);
    
    // Filter by platform-specific requirements
    const filteredCreators = creators.filter(creator => {
      if (!criteria.platformRequirements) return true;
      
      // Check each platform requirement
      for (const [platform, requirements] of Object.entries(criteria.platformRequirements)) {
        const account = creator.socialAccounts.find(acc => acc.platform === platform);
        if (!account) return false;
        
        if (platform === 'youtube' && requirements.minSubscribers) {
          if (account.followers < requirements.minSubscribers) return false;
        } else if (requirements.minFollowers) {
          if (account.followers < requirements.minFollowers) return false;
        }
        
        if (requirements.minEngagement) {
          if (parseFloat(account.engagementRate) < requirements.minEngagement) return false;
        }
      }
      
      return true;
    });
    
    // Continue with normal scoring
    return this.matchCreatorsToProject({
      ...criteria,
      filteredCreators,
    });
  }
}
```

### AI Matching API Routes

**File**: `server/api/creators/matching.ts`

```typescript
import { Router } from 'express';
import { z } from 'zod';
import { db } from '@db';
import { projects, creatorProjectMatches, creatorShortlists } from '@db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { requireAuth, requireClient, requireAdmin } from '../../middleware/auth';
import { validateRequest } from '../../middleware/validation';
import { CreatorMatchingService } from '../../services/creator-matching.service';

const router = Router();
const matchingService = new CreatorMatchingService();

// Run AI matching for a project
const runMatchingSchema = z.object({
  projectId: z.number(),
  criteria: z.object({
    targetAudience: z.object({
      demographics: z.object({
        age: z.array(z.string()).optional(),
        gender: z.enum(['male', 'female', 'all']).optional(),
        location: z.array(z.string()).optional(),
      }).optional(),
      interests: z.array(z.string()).optional(),
    }).optional(),
    contentRequirements: z.object({
      platforms: z.array(z.string()),
      formats: z.array(z.string()),
      style: z.array(z.string()).optional(),
      tone: z.array(z.string()).optional(),
    }).optional(),
    platformRequirements: z.record(z.object({
      minFollowers: z.number().optional(),
      minEngagement: z.number().optional(),
      minSubscribers: z.number().optional(),
      minViews: z.number().optional(),
    })).optional(),
  }).optional(),
});

router.post('/match', requireAuth, requireClient, validateRequest(runMatchingSchema), async (req, res) => {
  try {
    const { projectId, criteria = {} } = req.validatedData;
    
    // Verify project ownership
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId),
      with: {
        client: true,
      },
    });
    
    if (!project || project.client.userId !== req.user!.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    // Merge project data with criteria
    const matchingCriteria = {
      projectId,
      projectDetails: project,
      budget: project.creatorBudgetMin && project.creatorBudgetMax ? {
        min: project.creatorBudgetMin,
        max: project.creatorBudgetMax,
      } : undefined,
      ...criteria,
    };
    
    // Run matching
    const matches = await matchingService.matchCreatorsToProject(matchingCriteria);
    
    res.json({
      projectId,
      matchCount: matches.length,
      matches: matches.slice(0, 20), // Return top 20 for initial view
    });
  } catch (error) {
    console.error('Error running creator matching:', error);
    res.status(500).json({ error: 'Failed to match creators' });
  }
});

// Get matches for a project
router.get('/projects/:projectId/matches', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { tier, limit = 20, offset = 0 } = req.query;
    
    // Build query
    const conditions = [eq(creatorProjectMatches.projectId, parseInt(projectId))];
    
    if (tier) {
      conditions.push(eq(creatorProjectMatches.recommendationTier, tier as any));
    }
    
    const matches = await db.query.creatorProjectMatches.findMany({
      where: and(...conditions),
      with: {
        creator: {
          with: {
            socialAccounts: {
              columns: {
                platform: true,
                followers: true,
                engagementRate: true,
                isVerified: true,
              },
            },
          },
        },
      },
      orderBy: desc(creatorProjectMatches.overallMatchScore),
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
    
    res.json({
      matches,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
  } catch (error) {
    console.error('Error fetching matches:', error);
    res.status(500).json({ error: 'Failed to fetch matches' });
  }
});

// Add creator to shortlist
const addToShortlistSchema = z.object({
  projectId: z.number(),
  creatorId: z.number(),
  matchId: z.number().optional(),
  notes: z.string().optional(),
});

router.post('/shortlist', requireAuth, requireClient, validateRequest(addToShortlistSchema), async (req, res) => {
  try {
    const { projectId, creatorId, matchId, notes } = req.validatedData;
    
    // Check if already shortlisted
    const existing = await db.query.creatorShortlists.findFirst({
      where: and(
        eq(creatorShortlists.projectId, projectId),
        eq(creatorShortlists.creatorId, creatorId)
      ),
    });
    
    if (existing) {
      return res.status(409).json({ error: 'Creator already shortlisted' });
    }
    
    // Add to shortlist
    const [shortlist] = await db.insert(creatorShortlists)
      .values({
        projectId,
        creatorId,
        matchId,
        addedBy: req.user!.id,
        selectionNotes: notes,
      })
      .returning();
    
    res.json({ shortlist });
  } catch (error) {
    console.error('Error adding to shortlist:', error);
    res.status(500).json({ error: 'Failed to add to shortlist' });
  }
});

// Get project shortlist
router.get('/projects/:projectId/shortlist', requireAuth, async (req, res) => {
  try {
    const { projectId } = req.params;
    
    const shortlist = await db.query.creatorShortlists.findMany({
      where: eq(creatorShortlists.projectId, parseInt(projectId)),
      with: {
        creator: {
          with: {
            socialAccounts: true,
            contentPackages: {
              where: eq(creatorContentPackages.isActive, true),
            },
          },
        },
        match: true,
      },
      orderBy: desc(creatorShortlists.addedAt),
    });
    
    res.json({ shortlist });
  } catch (error) {
    console.error('Error fetching shortlist:', error);
    res.status(500).json({ error: 'Failed to fetch shortlist' });
  }
});

// Admin: Review and adjust matching
router.post('/admin/review-matches', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { projectId, adjustments } = req.body;
    
    // Apply manual adjustments to matches
    for (const adjustment of adjustments) {
      await db.update(creatorProjectMatches)
        .set({
          overallMatchScore: adjustment.newScore.toString(),
          matchReasoning: adjustment.reasoning,
          recommendationTier: adjustment.tier,
        })
        .where(and(
          eq(creatorProjectMatches.projectId, projectId),
          eq(creatorProjectMatches.creatorId, adjustment.creatorId)
        ));
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error reviewing matches:', error);
    res.status(500).json({ error: 'Failed to update matches' });
  }
});

export default router;
```

### AI Content Analysis Service

**File**: `server/services/content-analysis.service.ts`

```typescript
import { OpenAI } from 'openai';
import vision from '@google-cloud/vision';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const visionClient = new vision.ImageAnnotatorClient();

export async function analyzeContent(contentUrl: string): Promise<any> {
  try {
    // For now, we'll use a simple approach
    // In production, this would download the content and analyze it
    
    const analysis = {
      contentTone: [],
      visualStyle: [],
      targetAudience: '',
      keyMessages: [],
    };
    
    // If it's an image, use Vision API
    if (contentUrl.match(/\.(jpg|jpeg|png|gif)$/i)) {
      const [result] = await visionClient.annotateImage({
        image: { source: { imageUri: contentUrl } },
        features: [
          { type: 'LABEL_DETECTION', maxResults: 10 },
          { type: 'IMAGE_PROPERTIES' },
          { type: 'SAFE_SEARCH_DETECTION' },
        ],
      });
      
      // Extract visual style from labels
      const labels = result.labelAnnotations || [];
      analysis.visualStyle = labels
        .filter(label => label.score! > 0.7)
        .map(label => label.description!)
        .slice(0, 5);
    }
    
    // Use GPT-4 Vision for more detailed analysis
    const prompt = `
      Analyze this content and provide:
      1. Content tone (e.g., humorous, educational, inspiring)
      2. Visual style (e.g., minimalist, colorful, professional)
      3. Target audience (age range and interests)
      4. Key messages or themes
      
      Format as JSON with keys: contentTone, visualStyle, targetAudience, keyMessages
    `;
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4-vision-preview',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: contentUrl } },
          ],
        },
      ],
      max_tokens: 500,
    });
    
    const aiAnalysis = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      ...analysis,
      ...aiAnalysis,
    };
  } catch (error) {
    console.error('Error analyzing content:', error);
    return {
      contentTone: ['general'],
      visualStyle: ['standard'],
      targetAudience: 'general audience',
      keyMessages: [],
    };
  }
}

// Analyze creator's content style from portfolio
export async function analyzeCreatorStyle(portfolioItems: any[]): Promise<{
  dominantStyles: string[];
  contentThemes: string[];
  productionQuality: string;
  brandAlignment: string[];
}> {
  if (portfolioItems.length === 0) {
    return {
      dominantStyles: [],
      contentThemes: [],
      productionQuality: 'unknown',
      brandAlignment: [],
    };
  }
  
  // Aggregate styles from portfolio
  const allStyles = portfolioItems.flatMap(item => item.visualStyle || []);
  const allTones = portfolioItems.flatMap(item => item.contentTone || []);
  const brands = portfolioItems.map(item => item.brandName).filter(Boolean);
  
  // Count occurrences
  const styleCount: Record<string, number> = {};
  allStyles.forEach(style => {
    styleCount[style] = (styleCount[style] || 0) + 1;
  });
  
  const toneCount: Record<string, number> = {};
  allTones.forEach(tone => {
    toneCount[tone] = (toneCount[tone] || 0) + 1;
  });
  
  // Get dominant styles
  const dominantStyles = Object.entries(styleCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([style]) => style);
  
  const contentThemes = Object.entries(toneCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([tone]) => tone);
  
  // Determine production quality based on engagement and metrics
  const avgEngagement = portfolioItems.reduce((sum, item) => 
    sum + parseFloat(item.engagementRate || '0'), 0
  ) / portfolioItems.length;
  
  let productionQuality = 'standard';
  if (avgEngagement > 5) productionQuality = 'high';
  else if (avgEngagement > 3) productionQuality = 'professional';
  
  // Extract brand categories
  const brandCategories = new Set<string>();
  brands.forEach(brand => {
    // This would ideally use a brand categorization service
    if (brand.toLowerCase().includes('fashion')) brandCategories.add('fashion');
    if (brand.toLowerCase().includes('beauty')) brandCategories.add('beauty');
    if (brand.toLowerCase().includes('tech')) brandCategories.add('technology');
    // Add more categorization logic
  });
  
  return {
    dominantStyles,
    contentThemes,
    productionQuality,
    brandAlignment: Array.from(brandCategories),
  };
}

// Match content requirements with creator portfolio
export async function matchContentRequirements(
  creatorPortfolio: any[],
  requirements: {
    style?: string[];
    tone?: string[];
    format?: string[];
    platform?: string[];
  }
): Promise<number> {
  if (!requirements || Object.keys(requirements).length === 0) {
    return 0.7; // Default match if no specific requirements
  }
  
  let totalScore = 0;
  let criteriaCount = 0;
  
  // Style matching
  if (requirements.style && requirements.style.length > 0) {
    const creatorStyles = creatorPortfolio.flatMap(item => item.visualStyle || []);
    const styleMatches = requirements.style.filter(reqStyle =>
      creatorStyles.some(creatorStyle => 
        creatorStyle.toLowerCase().includes(reqStyle.toLowerCase()) ||
        reqStyle.toLowerCase().includes(creatorStyle.toLowerCase())
      )
    );
    totalScore += styleMatches.length / requirements.style.length;
    criteriaCount++;
  }
  
  // Tone matching
  if (requirements.tone && requirements.tone.length > 0) {
    const creatorTones = creatorPortfolio.flatMap(item => item.contentTone || []);
    const toneMatches = requirements.tone.filter(reqTone =>
      creatorTones.some(creatorTone =>
        creatorTone.toLowerCase().includes(reqTone.toLowerCase()) ||
        reqTone.toLowerCase().includes(creatorTone.toLowerCase())
      )
    );
    totalScore += toneMatches.length / requirements.tone.length;
    criteriaCount++;
  }
  
  // Format matching
  if (requirements.format && requirements.format.length > 0) {
    const creatorFormats = [...new Set(creatorPortfolio.map(item => item.format))];
    const formatMatches = requirements.format.filter(reqFormat =>
      creatorFormats.includes(reqFormat)
    );
    totalScore += formatMatches.length / requirements.format.length;
    criteriaCount++;
  }
  
  // Platform matching
  if (requirements.platform && requirements.platform.length > 0) {
    const creatorPlatforms = [...new Set(creatorPortfolio.map(item => item.platform))];
    const platformMatches = requirements.platform.filter(reqPlatform =>
      creatorPlatforms.includes(reqPlatform)
    );
    totalScore += platformMatches.length / requirements.platform.length;
    criteriaCount++;
  }
  
  return criteriaCount > 0 ? totalScore / criteriaCount : 0.7;
}
```

---

# 07-package-builder.md

## Package Builder System

### Overview

This document covers the package creation and management system for creators.

### Package List Component

**File**: `client/src/components/creator/PackageList.tsx`

```typescript
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Package, 
  Plus, 
  Edit, 
  Trash2, 
  Clock, 
  DollarSign, 
  Zap,
  FileText,
  TrendingUp,
  Copy,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { PackageModal } from './PackageModal';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

interface ContentPackage {
  id: number;
  packageName: string;
  description?: string;
  deliverables: any[];
  basePrice: number;
  turnaroundDays: number;
  usageRights: string;
  rushDeliveryAvailable: boolean;
  rushDeliveryPrice?: number;
  isActive: boolean;
  timesOrdered: number;
  avgRating?: string;
}

interface PackageListProps {
  packages: ContentPackage[];
  isOwner: boolean;
  creatorId: number;
  onUpdate?: () => void;
}

export function CreatorPackageList({ packages, isOwner, creatorId, onUpdate }: PackageListProps) {
  const { toast } = useToast();
  const [selectedPackage, setSelectedPackage] = React.useState<ContentPackage | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);

  const handleToggleActive = async (pkg: ContentPackage) => {
    try {
      await api.patch(`/creators/packages/${pkg.id}/toggle`);
      toast({
        title: pkg.isActive ? 'Package deactivated' : 'Package activated',
        description: pkg.isActive 
          ? 'This package is now hidden from brands'
          : 'This package is now visible to brands',
      });
      onUpdate?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update package status',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (pkg: ContentPackage) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    
    try {
      await api.delete(`/creators/packages/${pkg.id}`);
      toast({
        title: 'Package deleted',
        description: 'The package has been removed',
      });
      onUpdate?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete package',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicate = async (pkg: ContentPackage) => {
    try {
      const newPackage = {
        ...pkg,
        packageName: `${pkg.packageName} (Copy)`,
        id: undefined,
      };
      await api.post('/creators/packages', newPackage);
      toast({
        title: 'Package duplicated',
        description: 'You can now edit the copied package',
      });
      onUpdate?.();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to duplicate package',
        variant: 'destructive',
      });
    }
  };

  const usageRightsLabels: Record<string, string> = {
    organic_only: 'Organic Only',
    paid_ads_30days: 'Paid Ads (30 days)',
    paid_ads_90days: 'Paid Ads (90 days)',
    paid_ads_unlimited: 'Paid Ads (Unlimited)',
    full_buyout: 'Full Buyout',
  };

  const getDeliverablesSummary = (deliverables: any[]) => {
    const summary: Record<string, number> = {};
    deliverables.forEach(d => {
      const key = `${d.platform} ${d.contentType}`;
      summary[key] = (summary[key] || 0) + d.quantity;
    });
    return Object.entries(summary).map(([key, count]) => `${count} ${key}`).join(', ');
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Content Packages</h2>
          <p className="text-gray-600">
            {packages.length} packages • {packages.filter(p => p.isActive).length} active
          </p>
        </div>
        
        {isOwner && (
          <Button 
            onClick={() => {
              setSelectedPackage(null);
              setIsCreating(true);
              setIsModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Package
          </Button>
        )}
      </div>

      {/* Package Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages.map((pkg) => (
          <Card 
            key={pkg.id} 
            className={`relative ${!pkg.isActive && isOwner ? 'opacity-60' : ''}`}
          >
            {/* Active Status Badge */}
            {isOwner && (
              <div className="absolute top-4 right-4">
                <Badge variant={pkg.isActive ? 'default' : 'secondary'}>
                  {pkg.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            )}

            <CardHeader>
              <CardTitle className="flex items-start justify-between">
                <span className="pr-8">{pkg.packageName}</span>
              </CardTitle>
              {pkg.description && (
                <CardDescription className="line-clamp-2">
                  {pkg.description}
                </CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Price */}
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {formatPrice(pkg.basePrice)}
                </span>
                {pkg.rushDeliveryAvailable && (
                  <Badge variant="secondary">
                    <Zap className="h-3 w-3 mr-1" />
                    Rush Available
                  </Badge>
                )}
              </div>

              {/* Deliverables Summary */}
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-1">Includes:</p>
                <p className="line-clamp-2">{getDeliverablesSummary(pkg.deliverables)}</p>
              </div>

              {/* Key Details */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-gray-400 mr-1" />
                  <span>{pkg.turnaroundDays} days</span>
                </div>
                <div className="flex items-center">
                  <FileText className="h-4 w-4 text-gray-400 mr-1" />
                  <span>{usageRightsLabels[pkg.usageRights]}</span>
                </div>
              </div>

              {/* Stats */}
              {pkg.timesOrdered > 0 && (
                <div className="flex items-center justify-between text-sm text-gray-600 pt-2 border-t">
                  <span>
                    <TrendingUp className="h-3 w-3 inline mr-1" />
                    {pkg.timesOrdered} orders
                  </span>
                  {pkg.avgRating && (
                    <span>⭐ {parseFloat(pkg.avgRating).toFixed(1)}</span>
                  )}
                </div>
              )}

              {/* Actions */}
              {isOwner && (
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setIsCreating(false);
                        setIsModalOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicate(pkg)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(pkg)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(pkg)}
                  >
                    {pkg.isActive ? (
                      <ToggleRight className="h-5 w-5" />
                    ) : (
                      <ToggleLeft className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              )}

              {/* Book Now for non-owners */}
              {!isOwner && pkg.isActive && (
                <Button className="w-full" size="sm">
                  Select Package
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Empty State */}
      {packages.length === 0 && (
        <Card className="p-12 text-center">
          <div className="max-w-sm mx-auto">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No packages yet</h3>
            <p className="text-gray-600 mb-4">
              {isOwner 
                ? "Create packages to make it easy for brands to book your services"
                : "This creator hasn't created any packages yet"}
            </p>
            {isOwner && (
              <Button onClick={() => {
                setSelectedPackage(null);
                setIsCreating(true);
                setIsModalOpen(true);
              }}>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Package
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Package Modal */}
      {isOwner && (
        <PackageModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          package={selectedPackage}
          isCreating={isCreating}
          onSuccess={() => {
            setIsModalOpen(false);
            onUpdate?.();
          }}
        />
      )}
    </div>
  );
}
```

### Package Creation/Edit Modal

**File**: `client/src/components/creator/PackageModal.tsx`

```typescript
import React from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Plus, 
  Trash2, 
  Info, 
  DollarSign, 
  Clock, 
  FileText,
  Package,
  Zap,
  TrendingUp
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

const deliverableSchema = z.object({
  platform: z.string().min(1, 'Platform is required'),
  contentType: z.enum(['video', 'story', 'post', 'reel', 'carousel', 'live']),
  quantity: z.number().min(1),
  duration: z.string().optional(),
  specifications: z.string().min(1, 'Specifications are required'),
  includedRevisions: z.number().min(0).default(1),
});

const packageSchema = z.object({
  packageName: z.string().min(3, 'Package name must be at least 3 characters'),
  packageType: z.enum(['standard', 'custom', 'campaign']).default('standard'),
  description: z.string().optional(),
  deliverables: z.array(deliverableSchema).min(1, 'Add at least one deliverable'),
  basePrice: z.number().min(5000, 'Minimum price is $50'),
  turnaroundDays: z.number().min(1).max(30),
  maxRevisions: z.number().min(0).max(10).default(2),
  usageRights: z.enum(['organic_only', 'paid_ads_30days', 'paid_ads_90days', 'paid_ads_unlimited', 'full_buyout']),
  exclusivityPeriod: z.number().min(0).default(0),
  whitelistingIncluded: z.boolean().default(false),
  whitelistingDuration: z.number().optional(),
  rushDeliveryAvailable: z.boolean().default(false),
  rushDeliveryPrice: z.number().optional(),
  rawFilesIncluded: z.boolean().default(false),
  performanceBonuses: z.array(z.object({
    metric: z.enum(['views', 'engagement', 'clicks', 'conversions']),
    threshold: z.number(),
    bonusAmount: z.number(),
    description: z.string(),
  })).optional(),
  maxMonthlyOrders: z.number().optional(),
});

type PackageFormData = z.infer<typeof packageSchema>;

interface PackageModalProps {
  isOpen: boolean;
  onClose: () => void;
  package?: any;
  isCreating: boolean;
  onSuccess: () => void;
}

export function PackageModal({ isOpen, onClose, package: existingPackage, isCreating, onSuccess }: PackageModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PackageFormData>({
    resolver: zodResolver(packageSchema),
    defaultValues: existingPackage ? {
      ...existingPackage,
      basePrice: existingPackage.basePrice / 100,
      rushDeliveryPrice: existingPackage.rushDeliveryPrice ? existingPackage.rushDeliveryPrice / 100 : undefined,
      performanceBonuses: existingPackage.performanceBonuses?.map((bonus: any) => ({
        ...bonus,
        bonusAmount: bonus.bonusAmount / 100,
      })),
    } : {
      packageType: 'standard',
      deliverables: [{
        platform: '',
        contentType: 'post',
        quantity: 1,
        specifications: '',
        includedRevisions: 1,
      }],
      turnaroundDays: 5,
      maxRevisions: 2,
      usageRights: 'organic_only',
      exclusivityPeriod: 0,
      whitelistingIncluded: false,
      rushDeliveryAvailable: false,
      rawFilesIncluded: false,
    },
  });

  const { fields: deliverableFields, append: appendDeliverable, remove: removeDeliverable } = useFieldArray({
    control,
    name: 'deliverables',
  });

  const { fields: bonusFields, append: appendBonus, remove: removeBonus } = useFieldArray({
    control,
    name: 'performanceBonuses',
  });

  const rushDeliveryAvailable = watch('rushDeliveryAvailable');
  const whitelistingIncluded = watch('whitelistingIncluded');
  const packageType = watch('packageType');

  const onSubmit = async (data: PackageFormData) => {
    setIsLoading(true);
    try {
      // Convert prices to cents
      const submitData = {
        ...data,
        basePrice: data.basePrice * 100,
        rushDeliveryPrice: data.rushDeliveryPrice ? data.rushDeliveryPrice * 100 : undefined,
        performanceBonuses: data.performanceBonuses?.map(bonus => ({
          ...bonus,
          bonusAmount: bonus.bonusAmount * 100,
        })),
      };

      if (isCreating) {
        await api.post('/creators/packages', submitData);
        toast({
          title: 'Package created!',
          description: 'Your new package is now available to brands',
        });
      } else {
        await api.patch(`/creators/packages/${existingPackage.id}`, submitData);
        toast({
          title: 'Package updated!',
          description: 'Your changes have been saved',
        });
      }

      onSuccess();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${isCreating ? 'create' : 'update'} package`,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const platformOptions = [
    { value: 'tiktok', label: 'TikTok' },
    { value: 'instagram', label: 'Instagram' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'twitter', label: 'Twitter' },
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'facebook', label: 'Facebook' },
  ];

  const contentTypeOptions = [
    { value: 'video', label: 'Video' },
    { value: 'story', label: 'Story' },
    { value: 'post', label: 'Post' },
    { value: 'reel', label: 'Reel' },
    { value: 'carousel', label: 'Carousel' },
    { value: 'live', label: 'Live' },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isCreating ? 'Create New Package' : 'Edit Package'}
          </DialogTitle>
          <DialogDescription>
            Define what you offer to brands with clear deliverables and pricing
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Tabs defaultValue="basics" className="mt-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basics">Basics</TabsTrigger>
              <TabsTrigger value="deliverables">Deliverables</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="extras">Extras</TabsTrigger>
            </TabsList>

            {/* Basics Tab */}
            <TabsContent value="basics" className="space-y-4 mt-4">
              <div>
                <Label htmlFor="packageName">Package Name</Label>
                <Input
                  id="packageName"
                  {...register('packageName')}
                  placeholder="e.g., Instagram Engagement Bundle"
                />
                {errors.packageName && (
                  <p className="text-sm text-red-500 mt-1">{errors.packageName.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="packageType">Package Type</Label>
                <Select
                  value={packageType}
                  onValueChange={(value) => setValue('packageType', value as any)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard Package</SelectItem>
                    <SelectItem value="custom">Custom Package</SelectItem>
                    <SelectItem value="campaign">Campaign Package</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Describe what makes this package special"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="turnaroundDays">Turnaround Time (days)</Label>
                  <Input
                    id="turnaroundDays"
                    type="number"
                    min="1"
                    max="30"
                    {...register('turnaroundDays', { valueAsNumber: true })}
                  />
                  {errors.turnaroundDays && (
                    <p className="text-sm text-red-500 mt-1">{errors.turnaroundDays.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="maxRevisions">Included Revisions</Label>
                  <Input
                    id="maxRevisions"
                    type="number"
                    min="0"
                    max="10"
                    {...register('maxRevisions', { valueAsNumber: true })}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Deliverables Tab */}
            <TabsContent value="deliverables" className="space-y-4 mt-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Be specific about what's included. Clear deliverables lead to happy clients!
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                {deliverableFields.map((field, index) => (
                  <Card key={field.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">
                          Deliverable {index + 1}
                        </CardTitle>
                        {deliverableFields.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDeliverable(index)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Platform</Label>
                          <Select
                            value={watch(`deliverables.${index}.platform`)}
                            onValueChange={(value) => setValue(`deliverables.${index}.platform`, value)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select platform" />
                            </SelectTrigger>
                            <SelectContent>
                              {platformOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {errors.deliverables?.[index]?.platform && (
                            <p className="text-sm text-red-500 mt-1">
                              {errors.deliverables[index].platform?.message}
                            </p>
                          )}
                        </div>

                        <div>
                          <Label>Content Type</Label>
                          <Select
                            value={watch(`deliverables.${index}.contentType`)}
                            onValueChange={(value) => setValue(`deliverables.${index}.contentType`, value as any)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {contentTypeOptions.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            {...register(`deliverables.${index}.quantity`, { valueAsNumber: true })}
                          />
                        </div>

                        <div>
                          <Label>Duration</Label>
                          <Input
                            {...register(`deliverables.${index}.duration`)}
                            placeholder="e.g., 30-60s"
                          />
                        </div>

                        <div>
                          <Label>Revisions</Label>
                          <Input
                            type="number"
                            min="0"
                            {...register(`deliverables.${index}.includedRevisions`, { valueAsNumber: true })}
                          />
                        </div>
                      </div>

                      <div>
                        <Label>Specifications</Label>
                        <Textarea
                          {...register(`deliverables.${index}.specifications`)}
                          placeholder="What's included? (e.g., caption, hashtags, product tags)"
                          rows={2}
                        />
                        {errors.deliverables?.[index]?.specifications && (
                          <p className="text-sm text-red-500 mt-1">
                            {errors.deliverables[index].specifications?.message}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => appendDeliverable({
                    platform: '',
                    contentType: 'post',
                    quantity: 1,
                    specifications: '',
                    includedRevisions: 1,
                  })}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Deliverable
                </Button>
              </div>
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing" className="space-y-4 mt-4">
              <div>
                <Label htmlFor="basePrice">Base Price ($)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="basePrice"
                    type="number"
                    min="50"
                    step="10"
                    className="pl-10"
                    {...register('basePrice', { valueAsNumber: true })}
                    placeholder="250"
                  />
                </div>
                {errors.basePrice && (
                  <p className="text-sm text-red-500 mt-1">{errors.basePrice.message}</p>
                )}
              </div>

              <div>
                <Label>Usage Rights</Label>
                <Select
                  value={watch('usageRights')}
                  onValueChange={(value) => setValue('usageRights', value as any)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="organic_only">Organic Only</SelectItem>
                    <SelectItem value="paid_ads_30days">Paid Ads (30 days)</SelectItem>
                    <SelectItem value="paid_ads_90days">Paid Ads (90 days)</SelectItem>
                    <SelectItem value="paid_ads_unlimited">Paid Ads (Unlimited)</SelectItem>
                    <SelectItem value="full_buyout">Full Buyout</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="exclusivityPeriod">Exclusivity Period (days)</Label>
                <Input
                  id="exclusivityPeriod"
                  type="number"
                  min="0"
                  {...register('exclusivityPeriod', { valueAsNumber: true })}
                  placeholder="0 for no exclusivity"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Days you won't work with competing brands
                </p>
              </div>

              {/* Rush Delivery */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Rush Delivery</CardTitle>
                      <CardDescription>Offer expedited turnaround</CardDescription>
                    </div>
                    <Switch
                      checked={rushDeliveryAvailable}
                      onCheckedChange={(checked) => setValue('rushDeliveryAvailable', checked)}
                    />
                  </div>
                </CardHeader>
                {rushDeliveryAvailable && (
                  <CardContent>
                    <Label htmlFor="rushDeliveryPrice">Rush Fee ($)</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="rushDeliveryPrice"
                        type="number"
                        min="0"
                        step="10"
                        className="pl-10"
                        {...register('rushDeliveryPrice', { valueAsNumber: true })}
                        placeholder="100"
                      />
                    </div>
                  </CardContent>
                )}
              </Card>

              {/* Performance Bonuses */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Performance Bonuses</CardTitle>
                  <CardDescription>Incentivize great results</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {bonusFields.map((field, index) => (
                    <div key={field.id} className="p-3 border rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Bonus {index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeBonus(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Metric</Label>
                          <Select
                            value={watch(`performanceBonuses.${index}.metric`)}
                            onValueChange={(value) => setValue(`performanceBonuses.${index}.metric`, value as any)}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="views">Views</SelectItem>
                              <SelectItem value="engagement">Engagement</SelectItem>
                              <SelectItem value="clicks">Clicks</SelectItem>
                              <SelectItem value="conversions">Conversions</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div>
                          <Label>Threshold</Label>
                          <Input
                            type="number"
                            {...register(`performanceBonuses.${index}.threshold`, { valueAsNumber: true })}
                            placeholder="10000"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label>Bonus Amount ($)</Label>
                          <Input
                            type="number"
                            {...register(`performanceBonuses.${index}.bonusAmount`, { valueAsNumber: true })}
                            placeholder="100"
                          />
                        </div>
                        
                        <div>
                          <Label>Description</Label>
                          <Input
                            {...register(`performanceBonuses.${index}.description`)}
                            placeholder="e.g., 10K views"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => appendBonus({
                      metric: 'views',
                      threshold: 0,
                      bonusAmount: 0,
                      description: '',
                    })}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Performance Bonus
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Extras Tab */}
            <TabsContent value="extras" className="space-y-4 mt-4">
              {/* Whitelisting */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Whitelisting</CardTitle>
                      <CardDescription>Allow brands to run ads from your account</CardDescription>
                    </div>
                    <Switch
                      checked={whitelistingIncluded}
                      onCheckedChange={(checked) => setValue('whitelistingIncluded', checked)}
                    />
                  </div>
                </CardHeader>
                {whitelistingIncluded && (
                  <CardContent>
                    <Label htmlFor="whitelistingDuration">Duration (days)</Label>
                    <Input
                      id="whitelistingDuration"
                      type="number"
                      min="0"
                      {...register('whitelistingDuration', { valueAsNumber: true })}
                      placeholder="30"
                    />
                  </CardContent>
                )}
              </Card>

              {/* Raw Files */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">Raw Files</CardTitle>
                      <CardDescription>Provide unedited footage/images</CardDescription>
                    </div>
                    <Switch
                      checked={watch('rawFilesIncluded')}
                      onCheckedChange={(checked) => setValue('rawFilesIncluded', checked)}
                    />
                  </div>
                </CardHeader>
              </Card>

              {/* Order Limits */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Order Limits</CardTitle>
                  <CardDescription>Control your workload</CardDescription>
                </CardHeader>
                <CardContent>
                  <Label htmlFor="maxMonthlyOrders">Max Orders Per Month</Label>
                  <Input
                    id="maxMonthlyOrders"
                    type="number"
                    min="0"
                    {...register('maxMonthlyOrders', { valueAsNumber: true })}
                    placeholder="Leave empty for unlimited"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Package will be hidden when limit is reached
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Actions */}
          <div className="flex justify-end space-x-3 mt-6">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading 
                ? (isCreating ? 'Creating...' : 'Saving...') 
                : (isCreating ? 'Create Package' : 'Save Changes')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

# 08-analytics-integration.md

## Analytics Integration for Creators

### Overview

This document covers the analytics tracking and reporting system for creators.

### Analytics Summary Component

**File**: `client/src/components/creator/AnalyticsSummary.tsx`

```typescript
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Eye, 
  Heart, 
  MessageCircle,
  Share2,
  DollarSign,
  Calendar,
  Download,
  BarChart3,
  LineChart,
  PieChart
} from 'lucide-react';
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { api } from '@/lib/api';
import { formatNumber, formatEngagement } from '@/lib/utils';

interface AnalyticsSummaryProps {
  creatorId: number;
}

export function CreatorAnalyticsSummary({ creatorId }: AnalyticsSummaryProps) {
  const [period, setPeriod] = React.useState('30days');
  const [analyticsData, setAnalyticsData] = React.useState<any>(null);
  const [platformData, setPlatformData] = React.useState<any>(null);
  const [contentPerformance, setContentPerformance] = React.useState<any>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const [overview, platforms, content] = await Promise.all([
        api.get(`/creators/analytics/overview?period=${period}`),
        api.get('/creators/analytics/platforms'),
        api.get(`/creators/analytics/content-performance?period=${period}`),
      ]);

      setAnalyticsData(overview.data);
      setPlatformData(platforms.data.platforms);
      setContentPerformance(content.data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportAnalytics = async () => {
    try {
      const response = await api.get(`/creators/analytics/export?period=${period}`, {
        responseType: 'blob',
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `analytics-${period}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to export analytics:', error);
    }
  };

  if (isLoading || !analyticsData) {
    return <div>Loading analytics...</div>;
  }

  const { current, growth, contentStats, historicalData } = analyticsData;

  // Format data for charts
  const growthChartData = historicalData?.map((point: any) => ({
    date: format(new Date(point.date), 'MMM d'),
    followers: point.followers,
    engagement: parseFloat(point.engagement || '0'),
  })) || [];

  const platformPieData = current?.platformBreakdown 
    ? Object.entries(current.platformBreakdown).map(([platform, data]: [string, any]) => ({
        name: platform,
        value: data.followers,
      }))
    : [];

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analytics</h2>
          <p className="text-gray-600">Track your growth and content performance</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 days</SelectItem>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" onClick={exportAnalytics}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Followers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(current?.totalFollowers || 0)}
            </div>
            {growth?.followers && (
              <div className={`flex items-center text-sm mt-1 ${
                growth.followers.absolute >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {growth.followers.absolute >= 0 ? (
                  <TrendingUp className="h-4 w-4 mr-1" />
                ) : (
                  <TrendingDown className="h-4 w-4 mr-1" />
                )}
                {Math.abs(growth.followers.percentage).toFixed(1)}%
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Engagement Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatEngagement(current?.avgEngagementRate || '0')}%
            </div>
            {growth?.engagement && (
              <div className={`flex items-center text-sm mt-1 ${
                growth.engagement.absolute >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {growth.engagement.absolute >= 0 ? (
                  <TrendingUp className="h-4 w-4 mr-1" />
                ) : (
                  <TrendingDown className="h-4 w-4 mr-1" />
                )}
                {Math.abs(growth.engagement.percentage).toFixed(1)}%
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Views
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatNumber(contentStats?.totalViews || 0)}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Across {contentStats?.totalContent || 0} posts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Sponsored Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {contentStats?.sponsoredContent || 0}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Brand partnerships
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Growth Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Growth Trend</CardTitle>
            <CardDescription>Followers and engagement over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsLineChart data={growthChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="followers"
                  stroke="#8884d8"
                  name="Followers"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="engagement"
                  stroke="#82ca9d"
                  name="Engagement %"
                />
              </RechartsLineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Platform Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Platform Distribution</CardTitle>
            <CardDescription>Followers by platform</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={platformPieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${formatNumber(entry.value)}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {platformPieData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Content Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Content Performance</CardTitle>
          <CardDescription>Performance by content category</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="category">
            <TabsList>
              <TabsTrigger value="category">By Category</TabsTrigger>
              <TabsTrigger value="platform">By Platform</TabsTrigger>
              <TabsTrigger value="type">By Type</TabsTrigger>
            </TabsList>
            
            <TabsContent value="category" className="mt-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={contentPerformance?.performance || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="group" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avgViews" fill="#8884d8" name="Avg Views" />
                  <Bar dataKey="avgEngagement" fill="#82ca9d" name="Avg Engagement" />
                </BarChart>
              </ResponsiveContainer>
            </TabsContent>
            
            <TabsContent value="platform" className="mt-4">
              {/* Similar chart for platform breakdown */}
            </TabsContent>
            
            <TabsContent value="type" className="mt-4">
              {/* Similar chart for content type breakdown */}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Top Performing Content */}
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Content</CardTitle>
          <CardDescription>Your best content in this period</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {contentPerformance?.topContent?.map((item: any, index: number) => (
              <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="text-lg font-medium text-gray-500">#{index + 1}</div>
                  <div>
                    <h4 className="font-medium">{item.title}</h4>
                    <p className="text-sm text-gray-500">
                      {item.platform} • {format(new Date(item.publishedAt), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-6 text-sm">
                  <div className="flex items-center">
                    <Eye className="h-4 w-4 text-gray-400 mr-1" />
                    <span>{formatNumber(item.views)}</span>
                  </div>
                  <div className="flex items-center">
                    <Heart className="h-4 w-4 text-gray-400 mr-1" />
                    <span>{formatNumber(item.likes)}</span>
                  </div>
                  <div className="flex items-center">
                    <TrendingUp className="h-4 w-4 text-gray-400 mr-1" />
                    <span>{formatEngagement(item.engagementRate)}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
```

### Analytics Sync Service

**File**: `server/services/analytics-sync.service.ts`

```typescript
import { CronJob } from 'cron';
import { db } from '@db';
import { 
  creatorProfiles, 
  creatorSocialAccounts, 
  creatorAnalyticsHistory,
  creatorPortfolioItems 
} from '@db/schema';
import { eq, and, gte, sql } from 'drizzle-orm';
import { format, subDays } from 'date-fns';
import { fetchPlatformMetrics } from './social-platforms';

export class AnalyticsSyncService {
  private syncJob: CronJob;

  constructor() {
    // Run daily at 2 AM
    this.syncJob = new CronJob('0 2 * * *', async () => {
      await this.syncAllCreatorAnalytics();
    });
  }

  start() {
    this.syncJob.start();
    console.log('Analytics sync service started');
  }

  stop() {
    this.syncJob.stop();
    console.log('Analytics sync service stopped');
  }

  async syncAllCreatorAnalytics() {
    console.log('Starting daily analytics sync...');
    
    try {
      // Get all active creators with connected accounts
      const creators = await db.query.creatorProfiles.findMany({
        where: eq(creatorProfiles.availableForWork, true),
        with: {
          socialAccounts: {
            where: eq(creatorSocialAccounts.syncEnabled, true),
          },
        },
      });

      console.log(`Syncing analytics for ${creators.length} creators`);

      // Process in batches to avoid overloading
      const batchSize = 10;
      for (let i = 0; i < creators.length; i += batchSize) {
        const batch = creators.slice(i, i + batchSize);
        await Promise.all(batch.map(creator => this.syncCreatorAnalytics(creator)));
        
        // Add delay between batches
        if (i + batchSize < creators.length) {
          await new Promise(resolve => setTimeout(resolve, 5000));
        }
      }

      console.log('Daily analytics sync completed');
    } catch (error) {
      console.error('Error in analytics sync:', error);
    }
  }

  async syncCreatorAnalytics(creator: any) {
    try {
      // 1. Update social account metrics
      const updatedAccounts = await this.updateSocialAccountMetrics(creator.socialAccounts);
      
      // 2. Update portfolio item metrics
      await this.updatePortfolioMetrics(creator.id);
      
      // 3. Create analytics snapshot
      await this.createAnalyticsSnapshot(creator.id, updatedAccounts);
      
      // 4. Update creator aggregate metrics
      await this.updateCreatorAggregates(creator.id, updatedAccounts);
      
      console.log(`Analytics synced for creator ${creator.id}`);
    } catch (error) {
      console.error(`Error syncing analytics for creator ${creator.id}:`, error);
    }
  }

  private async updateSocialAccountMetrics(accounts: any[]) {
    const updatedAccounts = [];
    
    for (const account of accounts) {
      if (!account.accessToken) continue;
      
      try {
        const metrics = await fetchPlatformMetrics(
          account.platform,
          account.accessToken
        );
        
        await db.update(creatorSocialAccounts)
          .set({
            ...metrics,
            lastSyncedAt: new Date(),
            syncAttempts: 0,
            lastSyncError: null,
          })
          .where(eq(creatorSocialAccounts.id, account.id));
        
        updatedAccounts.push({ ...account, ...metrics });
      } catch (error: any) {
        // Log sync error
        await db.update(creatorSocialAccounts)
          .set({
            lastSyncError: error.message,
            syncAttempts: account.syncAttempts + 1,
          })
          .where(eq(creatorSocialAccounts.id, account.id));
      }
    }
    
    return updatedAccounts;
  }

  private async updatePortfolioMetrics(creatorId: number) {
    // Get portfolio items that need metric updates
    const items = await db.query.creatorPortfolioItems.findMany({
      where: and(
        eq(creatorPortfolioItems.creatorId, creatorId),
        eq(creatorPortfolioItems.hideFromPortfolio, false)
      ),
    });
    
    for (const item of items) {
      // Skip if recently updated
      if (item.metricsUpdatedAt && 
          new Date(item.metricsUpdatedAt) > subDays(new Date(), 1)) {
        continue;
      }
      
      try {
        // Fetch updated metrics from platform
        // This would use platform-specific APIs
        const updatedMetrics = await this.fetchContentMetrics(
          item.platform,
          item.platformContentId || item.contentUrl
        );
        
        if (updatedMetrics) {
          const engagementRate = this.calculateEngagementRate(updatedMetrics);
          
          await db.update(creatorPortfolioItems)
            .set({
              ...updatedMetrics,
              engagementRate: engagementRate.toString(),
              metricsUpdatedAt: new Date(),
            })
            .where(eq(creatorPortfolioItems.id, item.id));
        }
      } catch (error) {
        console.error(`Error updating metrics for portfolio item ${item.id}:`, error);
      }
    }
  }

  private async createAnalyticsSnapshot(creatorId: number, accounts: any[]) {
    const snapshotDate = format(new Date(), 'yyyy-MM-dd');
    
    // Check if snapshot already exists for today
    const existing = await db.query.creatorAnalyticsHistory.findFirst({
      where: and(
        eq(creatorAnalyticsHistory.creatorId, creatorId),
        eq(creatorAnalyticsHistory.snapshotDate, snapshotDate)
      ),
    });
    
    if (existing) return;
    
    // Calculate platform metrics
    const platformMetrics: Record<string, any> = {};
    let totalFollowers = 0;
    let totalEngagement = 0;
    let totalPosts = 0;
    
    accounts.forEach(account => {
      const engagement = (account.avgLikes || 0) + 
                        (account.avgComments || 0) + 
                        (account.avgShares || 0);
      
      platformMetrics[account.platform] = {
        followers: account.followers || 0,
        following: account.following || 0,
        posts: account.totalPosts || 0,
        engagement,
        engagementRate: parseFloat(account.engagementRate || '0'),
        avgViews: account.avgViews || 0,
        avgLikes: account.avgLikes || 0,
        avgComments: account.avgComments || 0,
        avgShares: account.avgShares || 0,
      };
      
      totalFollowers += account.followers || 0;
      totalEngagement += engagement;
      totalPosts += account.totalPosts || 0;
    });
    
    const avgEngagementRate = accounts.length > 0
      ? accounts.reduce((sum, acc) => sum + parseFloat(acc.engagementRate || '0'), 0) / accounts.length
      : 0;
    
    // Get previous snapshot for growth calculation
    const previousSnapshot = await db.query.creatorAnalyticsHistory.findFirst({
      where: eq(creatorAnalyticsHistory.creatorId, creatorId),
      orderBy: (history, { desc }) => [desc(history.snapshotDate)],
    });
    
    // Calculate growth
    const followerGrowth = previousSnapshot 
      ? totalFollowers - previousSnapshot.totalFollowers 
      : 0;
    const followerGrowthRate = previousSnapshot && previousSnapshot.totalFollowers > 0
      ? ((followerGrowth / previousSnapshot.totalFollowers) * 100)
      : 0;
    
    // Get content stats for the period
    const contentStats = await this.getContentStats(creatorId, subDays(new Date(), 1));
    
    // Create snapshot
    await db.insert(creatorAnalyticsHistory)
      .values({
        creatorId,
        snapshotDate,
        snapshotType: 'daily',
        totalFollowers,
        totalFollowing: accounts.reduce((sum, acc) => sum + (acc.following || 0), 0),
        totalPosts,
        totalEngagement,
        avgEngagementRate: avgEngagementRate.toFixed(2),
        platformMetrics,
        followerGrowth,
        followerGrowthRate: followerGrowthRate.toFixed(2),
        postsPublished: contentStats.newPosts,
        avgPostEngagement: contentStats.avgEngagement.toFixed(2),
        viralPosts: contentStats.viralPosts,
      });
  }

  private async updateCreatorAggregates(creatorId: number, accounts: any[]) {
    const totalFollowers = accounts.reduce((sum, acc) => sum + (acc.followers || 0), 0);
    const avgEngagementRate = accounts.length > 0
      ? accounts.reduce((sum, acc) => sum + parseFloat(acc.engagementRate || '0'), 0) / accounts.length
      : 0;
    
    // Build audience demographics aggregate
    const audienceDemographics = this.aggregateAudienceDemographics(accounts);
    
    await db.update(creatorProfiles)
      .set({
        totalFollowers,
        avgEngagementRate: avgEngagementRate.toFixed(2),
        audienceDemographics,
        lastActiveAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(creatorProfiles.id, creatorId));
  }

  private aggregateAudienceDemographics(accounts: any[]) {
    const demographics: any = {
      ageRanges: {},
      genderSplit: { male: 0, female: 0, other: 0 },
      topCountries: [],
      topCities: [],
      interests: [],
    };
    
    // Aggregate age ranges
    const ageData: Record<string, number> = {};
    accounts.forEach(account => {
      if (account.audienceAge) {
        Object.entries(account.audienceAge).forEach(([age, percentage]) => {
          ageData[age] = (ageData[age] || 0) + (percentage as number);
        });
      }
    });
    
    // Normalize age percentages
    const totalAge = Object.values(ageData).reduce((sum, val) => sum + val, 0);
    if (totalAge > 0) {
      Object.entries(ageData).forEach(([age, value]) => {
        demographics.ageRanges[age] = Math.round((value / totalAge) * 100);
      });
    }
    
    // Aggregate gender data
    let totalGenderData = 0;
    accounts.forEach(account => {
      if (account.audienceGender) {
        demographics.genderSplit.male += account.audienceGender.male || 0;
        demographics.genderSplit.female += account.audienceGender.female || 0;
        demographics.genderSplit.other += account.audienceGender.other || 0;
        totalGenderData += 100;
      }
    });
    
    // Normalize gender percentages
    if (totalGenderData > 0) {
      Object.keys(demographics.genderSplit).forEach(gender => {
        demographics.genderSplit[gender] = 
          Math.round((demographics.genderSplit[gender] / totalGenderData) * 100);
      });
    }
    
    // Aggregate top countries
    const countryCount: Record<string, number> = {};
    accounts.forEach(account => {
      if (account.audienceLocation?.countries) {
        Object.entries(account.audienceLocation.countries).forEach(([country, count]) => {
          countryCount[country] = (countryCount[country] || 0) + (count as number);
        });
      }
    });
    
    demographics.topCountries = Object.entries(countryCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([country]) => country);
    
    // Aggregate interests
    const interestCount: Record<string, number> = {};
    accounts.forEach(account => {
      if (account.audienceInterests) {
        account.audienceInterests.forEach((interest: string) => {
          interestCount[interest] = (interestCount[interest] || 0) + 1;
        });
      }
    });
    
    demographics.interests = Object.entries(interestCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([interest]) => interest);
    
    return demographics;
  }

  private async getContentStats(creatorId: number, since: Date) {
    const recentContent = await db.query.creatorPortfolioItems.findMany({
      where: and(
        eq(creatorPortfolioItems.creatorId, creatorId),
        gte(creatorPortfolioItems.publishedAt, since)
      ),
    });
    
    const totalEngagement = recentContent.reduce((sum, item) => 
      sum + (item.likes || 0) + (item.comments || 0) + (item.shares || 0), 0
    );
    
    const avgEngagement = recentContent.length > 0 
      ? totalEngagement / recentContent.length 
      : 0;
    
    // Count viral posts (5x average engagement)
    const viralThreshold = avgEngagement * 5;
    const viralPosts = recentContent.filter(item => {
      const itemEngagement = (item.likes || 0) + (item.comments || 0) + (item.shares || 0);
      return itemEngagement >= viralThreshold;
    }).length;
    
    return {
      newPosts: recentContent.length,
      avgEngagement,
      viralPosts,
    };
  }

  private calculateEngagementRate(metrics: any): number {
    const { views = 0, likes = 0, comments = 0, shares = 0 } = metrics;
    if (views === 0) return 0;
    
    const totalEngagement = likes + comments + shares;
    return (totalEngagement / views) * 100;
  }

  private async fetchContentMetrics(platform: string, contentId: string): Promise<any> {
    // This would integrate with platform-specific APIs
    // For now, return mock data
    return null;
  }
}

// Initialize and export the service
export const analyticsSyncService = new AnalyticsSyncService();
```

---

# 09-creator-dashboard.md

## Creator Dashboard

### Overview

This document covers the creator dashboard implementation with all key features and metrics.

### Creator Dashboard Page

**File**: `client/src/pages/creator/Dashboard.tsx`

```typescript
import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  Package, 
  Users, 
  DollarSign,
  Calendar,
  Bell,
  Star,
  MessageCircle,
  FileText,
  Plus,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle,
  BarChart3
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatNumber, formatPrice, formatDate } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';

interface DashboardData {
  profile: any;
  metrics: {
    totalFollowers: number;
    avgEngagementRate: string;
    completedDeals: number;
    totalEarnings: number;
    activeProjects: number;
    pendingInvites: number;
  };
  recentActivity: any[];
  upcomingDeadlines: any[];
  topContent: any[];
  notifications: any[];
}

export function CreatorDashboard() {
  const { user } = useAuth();
  const [data, setData] = React.useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/creators/dashboard');
      setData(response.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <div>Loading dashboard...</div>;
  }

  if (!data) {
    return <div>Error loading dashboard</div>;
  }

  const { profile, metrics, recentActivity, upcomingDeadlines, topContent, notifications } = data;

  // Check if profile needs completion
  const profileIncomplete = profile.profileCompleteness < 80;
  const noPackages = !profile.hasPackages;
  const noPortfolio = !profile.hasPortfolio;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {profile.displayName}!</h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening with your creator account
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button variant="outline" asChild>
            <Link to="/creator/analytics">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Analytics
            </Link>
          </Button>
          <Button asChild>
            <Link to="/projects/browse">
              Find Projects
            </Link>
          </Button>
        </div>
      </div>

      {/* Action Items */}
      {(profileIncomplete || noPackages || noPortfolio || notifications.length > 0) && (
        <div className="space-y-3">
          {profileIncomplete && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your profile is {profile.profileCompleteness}% complete. 
                <Link to="/creator/profile/edit" className="font-medium underline ml-1">
                  Complete your profile
                </Link> 
                to get 3x more brand inquiries.
              </AlertDescription>
            </Alert>
          )}
          
          {noPackages && (
            <Alert>
              <Package className="h-4 w-4" />
              <AlertDescription>
                You haven't created any service packages yet.
                <Link to="/creator/packages" className="font-medium underline ml-1">
                  Create your first package
                </Link>
                to make it easy for brands to book you.
              </AlertDescription>
            </Alert>
          )}
          
          {noPortfolio && (
            <Alert>
              <Star className="h-4 w-4" />
              <AlertDescription>
                Your portfolio is empty.
                <Link to="/creator/portfolio" className="font-medium underline ml-1">
                  Add your best work
                </Link>
                to showcase your talent to brands.
              </AlertDescription>
            </Alert>
          )}
          
          {notifications.map((notification: any) => (
            <Alert key={notification.id} variant={notification.type === 'urgent' ? 'destructive' : 'default'}>
              <Bell className="h-4 w-4" />
              <AlertDescription>
                {notification.message}
                {notification.actionUrl && (
                  <Link to={notification.actionUrl} className="font-medium underline ml-1">
                    {notification.actionText}
                  </Link>
                )}
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Reach
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {formatNumber(metrics.totalFollowers)}
              </span>
              <span className="text-sm text-green-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                +12%
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">followers across platforms</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Engagement Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {metrics.avgEngagementRate}%
              </span>
              <Badge variant="secondary">Above average</Badge>
            </div>
            <p className="text-sm text-gray-500 mt-1">across all content</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Earnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPrice(metrics.totalEarnings)}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {metrics.completedDeals} completed deals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {metrics.activeProjects}
              </span>
              {metrics.pendingInvites > 0 && (
                <Badge variant="default">
                  {metrics.pendingInvites} invites
                </Badge>
              )}
            </div>
            <Link 
              to="/creator/projects" 
              className="text-sm text-blue-600 hover:underline mt-1 inline-flex items-center"
            >
              View all
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Activity & Deadlines */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Deadlines */}
          {upcomingDeadlines.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Upcoming Deadlines</span>
                  <Clock className="h-5 w-5 text-gray-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingDeadlines.map((deadline: any) => (
                    <div key={deadline.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{deadline.title}</h4>
                        <p className="text-sm text-gray-500">
                          {deadline.projectName} • {deadline.type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-red-600">
                          {formatDate(deadline.dueDate, 'relative')}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(deadline.dueDate)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest updates and interactions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.length > 0 ? (
                  recentActivity.map((activity: any) => (
                    <div key={activity.id} className="flex items-start space-x-3">
                      <div className={`p-2 rounded-full ${
                        activity.type === 'project' ? 'bg-blue-100' :
                        activity.type === 'payment' ? 'bg-green-100' :
                        activity.type === 'message' ? 'bg-purple-100' :
                        'bg-gray-100'
                      }`}>
                        {activity.type === 'project' && <FileText className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'payment' && <DollarSign className="h-4 w-4 text-green-600" />}
                        {activity.type === 'message' && <MessageCircle className="h-4 w-4 text-purple-600" />}
                        {activity.type === 'review' && <Star className="h-4 w-4 text-yellow-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">{activity.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(activity.createdAt, 'relative')}
                        </p>
                      </div>
                      {activity.actionUrl && (
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={activity.actionUrl}>
                            View
                          </Link>
                        </Button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-4">
                    No recent activity
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Performance & Actions */}
        <div className="space-y-6">
          {/* Top Performing Content */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Top Content</span>
                <Star className="h-5 w-5 text-yellow-500" />
              </CardTitle>
              <CardDescription>Your best performing posts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topContent.length > 0 ? (
                  topContent.map((content: any, index: number) => (
                    <div key={content.id} className="flex items-center space-x-3">
                      <div className="text-lg font-medium text-gray-400 w-6">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium line-clamp-1">
                          {content.title}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatNumber(content.views)} views • {content.engagementRate}% engagement
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500 mb-2">
                      No content data yet
                    </p>
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/creator/portfolio">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Content
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
              {topContent.length > 0 && (
                <Button variant="ghost" className="w-full mt-3" asChild>
                  <Link to="/creator/analytics">
                    View All Analytics
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/creator/portfolio">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Portfolio Item
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/creator/packages">
                  <Package className="h-4 w-4 mr-2" />
                  Create Package
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/creator/availability">
                  <Calendar className="h-4 w-4 mr-2" />
                  Update Availability
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Profile Strength */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Strength</CardTitle>
              <CardDescription>
                Complete your profile to attract more brands
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">
                      {profile.profileCompleteness}% Complete
                    </span>
                    {profile.profileCompleteness === 100 && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                  <Progress value={profile.profileCompleteness} />
                </div>
                
                {profile.profileCompleteness < 100 && (
                  <div className="space-y-2 text-sm">
                    {!profile.hasProfilePhoto && (
                      <div className="flex items-center text-gray-600">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 mr-2" />
                        Add profile photo
                      </div>
                    )}
                    {!profile.hasBio && (
                      <div className="flex items-center text-gray-600">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 mr-2" />
                        Write your bio
                      </div>
                    )}
                    {!profile.hasSocialAccounts && (
                      <div className="flex items-center text-gray-600">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 mr-2" />
                        Connect social accounts
                      </div>
                    )}
                    {!profile.hasPackages && (
                      <div className="flex items-center text-gray-600">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 mr-2" />
                        Create service packages
                      </div>
                    )}
                    {!profile.hasPortfolio && (
                      <div className="flex items-center text-gray-600">
                        <div className="w-4 h-4 rounded-full border-2 border-gray-300 mr-2" />
                        Add portfolio items
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {profile.profileCompleteness < 100 && (
                <Button className="w-full mt-4" asChild>
                  <Link to="/creator/profile/edit">
                    Complete Profile
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
```

### Dashboard API Route

**File**: `server/api/creators/dashboard.ts`

```typescript
import { Router } from 'express';
import { db } from '@db';
import { 
  creatorProfiles, 
  creatorSocialAccounts,
  creatorPortfolioItems,
  creatorContentPackages,
  creatorShortlists,
  projects,
  messages
} from '@db/schema';
import { eq, and, desc, gte, sql } from 'drizzle-orm';
import { requireAuth, requireCreator } from '../../middleware/auth';
import { subDays, addDays } from 'date-fns';

const router = Router();

router.get('/dashboard', requireAuth, requireCreator, async (req, res) => {
  try {
    const userId = req.user!.id;
    const creatorProfile = req.creatorProfile!;
    
    // Get metrics
    const metrics = await getCreatorMetrics(creatorProfile.id);
    
    // Get recent activity
    const recentActivity = await getRecentActivity(userId, creatorProfile.id);
    
    // Get upcoming deadlines
    const upcomingDeadlines = await getUpcomingDeadlines(creatorProfile.id);
    
    // Get top content
    const topContent = await getTopContent(creatorProfile.id);
    
    // Get notifications
    const notifications = await getNotifications(userId);
    
    // Calculate profile completeness
    const profileCompleteness = calculateProfileCompleteness(creatorProfile);
    
    // Check if has packages and portfolio
    const hasPackages = await db.query.creatorContentPackages.findFirst({
      where: and(
        eq(creatorContentPackages.creatorId, creatorProfile.id),
        eq(creatorContentPackages.isActive, true)
      ),
    });
    
    const hasPortfolio = await db.query.creatorPortfolioItems.findFirst({
      where: eq(creatorPortfolioItems.creatorId, creatorProfile.id),
    });
    
    res.json({
      profile: {
        ...creatorProfile,
        profileCompleteness,
        hasPackages: !!hasPackages,
        hasPortfolio: !!hasPortfolio,
        hasProfilePhoto: !!creatorProfile.photoUrl,
        hasBio: !!creatorProfile.bio,
        hasSocialAccounts: await hasSocialAccounts(creatorProfile.id),
      },
      metrics,
      recentActivity,
      upcomingDeadlines,
      topContent,
      notifications,
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

async function getCreatorMetrics(creatorId: number) {
  // Get social accounts for follower count
  const socialAccounts = await db.query.creatorSocialAccounts.findMany({
    where: eq(creatorSocialAccounts.creatorId, creatorId),
  });
  
  const totalFollowers = socialAccounts.reduce((sum, acc) => sum + (acc.followers || 0), 0);
  const avgEngagementRate = socialAccounts.length > 0
    ? (socialAccounts.reduce((sum, acc) => sum + parseFloat(acc.engagementRate || '0'), 0) / socialAccounts.length).toFixed(1)
    : '0';
  
  // Get completed projects and earnings
  const completedProjects = await db.query.creatorShortlists.findMany({
    where: and(
      eq(creatorShortlists.creatorId, creatorId),
      eq(creatorShortlists.isSelected, true),
      eq(creatorShortlists.contentDelivered, true)
    ),
  });
  
  const totalEarnings = completedProjects.reduce((sum, project) => sum + (project.agreedPrice || 0), 0);
  
  // Get active projects
  const activeProjects = await db.query.creatorShortlists.findMany({
    where: and(
      eq(creatorShortlists.creatorId, creatorId),
      eq(creatorShortlists.isSelected, true),
      eq(creatorShortlists.contentDelivered, false)
    ),
  });
  
  // Get pending invites
  const pendingInvites = await db.select({ count: sql`count(*)` })
    .from(creatorShortlists)
    .where(and(
      eq(creatorShortlists.creatorId, creatorId),
      eq(creatorShortlists.commitmentConfirmed, false)
    ));
  
  return {
    totalFollowers,
    avgEngagementRate,
    completedDeals: completedProjects.length,
    totalEarnings,
    activeProjects: activeProjects.length,
    pendingInvites: Number(pendingInvites[0].count),
  };
}

async function getRecentActivity(userId: number, creatorId: number) {
  const activities = [];
  
  // Get recent project invites
  const recentInvites = await db.query.creatorShortlists.findMany({
    where: eq(creatorShortlists.creatorId, creatorId),
    orderBy: desc(creatorShortlists.addedAt),
    limit: 5,
    with: {
      project: true,
    },
  });
  
  recentInvites.forEach(invite => {
    activities.push({
      id: `invite-${invite.id}`,
      type: 'project',
      description: `You were invited to ${invite.project.title}`,
      createdAt: invite.addedAt,
      actionUrl: `/creator/projects/${invite.projectId}`,
    });
  });
  
  // Get recent messages
  const recentMessages = await db.query.messages.findMany({
    where: eq(messages.toUserId, userId),
    orderBy: desc(messages.createdAt),
    limit: 5,
    with: {
      fromUser: true,
    },
  });
  
  recentMessages.forEach(message => {
    activities.push({
      id: `message-${message.id}`,
      type: 'message',
      description: `New message from ${message.fromUser.name}`,
      createdAt: message.createdAt,
      actionUrl: `/messages/${message.id}`,
    });
  });
  
  // Sort by date and return top 10
  return activities
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 10);
}

async function getUpcomingDeadlines(creatorId: number) {
  const deadlines = [];
  
  // Get active projects with deadlines
  const activeProjects = await db.query.creatorShortlists.findMany({
    where: and(
      eq(creatorShortlists.creatorId, creatorId),
      eq(creatorShortlists.isSelected, true),
      eq(creatorShortlists.contentDelivered, false)
    ),
    with: {
      project: true,
      selectedPackage: true,
    },
  });
  
  activeProjects.forEach(shortlist => {
    // Content delivery deadline
    if (shortlist.selectedPackage) {
      const deliveryDate = addDays(
        new Date(shortlist.selectionDate!), 
        shortlist.selectedPackage.turnaroundDays
      );
      
      deadlines.push({
        id: `delivery-${shortlist.id}`,
        title: 'Content Delivery',
        projectName: shortlist.project.title,
        type: 'delivery',
        dueDate: deliveryDate,
      });
    }
    
    // Proposal deadline if not confirmed
    if (!shortlist.commitmentConfirmed && shortlist.proposalDeadline) {
      deadlines.push({
        id: `proposal-${shortlist.id}`,
        title: 'Proposal Due',
        projectName: shortlist.project.title,
        type: 'proposal',
        dueDate: shortlist.proposalDeadline,
      });
    }
  });
  
  // Sort by due date and return upcoming ones
  return deadlines
    .filter(d => d.dueDate > new Date())
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
    .slice(0, 5);
}

async function getTopContent(creatorId: number) {
  return db.query.creatorPortfolioItems.findMany({
    where: eq(creatorPortfolioItems.creatorId, creatorId),
    orderBy: desc(creatorPortfolioItems.engagementRate),
    limit: 5,
  });
}

async function getNotifications(userId: number) {
  const notifications = [];
  
  // Check for unread messages
  const unreadCount = await db.select({ count: sql`count(*)` })
    .from(messages)
    .where(and(
      eq(messages.toUserId, userId),
      eq(messages.read, false)
    ));
  
  if (Number(unreadCount[0].count) > 0) {
    notifications.push({
      id: 'unread-messages',
      type: 'info',
      message: `You have ${unreadCount[0].count} unread messages`,
      actionUrl: '/messages',
      actionText: 'View Messages',
    });
  }
  
  return notifications;
}

function calculateProfileCompleteness(profile: any): number {
  let score = 0;
  const checks = [
    { field: 'displayName', weight: 10 },
    { field: 'bio', weight: 10 },
    { field: 'shortBio', weight: 5 },
    { field: 'location', weight: 5 },
    { field: 'photoUrl', weight: 10 },
    { field: 'contentNiche', weight: 10, isArray: true },
    { field: 'languages', weight: 5, isArray: true },
    { field: 'turnaroundTime', weight: 5 },
    { field: 'responseTime', weight: 5 },
    { field: 'baseContentRate', weight: 10 },
    { field: 'website', weight: 5 },
    { field: 'mediaKitUrl', weight: 5 },
    { field: 'agreementAccepted', weight: 15 },
  ];
  
  checks.forEach(check => {
    if (check.isArray) {
      if (profile[check.field] && profile[check.field].length > 0) {
        score += check.weight;
      }
    } else {
      if (profile[check.field]) {
        score += check.weight;
      }
    }
  });
  
  return Math.min(score, 100);
}

async function hasSocialAccounts(creatorId: number): Promise<boolean> {
  const account = await db.query.creatorSocialAccounts.findFirst({
    where: eq(creatorSocialAccounts.creatorId, creatorId),
  });
  return !!account;
}

export default router;
```

---

# 10-brand-discovery.md

## Brand Discovery Interface

### Overview

This document covers the brand-side interface for discovering and booking creators.

### Creator Discovery Page

**File**: `client/src/pages/projects/CreatorDiscovery.tsx`

```typescript
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { MultiSelect } from '@/components/ui/multi-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { 
  Search, 
  Filter, 
  Users, 
  TrendingUp, 
  DollarSign,
  MapPin,
  Globe,
  CheckCircle,
  Star,
  Eye,
  Heart,
  MessageCircle,
  ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatNumber, formatEngagement } from '@/lib/utils';
import { CreatorCard } from '@/components/discovery/CreatorCard';
import { CreatorDetailModal } from '@/components/discovery/CreatorDetailModal';

interface SearchFilters {
  query?: string;
  platforms?: string[];
  contentNiches?: string[];
  experienceLevels?: string[];
  minFollowers?: number;
  maxFollowers?: number;
  minEngagementRate?: number;
  audienceGender?: string;
  audienceAgeRanges?: string[];
  audienceCountries?: string[];
  turnaroundTimes?: string[];
  languages?: string[];
  maxRate?: number;
  regions?: string[];
  remoteCapable?: boolean;
  sortBy: string;
  sortOrder: string;
}

const PLATFORMS = [
  { value: 'tiktok', label: 'TikTok' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'multi_platform', label: 'Multi-Platform' },
];

const CONTENT_NICHES = [
  'Beauty', 'Fashion', 'Lifestyle', 'Tech', 'Gaming',
  'Food', 'Travel', 'Fitness', 'Comedy', 'Education',
  'Finance', 'Parenting', 'Pets', 'Home & DIY', 'Art & Design'
];

const EXPERIENCE_LEVELS = [
  { value: 'micro', label: 'Micro (Under 10K)' },
  { value: 'emerging', label: 'Emerging (10K-100K)' },
  { value: 'established', label: 'Established (100K-1M)' },
  { value: 'top_tier', label: 'Top Tier (1M+)' },
];

const TURNAROUND_TIMES = [
  { value: '24-48h', label: '24-48 hours' },
  { value: '3-5days', label: '3-5 days' },
  { value: '1week', label: '1 week' },
  { value: '2weeks', label: '2 weeks' },
];

export function CreatorDiscovery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [creators, setCreators] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [totalResults, setTotalResults] = React.useState(0);
  const [selectedCreator, setSelectedCreator] = React.useState<any>(null);
  
  const [filters, setFilters] = React.useState<SearchFilters>({
    query: searchParams.get('q') || '',
    platforms: searchParams.getAll('platform'),
    contentNiches: searchParams.getAll('niche'),
    experienceLevels: searchParams.getAll('level'),
    sortBy: searchParams.get('sortBy') || 'relevance',
    sortOrder: searchParams.get('sortOrder') || 'desc',
  });

  const [tempFilters, setTempFilters] = React.useState(filters);
  const [isFilterOpen, setIsFilterOpen] = React.useState(false);

  React.useEffect(() => {
    searchCreators();
  }, [filters]);

  const searchCreators = async () => {
    setIsLoading(true);
    try {
      const response = await api.post('/creators/discovery/search', {
        ...filters,
        limit: 20,
        offset: 0,
      });
      
      setCreators(response.data.creators);
      setTotalResults(response.data.total);
    } catch (error) {
      console.error('Failed to search creators:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    setFilters(tempFilters);
    setIsFilterOpen(false);
    
    // Update URL params
    const params = new URLSearchParams();
    if (tempFilters.query) params.set('q', tempFilters.query);
    tempFilters.platforms?.forEach(p => params.append('platform', p));
    tempFilters.contentNiches?.forEach(n => params.append('niche', n));
    tempFilters.experienceLevels?.forEach(l => params.append('level', l));
    params.set('sortBy', tempFilters.sortBy);
    params.set('sortOrder', tempFilters.sortOrder);
    
    setSearchParams(params);
  };

  const resetFilters = () => {
    const defaultFilters: SearchFilters = {
      query: '',
      sortBy: 'relevance',
      sortOrder: 'desc',
    };
    setTempFilters(defaultFilters);
    setFilters(defaultFilters);
    setSearchParams(new URLSearchParams());
  };

  const activeFilterCount = [
    filters.platforms?.length || 0,
    filters.contentNiches?.length || 0,
    filters.experienceLevels?.length || 0,
    filters.minFollowers ? 1 : 0,
    filters.maxRate ? 1 : 0,
  ].reduce((sum, count) => sum + count, 0);

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover Creators</h1>
        <p className="text-gray-600">
          Find the perfect creators for your brand campaigns
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <Input
            placeholder="Search by name, niche, or keyword..."
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            className="pl-10"
          />
        </div>
        
        <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[400px] overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Filter Creators</SheetTitle>
              <SheetDescription>
                Refine your search to find the perfect match
              </SheetDescription>
            </SheetHeader>
            
            <div className="space-y-6 mt-6">
              {/* Platforms */}
              <div>
                <Label>Platforms</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {PLATFORMS.map(platform => (
                    <label
                      key={platform.value}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.platforms?.includes(platform.value) || false}
                        onChange={(e) => {
                          const platforms = tempFilters.platforms || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              platforms: [...platforms, platform.value],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              platforms: platforms.filter(p => p !== platform.value),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{platform.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Content Niches */}
              <div>
                <Label>Content Niches</Label>
                <MultiSelect
                  options={CONTENT_NICHES.map(niche => ({ label: niche, value: niche }))}
                  value={tempFilters.contentNiches || []}
                  onChange={(values) => setTempFilters({ ...tempFilters, contentNiches: values })}
                  placeholder="Select niches"
                />
              </div>

              {/* Experience Level */}
              <div>
                <Label>Experience Level</Label>
                <div className="space-y-2 mt-2">
                  {EXPERIENCE_LEVELS.map(level => (
                    <label
                      key={level.value}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.experienceLevels?.includes(level.value) || false}
                        onChange={(e) => {
                          const levels = tempFilters.experienceLevels || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              experienceLevels: [...levels, level.value],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              experienceLevels: levels.filter(l => l !== level.value),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{level.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Follower Range */}
              <div>
                <Label>Follower Range</Label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <Input
                      type="number"
                      placeholder="Min"
                      value={tempFilters.minFollowers || ''}
                      onChange={(e) => setTempFilters({
                        ...tempFilters,
                        minFollowers: e.target.value ? parseInt(e.target.value) : undefined,
                      })}
                    />
                  </div>
                  <div>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={tempFilters.maxFollowers || ''}
                      onChange={(e) => setTempFilters({
                        ...tempFilters,
                        maxFollowers: e.target.value ? parseInt(e.target.value) : undefined,
                      })}
                    />
                  </div>
                </div>
              </div>

              {/* Engagement Rate */}
              <div>
                <Label>Minimum Engagement Rate</Label>
                <div className="flex items-center space-x-3 mt-2">
                  <Slider
                    value={[tempFilters.minEngagementRate || 0]}
                    onValueChange={([value]) => setTempFilters({
                      ...tempFilters,
                      minEngagementRate: value,
                    })}
                    max={10}
                    step={0.5}
                    className="flex-1"
                  />
                  <span className="text-sm font-medium w-12">
                    {tempFilters.minEngagementRate || 0}%
                  </span>
                </div>
              </div>

              {/* Budget */}
              <div>
                <Label htmlFor="maxRate">Maximum Rate ($)</Label>
                <Input
                  id="maxRate"
                  type="number"
                  placeholder="Enter max budget per post"
                  value={tempFilters.maxRate || ''}
                  onChange={(e) => setTempFilters({
                    ...tempFilters,
                    maxRate: e.target.value ? parseInt(e.target.value) : undefined,
                  })}
                />
              </div>

              {/* Turnaround Time */}
              <div>
                <Label>Turnaround Time</Label>
                <div className="space-y-2 mt-2">
                  {TURNAROUND_TIMES.map(time => (
                    <label
                      key={time.value}
                      className="flex items-center space-x-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={tempFilters.turnaroundTimes?.includes(time.value) || false}
                        onChange={(e) => {
                          const times = tempFilters.turnaroundTimes || [];
                          if (e.target.checked) {
                            setTempFilters({
                              ...tempFilters,
                              turnaroundTimes: [...times, time.value],
                            });
                          } else {
                            setTempFilters({
                              ...tempFilters,
                              turnaroundTimes: times.filter(t => t !== time.value),
                            });
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-sm">{time.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Remote Capable */}
              <div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tempFilters.remoteCapable || false}
                    onChange={(e) => setTempFilters({
                      ...tempFilters,
                      remoteCapable: e.target.checked,
                    })}
                    className="rounded"
                  />
                  <span className="text-sm">Remote content creation capable</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-6">
                <Button onClick={applyFilters} className="flex-1">
                  Apply Filters
                </Button>
                <Button variant="outline" onClick={resetFilters}>
                  Reset
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <Select
          value={filters.sortBy}
          onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">Relevance</SelectItem>
            <SelectItem value="followers">Followers</SelectItem>
            <SelectItem value="engagement">Engagement</SelectItem>
            <SelectItem value="recent">Recently Active</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-gray-600">
          Found <span className="font-medium">{totalResults}</span> creators
          {filters.query && ` for "${filters.query}"`}
        </p>
      </div>

      {/* Creator Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : creators.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {creators.map((creator) => (
            <CreatorCard
              key={creator.id}
              creator={creator}
              onClick={() => setSelectedCreator(creator)}
            />
          ))}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No creators found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your filters or search terms
          </p>
          <Button variant="outline" onClick={resetFilters}>
            Clear Filters
          </Button>
        </Card>
      )}

      {/* Load More */}
      {creators.length < totalResults && (
        <div className="text-center mt-8">
          <Button variant="outline" size="lg">
            Load More
          </Button>
        </div>
      )}

      {/* Creator Detail Modal */}
      {selectedCreator && (
        <CreatorDetailModal
          creator={selectedCreator}
          isOpen={!!selectedCreator}
          onClose={() => setSelectedCreator(null)}
        />
      )}
    </div>
  );
}
```

### Creator Card Component

**File**: `client/src/components/discovery/CreatorCard.tsx`

```typescript
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  TrendingUp, 
  MapPin, 
  CheckCircle,
  Instagram,
  Youtube,
  Music2,
  Twitter
} from 'lucide-react';
import { formatNumber, formatEngagement } from '@/lib/utils';

interface CreatorCardProps {
  creator: any;
  onClick: () => void;
}

export function CreatorCard({ creator, onClick }: CreatorCardProps) {
  const platformIcons: Record<string, any> = {
    instagram: Instagram,
    youtube: Youtube,
    tiktok: Music2,
    twitter: Twitter,
  };

  const getPrimaryPlatform = () => {
    if (creator.primaryPlatform === 'multi_platform') {
      // Find the platform with most followers
      const topPlatform = creator.socialAccounts.reduce((prev: any, current: any) => 
        (prev.followers > current.followers) ? prev : current
      );
      return topPlatform;
    }
    return creator.socialAccounts.find((acc: any) => acc.platform === creator.primaryPlatform);
  };

  const primaryPlatform = getPrimaryPlatform();

  return (
    <Card 
      className="cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={creator.photoUrl} />
              <AvatarFallback>{creator.displayName[0]}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-medium flex items-center">
                {creator.displayName}
                {primaryPlatform?.isVerified && (
                  <CheckCircle className="h-4 w-4 text-blue-500 ml-1" />
                )}
              </h3>
              <p className="text-sm text-gray-500 flex items-center">
                <MapPin className="h-3 w-3 mr-1" />
                {creator.location}
              </p>
            </div>
          </div>
        </div>

        {/* Bio */}
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">
          {creator.shortBio || creator.bio}
        </p>

        {/* Niches */}
        <div className="flex flex-wrap gap-1 mb-3">
          {creator.contentNiche.slice(0, 3).map((niche: string) => (
            <Badge key={niche} variant="secondary" className="text-xs">
              {niche}
            </Badge>
          ))}
          {creator.contentNiche.length > 3 && (
            <Badge variant="secondary" className="text-xs">
              +{creator.contentNiche.length - 3}
            </Badge>
          )}
        </div>

        {/* Metrics */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 flex items-center">
              <Users className="h-4 w-4 mr-1" />
              Followers
            </span>
            <span className="font-medium">
              {formatNumber(creator.totalFollowers)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 flex items-center">
              <TrendingUp className="h-4 w-4 mr-1" />
              Engagement
            </span>
            <span className="font-medium">
              {formatEngagement(creator.avgEngagementRate)}%
            </span>
          </div>
        </div>

        {/* Platform Icons */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t">
          <div className="flex -space-x-2">
            {creator.socialAccounts.map((account: any, index: number) => {
              const Icon = platformIcons[account.platform];
              return Icon ? (
                <div
                  key={account.platform}
                  className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center border-2 border-white"
                  style={{ zIndex: creator.socialAccounts.length - index }}
                >
                  <Icon className="h-4 w-4" />
                </div>
              ) : null;
            })}
          </div>
          
          {creator.topContent && creator.topContent.length > 0 && (
            <Badge variant="outline" className="text-xs">
              {creator.topContent.length} showcases
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
```

### Creator Detail Modal

**File**: `client/src/components/discovery/CreatorDetailModal.tsx`

```typescript
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Users, 
  TrendingUp, 
  MapPin, 
  Globe,
  Calendar,
  DollarSign,
  Package,
  MessageCircle,
  ExternalLink,
  CheckCircle,
  Clock,
  Languages
} from 'lucide-react';
import { formatNumber, formatEngagement, formatPrice } from '@/lib/utils';
import { CreatorPortfolioGrid } from '../creator/PortfolioGrid';

interface CreatorDetailModalProps {
  creator: any;
  isOpen: boolean;
  onClose: () => void;
}

export function CreatorDetailModal({ creator, isOpen, onClose }: CreatorDetailModalProps) {
  const [activeTab, setActiveTab] = React.useState('overview');

  const handleContactCreator = () => {
    // Navigate to booking flow
    window.location.href = `/projects/book-creator/${creator.id}`;
  };

  const handleViewProfile = () => {
    window.open(`/creator/${creator.id}`, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={creator.photoUrl} />
                <AvatarFallback>{creator.displayName[0]}</AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle className="text-2xl flex items-center">
                  {creator.displayName}
                  {creator.verifiedStatus?.instagram && (
                    <CheckCircle className="h-5 w-5 text-blue-500 ml-2" />
                  )}
                </DialogTitle>
                <p className="text-gray-600 mt-1">{creator.shortBio}</p>
                <div className="flex items-center space-x-4 mt-2 text-sm">
                  <span className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    {creator.location}
                  </span>
                  <span className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    {formatNumber(creator.totalFollowers)}
                  </span>
                  <span className="flex items-center">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    {formatEngagement(creator.avgEngagementRate)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Action Buttons */}
        <div className="flex gap-3 my-6">
          <Button onClick={handleContactCreator} className="flex-1">
            <MessageCircle className="h-4 w-4 mr-2" />
            Book Creator
          </Button>
          <Button variant="outline" onClick={handleViewProfile}>
            <ExternalLink className="h-4 w-4 mr-2" />
            View Full Profile
          </Button>
        </div>

        {/* Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="audience">Audience</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="packages">Packages</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* About */}
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{creator.bio}</p>
              </CardContent>
            </Card>

            {/* Key Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Content Specialties</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {creator.contentNiche.map((niche: string) => (
                      <Badge key={niche} variant="secondary">
                        {niche}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Work Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Response Time</span>
                    <span className="font-medium">
                      <Clock className="h-3 w-3 inline mr-1" />
                      {creator.responseTime.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Turnaround</span>
                    <span className="font-medium">{creator.turnaroundTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Languages</span>
                    <span className="font-medium">
                      <Languages className="h-3 w-3 inline mr-1" />
                      {creator.languages.join(', ')}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Platform Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Platform Presence</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {creator.socialAccounts.map((account: any) => (
                    <div key={account.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="capitalize font-medium">{account.platform}</div>
                        <span className="text-sm text-gray-500">@{account.username}</span>
                        {account.isVerified && (
                          <CheckCircle className="h-4 w-4 text-blue-500" />
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatNumber(account.followers)}</p>
                        <p className="text-sm text-gray-500">
                          {formatEngagement(account.engagementRate)}% engagement
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audience Tab */}
          <TabsContent value="audience" className="space-y-6 mt-6">
            {creator.audienceDemographics ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Age Distribution */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Age Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Object.entries(creator.audienceDemographics.ageRanges || {}).map(([age, percentage]) => (
                          <div key={age} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{age}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-24 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium w-10 text-right">
                                {percentage}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Gender Split */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Gender Split</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Object.entries(creator.audienceDemographics.genderSplit || {}).map(([gender, percentage]) => (
                          <div key={gender} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600 capitalize">{gender}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-24 bg-gray-200 rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium w-10 text-right">
                                {percentage}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Top Locations */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Top Locations</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {creator.audienceDemographics.topCountries?.map((country: string, index: number) => (
                          <div key={country} className="flex items-center justify-between">
                            <span className="text-sm">{country}</span>
                            <Badge variant="secondary">{index + 1}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Interests */}
                {creator.audienceDemographics.interests && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Audience Interests</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {creator.audienceDemographics.interests.map((interest: string) => (
                          <Badge key={interest} variant="outline">
                            {interest}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            ) : (
              <Card>
                <CardContent className="text-center py-8 text-gray-500">
                  Audience insights not available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Portfolio Tab */}
          <TabsContent value="portfolio" className="mt-6">
            {creator.topContent && creator.topContent.length > 0 ? (
              <CreatorPortfolioGrid 
                items={creator.topContent} 
                isOwner={false}
              />
            ) : (
              <Card>
                <CardContent className="text-center py-8 text-gray-500">
                  No portfolio items available
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Packages Tab */}
          <TabsContent value="packages" className="mt-6">
            {creator.packages && creator.packages.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {creator.packages.map((pkg: any) => (
                  <Card key={pkg.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">{pkg.packageName}</CardTitle>
                      {pkg.description && (
                        <CardDescription>{pkg.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-2xl font-bold">
                        {formatPrice(pkg.basePrice)}
                      </div>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-2 text-gray-400" />
                          {pkg.turnaroundDays} day turnaround
                        </div>
                        <div className="flex items-center">
                          <Package className="h-4 w-4 mr-2 text-gray-400" />
                          {pkg.deliverables.length} deliverables
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full" 
                        variant="outline"
                        onClick={handleContactCreator}
                      >
                        Select Package
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-8 text-gray-500">
                  No packages available - contact for custom quote
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
```

---

## Implementation Summary

This comprehensive documentation provides everything needed to implement creator functionality in the distinkt platform:

### Database Schema (01-database-schema.md)
- Complete PostgreSQL schema with Drizzle ORM
- 10+ new tables for creator functionality
- Modifications to existing tables
- Migration scripts

### API Routes (02-api-routes.md)
- Profile management endpoints
- Social account integration
- Package management
- Portfolio management
- Discovery endpoints
- Analytics endpoints

### Onboarding Flow (03-creator-onboarding.md)
- Step-by-step onboarding components
- Profile setup
- Platform connection
- Portfolio selection
- Package creation
- Agreement acceptance

### Profile Management (04-creator-profile.md)
- Public profile view
- Profile editing interface
- Multi-tab organization

### Portfolio System (05-content-portfolio.md)
- Portfolio grid component
- Add/edit portfolio items
- Performance metrics tracking

### AI Matching (06-ai-matching.md)
- Matching algorithm service
- Content analysis
- Platform-specific requirements

### Package Builder (07-package-builder.md)
- Package list component
- Package creation/editing modal
- Pricing and deliverables management

### Analytics Integration (08-analytics-integration.md)
- Analytics dashboard
- Platform sync service
- Historical tracking

### Creator Dashboard (09-creator-dashboard.md)
- Main dashboard page
- Key metrics
- Activity tracking
- Quick actions

### Brand Discovery (10-brand-discovery.md)
- Search and filter interface
- Creator cards
- Detail modals
- Booking flow integration

## Key Features Implemented

1. **Multi-platform support** - TikTok, Instagram, YouTube, etc.
2. **Automated metrics sync** - Real-time follower and engagement tracking
3. **AI-powered matching** - Smart creator-brand pairing
4. **Flexible packages** - Customizable service offerings
5. **Portfolio showcase** - Performance-tracked content display
6. **Analytics dashboard** - Growth and performance insights
7. **Progressive profiles** - Guided completion for better discovery
8. **Global marketplace** - Cross-border creator opportunities

## Next Steps

1. Set up platform API integrations (TikTok, Instagram, YouTube)
2. Configure OpenAI for content analysis and matching
3. Implement payment processing for creator bookings
4. Set up analytics cron jobs
5. Create admin tools for creator management
6. Build notification system for opportunities
7. Implement messaging between brands and creators
8. Add reporting and export features
    