import { eq, desc, or, like, sql, and, isNotNull, isNull, ne, gte, inArray, asc, lt } from 'drizzle-orm';
import { db, dbWrapper } from './db';
import {
  users,
  passwordResetTokens,
  directorProfiles,
  portfolioItems,
  clientProfiles,
  projects,
  projectDocuments,
  shortlists,
  messages,
  tags,
  directorTags,
  photographerTags,
  editorTags,
  creatorTags,
  projectTags,
  projectMetrics,
  treatments,
  directorQuestionnaires,
  directorCreativeStyles,
  directorProjectPreferences,
  directorWorkingStyles,
  directorCareerFocus,
  directorOpenEndedResponses,
  systemSettings,
  photographerProfiles,
  editorProfiles,
  projectRoleRequirements,
  creatorProfiles,
  creatorSocialAccounts,
  creatorContentPackages,
  creatorPortfolioItems,
  creatorPortfolioItemTags,
  creatorAnalyticsHistory,
  creatorProjectMatches,
  companies,
  companyMembers,
  teamMembers,
  talentContactInquiries,
  photographerPortfolioItems,
  editorPortfolioItems,
  availabilityChecks,
  notificationPreferences,
  notificationTemplates,
  notificationQueue,
  notificationHistory,
  oneSignalPlayers,
  directorProjectMatches,
  photographerProjectMatches,
  editorProjectMatches,
  editorUnavailableDates,
  photographerUnavailableDates,
  directorBasicInfo,
  directorUnavailableDates,
  creatorUnavailableDates,
  // Photographer questionnaire tables
  photographerQuestionnaires,
  photographerBasicInfo,
  photographerCreativeStyles,
  photographerProjectPreferences,
  photographerWorkingStyles,
  photographerCareerFocus,
  photographerOpenEndedResponses,
  // Editor questionnaire tables
  editorQuestionnaires,
  editorBasicInfo,
  editorCreativeStyles,
  editorProjectPreferences,
  editorWorkingStyles,
  editorCareerFocus,
  editorOpenEndedResponses,
  // Creator questionnaire tables
  creatorQuestionnaires,
  creatorBasicInfo,
  // AI analytics tables
  aiExtractionAnalytics,
  // New workflow tables (replacing temporary interfaces)
  workflowPhases,
  processNotifications,
  talentInterests,
  clientSelections,
  processMetrics,
  tagAssignments,
  abTests,
  adminActionLogs,
  notificationEvents,
  photographerQuestionnaireResponses,
  userEngagementEvents,
  // AI Field Enhancement tables
  briefFieldHistory,
  // Persona verification tables
  personaInquiries,
  // TikTok OAuth tables
  tikTokOAuthStates,
  // Generic OAuth state table
  oauthStates
} from '../shared/schema';

import type {
  User,
  PasswordResetToken,
  DirectorProfile,
  PortfolioItem,
  InsertPortfolioItem,
  ClientProfile,
  Project,
  Message,
  Tag,
  DirectorTag,
  PhotographerTag,
  EditorTag,
  CreatorTag,
  ProjectTag,
  InsertProjectTag,
  ProjectMetrics,
  InsertProjectMetrics,
  Treatment,
  DirectorQuestionnaire,
  PhotographerProfile,
  EditorProfile,
  ProjectRoleRequirement,
  CreatorProfile,
  CreatorSocialAccount,
  CreatorContentPackage,
  CreatorPortfolioItem,
  CreatorPortfolioItemTag,
  CreatorAnalyticsHistory,
  CreatorProjectMatch,
  Company,
  CompanyMember,
  InsertCompany,
  PhotographerPortfolioItem,
  InsertPhotographerPortfolioItem,
  EditorPortfolioItem,
  InsertEditorPortfolioItem,
  AvailabilityCheck,
  InsertAvailabilityCheck,
  InsertCompanyMember,
  TeamMember,
  InsertTeamMember,
  ProjectDocument,
  InsertProjectDocument,
  NotificationTemplate,
  InsertNotificationTemplate,
  NotificationQueue,
  InsertNotificationQueue,
  NotificationHistory,
  InsertNotificationHistory,
  OneSignalPlayer,
  InsertOneSignalPlayer,
  InsertEditorUnavailableDate,
  EditorUnavailableDate,
  InsertPhotographerUnavailableDate,
  PhotographerUnavailableDate,
  DirectorBasicInfo,
  InsertDirectorBasicInfo,
  // Photographer questionnaire types
  PhotographerQuestionnaire,
  InsertPhotographerQuestionnaire,
  PhotographerBasicInfo,
  InsertPhotographerBasicInfo,
  PhotographerCreativeStyle,
  InsertPhotographerCreativeStyle,
  // Editor questionnaire types
  EditorQuestionnaire,
  InsertEditorQuestionnaire,
  EditorBasicInfo,
  InsertEditorBasicInfo,
  EditorCreativeStyle,
  InsertEditorCreativeStyle,
  // Creator questionnaire types
  CreatorQuestionnaire,
  InsertCreatorQuestionnaire,
  CreatorBasicInfo,
  InsertCreatorBasicInfo,
  // New workflow types (replacing temporary interfaces)
  WorkflowPhase,
  InsertWorkflowPhase,
  ProcessNotification,
  InsertProcessNotification,
  TalentInterest,
  InsertTalentInterest,
  ClientSelection,
  InsertClientSelection,
  ProcessMetric,
  InsertProcessMetric,
  TagAssignment,
  InsertTagAssignment,
  AbTest,
  InsertAbTest,
  AdminActionLog,
  InsertAdminActionLog,
  NotificationEvent,
  InsertNotificationEvent,
  PhotographerQuestionnaireResponse,
  InsertPhotographerQuestionnaireResponse,
  UserEngagementEvent,
  InsertUserEngagementEvent,
  TalentContactInquiry,
  InsertTalentContactInquiry,
  // AI Field Enhancement types
  SourceSpan,
  FieldAIMeta,
  BriefFieldHistory,
  InsertBriefFieldHistory,
  // Persona verification types
  PersonaInquiry,
  InsertPersonaInquiry,
  // TikTok OAuth types
  TikTokOAuthState,
  InsertTikTokOAuthState
} from '../shared/schema';

// Temporary interfaces replaced with permanent schema-generated types

// TalentContactInquiry types now imported from schema

// Additional type definitions for better type safety
export interface DirectorStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  averageRating: number;
  totalEarnings: number;
}

export interface DirectorAnalytics {
  totalDirectors: number;
  availableDirectors: number;
  experienceLevels: Record<string, number>;
  topLocations: Array<{ location: string; count: number }>;
  recentSignups: number;
}

export interface CreatorMatchAnalytics {
  totalMatches: number;
  averageScore: number;
  topMatchingCategories: string[];
  successRate: number;
}

export interface ProjectShortlistData {
  projectId: number;
  directorId: number;
  addedAt: Date;
  status: string;
}

// Remove the custom AvailabilityCheckData interface - we now use schema-generated types
// Use AvailabilityCheck for select operations and InsertAvailabilityCheck for insert operations

// ProjectDocument interface is now imported from schema.ts

export type Shortlist = typeof shortlists.$inferSelect;
export type SystemSettings = typeof systemSettings.$inferSelect;

export class DBStorage {
  // Expose db and tables for complex queries in routes
  db = db;            // Keep drizzle instance for backward compatibility
  dbWrapper = dbWrapper; // Expose the DatabaseWrapper with withClient, dbGuard, etc.
  users = users;
  photographerProfiles = photographerProfiles;
  editorProfiles = editorProfiles;
  directorProfiles = directorProfiles;
  clientProfiles = clientProfiles;

  // Wrapper for database operations with automatic retry on connection failures
  private async executeWithRetry<T>(operation: () => Promise<T>): Promise<T> {
    return dbWrapper.executeWithRetry(operation);
  }

  // Users - Core methods needed by routes
  async createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    return this.executeWithRetry(async () => {
      // Generate URL slug if not provided
      let finalUser = { ...user };
      if (!finalUser.urlSlug && finalUser.name) {
        // Import the slug utilities here to avoid circular dependencies
        const { generateUniqueSlug } = await import('./utils/slug');
        
        // Get existing slugs to ensure uniqueness
        const existingUsers = await db.select({ urlSlug: users.urlSlug }).from(users);
        const existingSlugs = existingUsers
          .map(u => u.urlSlug)
          .filter(Boolean) as string[];
        
        finalUser.urlSlug = generateUniqueSlug(finalUser.name, existingSlugs);
      }
      
      const [newUser] = await db.insert(users).values(finalUser).returning();
      return newUser;
    });
  }

  async getUserById(id: number): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    });
  }

  // Alias for auth compatibility
  async getUser(id: number): Promise<User | undefined> {
    return this.getUserById(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.email, email));
      return user;
    });
  }

  async getUserByUrlSlug(urlSlug: string): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.urlSlug, urlSlug));
      return user;
    });
  }

  async getUserByPersonaInquiryId(inquiryId: string): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.personaInquiryId, inquiryId));
      return user;
    });
  }

  async getUserByPersonaReferenceId(referenceId: string): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [user] = await db.select().from(users).where(eq(users.personaReferenceId, referenceId));
      return user;
    });
  }

  // Persona Inquiry methods
  async createPersonaInquiry(inquiry: InsertPersonaInquiry): Promise<PersonaInquiry> {
    return this.executeWithRetry(async () => {
      const [newInquiry] = await db.insert(personaInquiries).values(inquiry).returning();
      return newInquiry;
    });
  }

  async updatePersonaInquiry(inquiryId: string, updates: Partial<PersonaInquiry>): Promise<PersonaInquiry | undefined> {
    return this.executeWithRetry(async () => {
      const [updated] = await db.update(personaInquiries)
        .set(updates)
        .where(eq(personaInquiries.inquiryId, inquiryId))
        .returning();
      return updated;
    });
  }

  async getPersonaInquiriesByUserId(userId: number): Promise<PersonaInquiry[]> {
    return this.executeWithRetry(async () => {
      return await db.select()
        .from(personaInquiries)
        .where(eq(personaInquiries.userId, userId))
        .orderBy(desc(personaInquiries.createdAt));
    });
  }

  async getPersonaInquiryByInquiryId(inquiryId: string): Promise<PersonaInquiry | undefined> {
    return this.executeWithRetry(async () => {
      const [inquiry] = await db.select()
        .from(personaInquiries)
        .where(eq(personaInquiries.inquiryId, inquiryId));
      return inquiry;
    });
  }

  async getLatestPersonaInquiry(userId: number): Promise<PersonaInquiry | undefined> {
    return this.executeWithRetry(async () => {
      const [inquiry] = await db.select()
        .from(personaInquiries)
        .where(eq(personaInquiries.userId, userId))
        .orderBy(desc(personaInquiries.createdAt))
        .limit(1);
      return inquiry;
    });
  }

  async updateUser(id: number, user: Partial<User>): Promise<User | undefined> {
    return this.executeWithRetry(async () => {
      const [updatedUser] = await db.update(users).set(user).where(eq(users.id, id)).returning();
      return updatedUser;
    });
  }

  async getUserWithProfile(id: number): Promise<any | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      if (!user) return undefined;

      let profile = null;

      // Get role-specific profile based on user role
      switch (user.role) {
        case 'client':
          const [clientProfile] = await db.select().from(clientProfiles).where(eq(clientProfiles.userId, id));
          profile = { clientProfile };
          break;
        case 'director':
          const [directorProfile] = await db.select().from(directorProfiles).where(eq(directorProfiles.userId, id));
          profile = { directorProfile };
          break;
        case 'photographer':
          const [photographerProfile] = await db.select().from(photographerProfiles).where(eq(photographerProfiles.userId, id));
          profile = { photographerProfile };
          break;
        case 'editor':
          const [editorProfile] = await db.select().from(editorProfiles).where(eq(editorProfiles.userId, id));
          profile = { editorProfile };
          break;
        case 'creator':
          const [creatorProfile] = await db.select().from(creatorProfiles).where(eq(creatorProfiles.userId, id));
          profile = { creatorProfile };
          break;
      }

      return {
        ...user,
        ...profile
      };
    } catch (error) {
      console.error('Error getting user with profile:', error);
      return undefined;
    }
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUserPassword(id: number, password: string): Promise<boolean> {
    await db.update(users).set({ password }).where(eq(users.id, id));
    return true;
  }

  // Missing storage methods for routes.ts compatibility

  async getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined> {
    return this.executeWithRetry(async () => {
      const [profile] = await db.select().from(clientProfiles)
        .where(eq(clientProfiles.userId, userId));
      return profile;
    });
  }

  async getAllClientProfilesByUserId(userId: number): Promise<ClientProfile[]> {
    return await db.select().from(clientProfiles)
      .where(eq(clientProfiles.userId, userId))
      .orderBy(desc(clientProfiles.id));
  }

  async getClientProfile(id: number): Promise<ClientProfile | undefined> {
    try {
      const result = await db.select().from(clientProfiles).where(eq(clientProfiles.id, id)).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting client profile by ID:', error);
      return undefined;
    }
  }

  async updateClientProfile(id: number, profile: Partial<ClientProfile>): Promise<ClientProfile | undefined> {
    try {
      const [updatedProfile] = await db.update(clientProfiles)
        .set(profile)
        .where(eq(clientProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error('Error updating client profile:', error);
      return undefined;
    }
  }

  async getClientProjects(clientId: number): Promise<Project[]> {
    const rawProjects = await db.select({
      id: projects.id,
      clientId: projects.clientId,
      title: projects.title,
      description: projects.description,
      brief: projects.brief,
      background: projects.background,
      businessChallenge: projects.businessChallenge,
      campaignObjectives: projects.campaignObjectives,
      targetAudience: projects.targetAudience,
      keyInsights: projects.keyInsights,
      campaignProposition: projects.campaignProposition,
      toneAndManner: projects.toneAndManner,
      creativeDirection: projects.creativeDirection,
      creativeLinks: projects.creativeLinks,
      deliverables: projects.deliverables,
      timing: projects.timing,
      budgetMin: projects.budgetMin,
      budgetMax: projects.budgetMax,
      projectType: projects.projectType,
      location: projects.location,
      buildRequired: projects.buildRequired,
      prelightDays: projects.prelightDays,
      fullProductionBid: projects.fullProductionBid,
      measurementCriteria: projects.measurementCriteria,
      additionalConsiderations: projects.additionalConsiderations,
      notes: projects.notes,
      awardDate: projects.awardDate,
      deadline: projects.deadline,
      createdAt: projects.createdAt,
      status: projects.status,
      adminFeedback: projects.adminFeedback,
      extractedBudgetMin: projects.extractedBudgetMin,
      extractedBudgetMax: projects.extractedBudgetMax,
      extractedDeadline: projects.extractedDeadline,
      extractedProjectType: projects.extractedProjectType,
      creativeDecks: projects.creativeDecks,
      productionDocs: projects.productionDocs,
      thumbnailImageUrl: projects.thumbnailImageUrl,
      posterImageUrl: projects.posterImageUrl,
      brandLogoUrl: projects.brandLogoUrl,
      intel: projects.intel,
      shootCountry: projects.shootCountry,
      shootCity: projects.shootCity,
      shootLat: projects.shootLat,
      shootLng: projects.shootLng,
      allowRemote: projects.allowRemote,
      localTalentPreferred: projects.localTalentPreferred,
      shareWithCompany: projects.shareWithCompany,
      sharedWithEmails: projects.sharedWithEmails,
      rolesNeeded: projects.rolesNeeded,
      roleSelectionCompleted: projects.roleSelectionCompleted
    }).from(projects)
      .where(eq(projects.clientId, clientId))
      .orderBy(desc(projects.createdAt));
    
    console.log('🔍 Raw DB projects sample:', rawProjects.slice(0, 2).map(p => ({
      id: p.id,
      thumbnailImageUrl: p.thumbnailImageUrl,
      posterImageUrl: p.posterImageUrl,
      hasThumb: !!p.thumbnailImageUrl
    })));
    
    return rawProjects;
  }

  async markPasswordResetTokenAsUsed(token: string): Promise<boolean> {
    try {
      const result = await db
        .update(passwordResetTokens)
        .set({ used: true })
        .where(eq(passwordResetTokens.token, token))
        .returning();
      
      if (result.length === 0) {
        console.log('❌ Token not found when marking as used:', token);
        return false;
      }
      
      console.log('✅ Password reset token marked as used:', token);
      return true;
    } catch (error) {
      console.error('❌ Failed to mark token as used:', error);
      return false;
    }
  }

  // Password reset tokens
  async createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken> {
    return this.executeWithRetry(async () => {
      const [newToken] = await db.insert(passwordResetTokens).values(token).returning();
      return newToken;
    });
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    return this.executeWithRetry(async () => {
      const [resetToken] = await db.select().from(passwordResetTokens)
        .where(eq(passwordResetTokens.token, token));
      return resetToken;
    });
  }



  // Director profiles
  async createDirectorProfile(profile: Omit<DirectorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<DirectorProfile> {
    return this.executeWithRetry(async () => {
      const [newProfile] = await db.insert(directorProfiles).values(profile).returning();
      return newProfile;
    });
  }

  async getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined> {
    return this.executeWithRetry(async () => {
      const [profile] = await db.select().from(directorProfiles)
        .where(eq(directorProfiles.userId, userId));
      
      // Clean malformed array values before returning
      if (profile && profile.immigrationStatus && Array.isArray(profile.immigrationStatus)) {
        profile.immigrationStatus = profile.immigrationStatus.filter(item => {
          if (typeof item === 'string' && 
              item.trim().length > 0 && 
              !item.startsWith('{') && 
              !item.startsWith('[') && 
              !item.includes('\\') &&
              !item.includes('"') && // Filter out values with quotes
              item !== '[]') {
            return true;
          } else {
            console.warn(`🧹 [READ] Filtering out malformed immigrationStatus value:`, item);
            return false;
          }
        });
      }
      
      return profile;
    });
  }

  // Editor profiles
  async createEditorProfile(profile: Omit<EditorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<EditorProfile> {
    return this.executeWithRetry(async () => {
      const [newProfile] = await db.insert(editorProfiles).values(profile).returning();
      return newProfile;
    });
  }

  async getDirectorProfiles(): Promise<any[]> {
    // Get all users with director role and their profile data (INNER JOIN to exclude deleted profiles)
    const directorsWithUsers = await db
      .select()
      .from(users)
      .innerJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(eq(users.role, 'director'))
      .orderBy(desc(users.createdAt));
    
    // Get portfolio counts for all directors
    const portfolioCounts = await db
      .select({
        directorId: portfolioItems.directorId,
        count: sql<number>`cast(count(*) as integer)`
      })
      .from(portfolioItems)
      .groupBy(portfolioItems.directorId);
    
    // Create a map of director ID to portfolio count
    const portfolioCountMap = new Map(
      portfolioCounts.map(item => [item.directorId, item.count])
    );
    
    // Transform to expected format
    return directorsWithUsers.map(row => ({
      id: row.director_profiles.id,
      userId: row.users.id,
      userName: row.users.name,
      userEmail: row.users.email,
      photoUrl: row.director_profiles.photoUrl || row.users.profileImageUrl,
      bio: row.director_profiles.bio || '',
      location: row.director_profiles.location || '',
      website: row.director_profiles.website || '',
      availableForWork: row.director_profiles.availableForWork || false,
      experienceLevel: row.director_profiles.experienceLevel || '',
      portfolioUrls: row.director_profiles.portfolioUrls || [],
      createdAt: row.users.createdAt,
      updatedAt: row.users.createdAt,
      portfolioCount: portfolioCountMap.get(row.director_profiles.id) || 0,
      tags: [],
      spotifyConnected: false
    }));
  }

  async getAllDirectorProfiles(): Promise<any[]> {
    return this.getDirectorProfiles();
  }

  async getDirectorStats(): Promise<DirectorStats> {
    return { 
      totalProjects: 0, 
      activeProjects: 0, 
      completedProjects: 0, 
      averageRating: 0, 
      totalEarnings: 0 
    };
  }

  // Director Portfolio methods
  async getDirectorPortfolio(directorId: number): Promise<PortfolioItem[]> {
    return await db.select()
      .from(portfolioItems)
      .where(eq(portfolioItems.directorId, directorId))
      .orderBy(portfolioItems.sortOrder);
  }

  async addDirectorPortfolioItem(directorId: number, item: InsertPortfolioItem): Promise<PortfolioItem> {
    try {
      // Make sure we don't try to manually set timestamps, let the database handle that
      const { createdAt, updatedAt, ...cleanedItem } = (item as any);

      const [newItem] = await db.insert(portfolioItems)
        .values({
          ...cleanedItem,
          directorId,
          // Category is required, set a default if not provided
          category: cleanedItem.category || 'commercials'
        })
        .returning();

      return newItem;
    } catch (error) {
      console.error("Error adding portfolio item:", error);
      throw error;
    }
  }

  async updateDirectorPortfolioItem(itemId: number, updates: Partial<InsertPortfolioItem>): Promise<PortfolioItem> {
    try {
      // Remove timestamps from updates to let database handle them
      const { createdAt, updatedAt, ...cleanedUpdates } = (updates as any);

      // Check if there are valid updates to make
      if (Object.keys(cleanedUpdates).length === 0) {
        throw new Error("No values to set");
      }

      const [updatedItem] = await db.update(portfolioItems)
        .set(cleanedUpdates)
        .where(eq(portfolioItems.id, itemId))
        .returning();

      if (!updatedItem) {
        throw new Error(`Portfolio item with ID ${itemId} not found`);
      }

      return updatedItem;
    } catch (error) {
      console.error("Error updating portfolio item:", error);
      throw error;
    }
  }

  async removeDirectorPortfolioItem(itemId: number): Promise<void> {
    await db.delete(portfolioItems)
      .where(eq(portfolioItems.id, itemId));
  }

  async reorderPortfolioItems(items: { id: number; displayOrder: number }[]): Promise<void> {
    try {
      // Update display order for each item
      for (const item of items) {
        await db
          .update(portfolioItems)
          .set({ displayOrder: item.displayOrder } as any)
          .where(eq(portfolioItems.id, item.id));
      }
    } catch (error) {
      console.error('Error reordering portfolio items:', error);
      throw error;
    }
  }

  async togglePortfolioItemVisibility(itemId: number): Promise<boolean | null> {
    try {
      // Get current visibility state
      const [item] = await db
        .select({ isPublic: portfolioItems.isPublic })
        .from(portfolioItems)
        .where(eq(portfolioItems.id, itemId));
      
      if (item) {
        // Toggle visibility
        const newVisibility = !item.isPublic;
        await db
          .update(portfolioItems)
          .set({ isPublic: newVisibility } as any)
          .where(eq(portfolioItems.id, itemId));
        return newVisibility;
      }
      return null;
    } catch (error) {
      console.error('Error toggling portfolio item visibility:', error);
      throw error;
    }
  }

  async togglePortfolioItemFeatured(itemId: number): Promise<boolean | null> {
    try {
      // Get current featured state
      const [item] = await db
        .select({ featured: portfolioItems.featured })
        .from(portfolioItems)
        .where(eq(portfolioItems.id, itemId));
      
      if (item) {
        // Toggle featured status
        const newFeatured = !item.featured;
        await db
          .update(portfolioItems)
          .set({ featured: newFeatured } as any)
          .where(eq(portfolioItems.id, itemId));
        return newFeatured;
      }
      return null;
    } catch (error) {
      console.error('Error toggling portfolio item featured status:', error);
      throw error;
    }
  }

  // Director Questionnaire methods
  async getCompleteQuestionnaireData(userId: number): Promise<any> {
    try {
      // First get the director profile ID for this user
      const directorProfile = await db.select()
        .from(directorProfiles)
        .where(eq(directorProfiles.userId, userId))
        .limit(1);
      
      if (!directorProfile[0]) {
        throw new Error('Director profile not found for user');
      }
      
      const directorId = directorProfile[0].id;
      
      // Get all questionnaire section data in parallel
      const [
        questionnaire,
        basicInfo,
        creativeStyle,
        projectPreferences,
        workingStyle,
        careerFocus,
        openEndedResponses,
        professionalLinks
      ] = await Promise.all([
        db.select({
          id: directorQuestionnaires.id,
          directorId: directorQuestionnaires.directorId,
          basicInfoId: directorQuestionnaires.basicInfoId,
          creativeStyleId: directorQuestionnaires.creativeStyleId,
          projectPreferenceId: directorQuestionnaires.projectPreferenceId,
          workingStyleId: directorQuestionnaires.workingStyleId,
          careerFocusId: directorQuestionnaires.careerFocusId,
          openEndedResponseId: directorQuestionnaires.openEndedResponseId,
          professionalLinksData: directorQuestionnaires.professionalLinksData,
          projectPreferencesData: directorQuestionnaires.projectPreferencesData,
          workingStyleData: directorQuestionnaires.workingStyleData,
          careerFocusData: directorQuestionnaires.careerFocusData,
          availabilityData: directorQuestionnaires.availabilityData,
          openEndedData: directorQuestionnaires.openEndedData, // Explicitly select this field
          completedAt: directorQuestionnaires.completedAt,
          updatedAt: directorQuestionnaires.updatedAt,
          completionPercentage: directorQuestionnaires.completionPercentage,
          embeddings: directorQuestionnaires.embeddings
        }).from(directorQuestionnaires).where(eq(directorQuestionnaires.directorId, directorId)).limit(1),
        db.select().from(directorBasicInfo).where(eq(directorBasicInfo.directorId, directorId)).limit(1),
        this.getDirectorCreativeStyle(directorId).then(result => result || null),
        this.getDirectorProjectPreference(directorId).then(result => result || null),
        this.getDirectorWorkingStyle(directorId).then(result => result || null),
        this.getDirectorCareerFocus(directorId).then(result => result || null),
        this.getDirectorOpenEndedResponses(directorId).then(result => result || null),
        this.getDirectorProfessionalLinks(directorId).then(result => result || null)
      ]);
      
      console.log('🔍 Backend - Director ID:', directorId);
      console.log('🔍 Backend - Raw basic info query result:', basicInfo);
      
      // Get user profile data to auto-populate duplicate fields
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      
      // Structure the response to match frontend expectations
      const result = questionnaire[0] || { directorId: directorId };
      
      // Map database fields to frontend camelCase format with auto-population from user profile
      let mappedBasicInfo = null;
      if (basicInfo[0] || user) {
        mappedBasicInfo = {
          // Auto-populate from user profile if questionnaire field is empty
          fullName: basicInfo[0]?.fullName || user?.name || "",
          email: basicInfo[0]?.email || user?.email || "",
          phone: basicInfo[0]?.phone || directorProfile[0]?.phoneNumber || "",
          city: basicInfo[0]?.city || directorProfile[0]?.homeBaseCity || "",
          country: basicInfo[0]?.country || directorProfile[0]?.homeBaseCountry || "",
          // Auto-populate yearsExperience from profile experienceLevel to avoid duplication
          yearsExperience: basicInfo[0]?.yearsExperience || directorProfile[0]?.experienceLevel || "",
          eligibleUS: basicInfo[0]?.eligibleUS ?? undefined,
          eligibilityDetails: basicInfo[0]?.eligibilityDetails || "",
          currentlyRepresented: basicInfo[0]?.currentlyRepresented ?? undefined,
          representationDetails: basicInfo[0]?.representationDetails || "",
          unionAffiliations: basicInfo[0]?.unionAffiliations || "",
        };
        console.log('🔍 Backend - Mapped basic info (auto-populated from profile):', mappedBasicInfo);
      }
      
      // Extract professional links data from questionnaire record with auto-population
      let professionalLinksData = (result as any).professionalLinksData || {};
      // Auto-populate website from profile ONLY if truly absent (null/undefined), not if deliberately cleared ("")
      if ((professionalLinksData.website === null || professionalLinksData.website === undefined) && directorProfile[0]?.website) {
        professionalLinksData.website = directorProfile[0].website;
        console.log('🔄 Auto-populated website from profile:', directorProfile[0].website);
      }
      
      // Format career development data for CareerDevelopmentForm
      let careerDevelopmentData = null;
      if ((result as any).careerFocusData) {
        // If the data includes career development fields, use them
        careerDevelopmentData = {
          careerGoals: (result as any).careerFocusData.careerGoals || "",
          skillsToImprove: (result as any).careerFocusData.skillsToImprove || "",
          dreamProjects: (result as any).careerFocusData.dreamProjects || "",
          networkingInterests: (result as any).careerFocusData.networkingInterests || undefined,
          mentorshipInterests: (result as any).careerFocusData.mentorshipInterests || undefined,
          // Also include standard career focus fields
          developmentAreas: (result as any).careerFocusData.developmentAreas || [],
          projectScalePreference: (result as any).careerFocusData.projectScalePreference || ""
        };
      }

      // Format availability data for AvailabilityForm
      let availabilityData = null;
      if ((result as any).availabilityData) {
        availabilityData = {
          currentAvailability: (result as any).availabilityData.currentAvailability || undefined,
          preferredProjectLength: (result as any).availabilityData.preferredProjectLength || undefined,
          willingToTravel: (result as any).availabilityData.willingToTravel || false,
          travelRadius: (result as any).availabilityData.travelRadius || "",
          dayRate: (result as any).availabilityData.dayRate || "",
          availabilityNotes: (result as any).availabilityData.availabilityNotes || "",
        };
      }

      // Format open-ended data for OpenEndedForm
      let openEndedData = null;
      if ((result as any).openEndedData) {
        openEndedData = {
          personalStory: (result as any).openEndedData.personalStory || "",
          uniqueQualities: (result as any).openEndedData.uniqueQualities || "",
          passionProjects: (result as any).openEndedData.passionProjects || "",
          additionalInfo: (result as any).openEndedData.additionalInfo || "",
        };
      }

      // Enhanced response with all questionnaire sections
      const response = {
        ...result,
        basicInfo: mappedBasicInfo,
        professionalLinks: professionalLinksData, // Add professional links to response
        creativeStyle: creativeStyle,
        projectPreferences: projectPreferences,
        workingStyle: workingStyle,
        careerFocus: careerFocus,
        careerDevelopment: careerDevelopmentData, // Add formatted career development data
        availability: availabilityData, // Add availability data to response
        openended: openEndedData, // Add open-ended data from JSONB field
        openEndedResponses: openEndedResponses // Keep legacy support
      };
      
      console.log('🔍 Backend - Final complete response structure:', JSON.stringify(response, null, 2));
      return response;
    } catch (error) {
      console.error("Error getting complete questionnaire data:", error);
      throw error;
    }
  }

  async getDirectorProfessionalLinks(directorId: number): Promise<any> {
    try {
      // Get professional links from JSONB field in director_questionnaires table
      const result = await db
        .select({ professionalLinksData: directorQuestionnaires.professionalLinksData })
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);
      
      if (result[0]?.professionalLinksData) {
        return result[0].professionalLinksData;
      }
      
      return undefined;
    } catch (error) {
      console.error("Error getting director professional links:", error);
      throw error;
    }
  }

  // Fixed: Use director profile ID instead of user ID to avoid circular dependency
  async getDirectorCreativeStyle(directorId: number): Promise<any> {
    try {
      const result = await db
        .select()
        .from(directorCreativeStyles)
        .where(eq(directorCreativeStyles.directorId, directorId))
        .limit(1);
      return result[0] || undefined;
    } catch (error) {
      console.error("Error getting director creative style:", error);
      throw error;
    }
  }

  async getDirectorProjectPreference(directorId: number): Promise<any> {
    try {
      // Get project preferences from JSONB field in director_questionnaires table
      const result = await db
        .select({ projectPreferencesData: directorQuestionnaires.projectPreferencesData })
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);
      
      if (result[0]?.projectPreferencesData) {
        return result[0].projectPreferencesData;
      }
      
      // Fallback to the normalized table if JSONB data doesn't exist
      const fallbackResult = await db
        .select()
        .from(directorProjectPreferences)
        .where(eq(directorProjectPreferences.directorId, directorId))
        .limit(1);
      return fallbackResult[0] || undefined;
    } catch (error) {
      console.error("Error getting director project preferences:", error);
      throw error;
    }
  }

  async getDirectorOpenEndedResponses(directorId: number): Promise<any> {
    try {
      const result = await db
        .select()
        .from(directorOpenEndedResponses)
        .where(eq(directorOpenEndedResponses.directorId, directorId))
        .limit(1);
      return result[0] || undefined;
    } catch (error) {
      console.error("Error getting director open ended responses:", error);
      throw error;
    }
  }

  async getDirectorShortlistProjects(userId: number): Promise<any[]> {
    try {
      // Get director profile first
      const directorProfile = await this.getDirectorProfileByUserId(userId);
      if (!directorProfile) {
        return [];
      }

      // Get projects where this director is in shortlist
      const shortlistProjects = await db.select({
        project: projects,
        shortlist: shortlists
      })
        .from(shortlists)
        .innerJoin(projects, eq(shortlists.projectId, projects.id))
        .where(eq(shortlists.directorId, directorProfile.id));

      return shortlistProjects.map(item => ({
        ...item.project,
        shortlistStatus: item.shortlist.selected ? 'selected' : 'pending',
        shortlistCreatedAt: item.shortlist.createdAt
      }));
    } catch (error) {
      console.error("Error getting director shortlist projects:", error);
      return [];
    }
  }

  async updateDirectorQuestionnaire(directorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 updateDirectorQuestionnaire called with directorId: ${directorId}, data:`, data);
      
      const existing = await db.select()
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);

      console.log(`🔍 Found existing questionnaire records:`, existing);

      if (existing.length > 0) {
        // Update existing questionnaire
        console.log(`🔍 Updating existing questionnaire for directorId: ${directorId}`);
        const [updated] = await db.update(directorQuestionnaires)
          .set({
            ...data,
            updatedAt: new Date()
          })
          .where(eq(directorQuestionnaires.directorId, directorId))
          .returning();
        return updated;
      } else {
        // Create new questionnaire
        const [created] = await db.insert(directorQuestionnaires)
          .values({
            directorId,
            ...data,
            updatedAt: new Date()
          })
          .returning();
        return created;
      }
    } catch (error) {
      console.error("Error updating director questionnaire:", error);
      throw error;
    }
  }

  async updateDirectorProfile(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined> {
    console.log("updateDirectorProfile called with id:", id, "profile:", JSON.stringify(profile, null, 2));
    
    // Clean the profile data to handle array and JSON fields properly with validation (same pattern as other profiles)
    const cleanProfile: Partial<DirectorProfile> = {};
    
    // Handle each field explicitly to avoid type conversion issues and prevent data loss
    Object.keys(profile).forEach(key => {
      const value = profile[key as keyof DirectorProfile];
      
      if (key === 'portfolioUrls' || key === 'territories' || key === 'availableRegions' || 
          key === 'preferredCountries' || key === 'excludedCountries' || key === 'passports' || key === 'immigrationStatus') {
        // Handle JSONB array fields with proper validation
        if (Array.isArray(value)) {
          // Filter to only valid strings and log any malformed data
          const cleanedArray = value.filter(item => {
            if (typeof item === 'string' && 
                item.trim().length > 0 && 
                !item.startsWith('{') && 
                !item.startsWith('[') && 
                !item.includes('\\') &&
                item !== '[]') {
              return true; // Valid country name
            } else {
              console.warn(`🧹 Filtering out malformed ${key} value:`, item);
              return false; // Malformed JSON string or empty bracket string
            }
          });
          cleanProfile[key] = cleanedArray;
        } else if (typeof value === 'string' && value.trim().length > 0 && !value.startsWith('[')) {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected array field data type for director ${id} field ${key}:`, typeof value, value);
        }
      } else if (key === 'visaDetails') {
        // Handle complex JSON array fields with validation
        if (Array.isArray(value)) {
          cleanProfile[key] = value.filter(item => 
            typeof item === 'object' && item !== null && 
            'country' in item && 'type' in item && 'expiration' in item
          ) as {country: string, type: string, expiration: string}[];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected visaDetails data type for director ${id}:`, typeof value, value);
        }
      } else {
        // For all other fields, use as-is (no data loss)
        cleanProfile[key] = value;
      }
    });

    console.log("🧹 Clean profile object:", JSON.stringify(cleanProfile, null, 2));
    
    try {
      // Update with cleaned profile data
      const [updatedProfile] = await db.update(directorProfiles)
        .set(cleanProfile)
        .where(eq(directorProfiles.id, id))
        .returning();
      
      console.log("✅ Director profile updated successfully, location fields:", {
        locationStrategy: updatedProfile.locationStrategy,
        preferredCountries: updatedProfile.preferredCountries,
        excludedCountries: updatedProfile.excludedCountries,
        homeBaseCountry: updatedProfile.homeBaseCountry,
        homeBaseCity: updatedProfile.homeBaseCity,
        homeBaseLat: updatedProfile.homeBaseLat,
        homeBaseLng: updatedProfile.homeBaseLng,
        maxTravelDistance: updatedProfile.maxTravelDistance,
        remoteWorkAvailable: updatedProfile.remoteWorkAvailable,
        locationNotes: updatedProfile.locationNotes
      });
      
      return updatedProfile;
    } catch (error) {
      console.error("❌ Director profile update failed:", error);
      
      // Fallback: fetch existing profile
      const [existingProfile] = await db.select()
        .from(directorProfiles)
        .where(eq(directorProfiles.id, id))
        .limit(1);
      return existingProfile;
    }
  }

  async deleteDirectorProfile(id: number): Promise<boolean> {
    try {
      console.log(`🗑️ Deleting director profile with ID: ${id}`);
      
      // Delete the director profile
      const result = await db.delete(directorProfiles)
        .where(eq(directorProfiles.id, id))
        .returning();
      
      if (result.length > 0) {
        console.log(`✅ Successfully deleted director profile: ${id}`);
        return true;
      } else {
        console.log(`⚠️ No director profile found with ID: ${id}`);
        return false;
      }
    } catch (error) {
      console.error('❌ Error deleting director profile:', error);
      return false;
    }
  }

  // Client profiles
  async createClientProfile(profile: Omit<ClientProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<ClientProfile> {
    return this.executeWithRetry(async () => {
      const [newProfile] = await db.insert(clientProfiles).values(profile).returning();
      return newProfile;
    });
  }



  async getClientProfiles(): Promise<ClientProfile[]> {
    return await db.select().from(clientProfiles);
  }

  // Duplicate method removed - getClientProjects already defined above

  // Projects
  async createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    return newProject;
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async updateProject(id: number, project: Partial<Project>): Promise<Project | undefined> {
    try {
      // Clean the project data - remove fields that shouldn't be updated directly
      const cleanProject: any = { ...project };
      
      // Convert date strings to Date objects for timestamp fields
      const dateFields = ['awardDate', 'deadline', 'createdAt', 'updatedAt'];
      dateFields.forEach(field => {
        if (cleanProject[field]) {
          if (typeof cleanProject[field] === 'string') {
            console.log(`Converting ${field} from string to Date:`, cleanProject[field]);
            cleanProject[field] = new Date(cleanProject[field]);
          } else if (!(cleanProject[field] instanceof Date)) {
            console.log(`Removing invalid ${field} value:`, cleanProject[field]);
            delete cleanProject[field];
          }
        }
      });
      
      // Remove auto-generated fields
      delete cleanProject.id;
      delete cleanProject.createdAt;
      delete cleanProject.updatedAt;
      
      // Handle array fields specifically for PostgreSQL
      if ('projectType' in cleanProject && cleanProject.projectType !== undefined) {
        if (cleanProject.projectType === null) {
          cleanProject.projectType = null;
        } else if (Array.isArray(cleanProject.projectType)) {
          // Already an array, keep as is
        } else if (typeof cleanProject.projectType === 'string') {
          cleanProject.projectType = [cleanProject.projectType];
        } else {
          delete cleanProject.projectType; // Remove invalid data
        }
      }
      
      // Handle JSONB array fields (creativeLinks, deliverables)
      ['creativeLinks', 'deliverables'].forEach(field => {
        if (field in cleanProject && cleanProject[field] !== undefined) {
          if (cleanProject[field] === null) {
            cleanProject[field] = null;
          } else if (Array.isArray(cleanProject[field])) {
            // Already an array, keep as is
          } else if (typeof cleanProject[field] === 'string') {
            try {
              const parsed = JSON.parse(cleanProject[field]);
              cleanProject[field] = Array.isArray(parsed) ? parsed : [cleanProject[field]];
            } catch {
              cleanProject[field] = [cleanProject[field]];
            }
          } else {
            delete cleanProject[field]; // Remove invalid data
          }
        }
      });

      const [updatedProject] = await db.update(projects)
        .set(cleanProject)
        .where(eq(projects.id, id))
        .returning();
      return updatedProject;
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  }

  async getProjects(): Promise<Project[]> {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async getProjectsByClient(clientId: number): Promise<Project[]> {
    return await db.select().from(projects)
      .where(eq(projects.clientId, clientId))
      .orderBy(desc(projects.createdAt));
  }

  // Shortlists
  async createShortlistItem(item: Omit<Shortlist, 'id' | 'createdAt'>): Promise<Shortlist> {
    const [newItem] = await db.insert(shortlists).values(item).returning();
    return newItem;
  }

  async getShortlistsByProject(projectId: number): Promise<Shortlist[]> {
    return await db.select().from(shortlists)
      .where(eq(shortlists.projectId, projectId));
  }

  async getShortlistsByDirector(directorId: number): Promise<Shortlist[]> {
    return await db.select().from(shortlists)
      .where(eq(shortlists.directorId, directorId));
  }

  // System settings
  async getAllSystemSettings(): Promise<SystemSettings[]> {
    return await db.select().from(systemSettings);
  }

  // Photographer profiles
  async getPhotographerProfile(id: number): Promise<PhotographerProfile | undefined> {
    const [profile] = await db.select().from(photographerProfiles)
      .where(eq(photographerProfiles.id, id));
    
    // Clean malformed array values before returning
    if (profile && profile.immigrationStatus && Array.isArray(profile.immigrationStatus)) {
      profile.immigrationStatus = profile.immigrationStatus.filter(item => {
        if (typeof item === 'string' && 
            item.trim().length > 0 && 
            !item.startsWith('{') && 
            !item.startsWith('[') && 
            !item.includes('\\') &&
            !item.includes('"') &&
            item !== '[]') {
          return true;
        } else {
          console.warn(`🧹 [READ] Filtering out malformed immigrationStatus value:`, item);
          return false;
        }
      });
    }
    
    return profile;
  }

  async getPhotographerProfileById(id: number): Promise<PhotographerProfile | undefined> {
    const [profile] = await db.select().from(photographerProfiles)
      .where(eq(photographerProfiles.id, id));
    return profile;
  }

  async getPhotographerProfileByUserId(userId: number): Promise<PhotographerProfile | undefined> {
    try {
      const [profile] = await db.select().from(photographerProfiles)
        .where(eq(photographerProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting photographer profile by user ID:', error);
      return undefined;
    }
  }

  async updatePhotographerProfile(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined> {
    // Clean the profile data to handle array and JSON fields properly with validation
    const cleanProfile: Partial<PhotographerProfile> = {};
    
    // Handle each field explicitly to avoid type conversion issues and prevent data loss
    Object.keys(profile).forEach(key => {
      const value = profile[key as keyof PhotographerProfile];
      
      if (key === 'portfolioUrls' || key === 'publicationCredits' || key === 'passports' || key === 'preferredCountries' || key === 'excludedCountries' || key === 'immigrationStatus') {
        // Handle JSONB array fields with proper validation (same as directors)
        if (Array.isArray(value)) {
          // Filter to only valid strings and log any malformed data
          const cleanedArray = value.filter(item => {
            if (typeof item === 'string' && 
                item.trim().length > 0 && 
                !item.startsWith('{') && 
                !item.startsWith('[') && 
                !item.includes('\\') &&
                item !== '[]') {
              return true; // Valid value
            } else {
              console.warn(`🧹 Filtering out malformed ${key} value:`, item);
              return false; // Malformed JSON string or empty bracket string
            }
          });
          cleanProfile[key] = cleanedArray;
        } else if (typeof value === 'string' && value.trim().length > 0 && !value.startsWith('[')) {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected array field data type for photographer ${id} field ${key}:`, typeof value, value);
        }
      } else if (key === 'specialty') {
        // Handle specialty as text array - convert single string to array
        if (Array.isArray(value)) {
          cleanProfile[key] = value.filter(item => typeof item === 'string');
        } else if (typeof value === 'string') {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected specialty data type for photographer ${id}:`, typeof value, value);
        }
      } else if (key === 'visaDetails') {
        // Handle complex JSON array fields with validation
        if (Array.isArray(value)) {
          cleanProfile[key] = value.filter(item => 
            typeof item === 'object' && item !== null && 
            'country' in item && 'type' in item && 'expiration' in item
          ) as {country: string, type: string, expiration: string}[];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected visaDetails data type for photographer ${id}:`, typeof value, value);
        }
      } else {
        // For all other fields, use as-is (no data loss)
        cleanProfile[key] = value;
      }
    });

    console.log("Clean profile object:", JSON.stringify(cleanProfile, null, 2));
    console.log("Clean profile keys:", Object.keys(cleanProfile));
    console.log("Clean profile length:", Object.keys(cleanProfile).length);

    // Only update if we have data to update
    if (Object.keys(cleanProfile).length === 0) {
      console.log("No data to update, returning existing profile");
      // Return the existing profile if no updates needed
      const [existingProfile] = await db.select()
        .from(photographerProfiles)
        .where(eq(photographerProfiles.id, id))
        .limit(1);
      return existingProfile;
    }

    console.log("Attempting database update with cleanProfile:", cleanProfile);
    console.log("Photographer ID:", id);

    const [updatedProfile] = await db.update(photographerProfiles)
      .set(cleanProfile)
      .where(eq(photographerProfiles.id, id))
      .returning();
    return updatedProfile;
  }

  async getAllPhotographerProfiles(): Promise<PhotographerProfile[]> {
    try {
      return await db.select().from(photographerProfiles);
    } catch (error) {
      console.error('Error getting all photographer profiles:', error);
      return [];
    }
  }

  // Editor profiles
  async getEditorProfile(id: number): Promise<EditorProfile | undefined> {
    const [profile] = await db.select().from(editorProfiles)
      .where(eq(editorProfiles.id, id));
    
    // Clean malformed array values before returning
    if (profile && profile.immigrationStatus && Array.isArray(profile.immigrationStatus)) {
      profile.immigrationStatus = profile.immigrationStatus.filter(item => {
        if (typeof item === 'string' && 
            item.trim().length > 0 && 
            !item.startsWith('{') && 
            !item.startsWith('[') && 
            !item.includes('\\') &&
            !item.includes('"') &&
            item !== '[]') {
          return true;
        } else {
          console.warn(`🧹 [READ] Filtering out malformed immigrationStatus value:`, item);
          return false;
        }
      });
    }
    
    return profile;
  }

  async getEditorProfileById(id: number): Promise<EditorProfile | undefined> {
    const [profile] = await db.select().from(editorProfiles)
      .where(eq(editorProfiles.id, id));
    return profile;
  }

  async getAllEditorProfiles(): Promise<EditorProfile[]> {
    try {
      return await db.select().from(editorProfiles);
    } catch (error) {
      console.error('Error getting all editor profiles:', error);
      return [];
    }
  }

  async updateEditorProfile(id: number, profile: Partial<EditorProfile>): Promise<EditorProfile | undefined> {
    // Clean the profile data to handle array and JSON fields properly with validation
    const cleanProfile: Partial<EditorProfile> = {};
    
    // Handle each field explicitly to avoid type conversion issues and prevent data loss
    Object.keys(profile).forEach(key => {
      const value = profile[key as keyof EditorProfile];
      
      if (key === 'specialties') {
        // Handle specialties array field with validation
        if (typeof value === 'string') {
          cleanProfile[key] = [value];
        } else if (Array.isArray(value)) {
          cleanProfile[key] = value.filter(item => typeof item === 'string');
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected specialties data type for editor ${id}:`, typeof value, value);
          cleanProfile[key] = Array.isArray(value) ? value : [];
        }
      } else if (key === 'portfolioUrls' || key === 'passports' || key === 'preferredCountries' || key === 'excludedCountries' || key === 'immigrationStatus') {
        // Handle array fields with proper validation
        if (Array.isArray(value)) {
          // Filter to only valid strings and log any malformed data
          const cleanedArray = value.filter(item => {
            if (typeof item === 'string' && 
                item.trim().length > 0 && 
                !item.startsWith('{') && 
                !item.startsWith('[') && 
                !item.includes('\\') &&
                item !== '[]') {
              return true; // Valid value
            } else {
              console.warn(`🧹 Filtering out malformed ${key} value:`, item);
              return false; // Malformed JSON string or empty bracket string
            }
          });
          cleanProfile[key] = cleanedArray;
        } else if (typeof value === 'string' && value.trim().length > 0 && !value.startsWith('[')) {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected array field data type for editor ${id} field ${key}:`, typeof value, value);
        }
      } else if (key === 'softwareProficiency') {
        // Handle JSON object fields with validation - schema expects {[key: string]: string}
        if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
          // Validate that all values are strings
          const isValidSoftwareProficiency = Object.values(value).every(v => typeof v === 'string');
          if (isValidSoftwareProficiency) {
            cleanProfile[key] = value as {[key: string]: string};
          } else {
            console.warn(`Invalid softwareProficiency format for editor ${id}:`, value);
            console.warn('Expected format: {[software: string]: proficiency_level: string}');
          }
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected softwareProficiency data type for editor ${id}:`, typeof value, value);
        }
      } else if (key === 'visaDetails') {
        // Handle JSON array fields with validation
        if (Array.isArray(value)) {
          cleanProfile[key] = value;
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected visaDetails data type for editor ${id}:`, typeof value, value);
        }
      } else {
        // For all other fields, use as-is (no data loss)
        cleanProfile[key] = value;
      }
    });

    const [updatedProfile] = await db.update(editorProfiles)
      .set(cleanProfile)
      .where(eq(editorProfiles.id, id))
      .returning();
    return updatedProfile;
  }

  // Creator profiles
  async createCreatorProfile(profile: Omit<CreatorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProfile> {
    return this.executeWithRetry(async () => {
      const [newProfile] = await db.insert(creatorProfiles).values(profile).returning();
      return newProfile;
    });
  }

  async getCreatorProfile(id: number): Promise<CreatorProfile | undefined> {
    const [profile] = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.id, id));
    
    // Clean malformed array values before returning
    if (profile && profile.immigrationStatus && Array.isArray(profile.immigrationStatus)) {
      profile.immigrationStatus = profile.immigrationStatus.filter(item => {
        if (typeof item === 'string' && 
            item.trim().length > 0 && 
            !item.startsWith('{') && 
            !item.startsWith('[') && 
            !item.includes('\\') &&
            !item.includes('"') &&
            item !== '[]') {
          return true;
        } else {
          console.warn(`🧹 [READ] Filtering out malformed immigrationStatus value:`, item);
          return false;
        }
      });
    }
    
    return profile;
  }

  async getCreatorProfileByUserId(userId: number): Promise<CreatorProfile | undefined> {
    const [profile] = await db.select().from(creatorProfiles)
      .where(eq(creatorProfiles.userId, userId));
    
    // Clean malformed array values before returning
    if (profile && profile.immigrationStatus && Array.isArray(profile.immigrationStatus)) {
      profile.immigrationStatus = profile.immigrationStatus.filter(item => {
        if (typeof item === 'string' && 
            item.trim().length > 0 && 
            !item.startsWith('{') && 
            !item.startsWith('[') && 
            !item.includes('\\') &&
            !item.includes('"') &&
            item !== '[]') {
          return true;
        } else {
          console.warn(`🧹 [READ] Filtering out malformed immigrationStatus value:`, item);
          return false;
        }
      });
    }
    
    return profile;
  }

  async getEditorProfileByUserId(userId: number): Promise<EditorProfile | undefined> {
    const [profile] = await db.select().from(editorProfiles)
      .where(eq(editorProfiles.userId, userId));
    return profile;
  }

  async getCreatorProfiles(): Promise<CreatorProfile[]> {
    return await db.select().from(creatorProfiles);
  }

  async updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined> {
    // Clean the profile data to handle array and JSON fields properly with validation
    const cleanProfile: Partial<CreatorProfile> = {};
    
    // Handle each field explicitly to avoid type conversion issues and prevent data loss
    Object.keys(profile).forEach(key => {
      const value = profile[key as keyof CreatorProfile];
      
      if (key === 'contentNiche' || key === 'secondaryNiches' || key === 'preferredBrands' || 
          key === 'avoidBrands' || key === 'languages' || key === 'captionLanguages' || 
          key === 'preferredCountries' || key === 'excludedCountries' || key === 'immigrationStatus') {
        // Handle array fields with proper validation
        if (Array.isArray(value)) {
          // Filter to only valid strings and log any malformed data
          const cleanedArray = value.filter(item => {
            if (typeof item === 'string' && 
                item.trim().length > 0 && 
                !item.startsWith('{') && 
                !item.startsWith('[') && 
                !item.includes('\\') &&
                item !== '[]') {
              return true; // Valid value
            } else {
              console.warn(`🧹 Filtering out malformed ${key} value:`, item);
              return false; // Malformed JSON string or empty bracket string
            }
          });
          cleanProfile[key] = cleanedArray;
        } else if (typeof value === 'string' && value.trim().length > 0 && !value.startsWith('[')) {
          cleanProfile[key] = [value];
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected array field data type for creator ${id} field ${key}:`, typeof value, value);
        }
      } else if (key === 'availableRegions' || key === 'specialAccess') {
        // Handle JSON array fields
        if (Array.isArray(value)) {
          cleanProfile[key] = value;
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected JSON array field data type for creator ${id} field ${key}:`, typeof value, value);
        }
      } else if (key === 'audienceDemographics' || key === 'verifiedStatus') {
        // Handle JSON object fields with validation
        if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
          cleanProfile[key] = value;
        } else if (value !== undefined && value !== null) {
          console.warn(`Unexpected JSON object data type for creator ${id} field ${key}:`, typeof value, value);
        }
      } else {
        // For all other fields, use as-is (no data loss)
        cleanProfile[key] = value;
      }
    });

    const [updatedProfile] = await db.update(creatorProfiles)
      .set(cleanProfile)
      .where(eq(creatorProfiles.id, id))
      .returning();
    return updatedProfile;
  }

  // Creator content packages
  async getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]> {
    return await db.select().from(creatorContentPackages)
      .where(eq(creatorContentPackages.creatorId, creatorId));
  }

  // Creator portfolio items (all items - for internal use)
  async getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]> {
    const items = await db.select().from(creatorPortfolioItems)
      .where(eq(creatorPortfolioItems.creatorId, creatorId))
      .orderBy(asc(creatorPortfolioItems.displayOrder), asc(creatorPortfolioItems.id));
    
    // Return items without aggressive URL transformation to prevent Object Storage conflicts
    return items.map(item => ({
      ...item,
      // Preserve original URLs without modification to avoid breaking Object Storage or external URLs
      imageUrl: item.imageUrl,
      thumbnailUrl: item.thumbnailUrl,
      // Explicitly preserve embedCode for TikTok videos
      embedCode: item.embedCode
    }));
  }

  // Public creator portfolio items (only curated/public items for display)
  async getPublicCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]> {
    const items = await db.select().from(creatorPortfolioItems)
      .where(
        and(
          eq(creatorPortfolioItems.creatorId, creatorId),
          or(
            // Always show manual entries (backward compatibility)
            eq(creatorPortfolioItems.contentSource, 'manual'),
            // Show integration items only if marked as public (curated)
            and(
              eq(creatorPortfolioItems.contentSource, 'integration'),
              eq(creatorPortfolioItems.isPublic, true)
            )
          )
        )
      )
      .orderBy(asc(creatorPortfolioItems.displayOrder), asc(creatorPortfolioItems.id));
    
    return items.map(item => ({
      ...item,
      imageUrl: item.imageUrl,
      thumbnailUrl: item.thumbnailUrl,
      embedCode: item.embedCode
    }));
  }

  async getPublicCreatorPortfolioWithFacets(
    creatorId: number,
    filters?: { category?: string; platform?: string; niche?: string }
  ): Promise<{
    items: CreatorPortfolioItem[];
    facets: import('@shared/schema').PortfolioFilterFacets;
  }> {
    let items = await this.getPublicCreatorPortfolioItems(creatorId);
    
    // Apply filters (conjunctive - all filters must match)
    if (filters) {
      if (filters.category && filters.category !== 'All') {
        items = items.filter(item => {
          const itemCategory = item.portfolioCategory || 'Uncategorized';
          return itemCategory === filters.category;
        });
      }
      
      if (filters.platform) {
        items = items.filter(item => item.platform === filters.platform);
      }
      
      if (filters.niche) {
        items = items.filter(item => {
          return item.contentTags && Array.isArray(item.contentTags) && item.contentTags.includes(filters.niche!);
        });
      }
    }
    
    // Calculate filter facets from ALL items (not filtered) to show available options
    const allItems = await this.getPublicCreatorPortfolioItems(creatorId);
    const categoryMap = new Map<string, number>();
    const platformMap = new Map<string, number>();
    const nicheMap = new Map<string, number>();
    
    allItems.forEach(item => {
      // Count categories (portfolioCategory field)
      const category = item.portfolioCategory || 'Uncategorized';
      categoryMap.set(category, (categoryMap.get(category) || 0) + 1);
      
      // Count platforms
      if (item.platform) {
        platformMap.set(item.platform, (platformMap.get(item.platform) || 0) + 1);
      }
      
      // Count niches (from contentTags array)
      if (item.contentTags && Array.isArray(item.contentTags)) {
        item.contentTags.forEach(niche => {
          nicheMap.set(niche, (nicheMap.get(niche) || 0) + 1);
        });
      }
    });
    
    return {
      items,
      facets: {
        categories: Array.from(categoryMap.entries()).map(([value, count]) => ({ value, count })),
        platforms: Array.from(platformMap.entries()).map(([value, count]) => ({ value, count })),
        niches: Array.from(nicheMap.entries()).map(([value, count]) => ({ value, count }))
      }
    };
  }

  async getCreatorPortfolioItem(itemId: number): Promise<CreatorPortfolioItem | null> {
    try {
      const [item] = await db
        .select()
        .from(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.id, itemId))
        .limit(1);
      
      return item || undefined;
    } catch (error) {
      console.error('Error getting creator portfolio item:', error);
      throw error;
    }
  }

  async addCreatorPortfolioItem(data: any): Promise<CreatorPortfolioItem> {
    try {
      console.log('Storage.addCreatorPortfolioItem called with data:', data);
      const [item] = await db
        .insert(creatorPortfolioItems)
        .values(data)
        .returning();
      
      console.log('Storage.addCreatorPortfolioItem successfully inserted:', item);
      return item;
    } catch (error) {
      console.error('Error adding creator portfolio item:', error);
      console.error('Failed data:', data);
      throw error;
    }
  }

  async updateCreatorPortfolioItem(itemId: number, data: any): Promise<CreatorPortfolioItem | null> {
    try {
      const [item] = await db
        .update(creatorPortfolioItems)
        .set(data)
        .where(eq(creatorPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating creator portfolio item:', error);
      throw error;
    }
  }

  async updateCreatorPortfolioItemOrder(itemId: number, displayOrder: number): Promise<void> {
    try {
      await db
        .update(creatorPortfolioItems)
        .set({ displayOrder } as any)
        .where(eq(creatorPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error updating creator portfolio item order:', error);
      throw error;
    }
  }

  async updateCreatorPortfolioItemFeatured(itemId: number, featured: boolean): Promise<CreatorPortfolioItem | null> {
    try {
      const [item] = await db
        .update(creatorPortfolioItems)
        .set({ isFeature: featured } as any)
        .where(eq(creatorPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating creator portfolio item featured status:', error);
      throw error;
    }
  }

  async deleteCreatorPortfolioItem(itemId: number): Promise<void> {
    try {
      await db
        .delete(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error deleting creator portfolio item:', error);
      throw error;
    }
  }

  // Creator portfolio item tags management
  async addTagToPortfolioItem(portfolioItemId: number, tagId: number): Promise<CreatorPortfolioItemTag | null> {
    try {
      const [tag] = await db
        .insert(creatorPortfolioItemTags)
        .values({ portfolioItemId, tagId })
        .onConflictDoNothing()
        .returning();
      
      // Return null on conflict (when tag already exists)
      return tag || null;
    } catch (error) {
      console.error('Error adding tag to portfolio item:', error);
      throw error;
    }
  }

  async removeTagFromPortfolioItem(portfolioItemId: number, tagId: number): Promise<void> {
    try {
      await db
        .delete(creatorPortfolioItemTags)
        .where(
          and(
            eq(creatorPortfolioItemTags.portfolioItemId, portfolioItemId),
            eq(creatorPortfolioItemTags.tagId, tagId)
          )
        );
    } catch (error) {
      console.error('Error removing tag from portfolio item:', error);
      throw error;
    }
  }

  async getPortfolioItemTags(portfolioItemId: number): Promise<Tag[]> {
    try {
      const results = await db
        .select({
          id: tags.id,
          name: tags.name,
          category: tags.category,
          type: tags.type,
          weight: tags.weight,
          confidence: tags.confidence,
          source: tags.source,
          visibilityRoles: tags.visibilityRoles,
        })
        .from(creatorPortfolioItemTags)
        .innerJoin(tags, eq(creatorPortfolioItemTags.tagId, tags.id))
        .where(eq(creatorPortfolioItemTags.portfolioItemId, portfolioItemId));
      
      return results as Tag[];
    } catch (error) {
      console.error('Error getting portfolio item tags:', error);
      throw error;
    }
  }

  async setPortfolioItemTags(portfolioItemId: number, tagIds: number[]): Promise<void> {
    try {
      // Deduplicate tagIds to prevent unique constraint violations
      const uniqueTagIds = Array.from(new Set(tagIds));
      
      // Use transaction to ensure atomic delete + insert
      await db.transaction(async (tx) => {
        // Delete existing tags
        await tx
          .delete(creatorPortfolioItemTags)
          .where(eq(creatorPortfolioItemTags.portfolioItemId, portfolioItemId));
        
        // Insert new tags if provided
        if (uniqueTagIds.length > 0) {
          await tx
            .insert(creatorPortfolioItemTags)
            .values(uniqueTagIds.map(tagId => ({ portfolioItemId, tagId })));
        }
      });
    } catch (error) {
      console.error('Error setting portfolio item tags:', error);
      throw error;
    }
  }

  async getCreatorPortfolioItemsByTags(creatorId: number, tagIds: number[]): Promise<CreatorPortfolioItem[]> {
    try {
      if (tagIds.length === 0) {
        return this.getCreatorPortfolioItems(creatorId);
      }

      const items = await db
        .selectDistinct()
        .from(creatorPortfolioItems)
        .innerJoin(
          creatorPortfolioItemTags,
          eq(creatorPortfolioItems.id, creatorPortfolioItemTags.portfolioItemId)
        )
        .where(
          and(
            eq(creatorPortfolioItems.creatorId, creatorId),
            inArray(creatorPortfolioItemTags.tagId, tagIds)
          )
        )
        .orderBy(asc(creatorPortfolioItems.displayOrder), asc(creatorPortfolioItems.id));
      
      return items.map(row => row.creator_portfolio_items) as CreatorPortfolioItem[];
    } catch (error) {
      console.error('Error getting creator portfolio items by tags:', error);
      throw error;
    }
  }

  // Creator analytics history
  async getCreatorAnalyticsHistoryByCreator(creatorId: number): Promise<CreatorAnalyticsHistory[]> {
    return await db.select().from(creatorAnalyticsHistory)
      .where(eq(creatorAnalyticsHistory.creatorId, creatorId))
      .orderBy(desc(creatorAnalyticsHistory.recordDate));
  }

  // Creator project matches
  async createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch> {
    const [newMatch] = await db.insert(creatorProjectMatches).values(match).returning();
    return newMatch;
  }

  async getCreatorProjectMatch(id: number): Promise<CreatorProjectMatch | undefined> {
    const [match] = await db.select().from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.id, id));
    return match;
  }

  async updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch | undefined> {
    const [updatedMatch] = await db.update(creatorProjectMatches)
      .set(match)
      .where(eq(creatorProjectMatches.id, id))
      .returning();
    return updatedMatch;
  }

  async getCreatorProjectMatches(projectId: number): Promise<any[]> {
    const matches = await db.select({
      id: creatorProjectMatches.id,
      creatorId: creatorProjectMatches.creatorId,
      projectId: creatorProjectMatches.projectId,
      matchScore: creatorProjectMatches.matchScore,
      matchReason: creatorProjectMatches.matchReason,
      matchStatus: creatorProjectMatches.matchStatus,
      matchedAt: creatorProjectMatches.matchedAt,
      // Join creator profile and user data
      name: users.name,
      profileImageUrl: users.profileImageUrl,
      // Creator profile data
      bio: creatorProfiles.bio,
      location: creatorProfiles.location,
      experienceLevel: creatorProfiles.experienceLevel,
      dayRate: creatorProfiles.baseContentRate
    })
    .from(creatorProjectMatches)
    .innerJoin(creatorProfiles, eq(creatorProjectMatches.creatorId, creatorProfiles.id))
    .innerJoin(users, eq(creatorProfiles.userId, users.id))
    .where(eq(creatorProjectMatches.projectId, projectId))
    .orderBy(desc(creatorProjectMatches.matchScore));

    // Remove duplicates by keeping only the highest scoring match per creator
    const uniqueMatches = matches.reduce((acc, match) => {
      const existing = acc.find(m => m.creatorId === match.creatorId);
      if (!existing || match.matchScore > existing.matchScore) {
        acc = acc.filter(m => m.creatorId !== match.creatorId);
        acc.push(match);
      }
      return acc;
    }, [] as any[]);

    // Format data to match frontend expectations with nested creator object
    return uniqueMatches.map(match => ({
      id: match.id,
      creatorId: match.creatorId,
      projectId: match.projectId,
      matchScore: match.matchScore,
      matchReason: match.matchReason?.replace(
        new RegExp(`Creator ${match.creatorId}`, 'g'),
        match.name || `Creator ${match.creatorId}`
      ),
      matchStatus: match.matchStatus,
      matchedAt: match.matchedAt,
      // Nested creator object as expected by frontend
      creator: {
        id: match.creatorId,
        name: match.name,
        email: match.email || '',
        bio: match.bio,
        location: match.location,
        experienceLevel: match.experienceLevel,
        total_followers: 0, // Default value since not stored separately
        avg_engagement_rate: '0.0' // Default value since not stored separately
      }
    })).sort((a, b) => b.matchScore - a.matchScore);
  }

  async getProjectCreatorMatches(projectId: number): Promise<CreatorProjectMatch[]> {
    return await db.select().from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, projectId))
      .orderBy(desc(creatorProjectMatches.matchScore));
  }

  // Creator social accounts  
  async getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]> {
    return await db.select().from(creatorSocialAccounts)
      .where(eq(creatorSocialAccounts.creatorId, creatorId));
  }

  // Director project match functions
  async saveDirectorMatch(projectId: number, directorId: number, matchScore: number, matchReason: string): Promise<void> {
    try {
      await db.insert(directorProjectMatches).values({
        projectId,
        directorId,
        matchScore: matchScore.toString(),
        matchReason,
        matchStatus: 'pending',
        initialContactSent: false,
        directorViewed: false,
        clientViewedDirector: false,
        proposalSent: false,
        proposalAccepted: false,
        matchedAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error saving director match:', error);
      throw error;
    }
  }

  // Photographer project match functions
  async savePhotographerMatch(projectId: number, photographerId: number, matchScore: number, matchReason: string): Promise<void> {
    try {
      await db.insert(photographerProjectMatches).values({
        projectId,
        photographerId,
        matchScore: matchScore.toString(),
        matchReason,
        matchStatus: 'pending',
        initialContactSent: false,
        photographerViewed: false,
        clientViewedPhotographer: false,
        proposalSent: false,
        proposalAccepted: false,
        matchedAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error saving photographer match:', error);
      throw error;
    }
  }

  // Editor project match functions
  async saveEditorMatch(projectId: number, editorId: number, matchScore: number, matchReason: string): Promise<void> {
    try {
      await db.insert(editorProjectMatches).values({
        projectId,
        editorId,
        matchScore: matchScore.toString(),
        matchReason,
        matchStatus: 'pending',
        initialContactSent: false,
        editorViewed: false,
        clientViewedEditor: false,
        proposalSent: false,
        proposalAccepted: false,
        matchedAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error saving editor match:', error);
      throw error;
    }
  }

  // Creator project match functions
  async saveCreatorMatch(projectId: number, creatorId: number, matchScore: number, matchReason: string): Promise<void> {
    try {
      await db.insert(creatorProjectMatches).values({
        projectId,
        creatorId,
        matchScore: matchScore.toString(),
        matchReason,
        matchStatus: 'pending',
        initialContactSent: false,
        creatorViewed: false,
        clientViewedCreator: false,
        proposalSent: false,
        proposalAccepted: false,
        matchedAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error saving creator match:', error);
      throw error;
    }
  }

  // Get project matches by role
  async getDirectorProjectMatches(projectId: number): Promise<any[]> {
    // Get unique directors with their highest match score (in case of duplicates)
    const matches = await db.select({
      id: directorProjectMatches.id,
      directorId: directorProjectMatches.directorId,
      projectId: directorProjectMatches.projectId,
      matchScore: directorProjectMatches.matchScore,
      matchReason: directorProjectMatches.matchReason,
      matchStatus: directorProjectMatches.matchStatus,
      matchedAt: directorProjectMatches.matchedAt,
      // Join director profile and user data
      name: users.name,
      profileImageUrl: users.profileImageUrl,
      // Director profile data
      bio: directorProfiles.bio,
      location: directorProfiles.location,
      experienceLevel: directorProfiles.experienceLevel,
      dayRate: directorProfiles.dayRate
    })
    .from(directorProjectMatches)
    .innerJoin(directorProfiles, eq(directorProjectMatches.directorId, directorProfiles.id))
    .innerJoin(users, eq(directorProfiles.userId, users.id))
    .where(eq(directorProjectMatches.projectId, projectId))
    .orderBy(desc(directorProjectMatches.matchScore));

    // Remove duplicates by keeping only the highest scoring match per director
    const uniqueMatches = matches.reduce((acc, match) => {
      const existing = acc.find(m => m.directorId === match.directorId);
      if (!existing || match.matchScore > existing.matchScore) {
        acc = acc.filter(m => m.directorId !== match.directorId);
        acc.push(match);
      }
      return acc;
    }, [] as any[]);

    // Replace Director ID references with actual names in match reasoning
    return uniqueMatches.map(match => ({
      ...match,
      matchReason: match.matchReason?.replace(
        new RegExp(`Director ${match.directorId}`, 'g'),
        match.name || `Director ${match.directorId}`
      )
    })).sort((a, b) => b.matchScore - a.matchScore);
  }

  async getPhotographerProjectMatches(projectId: number): Promise<any[]> {
    const matches = await db.select({
      id: photographerProjectMatches.id,
      photographerId: photographerProjectMatches.photographerId,
      projectId: photographerProjectMatches.projectId,
      matchScore: photographerProjectMatches.matchScore,
      matchReason: photographerProjectMatches.matchReason,
      matchStatus: photographerProjectMatches.matchStatus,
      matchedAt: photographerProjectMatches.matchedAt,
      // Join photographer profile and user data
      name: users.name,
      profileImageUrl: users.profileImageUrl,
      email: users.email,
      // Photographer profile data
      bio: photographerProfiles.bio,
      location: photographerProfiles.location,
      experienceLevel: photographerProfiles.experienceLevel,
      dayRate: photographerProfiles.dayRate
    })
    .from(photographerProjectMatches)
    .innerJoin(photographerProfiles, eq(photographerProjectMatches.photographerId, photographerProfiles.id))
    .innerJoin(users, eq(photographerProfiles.userId, users.id))
    .where(eq(photographerProjectMatches.projectId, projectId))
    .orderBy(desc(photographerProjectMatches.matchScore));

    // Remove duplicates by keeping only the highest scoring match per photographer
    const uniqueMatches = matches.reduce((acc, match) => {
      const existing = acc.find(m => m.photographerId === match.photographerId);
      if (!existing || match.matchScore > existing.matchScore) {
        acc = acc.filter(m => m.photographerId !== match.photographerId);
        acc.push(match);
      }
      return acc;
    }, [] as any[]);

    // Format data to match frontend expectations with nested photographer object
    return uniqueMatches.map(match => ({
      id: match.id,
      photographerId: match.photographerId,
      projectId: match.projectId,
      matchScore: match.matchScore,
      matchReason: match.matchReason?.replace(
        new RegExp(`Photographer ${match.photographerId}`, 'g'),
        match.name || `Photographer ${match.photographerId}`
      ),
      matchStatus: match.matchStatus,
      matchedAt: match.matchedAt,
      // Nested photographer object as expected by frontend
      photographer: {
        id: match.photographerId,
        name: match.name,
        email: match.email,
        bio: match.bio,
        location: match.location,
        experienceLevel: match.experienceLevel,
        dayRate: match.dayRate
      }
    })).sort((a, b) => b.matchScore - a.matchScore);
  }

  async getEditorProjectMatches(projectId: number): Promise<any[]> {
    const matches = await db.select({
      id: editorProjectMatches.id,
      editorId: editorProjectMatches.editorId,
      projectId: editorProjectMatches.projectId,
      matchScore: editorProjectMatches.matchScore,
      matchReason: editorProjectMatches.matchReason,
      matchStatus: editorProjectMatches.matchStatus,
      matchedAt: editorProjectMatches.matchedAt,
      // Join editor profile and user data
      name: users.name,
      profileImageUrl: users.profileImageUrl,
      email: users.email,
      // Editor profile data
      bio: editorProfiles.bio,
      location: editorProfiles.location,
      experienceLevel: editorProfiles.experienceLevel,
      dayRate: editorProfiles.dayRate
    })
    .from(editorProjectMatches)
    .innerJoin(editorProfiles, eq(editorProjectMatches.editorId, editorProfiles.id))
    .innerJoin(users, eq(editorProfiles.userId, users.id))
    .where(eq(editorProjectMatches.projectId, projectId))
    .orderBy(desc(editorProjectMatches.matchScore));

    // Remove duplicates by keeping only the highest scoring match per editor
    const uniqueMatches = matches.reduce((acc, match) => {
      const existing = acc.find(m => m.editorId === match.editorId);
      if (!existing || match.matchScore > existing.matchScore) {
        acc = acc.filter(m => m.editorId !== match.editorId);
        acc.push(match);
      }
      return acc;
    }, [] as any[]);

    // Format data to match frontend expectations with nested editor object
    return uniqueMatches.map(match => ({
      id: match.id,
      editorId: match.editorId,
      projectId: match.projectId,
      matchScore: match.matchScore,
      matchReason: match.matchReason?.replace(
        new RegExp(`Editor ${match.editorId}`, 'g'),
        match.name || `Editor ${match.editorId}`
      ),
      matchStatus: match.matchStatus,
      matchedAt: match.matchedAt,
      // Nested editor object as expected by frontend
      editor: {
        id: match.editorId,
        name: match.name,
        email: match.email,
        bio: match.bio,
        location: match.location,
        experienceLevel: match.experienceLevel,
        dayRate: match.dayRate
      }
    })).sort((a, b) => b.matchScore - a.matchScore);
  }

  // Duplicate method removed - getDirectorProfileByUserId already defined above

  async getDirectorProfile(directorId: number): Promise<DirectorProfile | undefined> {
    const [profile] = await db.select().from(directorProfiles)
      .where(eq(directorProfiles.id, directorId));
    return profile;
  }

  // Alias for getDirectorProfile to match controller expectations
  async getDirectorProfileById(directorId: number): Promise<DirectorProfile | undefined> {
    return this.getDirectorProfile(directorId);
  }

  async getTag(tagId: number): Promise<Tag | undefined> {
    const [tag] = await db.select().from(tags).where(eq(tags.id, tagId));
    return tag;
  }

  async getDirectorTags(directorId: number): Promise<Tag[]> {
    const directorTagsList = await db
      .select({
        id: tags.id,
        name: tags.name,
        type: tags.type,
        category: tags.category,
        visibilityRoles: tags.visibilityRoles
      })
      .from(tags)
      .innerJoin(directorTags, eq(tags.id, directorTags.tagId))
      .where(eq(directorTags.directorId, directorId));
    
    return directorTagsList;
  }

  async addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag> {
    const result = await db.insert(directorTags).values({ directorId, tagId }).returning();
    return result[0];
  }

  async removeDirectorTag(directorId: number, tagId: number): Promise<void> {
    await db.delete(directorTags).where(
      and(
        eq(directorTags.directorId, directorId),
        eq(directorTags.tagId, tagId)
      )
    );
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getAllProjects(): Promise<Project[]> {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async getSharedProjects(userEmail: string): Promise<Project[]> {
    try {
      // Get projects where:
      // 1. shareWithCompany = true
      // 2. sharedWithEmails contains the user's email (case-insensitive)
      // 3. Not the user's own projects (they already have access)
      
      const lowerEmail = userEmail.toLowerCase();
      
      const sharedProjects = await db
        .select()
        .from(projects)
        .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.id))
        .innerJoin(users, eq(clientProfiles.userId, users.id))
        .where(and(
          eq(projects.shareWithCompany, true),
          sql`LOWER(${projects.sharedWithEmails}::text) LIKE '%${lowerEmail}%'`,
          ne(users.email, userEmail) // Exclude user's own projects
        ))
        .orderBy(desc(projects.createdAt));
      
      return sharedProjects.map(row => row.projects);
    } catch (error) {
      console.error('Error getting shared projects:', error);
      return [];
    }
  }

  async getDirectorStatistics(): Promise<DirectorAnalytics> {
    const totalDirectors = await this.countDirectors();
    
    // Get available directors from users with director role and profile
    const availableDirectorsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(and(
        eq(users.role, 'director'),
        eq(directorProfiles.availableForWork, true)
      ));
    
    // Get experience level distribution
    const experienceLevelsResult = await db
      .select({
        experienceLevel: directorProfiles.experienceLevel,
        count: sql<number>`count(*)`
      })
      .from(users)
      .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(eq(users.role, 'director'))
      .groupBy(directorProfiles.experienceLevel);
    
    // Get top locations
    const topLocationsResult = await db
      .select({
        location: directorProfiles.location,
        count: sql<number>`count(*)`
      })
      .from(users)
      .leftJoin(directorProfiles, eq(users.id, directorProfiles.userId))
      .where(and(
        eq(users.role, 'director'),
        isNotNull(directorProfiles.location),
        ne(directorProfiles.location, '')
      ))
      .groupBy(directorProfiles.location)
      .orderBy(sql`count(*) DESC`)
      .limit(5);
    
    // Get recent signups (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentSignupsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(and(
        eq(users.role, 'director'),
        gte(users.createdAt, thirtyDaysAgo)
      ));
    
    // Format experience levels as object
    const experienceLevelsObj: Record<string, number> = {};
    experienceLevelsResult.forEach(exp => {
      if (exp.experienceLevel) {
        experienceLevelsObj[exp.experienceLevel] = Number(exp.count);
      }
    });
    
    return {
      totalDirectors,
      availableDirectors: Number(availableDirectorsResult[0]?.count || 0),
      experienceLevels: experienceLevelsObj,
      topLocations: topLocationsResult.map(loc => ({
        location: loc.location,
        count: Number(loc.count)
      })),
      recentSignups: Number(recentSignupsResult[0]?.count || 0)
    };
  }

  async getDirectorById(id: number): Promise<DirectorProfile | undefined> {
    return this.getDirectorProfile(id);
  }

  async updateDirectorById(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined> {
    return this.updateDirectorProfile(id, profile);
  }

  async getPhotographerById(id: number): Promise<PhotographerProfile | undefined> {
    return this.getPhotographerProfile(id);
  }

  async updatePhotographerById(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined> {
    return this.updatePhotographerProfile(id, profile);
  }

  async getEditorById(id: number): Promise<EditorProfile | undefined> {
    return this.getEditorProfile(id);
  }

  async updateEditorById(id: number, profile: Partial<EditorProfile>): Promise<EditorProfile | undefined> {
    return this.updateEditorProfile(id, profile);
  }

  async getCreatorById(id: number): Promise<CreatorProfile | undefined> {
    return this.getCreatorProfile(id);
  }

  async updateCreatorById(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined> {
    return this.updateCreatorProfile(id, profile);
  }

  async getAllCreatorProfiles(): Promise<CreatorProfile[]> {
    return this.getCreatorProfiles();
  }

  async getAllPhotographers(): Promise<PhotographerProfile[]> {
    const result = await db.select().from(photographerProfiles);
    return result;
  }

  async getAllEditors(): Promise<EditorProfile[]> {
    const result = await db.select().from(editorProfiles);
    return result;
  }

  async getAllDirectors(): Promise<DirectorProfile[]> {
    const result = await db.select().from(directorProfiles);
    return result;
  }

  async getAllCreators(): Promise<CreatorProfile[]> {
    const result = await db.select().from(creatorProfiles);
    return result;
  }

  async getCreatorProfileById(id: number): Promise<CreatorProfile | undefined> {
    return this.getCreatorProfile(id);
  }

  async getFeaturedCreatorPortfolio(creatorId: number): Promise<CreatorPortfolioItem[]> {
    return this.getCreatorPortfolioItems(creatorId);
  }

  async getPublicCreatorPackages(creatorId: number): Promise<CreatorContentPackage[]> {
    return this.getCreatorContentPackages(creatorId);
  }

  async getProjectForCreatorMatching(projectId: number): Promise<Project | undefined> {
    return this.getProject(projectId);
  }



  async getCreatorProjectMatchHistory(creatorId: number): Promise<CreatorProjectMatch[]> {
    return this.getCreatorProjectMatches(creatorId);
  }

  async updateCreatorProjectMatchStatus(matchId: number, status: string): Promise<CreatorProjectMatch | undefined> {
    // Update match status by logging the change and returning the existing record
    console.log('Creator project match status update requested:', matchId, status);
    
    // For now, just return the existing match since we need to identify which fields are updatable
    return this.getCreatorProjectMatchById(matchId);
  }

  async getCreatorProjectMatchAnalytics(projectId: number): Promise<CreatorProjectMatch[]> {
    return this.getProjectCreatorMatches(projectId);
  }

  async getCreatorProjectMatchById(matchId: number): Promise<CreatorProjectMatch | undefined> {
    return this.getCreatorProjectMatch(matchId);
  }

  async getLatestCreatorAnalytics(creatorId: number): Promise<CreatorAnalyticsHistory[]> {
    return this.getCreatorAnalyticsHistoryByCreator(creatorId);
  }

  async getCreatorMatches(creatorId: number): Promise<CreatorProjectMatch[]> {
    return this.getCreatorProjectMatches(creatorId);
  }

  async getProjectShortlist(projectId: number): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(shortlists)
        .where(eq(shortlists.projectId, projectId));

      // Get director details separately to avoid complex joins
      const shortlistWithDirectors = await Promise.all(
        result.map(async (shortlistItem) => {
          try {
            const director = await this.getDirectorProfile(shortlistItem.directorId);
            const user = director ? await this.getUser(director.userId) : null;
            
            return {
              ...shortlistItem,
              director: {
                id: shortlistItem.directorId,
                name: user?.name || `Director ${shortlistItem.directorId}`,
                profileImageUrl: user?.profileImageUrl || null,
                photoUrl: user?.profileImageUrl || null,
                location: director?.location || 'Not specified',
                experienceLevel: director?.experienceLevel || 'Not specified'
              }
            };
          } catch (error) {
            console.error(`Error getting director ${shortlistItem.directorId} details:`, error);
            return {
              ...shortlistItem,
              director: {
                id: shortlistItem.directorId,
                name: `Director ${shortlistItem.directorId}`,
                profileImageUrl: null,
                photoUrl: null,
                location: 'Not specified',
                experienceLevel: 'Not specified'
              }
            };
          }
        })
      );

      return shortlistWithDirectors;
    } catch (error) {
      console.error("Error getting project shortlist:", error);
      return [];
    }
  }

  async createAvailabilityCheck(data: InsertAvailabilityCheck): Promise<AvailabilityCheck> {
    try {
      // Ensure required fields are present and properly typed
      const cleanData = {
        projectId: data.projectId,
        directorId: data.directorId,
        role: data.role || "director",
        status: data.status || "pending",
        ...data
      } as typeof availabilityChecks.$inferInsert;
      
      const result = await db.insert(availabilityChecks).values(cleanData).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating availability check:", error);
      throw error;
    }
  }

  async getAvailabilityCheckByProjectAndDirector(projectId: number, directorId: number): Promise<AvailabilityCheck | undefined> {
    try {
      const [check] = await db
        .select()
        .from(availabilityChecks)
        .where(
          and(
            eq(availabilityChecks.projectId, projectId),
            eq(availabilityChecks.directorId, directorId)
          )
        );
      return check;
    } catch (error) {
      console.error("Error getting availability check by project and director:", error);
      return undefined;
    }
  }

  async getAvailabilityCheckByProjectAndTalent(projectId: number, talentId: number, talentType: string): Promise<AvailabilityCheck | undefined> {
    try {
      const [check] = await db
        .select()
        .from(availabilityChecks)
        .where(
          and(
            eq(availabilityChecks.projectId, projectId),
            eq(availabilityChecks.talentId, talentId),
            eq(availabilityChecks.talentType, talentType)
          )
        );
      return check;
    } catch (error) {
      console.error("Error getting availability check by project and talent:", error);
      return undefined;
    }
  }

  async getProjectMatches(projectId: number): Promise<any[]> {
    try {
      const allMatches = [];
      
      // Get director matches
      const directorMatches = await db
        .select({
          talentId: directorProjectMatches.directorId,
          matchScore: directorProjectMatches.matchScore,
          matchReason: directorProjectMatches.matchReason,
          talentType: sql<string>`'director'`,
        })
        .from(directorProjectMatches)
        .where(eq(directorProjectMatches.projectId, projectId));
      
      // Get photographer matches
      const photographerMatches = await db
        .select({
          talentId: photographerProjectMatches.photographerId,
          matchScore: photographerProjectMatches.matchScore,
          matchReason: photographerProjectMatches.matchReason,
          talentType: sql<string>`'photographer'`,
        })
        .from(photographerProjectMatches)
        .where(eq(photographerProjectMatches.projectId, projectId));
      
      // Get editor matches  
      const editorMatches = await db
        .select({
          talentId: editorProjectMatches.editorId,
          matchScore: editorProjectMatches.matchScore,
          matchReason: editorProjectMatches.matchReason,
          talentType: sql<string>`'editor'`,
        })
        .from(editorProjectMatches)
        .where(eq(editorProjectMatches.projectId, projectId));
      
      // Get creator matches
      const creatorMatches = await db
        .select({
          talentId: creatorProjectMatches.creatorId,
          matchScore: creatorProjectMatches.matchScore,
          matchReason: creatorProjectMatches.matchReason,
          talentType: sql<string>`'creator'`,
        })
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, projectId));
      
      allMatches.push(...directorMatches, ...photographerMatches, ...editorMatches, ...creatorMatches);
      
      return allMatches;
    } catch (error) {
      console.error("Error getting project matches:", error);
      return [];
    }
  }

  async getAllAvailabilityResponses(): Promise<AvailabilityCheck[]> {
    try {
      const result = await db
        .select()
        .from(availabilityChecks)
        .orderBy(desc(availabilityChecks.createdAt));

      return result;
    } catch (error) {
      console.error("Error in getAllAvailabilityResponses:", error);
      return [];
    }
  }

  async getSystemSettings(): Promise<SystemSettings[]> {
    return this.getAllSystemSettings();
  }

  // Duplicate method removed - updateUserPassword already defined above

  // Project-related methods needed by controllers
  async getProjectDocuments(projectId: number): Promise<any[]> {
    try {
      const documents = await db
        .select()
        .from(projectDocuments)
        .where(eq(projectDocuments.projectId, projectId));
      return documents;
    } catch (error) {
      console.error('Error fetching project documents:', error);
      return [];
    }
  }

  async createProjectDocument(document: any): Promise<any> {
    try {
      const [createdDocument] = await db
        .insert(projectDocuments)
        .values(document)
        .returning();
      return createdDocument;
    } catch (error) {
      console.error('Error creating project document:', error);
      throw error;
    }
  }

  async deleteProjectDocument(id: number): Promise<void> {
    await db
      .delete(projectDocuments)
      .where(eq(projectDocuments.id, id));
  }

  async getProjectDocument(id: number): Promise<any | undefined> {
    const [document] = await db.select().from(projectDocuments)
      .where(eq(projectDocuments.id, id));
    return document;
  }

  async updateProjectDocument(id: number, updates: Partial<any>): Promise<any | undefined> {
    try {
      const [updatedDocument] = await db
        .update(projectDocuments)
        .set(updates)
        .where(eq(projectDocuments.id, id))
        .returning();
      return updatedDocument;
    } catch (error) {
      console.error('Error updating project document:', error);
      throw error;
    }
  }

  async createAiExtractionAnalytics(data: any): Promise<any> {
    try {
      const [analytics] = await db
        .insert(aiExtractionAnalytics)
        .values(data)
        .returning();
      return analytics;
    } catch (error) {
      console.error('Error creating AI extraction analytics:', error);
      throw error;
    }
  }

  async removeProjectTags(projectId: number): Promise<void> {
    try {
      await db
        .delete(projectTags)
        .where(eq(projectTags.projectId, projectId));
    } catch (error) {
      console.error('Error removing project tags:', error);
      throw error;
    }
  }



  // Tags management methods
  async getTags(): Promise<Tag[]> {
    const allTags = await db.select().from(tags);
    return allTags;
  }

  async getAllTags(): Promise<Tag[]> {
    return this.getTags();
  }

  // Admin dashboard methods
  async getProjectsByStatus(status: string): Promise<Project[]> {
    try {
      // Validate status against allowed enum values
      const allowedStatuses = ['draft', 'pending_review', 'matching', 'availability_check', 'shortlisting', 'selection', 'completed', 'cancelled'];
      if (!allowedStatuses.includes(status)) {
        console.warn('Invalid project status requested:', status);
        return [];
      }
      const allProjects = await db.select().from(projects).where(eq(projects.status, status as any));
      return allProjects;
    } catch (error) {
      console.error('Error getting projects by status:', error);
      return [];
    }
  }

  async countUsers(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users);
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting users:', error);
      return 0;
    }
  }

  async countProjects(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(projects);
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting projects:', error);
      return 0;
    }
  }

  async countActiveProjects(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql<number>`count(*)` })
        .from(projects)
        .where(or(
          eq(projects.status, 'matching'),
          eq(projects.status, 'availability_check'),
          eq(projects.status, 'shortlisting'),
          eq(projects.status, 'selection')
        ));
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting active projects:', error);
      return 0;
    }
  }

  async countDirectors(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'director'));
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting directors:', error);
      return 0;
    }
  }

  async countPhotographers(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'photographer'));
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting photographers:', error);
      return 0;
    }
  }

  async countEditors(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'editor'));
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting editors:', error);
      return 0;
    }
  }

  async countCreators(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'creator'));
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting creators:', error);
      return 0;
    }
  }

  async countAllTalent(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(
        or(
          eq(users.role, 'director'),
          eq(users.role, 'photographer'),
          eq(users.role, 'editor'),
          eq(users.role, 'creator')
        )
      );
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting all talent:', error);
      return 0;
    }
  }

  async countClients(): Promise<number> {
    try {
      const result = await db.select({ count: sql<number>`count(*)` }).from(clientProfiles);
      return Number(result[0]?.count || 0);
    } catch (error) {
      console.error('Error counting clients:', error);
      return 0;
    }
  }

  // Duplicate method removed - countCreators already defined above

  async archiveCreatorProfile(creatorId: number): Promise<User | undefined> {
    // Archive the creator by updating the associated user's status to "archived"
    // First get the creator profile to find the userId
    const [creatorProfile] = await db.select().from(creatorProfiles).where(eq(creatorProfiles.id, creatorId));
    if (!creatorProfile) {
      throw new Error('Creator profile not found');
    }

    // Mark creator profile as archived by updating displayName
    const [updatedProfile] = await db
      .update(creatorProfiles)
      .set({ displayName: creatorProfile.displayName + ' [ARCHIVED]' })
      .where(eq(creatorProfiles.id, creatorId))
      .returning();

    // Return the associated user
    return await this.getUserById(creatorProfile.userId);
  }

  // AI Matching Configuration Methods
  async getAiMatchingConfigurations(projectId: number): Promise<CreatorMatchAnalytics[]> {
    // Return empty array for now - configurations would be stored in a separate table
    return [];
  }

  async getAiMatchingResults(configId: number): Promise<CreatorMatchAnalytics[]> {
    // Return empty array for now - results would be stored in a separate table
    return [];
  }

  // Project Metrics Methods
  async getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined> {
    try {
      const result = await db.select().from(projectMetrics).where(eq(projectMetrics.projectId, projectId)).limit(1);
      return result[0];
    } catch (error) {
      console.error('Error getting project metrics:', error);
      return undefined;
    }
  }

  async getProjectMetricsByProjectId(projectId: number): Promise<ProjectMetrics | undefined> {
    return this.getProjectMetrics(projectId);
  }

  async createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectMetrics> {
    try {
      const result = await db.insert(projectMetrics).values(metrics).returning();
      return result[0];
    } catch (error) {
      console.error('Error creating project metrics:', error);
      throw error;
    }
  }

  async updateProjectMetrics(id: number, updates: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined> {
    try {
      const result = await db.update(projectMetrics).set(updates).where(eq(projectMetrics.id, id)).returning();
      return result[0];
    } catch (error) {
      console.error('Error updating project metrics:', error);
      return undefined;
    }
  }

  // Enhanced Workflow Storage Methods
  // TODO: Implement these methods when workflow tables are added to schema.ts
  async getWorkflowPhases(projectId: number): Promise<WorkflowPhase[]> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('getWorkflowPhases called but workflow tables not implemented');
    return [];
  }

  async updateWorkflowPhase(id: number, updates: Partial<WorkflowPhase>): Promise<WorkflowPhase | undefined> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('updateWorkflowPhase called but workflow tables not implemented');
    return undefined;
  }

  async getProcessNotifications(projectId: number): Promise<ProcessNotification[]> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('getProcessNotifications called but workflow tables not implemented');
    return [];
  }

  async getTalentInterests(projectId: number): Promise<TalentInterest[]> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('getTalentInterests called but workflow tables not implemented');
    return [];
  }

  async getClientSelections(projectId: number): Promise<ClientSelection[]> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('getClientSelections called but workflow tables not implemented');
    return [];
  }

  async getProcessMetrics(projectId: number): Promise<ProcessMetric[]> {
    // Stub implementation - workflow tables not yet in schema
    console.warn('getProcessMetrics called but workflow tables not implemented');
    return [];
  }

  // Duplicate method removed - getProjectShortlist already defined above

  // Duplicate method removed - getProjectTags already defined above

  async getShortlistItem(projectId: number, directorId: number): Promise<Shortlist | undefined> {
    const [item] = await db.select().from(shortlists)
      .where(and(eq(shortlists.projectId, projectId), eq(shortlists.directorId, directorId)));
    return item;
  }

  async addToShortlist(projectId: number, directorId: number): Promise<Shortlist> {
    const data = {
      projectId,
      directorId,
      createdAt: new Date(),
      status: 'active'
    };
    const [newItem] = await db.insert(shortlists).values(data).returning();
    return newItem;
  }

  async removeFromShortlist(projectId: number, directorId: number): Promise<void> {
    await db.delete(shortlists)
      .where(and(eq(shortlists.projectId, projectId), eq(shortlists.directorId, directorId)));
  }

  async generateAutoShortlist(projectId: number): Promise<any[]> {
    // This would typically generate a shortlist based on AI matching scores
    // For now, we'll return an empty array or could be enhanced to use AI matching
    try {
      // Get top matches from AI matching system
      // This is a placeholder implementation
      return [];
    } catch (error) {
      console.error('Error generating auto shortlist:', error);
      return [];
    }
  }

  async updateShortlistSelection(projectId: number, directorId: number, updates: Partial<Shortlist>): Promise<Shortlist | undefined> {
    const [updated] = await db.update(shortlists)
      .set(updates)
      .where(and(eq(shortlists.projectId, projectId), eq(shortlists.directorId, directorId)))
      .returning();
    return updated;
  }

  async searchDirectors(searchTerm: string = ""): Promise<DirectorProfile[]> {
    if (!searchTerm || typeof searchTerm !== 'string') {
      return this.getDirectorProfiles();
    }
    
    // Search in director profiles using correct schema properties
    const allProfiles = await this.getDirectorProfiles();
    const filtered = allProfiles.filter(profile => {
      const searchLower = searchTerm.toLowerCase();
      return (
        profile.location?.toLowerCase().includes(searchLower) ||
        profile.experienceLevel?.toLowerCase().includes(searchLower) ||
        profile.dayRate?.toString().includes(searchLower) ||
        profile.bio?.toLowerCase().includes(searchLower) ||
        profile.nationality?.toLowerCase().includes(searchLower) ||
        profile.territories?.some(territory => territory.toLowerCase().includes(searchLower))
      );
    });
    
    return filtered;
  }

  // Company methods
  async getAllCompanies(): Promise<Company[]> {
    try {
      return db.select().from(companies);
    } catch (error) {
      console.error("Error getting all companies:", error);
      return [];
    }
  }

  async getCompany(id: number): Promise<Company | undefined> {
    try {
      const [company] = await db.select().from(companies).where(eq(companies.id, id));
      return company;
    } catch (error) {
      console.error("Error getting company:", error);
      return undefined;
    }
  }

  async getCompanyByName(name: string): Promise<Company | undefined> {
    try {
      const [company] = await db.select().from(companies).where(eq(companies.name, name));
      return company;
    } catch (error) {
      console.error("Error getting company by name:", error);
      return undefined;
    }
  }

  async getUserCompanies(userId: number): Promise<Company[]> {
    try {
      const memberRecords = await db.select({
        companyId: companyMembers.companyId
      })
      .from(companyMembers)
      .where(eq(companyMembers.userId, userId));

      if (memberRecords.length === 0) {
        return [];
      }

      const companyIds = memberRecords.map(record => record.companyId);

      let companyData;
      if (companyIds.length === 1) {
        companyData = await db.select()
          .from(companies)
          .where(eq(companies.id, companyIds[0]));
      } else {
        companyData = await db.select()
          .from(companies)
          .where(inArray(companies.id, companyIds));
      }

      return companyData;
    } catch (error) {
      console.error("Error getting user companies:", error);
      return [];
    }
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    try {
      const [createdCompany] = await db.insert(companies)
        .values(company as typeof companies.$inferInsert)
        .returning();
      
      return createdCompany;
    } catch (error) {
      console.error("Error creating company:", error);
      throw error;
    }
  }

  async updateCompany(id: number, updates: Partial<InsertCompany>): Promise<Company | undefined> {
    try {
      const [updatedCompany] = await db.update(companies)
        .set(updates)
        .where(eq(companies.id, id))
        .returning();
      return updatedCompany;
    } catch (error) {
      console.error("Error updating company:", error);
      return undefined;
    }
  }

  async getCompanyMembers(companyId: number): Promise<CompanyMember[]> {
    try {
      return db.select().from(companyMembers).where(eq(companyMembers.companyId, companyId));
    } catch (error) {
      console.error("Error getting company members:", error);
      return [];
    }
  }

  async addCompanyMember(member: InsertCompanyMember): Promise<CompanyMember> {
    try {
      const [createdMember] = await db.insert(companyMembers)
        .values(member as typeof companyMembers.$inferInsert)
        .returning();
      
      return createdMember;
    } catch (error) {
      console.error("Error adding company member:", error);
      throw error;
    }
  }

  async removeCompanyMember(userId: number, companyId: number): Promise<boolean> {
    try {
      const result = await db.delete(companyMembers)
        .where(and(eq(companyMembers.userId, userId), eq(companyMembers.companyId, companyId)));
      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error("Error removing company member:", error);
      return false;
    }
  }

  async updateCompanyMemberRole(userId: number, companyId: number, role: string): Promise<CompanyMember | undefined> {
    try {
      const [updatedMember] = await db.update(companyMembers)
        .set({ role })
        .where(and(eq(companyMembers.userId, userId), eq(companyMembers.companyId, companyId)))
        .returning();
      return updatedMember;
    } catch (error) {
      console.error("Error updating company member role:", error);
      return undefined;
    }
  }

  // Team Members methods
  async getTeamMembers(clientProfileId: number): Promise<TeamMember[]> {
    try {
      return db.select().from(teamMembers).where(eq(teamMembers.clientProfileId, clientProfileId));
    } catch (error) {
      console.error("Error getting team members:", error);
      return [];
    }
  }

  async getTeamMember(teamMemberId: number): Promise<TeamMember | undefined> {
    try {
      const [teamMember] = await db.select().from(teamMembers).where(eq(teamMembers.id, teamMemberId));
      return teamMember;
    } catch (error) {
      console.error("Error getting team member:", error);
      return undefined;
    }
  }

  async createTeamMember(data: InsertTeamMember): Promise<TeamMember> {
    try {
      const [createdTeamMember] = await db.insert(teamMembers)
        .values(data as typeof teamMembers.$inferInsert)
        .returning();
      
      return createdTeamMember;
    } catch (error) {
      console.error("Error creating team member:", error);
      throw error;
    }
  }

  async updateTeamMember(teamMemberId: number, updates: Partial<InsertTeamMember>): Promise<TeamMember | undefined> {
    try {
      const [updatedTeamMember] = await db.update(teamMembers)
        .set(updates)
        .where(eq(teamMembers.id, teamMemberId))
        .returning();
      return updatedTeamMember;
    } catch (error) {
      console.error("Error updating team member:", error);
      return undefined;
    }
  }

  async removeTeamMember(teamMemberId: number): Promise<boolean> {
    try {
      const result = await db.delete(teamMembers).where(eq(teamMembers.id, teamMemberId));
      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error("Error removing team member:", error);
      return false;
    }
  }

  async getTeamMemberProjectsData(teamMemberId: number): Promise<any> {
    try {
      // Get team member details
      const teamMember = await this.getTeamMember(teamMemberId);
      if (!teamMember) {
        throw new Error('Team member not found');
      }

      // Get projects associated with the client profile
      const teamProjects = await db.select().from(projects).where(eq(projects.clientId, teamMember.clientProfileId));
      
      return {
        teamMember,
        projects: teamProjects,
        projectCount: teamProjects.length,
        permissions: teamMember.permissions
      };
    } catch (error) {
      console.error("Error getting team member projects data:", error);
      throw error;
    }
  }

  // Portfolio Items Operations
  async getDirectorPortfolioItems(directorId: number): Promise<PortfolioItem[]> {
    try {
      const items = await db.select().from(portfolioItems)
        .where(eq(portfolioItems.directorId, directorId))
        .orderBy(desc(portfolioItems.displayOrder), desc(portfolioItems.featured));
      
      // Drizzle already returns camelCase field names, but ensure proper field mapping
      return items.map(item => ({
        ...item,
        // Ensure thumbnail and image URLs are properly mapped
        thumbnailUrl: item.thumbnailUrl || item.imageUrl || null,
        imageUrl: item.imageUrl || item.thumbnailUrl || null
      }));
    } catch (error) {
      console.error('Error getting director portfolio items:', error);
      return [];
    }
  }

  async createPortfolioItem(data: Omit<PortfolioItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<PortfolioItem> {
    try {
      const [item] = await db
        .insert(portfolioItems)
        .values({
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
      
      return item;
    } catch (error) {
      console.error('Error creating portfolio item:', error);
      throw error;
    }
  }

  async getPortfolioItem(id: number): Promise<PortfolioItem | null> {
    try {
      const [item] = await db
        .select()
        .from(portfolioItems)
        .where(eq(portfolioItems.id, id))
        .limit(1);
      
      return item || undefined;
    } catch (error) {
      console.error('Error getting portfolio item:', error);
      throw error;
    }
  }

  async updatePortfolioItem(id: number, data: Partial<PortfolioItem>): Promise<PortfolioItem> {
    try {
      const [item] = await db
        .update(portfolioItems)
        .set({
          ...data,
          updatedAt: new Date()
        })
        .where(eq(portfolioItems.id, id))
        .returning();
      
      return item;
    } catch (error) {
      console.error('Error updating portfolio item:', error);
      throw error;
    }
  }

  async deletePortfolioItem(id: number): Promise<void> {
    try {
      await db
        .delete(portfolioItems)
        .where(eq(portfolioItems.id, id));
    } catch (error) {
      console.error('Error deleting portfolio item:', error);
      throw error;
    }
  }

  async getEditorPortfolioItems(editorId: number): Promise<EditorPortfolioItem[]> {
    try {
      const items = await db.select().from(editorPortfolioItems)
        .where(eq(editorPortfolioItems.editorId, editorId))
        .orderBy(desc(editorPortfolioItems.displayOrder), desc(editorPortfolioItems.featured));
      
      // Return items with proper URL fallback logic to match director pattern
      return items.map(item => ({
        ...item,
        // Ensure thumbnail and image URLs are properly mapped with fallback logic
        thumbnailUrl: item.thumbnailUrl || item.imageUrl || null,
        imageUrl: item.imageUrl || item.thumbnailUrl || null
      }));
    } catch (error) {
      console.error('Error getting editor portfolio items:', error);
      return [];
    }
  }

  async getEditorPortfolioItem(itemId: number): Promise<EditorPortfolioItem | null> {
    try {
      const [item] = await db
        .select()
        .from(editorPortfolioItems)
        .where(eq(editorPortfolioItems.id, itemId))
        .limit(1);
      
      return item || undefined;
    } catch (error) {
      console.error('Error getting editor portfolio item:', error);
      throw error;
    }
  }

  async addEditorPortfolioItem(data: any): Promise<EditorPortfolioItem> {
    try {
      const [item] = await db
        .insert(editorPortfolioItems)
        .values(data)
        .returning();
      
      return item;
    } catch (error) {
      console.error('Error adding editor portfolio item:', error);
      throw error;
    }
  }

  async updateEditorPortfolioItem(itemId: number, data: any): Promise<EditorPortfolioItem | null> {
    try {
      const [item] = await db
        .update(editorPortfolioItems)
        .set(data)
        .where(eq(editorPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating editor portfolio item:', error);
      throw error;
    }
  }

  async updateEditorPortfolioItemOrder(itemId: number, displayOrder: number): Promise<void> {
    try {
      await db
        .update(editorPortfolioItems)
        .set({ displayOrder })
        .where(eq(editorPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error updating editor portfolio item order:', error);
      throw error;
    }
  }

  async updateEditorPortfolioItemFeatured(itemId: number, featured: boolean): Promise<EditorPortfolioItem | null> {
    try {
      const [item] = await db
        .update(editorPortfolioItems)
        .set({ featured })
        .where(eq(editorPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating editor portfolio item featured status:', error);
      throw error;
    }
  }

  async deleteEditorPortfolioItem(itemId: number): Promise<void> {
    try {
      await db
        .delete(editorPortfolioItems)
        .where(eq(editorPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error deleting editor portfolio item:', error);
      throw error;
    }
  }

  async getPhotographerPortfolioItems(photographerId: number): Promise<PhotographerPortfolioItem[]> {
    try {
      const items = await db.select().from(photographerPortfolioItems)
        .where(eq(photographerPortfolioItems.photographerId, photographerId))
        .orderBy(desc(photographerPortfolioItems.displayOrder), desc(photographerPortfolioItems.featured));
      
      // Return items without aggressive URL transformation to prevent Object Storage conflicts
      return items.map(item => ({
        ...item,
        // Preserve original URLs without modification to avoid breaking Object Storage or external URLs
        imageUrl: item.imageUrl,
        thumbnailUrl: item.thumbnailUrl
      }));
    } catch (error) {
      console.error('Error getting photographer portfolio items:', error);
      return [];
    }
  }

  async createPhotographerPortfolioItem(data: any): Promise<PhotographerPortfolioItem> {
    try {
      const [item] = await db
        .insert(photographerPortfolioItems)
        .values(data)
        .returning();
      
      return item;
    } catch (error) {
      console.error('Error creating photographer portfolio item:', error);
      throw error;
    }
  }

  async getPhotographerPortfolioItem(itemId: number): Promise<PhotographerPortfolioItem | null> {
    try {
      const [item] = await db
        .select()
        .from(photographerPortfolioItems)
        .where(eq(photographerPortfolioItems.id, itemId))
        .limit(1);
      
      return item || undefined;
    } catch (error) {
      console.error('Error getting photographer portfolio item:', error);
      throw error;
    }
  }

  async updatePhotographerPortfolioItem(itemId: number, data: any): Promise<PhotographerPortfolioItem | null> {
    try {
      const [item] = await db
        .update(photographerPortfolioItems)
        .set(data)
        .where(eq(photographerPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating photographer portfolio item:', error);
      throw error;
    }
  }

  async updatePhotographerPortfolioItemOrder(itemId: number, displayOrder: number): Promise<void> {
    try {
      await db
        .update(photographerPortfolioItems)
        .set({ displayOrder })
        .where(eq(photographerPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error updating photographer portfolio item order:', error);
      throw error;
    }
  }

  async updatePhotographerPortfolioItemFeatured(itemId: number, featured: boolean): Promise<PhotographerPortfolioItem | null> {
    try {
      const [item] = await db
        .update(photographerPortfolioItems)
        .set({ featured })
        .where(eq(photographerPortfolioItems.id, itemId))
        .returning();
      
      return item || null;
    } catch (error) {
      console.error('Error updating photographer portfolio item featured status:', error);
      throw error;
    }
  }

  async deletePhotographerPortfolioItem(itemId: number): Promise<void> {
    try {
      await db
        .delete(photographerPortfolioItems)
        .where(eq(photographerPortfolioItems.id, itemId));
    } catch (error) {
      console.error('Error deleting photographer portfolio item:', error);
      throw error;
    }
  }

  // Project Tag Operations
  async addProjectTag(projectId: number, tagId: number): Promise<ProjectTag> {
    try {
      const [result] = await db
        .insert(projectTags)
        .values({
          projectId,
          tagId,
        })
        .returning();
      return result;
    } catch (error) {
      console.error("Error adding project tag:", error);
      throw error;
    }
  }

  async removeProjectTag(projectId: number, tagId: number): Promise<boolean> {
    try {
      const result = await db
        .delete(projectTags)
        .where(and(eq(projectTags.projectId, projectId), eq(projectTags.tagId, tagId)));
      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error("Error removing project tag:", error);
      return false;
    }
  }

  async getProjectTags(projectId: number): Promise<Tag[]> {
    try {
      const result = await db
        .select({
          id: tags.id,
          name: tags.name,
          category: tags.category,
          type: tags.type,
          visibilityRoles: tags.visibilityRoles
        })
        .from(projectTags)
        .innerJoin(tags, eq(projectTags.tagId, tags.id))
        .where(eq(projectTags.projectId, projectId));
      return result;
    } catch (error) {
      console.error("Error getting project tags:", error);
      return [];
    }
  }

  async getRecentClients(limit: number = 10): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: clientProfiles.id,
          userId: users.id,
          name: users.name,
          email: users.email,
          companyName: clientProfiles.companyName,
          industry: clientProfiles.industry,
          createdAt: users.createdAt,
          profileImageUrl: users.profileImageUrl,
        })
        .from(clientProfiles)
        .innerJoin(users, eq(clientProfiles.userId, users.id))
        .where(eq(users.status, 'active'))
        .orderBy(desc(users.createdAt))
        .limit(limit);
      return result;
    } catch (error) {
      console.error("Error getting recent clients:", error);
      return [];
    }
  }

  async getRecentProjects(limit: number = 10): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: projects.id,
          title: projects.title,
          status: projects.status,
          budgetMin: projects.budgetMin,
          budgetMax: projects.budgetMax,
          createdAt: projects.createdAt,
          clientName: users.name,
          companyName: clientProfiles.companyName,
        })
        .from(projects)
        .innerJoin(clientProfiles, eq(projects.clientId, clientProfiles.id))
        .innerJoin(users, eq(clientProfiles.userId, users.id))
        .orderBy(desc(projects.createdAt))
        .limit(limit);
      return result;
    } catch (error) {
      console.error("Error getting recent projects:", error);
      return [];
    }
  }

  async removeAllProjectTags(projectId: number): Promise<boolean> {
    try {
      const result = await db
        .delete(projectTags)
        .where(eq(projectTags.projectId, projectId));
      return true;
    } catch (error) {
      console.error("Error removing all project tags:", error);
      return false;
    }
  }

  async deleteProject(projectId: number): Promise<boolean> {
    try {
      // First delete all related records to avoid foreign key constraints
      console.log(`🗑️ Cascading delete for project ${projectId}...`);
      
      // Delete project documents
      console.log(`🗑️ Deleting project documents for project ${projectId}...`);
      await db.delete(projectDocuments).where(eq(projectDocuments.projectId, projectId));
      
      // Delete project tags
      console.log(`🗑️ Deleting project tags for project ${projectId}...`);
      await this.removeAllProjectTags(projectId);
      
      // Delete any other related records that might exist
      // Note: Add more cascade deletions here as needed for other tables
      
      // Finally delete the project itself
      console.log(`🗑️ Deleting project ${projectId}...`);
      const result = await db
        .delete(projects)
        .where(eq(projects.id, projectId));
      
      const success = result.rowCount ? result.rowCount > 0 : false;
      if (success) {
        console.log(`✅ Successfully deleted project ${projectId} with cascade`);
      }
      return success;
    } catch (error) {
      console.error("Error deleting project:", error);
      return false;
    }
  }

  // Talent Contact Inquiries
  async createTalentContactInquiry(inquiry: InsertTalentContactInquiry): Promise<TalentContactInquiry> {
    try {
      const [newInquiry] = await db
        .insert(talentContactInquiries)
        .values(inquiry as typeof talentContactInquiries.$inferInsert)
        .returning();
      return newInquiry;
    } catch (error) {
      console.error("Error creating talent contact inquiry:", error);
      throw error;
    }
  }

  async getTalentContactInquiries(talentId?: number, talentType?: string): Promise<TalentContactInquiry[]> {
    try {
      let query = db.select().from(talentContactInquiries);
      
      if (talentId) {
        query = query.where(eq(talentContactInquiries.talentId, talentId));
      }
      
      if (talentType) {
        query = query.where(eq(talentContactInquiries.talentType, talentType));
      }
      
      return await query.orderBy(desc(talentContactInquiries.createdAt));
    } catch (error) {
      console.error("Error getting talent contact inquiries:", error);
      throw error;
    }
  }

  async getTalentContactInquiryById(id: number): Promise<TalentContactInquiry | undefined> {
    try {
      const [inquiry] = await db
        .select()
        .from(talentContactInquiries)
        .where(eq(talentContactInquiries.id, id));
      return inquiry;
    } catch (error) {
      console.error("Error getting talent contact inquiry by ID:", error);
      throw error;
    }
  }

  async updateTalentContactInquiryStatus(id: number, status: "new" | "contacted" | "in_discussion" | "closed"): Promise<boolean> {
    try {
      const result = await db
        .update(talentContactInquiries)
        .set({ status, updatedAt: new Date() })
        .where(eq(talentContactInquiries.id, id));
      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error("Error updating talent contact inquiry status:", error);
      throw error;
    }
  }

  // Enhanced questionnaire database methods
  async getDirectorQuestionnaire(directorId: number): Promise<any> {
    try {
      const result = await db
        .select()
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);
      return result[0] || null;
    } catch (error) {
      console.error("Error getting director questionnaire:", error);
      throw error;
    }
  }

  async createDirectorQuestionnaire(data: any): Promise<any> {
    try {
      const result = await db.insert(directorQuestionnaires).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director questionnaire:", error);
      throw error;
    }
  }

  async updateDirectorCreativeStyle(recordId: number, data: any): Promise<any> {
    try {
      console.log('🔍 updateDirectorCreativeStyle - recordId:', recordId, 'data:', JSON.stringify(data, null, 2));
      
      const result = await db
        .update(directorCreativeStyles)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(directorCreativeStyles.id, recordId))
        .returning();
      
      console.log('🔍 updateDirectorCreativeStyle - update result:', JSON.stringify(result, null, 2));
      
      if (!result[0]) {
        throw new Error(`DirectorCreativeStyle with id ${recordId} not found`);
      }
      
      return result[0];
    } catch (error) {
      console.error("Error updating director creative style:", error);
      throw error;
    }
  }

  async createDirectorCreativeStyle(data: any): Promise<any> {
    try {
      const result = await db.insert(directorCreativeStyles).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director creative style:", error);
      throw error;
    }
  }

  async updateDirectorProjectPreference(directorId: number, data: any): Promise<boolean> {
    try {
      const existing = await db
        .select()
        .from(directorProjectPreferences)
        .where(eq(directorProjectPreferences.directorId, directorId))
        .limit(1);
      
      if (existing.length > 0) {
        await db
          .update(directorProjectPreferences)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(directorProjectPreferences.directorId, directorId));
      } else {
        await db.insert(directorProjectPreferences).values({ ...data, directorId });
      }
      return true;
    } catch (error) {
      console.error("Error updating director project preference:", error);
      throw error;
    }
  }

  async createDirectorProjectPreference(data: any): Promise<any> {
    try {
      const result = await db.insert(directorProjectPreferences).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director project preference:", error);
      throw error;
    }
  }

  async getDirectorWorkingStyle(directorId: number): Promise<any> {
    try {
      // First try modern JSONB approach
      const questionnaire = await db
        .select({ workingStyleData: directorQuestionnaires.workingStyleData })
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);
      
      if (questionnaire[0]?.workingStyleData) {
        return questionnaire[0].workingStyleData;
      }
      
      // Fallback to old normalized table approach
      const result = await db
        .select()
        .from(directorWorkingStyles)
        .where(eq(directorWorkingStyles.directorId, directorId))
        .limit(1);
      
      return result[0] || undefined;
    } catch (error) {
      console.error("Error getting director working style:", error);
      throw error;
    }
  }

  async updateDirectorWorkingStyle(directorId: number, data: any): Promise<boolean> {
    try {
      const existing = await db
        .select()
        .from(directorWorkingStyles)
        .where(eq(directorWorkingStyles.directorId, directorId))
        .limit(1);
      
      if (existing.length > 0) {
        await db
          .update(directorWorkingStyles)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(directorWorkingStyles.directorId, directorId));
      } else {
        await db.insert(directorWorkingStyles).values({ ...data, directorId });
      }
      return true;
    } catch (error) {
      console.error("Error updating director working style:", error);
      throw error;
    }
  }

  async createDirectorWorkingStyle(data: any): Promise<any> {
    try {
      const result = await db.insert(directorWorkingStyles).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director working style:", error);
      throw error;
    }
  }

  async getDirectorCareerFocus(directorId: number): Promise<any> {
    try {
      // Use modern JSONB approach like working style
      const [questionnaire] = await db
        .select()
        .from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId))
        .limit(1);
      
      if (questionnaire?.careerFocusData) {
        return questionnaire.careerFocusData;
      }
      
      // Fallback to old normalized table approach
      const result = await db
        .select()
        .from(directorCareerFocus)
        .where(eq(directorCareerFocus.directorId, directorId))
        .limit(1);
      
      return result[0] || null;
    } catch (error) {
      console.error("Error getting director career focus:", error);;
      throw error;
    }
  }

  async updateDirectorCareerFocus(directorId: number, data: any): Promise<boolean> {
    try {
      const existing = await db
        .select()
        .from(directorCareerFocus)
        .where(eq(directorCareerFocus.directorId, directorId))
        .limit(1);
      
      if (existing.length > 0) {
        await db
          .update(directorCareerFocus)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(directorCareerFocus.directorId, directorId));
      } else {
        await db.insert(directorCareerFocus).values({ ...data, directorId });
      }
      return true;
    } catch (error) {
      console.error("Error updating director career focus:", error);
      throw error;
    }
  }

  async createDirectorCareerFocus(data: any): Promise<any> {
    try {
      const result = await db.insert(directorCareerFocus).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director career focus:", error);
      throw error;
    }
  }

  async updateDirectorOpenEndedResponses(directorId: number, data: any): Promise<boolean> {
    try {
      const existing = await db
        .select()
        .from(directorOpenEndedResponses)
        .where(eq(directorOpenEndedResponses.directorId, directorId))
        .limit(1);
      
      if (existing.length > 0) {
        await db
          .update(directorOpenEndedResponses)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(directorOpenEndedResponses.directorId, directorId));
      } else {
        await db.insert(directorOpenEndedResponses).values({ ...data, directorId });
      }
      return true;
    } catch (error) {
      console.error("Error updating director open ended responses:", error);
      throw error;
    }
  }

  async createDirectorOpenEndedResponses(data: any): Promise<any> {
    try {
      const result = await db.insert(directorOpenEndedResponses).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director open ended responses:", error);
      throw error;
    }
  }

  // Director Basic Info methods
  async getDirectorBasicInfo(directorId: number): Promise<DirectorBasicInfo | undefined> {
    try {
      const result = await db.select()
        .from(directorBasicInfo)
        .where(eq(directorBasicInfo.directorId, directorId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error("Error getting director basic info:", error);
      throw error;
    }
  }

  async createDirectorBasicInfo(data: InsertDirectorBasicInfo): Promise<DirectorBasicInfo> {
    try {
      const result = await db.insert(directorBasicInfo).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating director basic info:", error);
      throw error;
    }
  }

  async updateDirectorBasicInfo(id: number, data: Partial<InsertDirectorBasicInfo>): Promise<DirectorBasicInfo> {
    try {
      const result = await db.update(directorBasicInfo)
        .set(data)
        .where(eq(directorBasicInfo.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error("Error updating director basic info:", error);
      throw error;
    }
  }

  // === PHOTOGRAPHER QUESTIONNAIRE METHODS ===

  async getCompletePhotographerQuestionnaireData(userId: number): Promise<any> {
    try {
      const photographerProfile = await this.getPhotographerProfileByUserId(userId);
      if (!photographerProfile) {
        throw new Error("Photographer not found");
      }
      
      const photographerId = photographerProfile.id;
      console.log(`🔍 Backend - Getting questionnaire data for photographer ${photographerId}`);

      const [questionnaire, basicInfo, creativeStyle, user] = await Promise.all([
        db.select({
          id: photographerQuestionnaires.id,
          photographerId: photographerQuestionnaires.photographerId,
          basicInfoId: photographerQuestionnaires.basicInfoId,
          creativeStyleId: photographerQuestionnaires.creativeStyleId,
          projectPreferenceId: photographerQuestionnaires.projectPreferenceId,
          workingStyleId: photographerQuestionnaires.workingStyleId,
          careerFocusId: photographerQuestionnaires.careerFocusId,
          openEndedResponseId: photographerQuestionnaires.openEndedResponseId,
          professionalLinksData: photographerQuestionnaires.professionalLinksData,
          creativeStyleData: photographerQuestionnaires.creativeStyleData,
          projectPreferencesData: photographerQuestionnaires.projectPreferencesData,
          workingStyleData: photographerQuestionnaires.workingStyleData,
          careerFocusData: photographerQuestionnaires.careerFocusData,
          availabilityData: photographerQuestionnaires.availabilityData,
          openEndedData: photographerQuestionnaires.openEndedData,
          completedAt: photographerQuestionnaires.completedAt,
          updatedAt: photographerQuestionnaires.updatedAt,
          completionPercentage: photographerQuestionnaires.completionPercentage,
          embeddings: photographerQuestionnaires.embeddings
        }).from(photographerQuestionnaires).where(eq(photographerQuestionnaires.photographerId, photographerId)).limit(1),
        db.select().from(photographerBasicInfo).where(eq(photographerBasicInfo.photographerId, photographerId)).limit(1),
        this.getPhotographerCreativeStyle(photographerId).then(result => result || null),
        this.getUserById(userId),
      ]);

      // Map database fields to frontend camelCase format with auto-population from user profile
      let mappedBasicInfo = null;
      if (basicInfo[0] || user) {
        mappedBasicInfo = {
          // Auto-populate from user profile if questionnaire field is empty
          fullName: basicInfo[0]?.fullName || user?.name || "",
          email: basicInfo[0]?.email || user?.email || "",
          phone: basicInfo[0]?.phone || photographerProfile?.phoneNumber || "",
          city: basicInfo[0]?.city || photographerProfile?.homeBaseCity || "",
          country: basicInfo[0]?.country || photographerProfile?.homeBaseCountry || "",
          profilePhoto: basicInfo[0]?.profilePhoto || "",
          eligibleUS: basicInfo[0]?.eligibleUS ?? undefined,
          eligibilityDetails: basicInfo[0]?.eligibilityDetails || "",
          // Auto-populate yearsExperience from profile experienceLevel to avoid duplication
          yearsExperience: basicInfo[0]?.yearsExperience || photographerProfile?.experienceLevel || "",
          currentlyRepresented: basicInfo[0]?.currentlyRepresented ?? undefined,
          representationDetails: basicInfo[0]?.representationDetails || "",
          unionAffiliations: basicInfo[0]?.unionAffiliations || ""
        };
      }

      const questionnaireData = questionnaire.length > 0 ? questionnaire[0] : { photographerId };
      
      // Map creative style data from JSONB field if available
      let creativeStyleFromData = null;
      if (questionnaire.length > 0 && (questionnaireData as any).creativeStyleData) {
        creativeStyleFromData = (questionnaireData as any).creativeStyleData;
      }

      return {
        questionnaire: questionnaireData,
        basicInfo: mappedBasicInfo,
        creativeStyle: creativeStyleFromData || creativeStyle,
        photographerId
      };
    } catch (error) {
      console.error("Error getting complete photographer questionnaire data:", error);
      throw error;
    }
  }

  async getPhotographerCreativeStyle(photographerId: number): Promise<any> {
    try {
      const result = await db.select()
        .from(photographerCreativeStyles)
        .where(eq(photographerCreativeStyles.photographerId, photographerId))
        .limit(1);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error("Error getting photographer creative style:", error);
      throw error;
    }
  }

  async updatePhotographerQuestionnaire(photographerId: number, data: any): Promise<any> {
    try {
      const existing = await db.select()
        .from(photographerQuestionnaires)
        .where(eq(photographerQuestionnaires.photographerId, photographerId))
        .limit(1);
      
      if (existing.length > 0) {
        const [updated] = await db.update(photographerQuestionnaires)
          .set({ 
            ...data, 
            updatedAt: new Date(),
            completionPercentage: data.completionPercentage || existing[0].completionPercentage
          })
          .where(eq(photographerQuestionnaires.photographerId, photographerId))
          .returning();
        return updated;
      } else {
        const [created] = await db.insert(photographerQuestionnaires)
          .values({ ...data, photographerId })
          .returning();
        return created;
      }
    } catch (error) {
      console.error("Error updating photographer questionnaire:", error);
      throw error;
    }
  }

  async getPhotographerBasicInfo(photographerId: number): Promise<PhotographerBasicInfo | undefined> {
    try {
      const result = await db.select()
        .from(photographerBasicInfo)
        .where(eq(photographerBasicInfo.photographerId, photographerId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error("Error getting photographer basic info:", error);
      throw error;
    }
  }

  async createPhotographerBasicInfo(data: InsertPhotographerBasicInfo): Promise<PhotographerBasicInfo> {
    try {
      const result = await db.insert(photographerBasicInfo).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating photographer basic info:", error);
      throw error;
    }
  }

  async updatePhotographerBasicInfo(id: number, data: Partial<InsertPhotographerBasicInfo>): Promise<PhotographerBasicInfo> {
    try {
      const result = await db.update(photographerBasicInfo)
        .set(data)
        .where(eq(photographerBasicInfo.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error("Error updating photographer basic info:", error);
      throw error;
    }
  }

  async updatePhotographerCreativeStyle(recordId: number, data: any): Promise<any> {
    try {
      const result = await db
        .update(photographerCreativeStyles)
        .set(data)
        .where(eq(photographerCreativeStyles.id, recordId))
        .returning();

      if (!result.length) {
        throw new Error(`PhotographerCreativeStyle with id ${recordId} not found`);
      }
      return result[0];
    } catch (error) {
      console.error("Error updating photographer creative style:", error);
      throw error;
    }
  }

  async createPhotographerCreativeStyle(data: any): Promise<any> {
    try {
      const result = await db.insert(photographerCreativeStyles).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating photographer creative style:", error);
      throw error;
    }
  }

  // === EDITOR QUESTIONNAIRE METHODS ===

  async getCompleteEditorQuestionnaireData(userId: number): Promise<any> {
    try {
      const editorProfile = await this.getEditorProfileByUserId(userId);
      if (!editorProfile) {
        throw new Error("Editor not found");
      }
      
      const editorId = editorProfile.id;
      console.log(`🔍 Backend - Getting questionnaire data for editor ${editorId}`);

      const [questionnaire, basicInfo, creativeStyle, user] = await Promise.all([
        db.select({
          id: editorQuestionnaires.id,
          editorId: editorQuestionnaires.editorId,
          basicInfoId: editorQuestionnaires.basicInfoId,
          creativeStyleId: editorQuestionnaires.creativeStyleId,
          projectPreferenceId: editorQuestionnaires.projectPreferenceId,
          workingStyleId: editorQuestionnaires.workingStyleId,
          careerFocusId: editorQuestionnaires.careerFocusId,
          openEndedResponseId: editorQuestionnaires.openEndedResponseId,
          professionalLinksData: editorQuestionnaires.professionalLinksData,
          creativeStyleData: editorQuestionnaires.creativeStyleData,
          projectPreferencesData: editorQuestionnaires.projectPreferencesData,
          workingStyleData: editorQuestionnaires.workingStyleData,
          careerFocusData: editorQuestionnaires.careerFocusData,
          availabilityData: editorQuestionnaires.availabilityData,
          openEndedData: editorQuestionnaires.openEndedData,
          completedAt: editorQuestionnaires.completedAt,
          updatedAt: editorQuestionnaires.updatedAt,
          completionPercentage: editorQuestionnaires.completionPercentage,
          embeddings: editorQuestionnaires.embeddings
        }).from(editorQuestionnaires).where(eq(editorQuestionnaires.editorId, editorId)).limit(1),
        db.select().from(editorBasicInfo).where(eq(editorBasicInfo.editorId, editorId)).limit(1),
        this.getEditorCreativeStyle(editorId).then(result => result || null),
        this.getUserById(userId),
      ]);

      // Map database fields to frontend camelCase format with auto-population from user profile (matching director/creator pattern)
      let mappedBasicInfo = null;
      if (basicInfo[0] || user) {
        mappedBasicInfo = {
          // Auto-populate from user profile if questionnaire field is empty
          fullName: basicInfo[0]?.fullName || user?.name || "",
          email: basicInfo[0]?.email || user?.email || "",
          phone: basicInfo[0]?.phone || editorProfile?.phoneNumber || "",
          city: basicInfo[0]?.city || editorProfile?.homeBaseCity || "",
          country: basicInfo[0]?.country || editorProfile?.homeBaseCountry || "",
          profilePhoto: basicInfo[0]?.profilePhoto || "",
          eligibleUS: basicInfo[0]?.eligibleUS ?? undefined,
          eligibilityDetails: basicInfo[0]?.eligibilityDetails || "",
          // Auto-populate yearsExperience from profile experienceLevel to avoid duplication
          yearsExperience: basicInfo[0]?.yearsExperience || editorProfile?.experienceLevel || "",
          currentlyRepresented: basicInfo[0]?.currentlyRepresented ?? undefined,
          representationDetails: basicInfo[0]?.representationDetails || "",
          unionAffiliations: basicInfo[0]?.unionAffiliations || ""
        };
      }

      const questionnaireData = questionnaire.length > 0 ? questionnaire[0] : { editorId };
      
      // Map creative style data from JSONB field if available
      let creativeStyleFromData = null;
      if (questionnaire.length > 0 && (questionnaireData as any).creativeStyleData) {
        creativeStyleFromData = (questionnaireData as any).creativeStyleData;
      }

      console.log('🔍 Raw editor questionnaire data from storage:', JSON.stringify({ 
        questionnaire: questionnaireData, 
        basicInfo: mappedBasicInfo, 
        creativeStyle 
      }, null, 2));

      console.log('🔍 Final editor response data structure:', JSON.stringify({
        questionnaire: questionnaireData,
        basicInfo: mappedBasicInfo,
        creativeStyle: creativeStyleFromData || creativeStyle,
        editorId
      }, null, 2));

      return {
        questionnaire: questionnaireData,
        basicInfo: mappedBasicInfo,
        creativeStyle: creativeStyleFromData || creativeStyle,
        editorId
      };
    } catch (error) {
      console.error("Error getting complete editor questionnaire data:", error);
      throw error;
    }
  }

  async getEditorCreativeStyle(editorId: number): Promise<any> {
    try {
      const result = await db.select()
        .from(editorCreativeStyles)
        .where(eq(editorCreativeStyles.editorId, editorId))
        .limit(1);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error("Error getting editor creative style:", error);
      throw error;
    }
  }

  // Missing editor questionnaire methods
  async getEditorQuestionnaire(editorId: number): Promise<any> {
    try {
      const result = await db.select()
        .from(editorQuestionnaires)
        .where(eq(editorQuestionnaires.editorId, editorId))
        .limit(1);
      return result.length > 0 ? result[0] : null;
    } catch (error) {
      console.error("Error getting editor questionnaire:", error);
      throw error;
    }
  }

  async createEditorQuestionnaire(data: any): Promise<any> {
    try {
      const [created] = await db.insert(editorQuestionnaires)
        .values(data)
        .returning();
      return created;
    } catch (error) {
      console.error("Error creating editor questionnaire:", error);
      throw error;
    }
  }

  async updateEditorQuestionnaire(editorId: number, data: any): Promise<any> {
    try {
      const existing = await db.select()
        .from(editorQuestionnaires)
        .where(eq(editorQuestionnaires.editorId, editorId))
        .limit(1);
      
      if (existing.length > 0) {
        const [updated] = await db.update(editorQuestionnaires)
          .set({ 
            ...data, 
            updatedAt: new Date(),
            completionPercentage: data.completionPercentage || existing[0].completionPercentage
          })
          .where(eq(editorQuestionnaires.editorId, editorId))
          .returning();
        return updated;
      } else {
        const [created] = await db.insert(editorQuestionnaires)
          .values({ ...data, editorId })
          .returning();
        return created;
      }
    } catch (error) {
      console.error("Error updating editor questionnaire:", error);
      throw error;
    }
  }

  async getEditorBasicInfo(editorId: number): Promise<EditorBasicInfo | undefined> {
    try {
      const result = await db.select()
        .from(editorBasicInfo)
        .where(eq(editorBasicInfo.editorId, editorId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error("Error getting editor basic info:", error);
      throw error;
    }
  }

  async createEditorBasicInfo(data: InsertEditorBasicInfo): Promise<EditorBasicInfo> {
    try {
      const result = await db.insert(editorBasicInfo).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating editor basic info:", error);
      throw error;
    }
  }

  async updateEditorBasicInfo(id: number, data: Partial<InsertEditorBasicInfo>): Promise<EditorBasicInfo> {
    try {
      const result = await db.update(editorBasicInfo)
        .set(data)
        .where(eq(editorBasicInfo.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error("Error updating editor basic info:", error);
      throw error;
    }
  }

  async updateEditorCreativeStyle(recordId: number, data: any): Promise<any> {
    try {
      const result = await db
        .update(editorCreativeStyles)
        .set(data)
        .where(eq(editorCreativeStyles.id, recordId))
        .returning();

      if (!result.length) {
        throw new Error(`EditorCreativeStyle with id ${recordId} not found`);
      }
      return result[0];
    } catch (error) {
      console.error("Error updating editor creative style:", error);
      throw error;
    }
  }

  async createEditorCreativeStyle(data: any): Promise<any> {
    try {
      const result = await db.insert(editorCreativeStyles).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating editor creative style:", error);
      throw error;
    }
  }

  // === CREATOR QUESTIONNAIRE METHODS ===

  async getCompleteCreatorQuestionnaireData(userId: number): Promise<any> {
    try {
      const creatorProfile = await this.getCreatorProfileByUserId(userId);
      if (!creatorProfile) {
        throw new Error("Creator not found");
      }
      
      const creatorId = creatorProfile.id;
      console.log(`🔍 Backend - Getting questionnaire data for creator ${creatorId}`);

      const [questionnaire, basicInfo] = await Promise.all([
        db.select({
          id: creatorQuestionnaires.id,
          creatorId: creatorQuestionnaires.creatorId,
          basicInfoId: creatorQuestionnaires.basicInfoId,
          professionalLinksData: creatorQuestionnaires.professionalLinksData,
          creativeStyleData: creatorQuestionnaires.creativeStyleData,
          projectPreferencesData: creatorQuestionnaires.projectPreferencesData,
          workingStyleData: creatorQuestionnaires.workingStyleData,
          careerFocusData: creatorQuestionnaires.careerFocusData,
          availabilityData: creatorQuestionnaires.availabilityData,
          openEndedData: creatorQuestionnaires.openEndedData,
          completedAt: creatorQuestionnaires.completedAt,
          updatedAt: creatorQuestionnaires.updatedAt,
          completionPercentage: creatorQuestionnaires.completionPercentage,
          embeddings: creatorQuestionnaires.embeddings
        }).from(creatorQuestionnaires).where(eq(creatorQuestionnaires.creatorId, creatorId)).limit(1),
        db.select().from(creatorBasicInfo).where(eq(creatorBasicInfo.creatorId, creatorId)).limit(1),
      ]);

      // Get user profile data to auto-populate duplicate fields (matching director pattern)
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      // Map database fields to frontend camelCase format with auto-population from user profile
      let mappedBasicInfo = null;
      if (basicInfo[0] || user) {
        mappedBasicInfo = {
          // Auto-populate from user profile if questionnaire field is empty
          fullName: basicInfo[0]?.fullName || user?.name || "",
          email: basicInfo[0]?.email || user?.email || "",
          phone: basicInfo[0]?.phone || creatorProfile?.phoneNumber || "",
          city: basicInfo[0]?.city || creatorProfile?.homeBaseCity || "",
          country: basicInfo[0]?.country || creatorProfile?.homeBaseCountry || "",
          profilePhoto: basicInfo[0]?.profilePhoto || "",
          eligibleUS: basicInfo[0]?.eligibleUS ?? undefined,
          eligibilityDetails: basicInfo[0]?.eligibilityDetails || "",
          // Auto-populate yearsExperience from profile experienceLevel to avoid duplication
          yearsExperience: basicInfo[0]?.yearsExperience || creatorProfile?.experienceLevel || "",
          currentlyRepresented: basicInfo[0]?.currentlyRepresented ?? undefined,
          representationDetails: basicInfo[0]?.representationDetails || "",
          unionAffiliations: basicInfo[0]?.unionAffiliations || ""
        };
      }

      const questionnaireData = questionnaire.length > 0 ? questionnaire[0] : { creatorId };
      
      // Map creative style data from JSONB field if available
      let creativeStyleFromData = null;
      if (questionnaire.length > 0 && (questionnaireData as any).creativeStyleData) {
        creativeStyleFromData = (questionnaireData as any).creativeStyleData;
      }

      // Include creator profile data for pre-populating forms (matching director pattern)
      return {
        questionnaire: questionnaireData,
        basicInfo: mappedBasicInfo,
        creativeStyle: creativeStyleFromData,
        creatorId,
        profile: creatorProfile  // Include full profile for form pre-population
      };
    } catch (error) {
      console.error("Error getting complete creator questionnaire data:", error);
      throw error;
    }
  }

  async updateCreatorQuestionnaire(creatorId: number, data: any): Promise<any> {
    try {
      const existing = await db.select()
        .from(creatorQuestionnaires)
        .where(eq(creatorQuestionnaires.creatorId, creatorId))
        .limit(1);
      
      if (existing.length > 0) {
        const [updated] = await db.update(creatorQuestionnaires)
          .set({ 
            ...data, 
            updatedAt: new Date(),
            completionPercentage: data.completionPercentage || existing[0].completionPercentage
          })
          .where(eq(creatorQuestionnaires.creatorId, creatorId))
          .returning();
        return updated;
      } else {
        const [created] = await db.insert(creatorQuestionnaires)
          .values({ ...data, creatorId })
          .returning();
        return created;
      }
    } catch (error) {
      console.error("Error updating creator questionnaire:", error);
      throw error;
    }
  }

  async getCreatorBasicInfo(creatorId: number): Promise<CreatorBasicInfo | undefined> {
    try {
      const result = await db.select()
        .from(creatorBasicInfo)
        .where(eq(creatorBasicInfo.creatorId, creatorId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error("Error getting creator basic info:", error);
      throw error;
    }
  }

  async createCreatorBasicInfo(data: InsertCreatorBasicInfo): Promise<CreatorBasicInfo> {
    try {
      const result = await db.insert(creatorBasicInfo).values(data).returning();
      return result[0];
    } catch (error) {
      console.error("Error creating creator basic info:", error);
      throw error;
    }
  }

  async updateCreatorBasicInfo(id: number, data: Partial<InsertCreatorBasicInfo>): Promise<CreatorBasicInfo> {
    try {
      const result = await db.update(creatorBasicInfo)
        .set(data)
        .where(eq(creatorBasicInfo.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error("Error updating creator basic info:", error);
      throw error;
    }
  }

  // Creator questionnaire save methods that store data in JSONB fields
  async saveCreatorBasicInfo(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator basic info for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        basicInfoData: data
      });
    } catch (error) {
      console.error("Error saving creator basic info:", error);
      throw error;
    }
  }

  async saveCreatorCreativeStyle(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator creative style for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        creativeStyleData: data
      });
    } catch (error) {
      console.error("Error saving creator creative style:", error);
      throw error;
    }
  }

  async saveCreatorProjectPreferences(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator project preferences for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        projectPreferencesData: data
      });
    } catch (error) {
      console.error("Error saving creator project preferences:", error);
      throw error;
    }
  }

  async saveCreatorWorkingStyle(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator working style for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        workingStyleData: data
      });
    } catch (error) {
      console.error("Error saving creator working style:", error);
      throw error;
    }
  }

  async saveCreatorCareerDevelopment(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator career development for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        careerFocusData: data
      });
    } catch (error) {
      console.error("Error saving creator career development:", error);
      throw error;
    }
  }

  async saveCreatorOpenEndedResponses(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator open-ended responses for creator ${creatorId}`);
      return await this.updateCreatorQuestionnaire(creatorId, {
        openEndedData: data
      });
    } catch (error) {
      console.error("Error saving creator open-ended responses:", error);
      throw error;
    }
  }

  async saveCreatorProfessionalLinks(creatorId: number, data: any): Promise<any> {
    try {
      console.log(`🔍 Saving creator professional links for creator ${creatorId}`);
      
      // Save to creator_questionnaires JSONB field
      const result = await this.updateCreatorQuestionnaire(creatorId, {
        professionalLinksData: data
      });
      
      // Sync website to profile for consistency (handles both updates and deliberate clears)
      try {
        const websiteValue = data.website?.trim() || null;
        await db.update(creatorProfiles)
          .set({
            website: websiteValue,
            updatedAt: new Date()
          })
          .where(eq(creatorProfiles.id, creatorId));
        console.log(`✅ Synced website to creator profile: ${websiteValue ? websiteValue : '(cleared)'}`);
      } catch (syncError) {
        console.error("⚠️ Error syncing website to creator profile:", syncError);
        // Don't fail - professional links were saved successfully
      }
      
      return result;
    } catch (error) {
      console.error("Error saving creator professional links:", error);
      throw error;
    }
  }

  async getCreatorQuestionnaire(creatorId: number): Promise<CreatorQuestionnaire | undefined> {
    try {
      const result = await db.select()
        .from(creatorQuestionnaires)
        .where(eq(creatorQuestionnaires.creatorId, creatorId))
        .limit(1);
      return result[0];
    } catch (error) {
      console.error("Error getting creator questionnaire:", error);
      throw error;
    }
  }

  // === PHOTOGRAPHER TAG METHODS ===

  async getPhotographerTags(photographerId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        type: tags.type,
        category: tags.category
      })
      .from(tags)
      .innerJoin(photographerTags, eq(tags.id, photographerTags.tagId))
      .where(eq(photographerTags.photographerId, photographerId));
    
    return result;
  }

  async addPhotographerTag(photographerId: number, tagId: number): Promise<PhotographerTag> {
    const result = await db.insert(photographerTags).values({ photographerId, tagId }).returning();
    return result[0];
  }

  async removePhotographerTag(photographerId: number, tagId: number): Promise<void> {
    await db.delete(photographerTags).where(
      and(
        eq(photographerTags.photographerId, photographerId),
        eq(photographerTags.tagId, tagId)
      )
    );
  }

  // === EDITOR TAG METHODS ===

  async getEditorTags(editorId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        type: tags.type,
        category: tags.category
      })
      .from(tags)
      .innerJoin(editorTags, eq(tags.id, editorTags.tagId))
      .where(eq(editorTags.editorId, editorId));
    
    return result;
  }

  async addEditorTag(editorId: number, tagId: number): Promise<EditorTag> {
    const result = await db.insert(editorTags).values({ editorId, tagId }).returning();
    return result[0];
  }

  async removeEditorTag(editorId: number, tagId: number): Promise<void> {
    await db.delete(editorTags).where(
      and(
        eq(editorTags.editorId, editorId),
        eq(editorTags.tagId, tagId)
      )
    );
  }

  // === CREATOR TAG METHODS ===

  async getCreatorTags(creatorId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        type: tags.type,
        category: tags.category
      })
      .from(tags)
      .innerJoin(creatorTags, eq(tags.id, creatorTags.tagId))
      .where(eq(creatorTags.creatorId, creatorId));
    
    return result;
  }

  async addCreatorTag(creatorId: number, tagId: number): Promise<CreatorTag> {
    const result = await db.insert(creatorTags).values({ creatorId, tagId }).returning();
    return result[0];
  }

  async removeCreatorTag(creatorId: number, tagId: number): Promise<void> {
    await db.delete(creatorTags).where(
      and(
        eq(creatorTags.creatorId, creatorId),
        eq(creatorTags.tagId, tagId)
      )
    );
  }

  // === ONESIGNAL NOTIFICATION METHODS ===

  // Notification Preferences
  async getNotificationPreferences(userId: number): Promise<NotificationPreferences | null> {
    const result = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);
    
    return result[0] || null;
  }

  async createNotificationPreferences(data: InsertNotificationPreferences): Promise<NotificationPreferences> {
    const result = await db.insert(notificationPreferences).values(data).returning();
    return result[0];
  }

  async updateNotificationPreferences(userId: number, updates: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const result = await db
      .update(notificationPreferences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(notificationPreferences.userId, userId))
      .returning();
    
    return result[0];
  }

  // Notification Templates
  async getNotificationTemplate(templateId: number): Promise<NotificationTemplate | null> {
    const result = await db
      .select()
      .from(notificationTemplates)
      .where(eq(notificationTemplates.id, templateId))
      .limit(1);
    
    return result[0] || null;
  }

  async getNotificationTemplateByName(name: string): Promise<NotificationTemplate | null> {
    const result = await db
      .select()
      .from(notificationTemplates)
      .where(eq(notificationTemplates.name, name))
      .limit(1);
    
    return result[0] || null;
  }

  async createNotificationTemplate(data: InsertNotificationTemplate): Promise<NotificationTemplate> {
    const result = await db.insert(notificationTemplates).values(data).returning();
    return result[0];
  }

  async updateNotificationTemplate(templateId: number, updates: Partial<NotificationTemplate>): Promise<NotificationTemplate> {
    const result = await db
      .update(notificationTemplates)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(notificationTemplates.id, templateId))
      .returning();
    
    return result[0];
  }

  async getActiveNotificationTemplates(): Promise<NotificationTemplate[]> {
    return await db
      .select()
      .from(notificationTemplates)
      .where(eq(notificationTemplates.isActive, true))
      .orderBy(notificationTemplates.name);
  }

  // Notification Queue
  async createNotificationQueue(data: InsertNotificationQueue): Promise<NotificationQueue> {
    const result = await db.insert(notificationQueue).values(data).returning();
    return result[0];
  }

  async updateNotificationQueueStatus(queueId: number, status: string): Promise<void> {
    await db
      .update(notificationQueue)
      .set({ 
        status, 
        processedAt: status === 'processing' ? new Date() : undefined,
        sentAt: status === 'sent' ? new Date() : undefined,
        failedAt: status === 'failed' ? new Date() : undefined
      })
      .where(eq(notificationQueue.id, queueId));
  }

  async getPendingNotifications(limit: number = 100): Promise<NotificationQueue[]> {
    return await db
      .select()
      .from(notificationQueue)
      .where(
        and(
          eq(notificationQueue.status, 'pending'),
          sql`${notificationQueue.scheduledFor} <= NOW()`
        )
      )
      .orderBy(notificationQueue.scheduledFor)
      .limit(limit);
  }

  async getNotificationQueue(userId: number, limit: number = 50): Promise<NotificationQueue[]> {
    return await db
      .select()
      .from(notificationQueue)
      .where(eq(notificationQueue.userId, userId))
      .orderBy(desc(notificationQueue.createdAt))
      .limit(limit);
  }

  // Notification History
  async createNotificationHistory(data: InsertNotificationHistory): Promise<NotificationHistory> {
    const result = await db.insert(notificationHistory).values(data).returning();
    return result[0];
  }

  async getNotificationHistory(userId: number, limit: number = 50, offset: number = 0): Promise<NotificationHistory[]> {
    return await db
      .select()
      .from(notificationHistory)
      .where(eq(notificationHistory.userId, userId))
      .orderBy(desc(notificationHistory.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async updateNotificationHistory(historyId: number, updates: Partial<NotificationHistory>): Promise<NotificationHistory> {
    const result = await db
      .update(notificationHistory)
      .set(updates)
      .where(eq(notificationHistory.id, historyId))
      .returning();
    
    return result[0];
  }

  async getUnreadNotifications(userId: number): Promise<NotificationHistory[]> {
    return await db
      .select()
      .from(notificationHistory)
      .where(
        and(
          eq(notificationHistory.userId, userId),
          eq(notificationHistory.read, false)
        )
      )
      .orderBy(desc(notificationHistory.createdAt));
  }

  // OneSignal Players
  async createOneSignalPlayer(data: InsertOneSignalPlayer): Promise<OneSignalPlayer> {
    const result = await db.insert(oneSignalPlayers).values(data).returning();
    return result[0];
  }

  async getOneSignalPlayer(playerId: string): Promise<OneSignalPlayer | null> {
    const result = await db
      .select()
      .from(oneSignalPlayers)
      .where(eq(oneSignalPlayers.playerId, playerId))
      .limit(1);
    
    return result[0] || null;
  }

  async getOneSignalPlayersByUser(userId: number): Promise<OneSignalPlayer[]> {
    return await db
      .select()
      .from(oneSignalPlayers)
      .where(
        and(
          eq(oneSignalPlayers.userId, userId),
          eq(oneSignalPlayers.isActive, true)
        )
      )
      .orderBy(desc(oneSignalPlayers.lastSeen));
  }

  async updateOneSignalPlayer(playerId: string, updates: Partial<OneSignalPlayer>): Promise<OneSignalPlayer> {
    const result = await db
      .update(oneSignalPlayers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(oneSignalPlayers.playerId, playerId))
      .returning();
    
    return result[0];
  }

  async updateOneSignalPlayerLastSeen(playerId: string): Promise<void> {
    await db
      .update(oneSignalPlayers)
      .set({ lastSeen: new Date(), updatedAt: new Date() })
      .where(eq(oneSignalPlayers.playerId, playerId));
  }

  async deactivateOneSignalPlayer(playerId: string): Promise<void> {
    await db
      .update(oneSignalPlayers)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(oneSignalPlayers.playerId, playerId));
  }

  // Notification Analytics
  async getNotificationAnalytics(userId?: number, startDate?: Date, endDate?: Date): Promise<any> {
    const whereConditions = [];
    
    if (userId) {
      whereConditions.push(eq(notificationHistory.userId, userId));
    }
    
    if (startDate) {
      whereConditions.push(sql`${notificationHistory.createdAt} >= ${startDate}`);
    }
    
    if (endDate) {
      whereConditions.push(sql`${notificationHistory.createdAt} <= ${endDate}`);
    }

    const result = await db
      .select({
        category: notificationHistory.category,
        channel: notificationHistory.channel,
        status: notificationHistory.status,
        count: sql<number>`count(*)`,
        readCount: sql<number>`count(case when ${notificationHistory.read} = true then 1 end)`,
        clickedCount: sql<number>`count(case when ${notificationHistory.clicked} = true then 1 end)`
      })
      .from(notificationHistory)
      .where(and(...whereConditions))
      .groupBy(notificationHistory.category, notificationHistory.channel, notificationHistory.status);

    return result;
  }

  // User OneSignal integration methods
  async updateUserOneSignalInfo(userId: number, data: { onesignalPlayerIds?: string[], onesignalExternalId?: string }): Promise<void> {
    await db
      .update(users)
      .set(data)
      .where(eq(users.id, userId));
  }



  // Messaging methods
  async createMessage(messageData: any): Promise<Message> {
    const result = await db.insert(messages).values(messageData).returning();
    return result[0];
  }

  async getMessages(userId: number): Promise<Message[]> {
    const result = await db
      .select()
      .from(messages)
      .where(or(eq(messages.fromUserId, userId), eq(messages.toUserId, userId)))
      .orderBy(desc(messages.createdAt));
    
    return result;
  }

  async getConversation(userId: number, otherUserId: number, projectId?: number): Promise<Message[]> {
    const whereConditions = [
      or(
        and(eq(messages.fromUserId, userId), eq(messages.toUserId, otherUserId)),
        and(eq(messages.fromUserId, otherUserId), eq(messages.toUserId, userId))
      )
    ];

    if (projectId) {
      whereConditions.push(eq(messages.projectId, projectId));
    }

    const result = await db
      .select()
      .from(messages)
      .where(and(...whereConditions))
      .orderBy(messages.createdAt);
    
    return result;
  }

  async markMessageAsRead(messageId: number): Promise<void> {
    await db
      .update(messages)
      .set({ read: true })
      .where(eq(messages.id, messageId));
  }

  async flagMessage(messageId: number): Promise<void> {
    await db
      .update(messages)
      .set({ flagged: true })
      .where(eq(messages.id, messageId));
  }

  async moderateMessage(messageId: number, moderated: boolean): Promise<void> {
    await db
      .update(messages)
      .set({ moderated })
      .where(eq(messages.id, messageId));
  }

  async getAllConversations(): Promise<any[]> {
    // Get all unique conversation pairs with their latest messages
    const result = await db
      .select({
        fromUserId: messages.fromUserId,
        toUserId: messages.toUserId,
        projectId: messages.projectId,
        lastMessage: messages,
        createdAt: messages.createdAt
      })
      .from(messages)
      .orderBy(desc(messages.createdAt));

    // Group by conversation pairs
    const conversations = new Map<string, any>();
    
    for (const row of result) {
      const participants = [row.fromUserId, row.toUserId].sort();
      const key = `${participants[0]}-${participants[1]}-${row.projectId || 0}`;
      
      if (!conversations.has(key)) {
        // Get unread count for this conversation
        const unreadCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(messages)
          .where(
            and(
              or(
                and(eq(messages.fromUserId, participants[0]), eq(messages.toUserId, participants[1])),
                and(eq(messages.fromUserId, participants[1]), eq(messages.toUserId, participants[0]))
              ),
              eq(messages.read, false),
              row.projectId ? eq(messages.projectId, row.projectId) : isNull(messages.projectId)
            )
          );

        // Get total message count
        const messageCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(messages)
          .where(
            and(
              or(
                and(eq(messages.fromUserId, participants[0]), eq(messages.toUserId, participants[1])),
                and(eq(messages.fromUserId, participants[1]), eq(messages.toUserId, participants[0]))
              ),
              row.projectId ? eq(messages.projectId, row.projectId) : isNull(messages.projectId)
            )
          );

        conversations.set(key, {
          participants,
          lastMessage: row.lastMessage,
          projectId: row.projectId,
          unreadCount: unreadCount[0]?.count || 0,
          messageCount: messageCount[0]?.count || 0
        });
      }
    }

    return Array.from(conversations.values());
  }

  // === TAG MANAGEMENT METHODS ===
  async getTagByName(name: string): Promise<Tag | undefined> {
    try {
      // Case-insensitive lookup using LOWER() to prevent duplicate tags with different casing
      const [tag] = await db.select().from(tags).where(sql`LOWER(${tags.name}) = LOWER(${name})`);
      return tag;
    } catch (error) {
      console.error('Error getting tag by name:', error);
      return undefined;
    }
  }

  async createTag(name: string): Promise<Tag> {
    try {
      // Validate and sanitize the tag name
      let tagName = name;
      
      // If name looks like JSON, extract the actual name value
      if (typeof name === 'string' && name.startsWith('{') && name.includes('"name"')) {
        try {
          const parsed = JSON.parse(name);
          tagName = parsed.name || name;
        } catch {
          // If parsing fails, use the original name
          tagName = name;
        }
      }
      
      // Ensure tag name is a valid string and not empty
      if (!tagName || typeof tagName !== 'string' || tagName.trim().length === 0) {
        throw new Error('Invalid tag name provided');
      }
      
      const [tag] = await db.insert(tags).values({ 
        name: tagName.trim(),
        category: 'Custom',
        type: 'custom'
      }).returning();
      return tag;
    } catch (error) {
      console.error('Error creating tag:', error);
      throw error;
    }
  }

  // AI Matching Functions
  async getDirectorsForMatching(filters?: any): Promise<any[]> {
    try {
      // Fetch all available directors for AI matching - let AI handle all filtering logic
      const directors = await db
        .select()
        .from(directorProfiles)
        .where(eq(directorProfiles.availableForWork, true))
        .limit(100); // Reasonable limit for token/performance while allowing AI full visibility
      
      // Load tags for each director using the tag-loader service
      const { loadDirectorTags } = await import('./services/tag-loader');
      const directorsWithTags = await Promise.all(
        directors.map(async (director) => {
          const categorizedTags = await loadDirectorTags(director.id);
          return {
            ...director,
            tags: categorizedTags.tagNames, // Legacy string array for backward compatibility
            categorizedTags // Full categorized data for new AI matching
          };
        })
      );
      
      return directorsWithTags;
    } catch (error) {
      console.error("Error getting directors for matching:", error);
      return [];
    }
  }

  async getDirectorWithUserForMatching(directorId: number) {
    const result = await db
      .select({
        director_profiles: directorProfiles,
        users: users,
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .where(eq(directorProfiles.id, directorId))
      .limit(1);
    
    return result[0] || null;
  }

  async getPhotographerWithUserForMatching(photographerId: number) {
    const result = await db
      .select({
        photographer_profiles: photographerProfiles,
        users: users,
      })
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .where(eq(photographerProfiles.id, photographerId))
      .limit(1);
    
    return result[0] || null;
  }

  async getEditorWithUserForMatching(editorId: number) {
    const result = await db
      .select({
        editor_profiles: editorProfiles,
        users: users,
      })
      .from(editorProfiles)
      .innerJoin(users, eq(editorProfiles.userId, users.id))
      .where(eq(editorProfiles.id, editorId))
      .limit(1);
    
    return result[0] || null;
  }

  async getCreatorWithUserForMatching(creatorId: number) {
    const result = await db
      .select({
        creator_profiles: creatorProfiles,
        users: users,
      })
      .from(creatorProfiles)
      .innerJoin(users, eq(creatorProfiles.userId, users.id))
      .where(eq(creatorProfiles.id, creatorId))
      .limit(1);
    
    return result[0] || null;
  }

  async getPhotographersForMatching(filters?: any): Promise<any[]> {
    try {
      // Fetch all available photographers for AI matching - let AI handle all filtering logic
      const photographers = await db
        .select()
        .from(photographerProfiles)
        .where(eq(photographerProfiles.availableForWork, true))
        .limit(100); // Reasonable limit for token/performance while allowing AI full visibility
      
      // Load tags for each photographer using the tag-loader service
      const { loadPhotographerTags } = await import('./services/tag-loader');
      const photographersWithTags = await Promise.all(
        photographers.map(async (photographer) => {
          const categorizedTags = await loadPhotographerTags(photographer.id);
          return {
            ...photographer,
            tags: categorizedTags.tagNames, // Legacy string array for backward compatibility
            categorizedTags // Full categorized data for new AI matching
          };
        })
      );
      
      return photographersWithTags;
    } catch (error) {
      console.error("Error getting photographers for matching:", error);
      return [];
    }
  }

  async getEditorsForMatching(filters?: any): Promise<any[]> {
    try {
      // Fetch all available editors for AI matching - let AI handle all filtering logic
      const editors = await db
        .select()
        .from(editorProfiles)
        .where(eq(editorProfiles.availableForWork, true))
        .limit(100); // Reasonable limit for token/performance while allowing AI full visibility
      
      // Load tags for each editor using the tag-loader service
      const { loadEditorTags } = await import('./services/tag-loader');
      const editorsWithTags = await Promise.all(
        editors.map(async (editor) => {
          const categorizedTags = await loadEditorTags(editor.id);
          return {
            ...editor,
            tags: categorizedTags.tagNames, // Legacy string array for backward compatibility
            categorizedTags // Full categorized data for new AI matching
          };
        })
      );
      
      return editorsWithTags;
    } catch (error) {
      console.error("Error getting editors for matching:", error);
      return [];
    }
  }

  async getCreatorsForMatching(filters?: any): Promise<any[]> {
    try {
      // Fetch all available creators for AI matching - let AI handle all filtering logic
      const creators = await db
        .select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.availableForWork, true))
        .limit(100); // Reasonable limit for token/performance while allowing AI full visibility
      
      // Load tags for each creator using the tag-loader service
      const { loadCreatorTags } = await import('./services/tag-loader');
      const creatorsWithTags = await Promise.all(
        creators.map(async (creator) => {
          const categorizedTags = await loadCreatorTags(creator.id);
          return {
            ...creator,
            tags: categorizedTags.tagNames, // Legacy string array for backward compatibility
            categorizedTags // Full categorized data for new AI matching
          };
        })
      );
      
      return creatorsWithTags;
    } catch (error) {
      console.error("Error getting creators for matching:", error);
      return [];
    }
  }

  // === EDITOR UNAVAILABLE DATES METHODS ===

  async getEditorUnavailableDates(editorId: number): Promise<EditorUnavailableDate[]> {
    return await db
      .select()
      .from(editorUnavailableDates)
      .where(
        and(
          eq(editorUnavailableDates.editorId, editorId),
          gte(editorUnavailableDates.endDate, sql`CURRENT_DATE`)
        )
      )
      .orderBy(desc(editorUnavailableDates.startDate));
  }

  async createEditorUnavailableDate(data: InsertEditorUnavailableDate): Promise<EditorUnavailableDate> {
    const result = await db
      .insert(editorUnavailableDates)
      .values(data)
      .returning();
    return result[0];
  }

  async deleteEditorUnavailableDate(editorId: number, dateId: number): Promise<void> {
    await db
      .delete(editorUnavailableDates)
      .where(
        and(
          eq(editorUnavailableDates.id, dateId),
          eq(editorUnavailableDates.editorId, editorId)
        )
      );
  }

  // === PHOTOGRAPHER UNAVAILABLE DATES METHODS ===

  async getPhotographerUnavailableDates(photographerId: number): Promise<PhotographerUnavailableDate[]> {
    return await db
      .select()
      .from(photographerUnavailableDates)
      .where(
        and(
          eq(photographerUnavailableDates.photographerId, photographerId),
          gte(photographerUnavailableDates.endDate, sql`CURRENT_DATE`)
        )
      )
      .orderBy(desc(photographerUnavailableDates.startDate));
  }

  async createPhotographerUnavailableDate(data: InsertPhotographerUnavailableDate): Promise<PhotographerUnavailableDate> {
    const result = await db
      .insert(photographerUnavailableDates)
      .values(data)
      .returning();
    return result[0];
  }

  async deletePhotographerUnavailableDate(photographerId: number, dateId: number): Promise<void> {
    await db
      .delete(photographerUnavailableDates)
      .where(
        and(
          eq(photographerUnavailableDates.id, dateId),
          eq(photographerUnavailableDates.photographerId, photographerId)
        )
      );
  }

  // === CREATOR UNAVAILABLE DATES METHODS ===

  async getCreatorUnavailableDates(creatorId: number): Promise<CreatorUnavailableDate[]> {
    return await db
      .select()
      .from(creatorUnavailableDates)
      .where(
        and(
          eq(creatorUnavailableDates.creatorId, creatorId),
          gte(creatorUnavailableDates.endDate, sql`CURRENT_DATE`)
        )
      )
      .orderBy(desc(creatorUnavailableDates.startDate));
  }

  async createCreatorUnavailableDate(data: InsertCreatorUnavailableDate): Promise<CreatorUnavailableDate> {
    const result = await db
      .insert(creatorUnavailableDates)
      .values(data)
      .returning();
    return result[0];
  }

  async deleteCreatorUnavailableDate(creatorId: number, dateId: number): Promise<void> {
    await db
      .delete(creatorUnavailableDates)
      .where(
        and(
          eq(creatorUnavailableDates.id, dateId),
          eq(creatorUnavailableDates.creatorId, creatorId)
        )
      );
  }



  // Director unavailable dates methods
  async getDirectorUnavailableDates(directorId: number) {
    try {
      const dates = await db
        .select()
        .from(directorUnavailableDates)
        .where(
          and(
            eq(directorUnavailableDates.directorId, directorId),
            gte(directorUnavailableDates.endDate, sql`CURRENT_DATE`)
          )
        )
        .orderBy(asc(directorUnavailableDates.startDate));
      
      return dates;
    } catch (error) {
      console.error('Error fetching director unavailable dates:', error);
      throw error;
    }
  }

  async createDirectorUnavailableDate(data: {
    directorId: number;
    startDate: string;
    endDate: string;
    reason: string | null;
  }) {
    try {
      const [newDate] = await db
        .insert(directorUnavailableDates)
        .values({
          directorId: data.directorId,
          startDate: data.startDate,
          endDate: data.endDate,
          reason: data.reason,
        })
        .returning();
      
      return newDate;
    } catch (error) {
      console.error('Error creating director unavailable date:', error);
      throw error;
    }
  }

  async deleteDirectorUnavailableDate(dateId: number) {
    try {
      await db
        .delete(directorUnavailableDates)
        .where(eq(directorUnavailableDates.id, dateId));
      
      return true;
    } catch (error) {
      console.error('Error deleting director unavailable date:', error);
      throw error;
    }
  }

  // =================================================================================
  // AI Field Enhancement Methods
  // =================================================================================

  // Get AI metadata for a specific field
  async getFieldAIMeta(projectId: number, fieldKey: string): Promise<FieldAIMeta | null> {
    try {
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));
      
      if (!project) return null;

      // Map field keys to their corresponding ai_meta columns
      const aiMetaMap: Record<string, keyof typeof project> = {
        'title': 'titleAiMeta',
        'brief': 'briefAiMeta', 
        'background': 'backgroundAiMeta',
        'businessChallenge': 'businessChallengeAiMeta',
        'campaignObjectives': 'campaignObjectivesAiMeta',
        'targetAudience': 'targetAudienceAiMeta',
        'keyInsights': 'keyInsightsAiMeta',
        'campaignProposition': 'campaignPropositionAiMeta',
        'toneAndManner': 'toneAndMannerAiMeta',
        'creativeDirection': 'creativeDirectionAiMeta'
      };

      const aiMetaColumn = aiMetaMap[fieldKey];
      if (!aiMetaColumn) {
        throw new Error(`Invalid field key: ${fieldKey}`);
      }

      return (project[aiMetaColumn] as FieldAIMeta) || null;
    } catch (error) {
      console.error('Error getting field AI meta:', error);
      throw error;
    }
  }

  // Update AI metadata for a specific field
  async updateFieldAIMeta(
    projectId: number, 
    fieldKey: string, 
    aiMeta: FieldAIMeta
  ): Promise<void> {
    try {
      // Map field keys to their corresponding ai_meta columns
      const aiMetaMap: Record<string, string> = {
        'title': 'titleAiMeta',
        'brief': 'briefAiMeta',
        'background': 'backgroundAiMeta', 
        'businessChallenge': 'businessChallengeAiMeta',
        'campaignObjectives': 'campaignObjectivesAiMeta',
        'targetAudience': 'targetAudienceAiMeta',
        'keyInsights': 'keyInsightsAiMeta',
        'campaignProposition': 'campaignPropositionAiMeta',
        'toneAndManner': 'toneAndMannerAiMeta',
        'creativeDirection': 'creativeDirectionAiMeta'
      };

      const aiMetaColumn = aiMetaMap[fieldKey];
      if (!aiMetaColumn) {
        throw new Error(`Invalid field key: ${fieldKey}`);
      }

      await db
        .update(projects)
        .set({ [aiMetaColumn]: aiMeta })
        .where(eq(projects.id, projectId));
      
    } catch (error) {
      console.error('Error updating field AI meta:', error);
      throw error;
    }
  }

  // Create field history entry
  async createFieldHistory(data: InsertBriefFieldHistory): Promise<BriefFieldHistory> {
    try {
      const [historyEntry] = await db
        .insert(briefFieldHistory)
        .values(data)
        .returning();
      
      return historyEntry;
    } catch (error) {
      console.error('Error creating field history:', error);
      throw error;
    }
  }

  // Get field history for a specific field 
  async getFieldHistory(
    projectId: number, 
    fieldKey: string, 
    limit: number = 10
  ): Promise<BriefFieldHistory[]> {
    try {
      const history = await db
        .select()
        .from(briefFieldHistory)
        .where(
          and(
            eq(briefFieldHistory.briefId, projectId),
            eq(briefFieldHistory.fieldKey, fieldKey)
          )
        )
        .orderBy(desc(briefFieldHistory.createdAt))
        .limit(limit);
      
      return history;
    } catch (error) {
      console.error('Error getting field history:', error);
      throw error;
    }
  }

  // Get all field history for a project
  async getProjectFieldHistory(
    projectId: number,
    limit: number = 50
  ): Promise<BriefFieldHistory[]> {
    try {
      const history = await db
        .select()
        .from(briefFieldHistory)
        .where(eq(briefFieldHistory.briefId, projectId))
        .orderBy(desc(briefFieldHistory.createdAt))
        .limit(limit);
      
      return history;
    } catch (error) {
      console.error('Error getting project field history:', error);
      throw error;
    }
  }

  // ========================================
  // AI MATCHING WITH TAG INTEGRATION
  // ========================================
  
  /**
   * Get profile data with categorized tags for AI matching
   * Includes user-selected and system-curated tags
   */
  async getProfileWithTagsForMatching(
    role: string,
    profileId: number
  ): Promise<any> {
    const { loadDirectorTags, loadPhotographerTags, loadEditorTags, loadCreatorTags } = await import('./services/tag-loader.js');
    
    let profile;
    let tags;
    
    switch (role) {
      case 'director':
        profile = await this.getDirectorProfile(profileId);
        if (profile) {
          tags = await loadDirectorTags(profileId);
        }
        break;
      case 'photographer':
        profile = await this.getPhotographerProfile(profileId);
        if (profile) {
          tags = await loadPhotographerTags(profileId);
        }
        break;
      case 'editor':
        profile = await this.getEditorProfile(profileId);
        if (profile) {
          tags = await loadEditorTags(profileId);
        }
        break;
      case 'creator':
        profile = await this.getCreatorProfile(profileId);
        if (profile) {
          tags = await loadCreatorTags(profileId);
        }
        break;
      default:
        return null;
    }
    
    if (!profile) {
      return null;
    }
    
    return {
      ...profile,
      tags: tags || { userSelectedTags: [], systemCuratedTags: [], allTags: [] }
    };
  }
  
  /**
   * Get project data with tags for AI matching
   */
  async getProjectWithTagsForMatching(projectId: number): Promise<any> {
    const { loadProjectTags } = await import('./services/tag-loader.js');
    
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));
    
    if (!project) {
      return null;
    }
    
    const projectTagsData = await loadProjectTags(projectId);
    
    return {
      ...project,
      projectTags: projectTagsData.projectTags,
      projectTagNames: projectTagsData.tagNames
    };
  }

  /**
   * Generic OAuth State Management (for Google, Apple, etc.)
   */
  
  async createOAuthState(data: InsertOAuthState): Promise<OAuthState> {
    const [state] = await db.insert(oauthStates).values(data).returning();
    return state;
  }

  async getOAuthState(state: string): Promise<OAuthState | null> {
    const [stateRecord] = await db
      .select()
      .from(oauthStates)
      .where(eq(oauthStates.state, state))
      .limit(1);
    return stateRecord || null;
  }

  async deleteOAuthState(state: string): Promise<void> {
    await db.delete(oauthStates)
      .where(eq(oauthStates.state, state));
  }

  async cleanExpiredOAuthStates(): Promise<void> {
    await db.delete(oauthStates)
      .where(lt(oauthStates.expiresAt, new Date()));
  }

  /**
   * TikTok OAuth State Management
   */
  
  async createTikTokOAuthState(data: InsertTikTokOAuthState): Promise<TikTokOAuthState> {
    const [state] = await db.insert(tikTokOAuthStates).values(data).returning();
    return state;
  }

  async getTikTokOAuthState(state: string): Promise<TikTokOAuthState | null> {
    const [stateRecord] = await db
      .select()
      .from(tikTokOAuthStates)
      .where(eq(tikTokOAuthStates.state, state))
      .limit(1);
    return stateRecord || null;
  }

  async markTikTokOAuthStateUsed(state: string): Promise<void> {
    await db.update(tikTokOAuthStates)
      .set({ used: true })
      .where(eq(tikTokOAuthStates.state, state));
  }

  async cleanExpiredTikTokOAuthStates(): Promise<void> {
    await db.delete(tikTokOAuthStates)
      .where(lt(tikTokOAuthStates.expiresAt, new Date()));
  }
}

export const storage = new DBStorage();