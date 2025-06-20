import { eq, and, or, desc, asc, like, inArray, sql, ne, gt, lt, gte, lte, isNull, isNotNull, count, sum, avg, max, min } from 'drizzle-orm';
import { db } from './db';
import {
  users,
  replitUsers,
  providerUsers,
  passwordResetTokens,
  directorProfiles,
  clientProfiles,
  projects,
  shortlists,
  messages,
  tags,
  directorTags,
  projectMetrics,
  treatments,
  directorQuestionnaires,
  systemSettings,
  photographerProfiles,
  editorProfiles,
  projectRoleRequirements,
  creatorProfiles,
  creatorSocialAccounts,
  creatorContentPackages,
  creatorPortfolioItems,
  creatorAnalyticsHistory,
  creatorProjectMatches
} from '../shared/schema';
import type {
  User,
  ReplitUser,
  ProviderUser,
  PasswordResetToken,
  DirectorProfile,
  ClientProfile,
  Project,
  Message,
  Tag,
  DirectorTag,
  ProjectMetrics,
  Treatment,
  DirectorQuestionnaire,
  PhotographerProfile,
  EditorProfile,
  ProjectRoleRequirement,
  CreatorProfile,
  CreatorSocialAccount,
  CreatorContentPackage,
  CreatorPortfolioItem,
  CreatorAnalyticsHistory,
  CreatorProjectMatch
} from '../shared/schema';

// Create missing types for shortlists and system settings
export type Shortlist = typeof shortlists.$inferSelect;
export type SystemSettings = typeof systemSettings.$inferSelect;

export interface IStorage {
  // User management
  getUserById(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User>;
  updateUser(id: number, user: Partial<User>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  getUsers(): Promise<User[]>;

  // Replit user management
  getReplitUser(replitId: string): Promise<ReplitUser | undefined>;
  upsertReplitUser(replitUser: Omit<ReplitUser, 'createdAt' | 'updatedAt'>): Promise<ReplitUser>;
  updateReplitUserRole(replitId: string, role: string): Promise<ReplitUser | undefined>;

  // Provider user management
  getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined>;
  upsertProviderUser(providerUser: Omit<ProviderUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProviderUser>;
  updateProviderUserRole(provider: string, providerId: string, role: string): Promise<ProviderUser | undefined>;

  // Password reset tokens
  createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenAsUsed(token: string): Promise<boolean>;
  deleteExpiredPasswordResetTokens(): Promise<void>;

  // Director profiles
  createDirectorProfile(profile: Omit<DirectorProfile, 'id'>): Promise<DirectorProfile>;
  getDirectorProfile(userId: number): Promise<DirectorProfile | undefined>;
  updateDirectorProfile(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined>;
  deleteDirectorProfile(id: number): Promise<boolean>;
  getDirectorProfiles(): Promise<DirectorProfile[]>;

  // Client profiles
  createClientProfile(profile: Omit<ClientProfile, 'id'>): Promise<ClientProfile>;
  getClientProfile(userId: number): Promise<ClientProfile | undefined>;
  updateClientProfile(id: number, profile: Partial<ClientProfile>): Promise<ClientProfile | undefined>;
  deleteClientProfile(id: number): Promise<boolean>;
  getClientProfiles(): Promise<ClientProfile[]>;

  // Projects
  createProject(project: Omit<Project, 'id' | 'createdAt'>): Promise<Project>;
  getProject(id: number): Promise<Project | undefined>;
  updateProject(id: number, project: Partial<Project>): Promise<Project | undefined>;
  deleteProject(id: number): Promise<boolean>;
  getProjects(): Promise<Project[]>;
  getProjectsByClient(clientId: number): Promise<Project[]>;
  getProjectsByStatus(status: string): Promise<Project[]>;

  // Shortlists
  createShortlistItem(item: Omit<Shortlist, 'id' | 'createdAt'>): Promise<Shortlist>;
  getShortlistItem(id: number): Promise<Shortlist | undefined>;
  updateShortlistItem(id: number, item: Partial<Shortlist>): Promise<Shortlist | undefined>;
  deleteShortlistItem(id: number): Promise<boolean>;
  getShortlistsByProject(projectId: number): Promise<Shortlist[]>;
  getShortlistsByDirector(directorId: number): Promise<Shortlist[]>;

  // Availability requests
  createAvailabilityRequest(request: Omit<AvailabilityRequest, 'id' | 'createdAt'>): Promise<AvailabilityRequest>;
  getAvailabilityRequest(id: number): Promise<AvailabilityRequest | undefined>;
  updateAvailabilityRequest(id: number, request: Partial<AvailabilityRequest>): Promise<AvailabilityRequest | undefined>;
  deleteAvailabilityRequest(id: number): Promise<boolean>;
  getAvailabilityRequestsByProject(projectId: number): Promise<AvailabilityRequest[]>;
  getAvailabilityRequestsByDirector(directorId: number): Promise<AvailabilityRequest[]>;

  // Messages
  createMessage(message: Omit<Message, 'id' | 'createdAt'>): Promise<Message>;
  getMessage(id: number): Promise<Message | undefined>;
  updateMessage(id: number, message: Partial<Message>): Promise<Message | undefined>;
  deleteMessage(id: number): Promise<boolean>;
  getMessagesByProject(projectId: number): Promise<Message[]>;
  getMessagesByUser(userId: number): Promise<Message[]>;
  getConversation(user1Id: number, user2Id: number): Promise<Message[]>;

  // Tags
  createTag(tag: Omit<Tag, 'id'>): Promise<Tag>;
  getTag(id: number): Promise<Tag | undefined>;
  updateTag(id: number, tag: Partial<Tag>): Promise<Tag | undefined>;
  deleteTag(id: number): Promise<boolean>;
  getTags(): Promise<Tag[]>;
  getTagsByCategory(category: string): Promise<Tag[]>;

  // Director tags
  addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag>;
  removeDirectorTag(directorId: number, tagId: number): Promise<boolean>;
  getDirectorTags(directorId: number): Promise<Tag[]>;
  getDirectorsByTag(tagId: number): Promise<DirectorProfile[]>;

  // Project metrics
  createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt'>): Promise<ProjectMetrics>;
  getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined>;
  updateProjectMetrics(projectId: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined>;
  deleteProjectMetrics(projectId: number): Promise<boolean>;

  // Treatments
  createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt'>): Promise<Treatment>;
  getTreatment(id: number): Promise<Treatment | undefined>;
  updateTreatment(id: number, treatment: Partial<Treatment>): Promise<Treatment | undefined>;
  deleteTreatment(id: number): Promise<boolean>;
  getTreatmentsByProject(projectId: number): Promise<Treatment[]>;
  getTreatmentsByDirector(directorId: number): Promise<Treatment[]>;

  // Director questionnaires
  createDirectorQuestionnaire(questionnaire: Omit<DirectorQuestionnaire, 'id' | 'createdAt'>): Promise<DirectorQuestionnaire>;
  getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined>;
  updateDirectorQuestionnaire(id: number, questionnaire: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire | undefined>;
  deleteDirectorQuestionnaire(id: number): Promise<boolean>;

  // Creative style questionnaires
  createCreativeStyleQuestionnaire(questionnaire: Omit<CreativeStyleQuestionnaire, 'id'>): Promise<CreativeStyleQuestionnaire>;
  getCreativeStyleQuestionnaire(id: number): Promise<CreativeStyleQuestionnaire | undefined>;
  updateCreativeStyleQuestionnaire(id: number, questionnaire: Partial<CreativeStyleQuestionnaire>): Promise<CreativeStyleQuestionnaire | undefined>;
  deleteCreativeStyleQuestionnaire(id: number): Promise<boolean>;

  // Project preference questionnaires
  createProjectPreferenceQuestionnaire(questionnaire: Omit<ProjectPreferenceQuestionnaire, 'id'>): Promise<ProjectPreferenceQuestionnaire>;
  getProjectPreferenceQuestionnaire(id: number): Promise<ProjectPreferenceQuestionnaire | undefined>;
  updateProjectPreferenceQuestionnaire(id: number, questionnaire: Partial<ProjectPreferenceQuestionnaire>): Promise<ProjectPreferenceQuestionnaire | undefined>;
  deleteProjectPreferenceQuestionnaire(id: number): Promise<boolean>;

  // Working style questionnaires
  createWorkingStyleQuestionnaire(questionnaire: Omit<WorkingStyleQuestionnaire, 'id'>): Promise<WorkingStyleQuestionnaire>;
  getWorkingStyleQuestionnaire(id: number): Promise<WorkingStyleQuestionnaire | undefined>;
  updateWorkingStyleQuestionnaire(id: number, questionnaire: Partial<WorkingStyleQuestionnaire>): Promise<WorkingStyleQuestionnaire | undefined>;
  deleteWorkingStyleQuestionnaire(id: number): Promise<boolean>;

  // Career focus questionnaires
  createCareerFocusQuestionnaire(questionnaire: Omit<CareerFocusQuestionnaire, 'id'>): Promise<CareerFocusQuestionnaire>;
  getCareerFocusQuestionnaire(id: number): Promise<CareerFocusQuestionnaire | undefined>;
  updateCareerFocusQuestionnaire(id: number, questionnaire: Partial<CareerFocusQuestionnaire>): Promise<CareerFocusQuestionnaire | undefined>;
  deleteCareerFocusQuestionnaire(id: number): Promise<boolean>;

  // Open-ended responses
  createOpenEndedResponse(response: Omit<OpenEndedResponse, 'id'>): Promise<OpenEndedResponse>;
  getOpenEndedResponse(id: number): Promise<OpenEndedResponse | undefined>;
  updateOpenEndedResponse(id: number, response: Partial<OpenEndedResponse>): Promise<OpenEndedResponse | undefined>;
  deleteOpenEndedResponse(id: number): Promise<boolean>;

  // Production docs  
  createProductionDoc(doc: Omit<ProductionDoc, 'id' | 'createdAt'>): Promise<ProductionDoc>;
  getProductionDoc(id: number): Promise<ProductionDoc | undefined>;
  updateProductionDoc(id: number, doc: Partial<ProductionDoc>): Promise<ProductionDoc | undefined>;
  deleteProductionDoc(id: number): Promise<boolean>;
  getProductionDocsByProject(projectId: number): Promise<ProductionDoc[]>;

  // System settings
  getSystemSetting(key: string): Promise<SystemSettings | undefined>;
  setSystemSetting(key: string, value: any): Promise<SystemSettings>;
  deleteSystemSetting(key: string): Promise<boolean>;
  getAllSystemSettings(): Promise<SystemSettings[]>;

  // Photographer profiles
  createPhotographerProfile(profile: Omit<PhotographerProfile, 'id'>): Promise<PhotographerProfile>;
  getPhotographerProfile(userId: number): Promise<PhotographerProfile | undefined>;
  updatePhotographerProfile(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined>;
  deletePhotographerProfile(id: number): Promise<boolean>;
  getPhotographerProfiles(): Promise<PhotographerProfile[]>;

  // Editor profiles
  createEditorProfile(profile: Omit<EditorProfile, 'id'>): Promise<EditorProfile>;
  getEditorProfile(userId: number): Promise<EditorProfile | undefined>;
  updateEditorProfile(id: number, profile: Partial<EditorProfile>): Promise<EditorProfile | undefined>;
  deleteEditorProfile(id: number): Promise<boolean>;
  getEditorProfiles(): Promise<EditorProfile[]>;

  // Project role requirements
  createProjectRoleRequirement(requirement: Omit<ProjectRoleRequirement, 'id'>): Promise<ProjectRoleRequirement>;
  getProjectRoleRequirement(id: number): Promise<ProjectRoleRequirement | undefined>;
  updateProjectRoleRequirement(id: number, requirement: Partial<ProjectRoleRequirement>): Promise<ProjectRoleRequirement | undefined>;
  deleteProjectRoleRequirement(id: number): Promise<boolean>;
  getProjectRoleRequirements(projectId: number): Promise<ProjectRoleRequirement[]>;

  // Creator profiles
  createCreatorProfile(profile: Omit<CreatorProfile, 'id'>): Promise<CreatorProfile>;
  getCreatorProfile(userId: number): Promise<CreatorProfile | undefined>;
  updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined>;
  deleteCreatorProfile(id: number): Promise<boolean>;
  getCreatorProfiles(): Promise<CreatorProfile[]>;

  // Creator social accounts
  createCreatorSocialAccount(account: Omit<CreatorSocialAccount, 'id'>): Promise<CreatorSocialAccount>;
  getCreatorSocialAccount(id: number): Promise<CreatorSocialAccount | undefined>;
  updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount | undefined>;
  deleteCreatorSocialAccount(id: number): Promise<boolean>;
  getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]>;

  // Creator content packages
  createCreatorContentPackage(package_: Omit<CreatorContentPackage, 'id' | 'createdAt'>): Promise<CreatorContentPackage>;
  getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined>;
  updateCreatorContentPackage(id: number, package_: Partial<CreatorContentPackage>): Promise<CreatorContentPackage | undefined>;
  deleteCreatorContentPackage(id: number): Promise<boolean>;
  getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]>;

  // Creator portfolio items
  createCreatorPortfolioItem(item: Omit<CreatorPortfolioItem, 'id' | 'createdAt'>): Promise<CreatorPortfolioItem>;
  getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined>;
  updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem | undefined>;
  deleteCreatorPortfolioItem(id: number): Promise<boolean>;
  getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]>;

  // Creator analytics history
  createCreatorAnalyticsHistory(analytics: Omit<CreatorAnalyticsHistory, 'id' | 'createdAt'>): Promise<CreatorAnalyticsHistory>;
  getCreatorAnalyticsHistory(id: number): Promise<CreatorAnalyticsHistory | undefined>;
  updateCreatorAnalyticsHistory(id: number, analytics: Partial<CreatorAnalyticsHistory>): Promise<CreatorAnalyticsHistory | undefined>;
  deleteCreatorAnalyticsHistory(id: number): Promise<boolean>;
  getCreatorAnalyticsHistoryByCreator(creatorId: number): Promise<CreatorAnalyticsHistory[]>;

  // Creator project matches
  createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch>;
  getCreatorProjectMatch(id: number): Promise<CreatorProjectMatch | undefined>;
  updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch | undefined>;
  deleteCreatorProjectMatch(id: number): Promise<boolean>;
  getCreatorProjectMatches(projectId: number): Promise<CreatorProjectMatch[]>;
  getCreatorProjectMatchesByCreator(creatorId: number): Promise<CreatorProjectMatch[]>;

  // Search and filtering
  searchDirectors(query: string): Promise<DirectorProfile[]>;
  searchProjects(query: string): Promise<Project[]>;
  getDirectorsByLocation(location: string): Promise<DirectorProfile[]>;
  getProjectsByBudgetRange(minBudget: number, maxBudget: number): Promise<Project[]>;

  // Analytics and reporting
  getProjectStats(): Promise<any>;
  getDirectorStats(): Promise<any>;
  getClientStats(): Promise<any>;
  getRecentActivity(): Promise<any>;

  // Bulk operations
  bulkCreateUsers(users: Omit<User, 'id' | 'createdAt'>[]): Promise<User[]>;
  bulkUpdateUsers(updates: { id: number; data: Partial<User> }[]): Promise<User[]>;
  bulkDeleteUsers(ids: number[]): Promise<boolean>;
}

export class DBStorage implements IStorage {
  // User management
  async getUserById(id: number): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, id));
      return user;
    } catch (error) {
      console.error('Error getting user by ID:', error);
      return undefined;
    }
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    try {
      const [user] = await db.select().from(users).where(eq(users.email, email));
      return user;
    } catch (error) {
      console.error('Error getting user by email:', error);
      return undefined;
    }
  }

  async createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    try {
      const [newUser] = await db.insert(users).values(user).returning();
      return newUser;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async updateUser(id: number, user: Partial<User>): Promise<User | undefined> {
    try {
      const [updatedUser] = await db.update(users).set(user).where(eq(users.id, id)).returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      return undefined;
    }
  }

  async deleteUser(id: number): Promise<boolean> {
    try {
      await db.delete(users).where(eq(users.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      return false;
    }
  }

  async getUsers(): Promise<User[]> {
    try {
      return await db.select().from(users);
    } catch (error) {
      console.error('Error getting users:', error);
      return [];
    }
  }

  // Replit user management
  async getReplitUser(replitId: string): Promise<ReplitUser | undefined> {
    try {
      const [user] = await db.select().from(replitUsers).where(eq(replitUsers.id, replitId));
      return user;
    } catch (error) {
      console.error('Error getting replit user:', error);
      return undefined;
    }
  }

  async upsertReplitUser(replitUser: Omit<ReplitUser, 'createdAt' | 'updatedAt'>): Promise<ReplitUser> {
    try {
      const [user] = await db.insert(replitUsers)
        .values({
          ...replitUser,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .onConflictDoUpdate({
          target: replitUsers.id,
          set: {
            ...replitUser,
            updatedAt: new Date()
          }
        })
        .returning();
      return user;
    } catch (error) {
      console.error('Error upserting replit user:', error);
      throw error;
    }
  }

  async updateReplitUserRole(replitId: string, role: string): Promise<ReplitUser | undefined> {
    try {
      const [updatedUser] = await db.update(replitUsers)
        .set({ role, updatedAt: new Date() })
        .where(eq(replitUsers.id, replitId))
        .returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating replit user role:', error);
      return undefined;
    }
  }

  // Provider user management
  async getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined> {
    try {
      const [user] = await db.select().from(providerUsers)
        .where(and(eq(providerUsers.provider, provider), eq(providerUsers.providerId, providerId)));
      return user;
    } catch (error) {
      console.error('Error getting provider user:', error);
      return undefined;
    }
  }

  async upsertProviderUser(providerUser: Omit<ProviderUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProviderUser> {
    try {
      const [user] = await db.insert(providerUsers)
        .values({
          ...providerUser,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .onConflictDoUpdate({
          target: [providerUsers.provider, providerUsers.providerId],
          set: {
            ...providerUser,
            updatedAt: new Date()
          }
        })
        .returning();
      return user;
    } catch (error) {
      console.error('Error upserting provider user:', error);
      throw error;
    }
  }

  async updateProviderUserRole(provider: string, providerId: string, role: string): Promise<ProviderUser | undefined> {
    try {
      const [updatedUser] = await db.update(providerUsers)
        .set({ role, updatedAt: new Date() })
        .where(and(eq(providerUsers.provider, provider), eq(providerUsers.providerId, providerId)))
        .returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating provider user role:', error);
      return undefined;
    }
  }

  // Password reset tokens
  async createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken> {
    try {
      const [newToken] = await db.insert(passwordResetTokens)
        .values({
          ...token,
          createdAt: new Date()
        })
        .returning();
      return newToken;
    } catch (error) {
      console.error('Error creating password reset token:', error);
      throw error;
    }
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    try {
      const [resetToken] = await db.select().from(passwordResetTokens)
        .where(eq(passwordResetTokens.token, token));
      return resetToken;
    } catch (error) {
      console.error('Error getting password reset token:', error);
      return undefined;
    }
  }

  async markPasswordResetTokenAsUsed(token: string): Promise<boolean> {
    try {
      await db.update(passwordResetTokens)
        .set({ used: true })
        .where(eq(passwordResetTokens.token, token));
      return true;
    } catch (error) {
      console.error('Error marking password reset token as used:', error);
      return false;
    }
  }

  async deleteExpiredPasswordResetTokens(): Promise<void> {
    try {
      await db.delete(passwordResetTokens)
        .where(lt(passwordResetTokens.expiresAt, new Date()));
    } catch (error) {
      console.error('Error deleting expired password reset tokens:', error);
    }
  }

  // Director profiles
  async createDirectorProfile(profile: Omit<DirectorProfile, 'id'>): Promise<DirectorProfile> {
    try {
      const [newProfile] = await db.insert(directorProfiles).values(profile).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating director profile:', error);
      throw error;
    }
  }

  async getDirectorProfile(userId: number): Promise<DirectorProfile | undefined> {
    try {
      const [profile] = await db.select().from(directorProfiles)
        .where(eq(directorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting director profile:', error);
      return undefined;
    }
  }

  async updateDirectorProfile(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined> {
    try {
      const [updatedProfile] = await db.update(directorProfiles)
        .set(profile)
        .where(eq(directorProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error('Error updating director profile:', error);
      return undefined;
    }
  }

  async deleteDirectorProfile(id: number): Promise<boolean> {
    try {
      await db.delete(directorProfiles).where(eq(directorProfiles.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting director profile:', error);
      return false;
    }
  }

  async getDirectorProfiles(): Promise<DirectorProfile[]> {
    try {
      return await db.select().from(directorProfiles);
    } catch (error) {
      console.error('Error getting director profiles:', error);
      return [];
    }
  }

  // Client profiles
  async createClientProfile(profile: Omit<ClientProfile, 'id'>): Promise<ClientProfile> {
    try {
      const [newProfile] = await db.insert(clientProfiles).values(profile).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating client profile:', error);
      throw error;
    }
  }

  async getClientProfile(userId: number): Promise<ClientProfile | undefined> {
    try {
      const [profile] = await db.select().from(clientProfiles)
        .where(eq(clientProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting client profile:', error);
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

  async deleteClientProfile(id: number): Promise<boolean> {
    try {
      await db.delete(clientProfiles).where(eq(clientProfiles.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting client profile:', error);
      return false;
    }
  }

  async getClientProfiles(): Promise<ClientProfile[]> {
    try {
      return await db.select().from(clientProfiles);
    } catch (error) {
      console.error('Error getting client profiles:', error);
      return [];
    }
  }

  // Projects
  async createProject(project: Omit<Project, 'id' | 'createdAt'>): Promise<Project> {
    try {
      const [newProject] = await db.insert(projects)
        .values({
          ...project,
          createdAt: new Date()
        })
        .returning();
      return newProject;
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }

  async getProject(id: number): Promise<Project | undefined> {
    try {
      const [project] = await db.select().from(projects).where(eq(projects.id, id));
      return project;
    } catch (error) {
      console.error('Error getting project:', error);
      return undefined;
    }
  }

  async updateProject(id: number, project: Partial<Project>): Promise<Project | undefined> {
    try {
      const [updatedProject] = await db.update(projects)
        .set(project)
        .where(eq(projects.id, id))
        .returning();
      return updatedProject;
    } catch (error) {
      console.error('Error updating project:', error);
      return undefined;
    }
  }

  async deleteProject(id: number): Promise<boolean> {
    try {
      await db.delete(projects).where(eq(projects.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting project:', error);
      return false;
    }
  }

  async getProjects(): Promise<Project[]> {
    try {
      return await db.select().from(projects);
    } catch (error) {
      console.error('Error getting projects:', error);
      return [];
    }
  }

  async getProjectsByClient(clientId: number): Promise<Project[]> {
    try {
      return await db.select().from(projects).where(eq(projects.clientId, clientId));
    } catch (error) {
      console.error('Error getting projects by client:', error);
      return [];
    }
  }

  async getProjectsByStatus(status: string): Promise<Project[]> {
    try {
      return await db.select().from(projects).where(eq(projects.status, status as any));
    } catch (error) {
      console.error('Error getting projects by status:', error);
      return [];
    }
  }

  // Shortlists
  async createShortlistItem(item: Omit<Shortlist, 'id' | 'createdAt'>): Promise<Shortlist> {
    try {
      const [newItem] = await db.insert(shortlists)
        .values({
          ...item,
          createdAt: new Date()
        })
        .returning();
      return newItem;
    } catch (error) {
      console.error('Error creating shortlist item:', error);
      throw error;
    }
  }

  async getShortlistItem(id: number): Promise<ShortlistItem | undefined> {
    try {
      const [item] = await db.select().from(shortlists).where(eq(shortlists.id, id));
      return item;
    } catch (error) {
      console.error('Error getting shortlist item:', error);
      return undefined;
    }
  }

  async updateShortlistItem(id: number, item: Partial<ShortlistItem>): Promise<ShortlistItem | undefined> {
    try {
      const [updatedItem] = await db.update(shortlists)
        .set(item)
        .where(eq(shortlists.id, id))
        .returning();
      return updatedItem;
    } catch (error) {
      console.error('Error updating shortlist item:', error);
      return undefined;
    }
  }

  async deleteShortlistItem(id: number): Promise<boolean> {
    try {
      await db.delete(shortlists).where(eq(shortlists.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting shortlist item:', error);
      return false;
    }
  }

  async getShortlistsByProject(projectId: number): Promise<ShortlistItem[]> {
    try {
      return await db.select().from(shortlists).where(eq(shortlists.projectId, projectId));
    } catch (error) {
      console.error('Error getting shortlists by project:', error);
      return [];
    }
  }

  async getShortlistsByDirector(directorId: number): Promise<ShortlistItem[]> {
    try {
      return await db.select().from(shortlists).where(eq(shortlists.directorId, directorId));
    } catch (error) {
      console.error('Error getting shortlists by director:', error);
      return [];
    }
  }

  // Availability requests
  async createAvailabilityRequest(request: Omit<AvailabilityRequest, 'id' | 'createdAt'>): Promise<AvailabilityRequest> {
    try {
      const [newRequest] = await db.insert(availabilityRequests)
        .values({
          ...request,
          createdAt: new Date()
        })
        .returning();
      return newRequest;
    } catch (error) {
      console.error('Error creating availability request:', error);
      throw error;
    }
  }

  async getAvailabilityRequest(id: number): Promise<AvailabilityRequest | undefined> {
    try {
      const [request] = await db.select().from(availabilityRequests)
        .where(eq(availabilityRequests.id, id));
      return request;
    } catch (error) {
      console.error('Error getting availability request:', error);
      return undefined;
    }
  }

  async updateAvailabilityRequest(id: number, request: Partial<AvailabilityRequest>): Promise<AvailabilityRequest | undefined> {
    try {
      const [updatedRequest] = await db.update(availabilityRequests)
        .set(request)
        .where(eq(availabilityRequests.id, id))
        .returning();
      return updatedRequest;
    } catch (error) {
      console.error('Error updating availability request:', error);
      return undefined;
    }
  }

  async deleteAvailabilityRequest(id: number): Promise<boolean> {
    try {
      await db.delete(availabilityRequests).where(eq(availabilityRequests.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting availability request:', error);
      return false;
    }
  }

  async getAvailabilityRequestsByProject(projectId: number): Promise<AvailabilityRequest[]> {
    try {
      return await db.select().from(availabilityRequests)
        .where(eq(availabilityRequests.projectId, projectId));
    } catch (error) {
      console.error('Error getting availability requests by project:', error);
      return [];
    }
  }

  async getAvailabilityRequestsByDirector(directorId: number): Promise<AvailabilityRequest[]> {
    try {
      return await db.select().from(availabilityRequests)
        .where(eq(availabilityRequests.directorId, directorId));
    } catch (error) {
      console.error('Error getting availability requests by director:', error);
      return [];
    }
  }

  // Messages
  async createMessage(message: Omit<Message, 'id' | 'createdAt'>): Promise<Message> {
    try {
      const [newMessage] = await db.insert(messages)
        .values({
          ...message,
          createdAt: new Date()
        })
        .returning();
      return newMessage;
    } catch (error) {
      console.error('Error creating message:', error);
      throw error;
    }
  }

  async getMessage(id: number): Promise<Message | undefined> {
    try {
      const [message] = await db.select().from(messages).where(eq(messages.id, id));
      return message;
    } catch (error) {
      console.error('Error getting message:', error);
      return undefined;
    }
  }

  async updateMessage(id: number, message: Partial<Message>): Promise<Message | undefined> {
    try {
      const [updatedMessage] = await db.update(messages)
        .set(message)
        .where(eq(messages.id, id))
        .returning();
      return updatedMessage;
    } catch (error) {
      console.error('Error updating message:', error);
      return undefined;
    }
  }

  async deleteMessage(id: number): Promise<boolean> {
    try {
      await db.delete(messages).where(eq(messages.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting message:', error);
      return false;
    }
  }

  async getMessagesByProject(projectId: number): Promise<Message[]> {
    try {
      return await db.select().from(messages)
        .where(eq(messages.projectId, projectId))
        .orderBy(asc(messages.createdAt));
    } catch (error) {
      console.error('Error getting messages by project:', error);
      return [];
    }
  }

  async getMessagesByUser(userId: number): Promise<Message[]> {
    try {
      return await db.select().from(messages)
        .where(or(eq(messages.fromUserId, userId), eq(messages.toUserId, userId)))
        .orderBy(desc(messages.createdAt));
    } catch (error) {
      console.error('Error getting messages by user:', error);
      return [];
    }
  }

  async getConversation(user1Id: number, user2Id: number): Promise<Message[]> {
    try {
      return await db.select().from(messages)
        .where(
          or(
            and(eq(messages.fromUserId, user1Id), eq(messages.toUserId, user2Id)),
            and(eq(messages.fromUserId, user2Id), eq(messages.toUserId, user1Id))
          )
        )
        .orderBy(asc(messages.createdAt));
    } catch (error) {
      console.error('Error getting conversation:', error);
      return [];
    }
  }

  // Tags
  async createTag(tag: Omit<Tag, 'id'>): Promise<Tag> {
    try {
      const [newTag] = await db.insert(tags).values(tag).returning();
      return newTag;
    } catch (error) {
      console.error('Error creating tag:', error);
      throw error;
    }
  }

  async getTag(id: number): Promise<Tag | undefined> {
    try {
      const [tag] = await db.select().from(tags).where(eq(tags.id, id));
      return tag;
    } catch (error) {
      console.error('Error getting tag:', error);
      return undefined;
    }
  }

  async updateTag(id: number, tag: Partial<Tag>): Promise<Tag | undefined> {
    try {
      const [updatedTag] = await db.update(tags)
        .set(tag)
        .where(eq(tags.id, id))
        .returning();
      return updatedTag;
    } catch (error) {
      console.error('Error updating tag:', error);
      return undefined;
    }
  }

  async deleteTag(id: number): Promise<boolean> {
    try {
      await db.delete(tags).where(eq(tags.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting tag:', error);
      return false;
    }
  }

  async getTags(): Promise<Tag[]> {
    try {
      return await db.select().from(tags);
    } catch (error) {
      console.error('Error getting tags:', error);
      return [];
    }
  }

  async getTagsByCategory(category: string): Promise<Tag[]> {
    try {
      return await db.select().from(tags).where(eq(tags.category, category));
    } catch (error) {
      console.error('Error getting tags by category:', error);
      return [];
    }
  }

  // Director tags
  async addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag> {
    try {
      const [newDirectorTag] = await db.insert(directorTags)
        .values({ directorId, tagId })
        .returning();
      return newDirectorTag;
    } catch (error) {
      console.error('Error adding director tag:', error);
      throw error;
    }
  }

  async removeDirectorTag(directorId: number, tagId: number): Promise<boolean> {
    try {
      await db.delete(directorTags)
        .where(and(eq(directorTags.directorId, directorId), eq(directorTags.tagId, tagId)));
      return true;
    } catch (error) {
      console.error('Error removing director tag:', error);
      return false;
    }
  }

  async getDirectorTags(directorId: number): Promise<Tag[]> {
    try {
      const result = await db.select({ tag: tags })
        .from(directorTags)
        .innerJoin(tags, eq(directorTags.tagId, tags.id))
        .where(eq(directorTags.directorId, directorId));
      return result.map(r => r.tag);
    } catch (error) {
      console.error('Error getting director tags:', error);
      return [];
    }
  }

  async getDirectorsByTag(tagId: number): Promise<DirectorProfile[]> {
    try {
      const result = await db.select({ profile: directorProfiles })
        .from(directorTags)
        .innerJoin(directorProfiles, eq(directorTags.directorId, directorProfiles.id))
        .where(eq(directorTags.tagId, tagId));
      return result.map(r => r.profile);
    } catch (error) {
      console.error('Error getting directors by tag:', error);
      return [];
    }
  }

  // Project metrics
  async createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt'>): Promise<ProjectMetrics> {
    try {
      const [newMetrics] = await db.insert(projectMetrics)
        .values({
          ...metrics,
          createdAt: new Date()
        })
        .returning();
      return newMetrics;
    } catch (error) {
      console.error('Error creating project metrics:', error);
      throw error;
    }
  }

  async getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined> {
    try {
      const [metrics] = await db.select().from(projectMetrics)
        .where(eq(projectMetrics.projectId, projectId));
      return metrics;
    } catch (error) {
      console.error('Error getting project metrics:', error);
      return undefined;
    }
  }

  async updateProjectMetrics(projectId: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined> {
    try {
      const [updatedMetrics] = await db.update(projectMetrics)
        .set(metrics)
        .where(eq(projectMetrics.projectId, projectId))
        .returning();
      return updatedMetrics;
    } catch (error) {
      console.error('Error updating project metrics:', error);
      return undefined;
    }
  }

  async deleteProjectMetrics(projectId: number): Promise<boolean> {
    try {
      await db.delete(projectMetrics).where(eq(projectMetrics.projectId, projectId));
      return true;
    } catch (error) {
      console.error('Error deleting project metrics:', error);
      return false;
    }
  }

  // Treatments
  async createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt'>): Promise<Treatment> {
    try {
      const [newTreatment] = await db.insert(treatments)
        .values({
          ...treatment,
          createdAt: new Date()
        })
        .returning();
      return newTreatment;
    } catch (error) {
      console.error('Error creating treatment:', error);
      throw error;
    }
  }

  async getTreatment(id: number): Promise<Treatment | undefined> {
    try {
      const [treatment] = await db.select().from(treatments).where(eq(treatments.id, id));
      return treatment;
    } catch (error) {
      console.error('Error getting treatment:', error);
      return undefined;
    }
  }

  async updateTreatment(id: number, treatment: Partial<Treatment>): Promise<Treatment | undefined> {
    try {
      const [updatedTreatment] = await db.update(treatments)
        .set(treatment)
        .where(eq(treatments.id, id))
        .returning();
      return updatedTreatment;
    } catch (error) {
      console.error('Error updating treatment:', error);
      return undefined;
    }
  }

  async deleteTreatment(id: number): Promise<boolean> {
    try {
      await db.delete(treatments).where(eq(treatments.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting treatment:', error);
      return false;
    }
  }

  async getTreatmentsByProject(projectId: number): Promise<Treatment[]> {
    try {
      return await db.select().from(treatments)
        .where(eq(treatments.shortlistId, projectId))
        .orderBy(desc(treatments.createdAt));
    } catch (error) {
      console.error('Error getting treatments by project:', error);
      return [];
    }
  }

  async getTreatmentsByDirector(directorId: number): Promise<Treatment[]> {
    try {
      // This would need a join with shortlists to get directorId
      return [];
    } catch (error) {
      console.error('Error getting treatments by director:', error);
      return [];
    }
  }

  // Director questionnaires
  async createDirectorQuestionnaire(questionnaire: Omit<DirectorQuestionnaire, 'id' | 'createdAt'>): Promise<DirectorQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(directorQuestionnaires)
        .values({
          ...questionnaire,
          createdAt: new Date()
        })
        .returning();
      return newQuestionnaire;
    } catch (error) {
      console.error('Error creating director questionnaire:', error);
      throw error;
    }
  }

  async getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined> {
    try {
      const [questionnaire] = await db.select().from(directorQuestionnaires)
        .where(eq(directorQuestionnaires.directorId, directorId));
      return questionnaire;
    } catch (error) {
      console.error('Error getting director questionnaire:', error);
      return undefined;
    }
  }

  async updateDirectorQuestionnaire(id: number, questionnaire: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire | undefined> {
    try {
      const [updatedQuestionnaire] = await db.update(directorQuestionnaires)
        .set(questionnaire)
        .where(eq(directorQuestionnaires.id, id))
        .returning();
      return updatedQuestionnaire;
    } catch (error) {
      console.error('Error updating director questionnaire:', error);
      return undefined;
    }
  }

  async deleteDirectorQuestionnaire(id: number): Promise<boolean> {
    try {
      await db.delete(directorQuestionnaires).where(eq(directorQuestionnaires.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting director questionnaire:', error);
      return false;
    }
  }

  // Creative style questionnaires
  async createCreativeStyleQuestionnaire(questionnaire: Omit<CreativeStyleQuestionnaire, 'id'>): Promise<CreativeStyleQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(creativeStyleQuestionnaires).values(questionnaire).returning();
      return newQuestionnaire;
    } catch (error) {
      console.error('Error creating creative style questionnaire:', error);
      throw error;
    }
  }

  async getCreativeStyleQuestionnaire(id: number): Promise<CreativeStyleQuestionnaire | undefined> {
    try {
      const [questionnaire] = await db.select().from(creativeStyleQuestionnaires)
        .where(eq(creativeStyleQuestionnaires.id, id));
      return questionnaire;
    } catch (error) {
      console.error('Error getting creative style questionnaire:', error);
      return undefined;
    }
  }

  async updateCreativeStyleQuestionnaire(id: number, questionnaire: Partial<CreativeStyleQuestionnaire>): Promise<CreativeStyleQuestionnaire | undefined> {
    try {
      const [updatedQuestionnaire] = await db.update(creativeStyleQuestionnaires)
        .set(questionnaire)
        .where(eq(creativeStyleQuestionnaires.id, id))
        .returning();
      return updatedQuestionnaire;
    } catch (error) {
      console.error('Error updating creative style questionnaire:', error);
      return undefined;
    }
  }

  async deleteCreativeStyleQuestionnaire(id: number): Promise<boolean> {
    try {
      await db.delete(creativeStyleQuestionnaires).where(eq(creativeStyleQuestionnaires.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creative style questionnaire:', error);
      return false;
    }
  }

  // Project preference questionnaires
  async createProjectPreferenceQuestionnaire(questionnaire: Omit<ProjectPreferenceQuestionnaire, 'id'>): Promise<ProjectPreferenceQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(projectPreferenceQuestionnaires).values(questionnaire).returning();
      return newQuestionnaire;
    } catch (error) {
      console.error('Error creating project preference questionnaire:', error);
      throw error;
    }
  }

  async getProjectPreferenceQuestionnaire(id: number): Promise<ProjectPreferenceQuestionnaire | undefined> {
    try {
      const [questionnaire] = await db.select().from(projectPreferenceQuestionnaires)
        .where(eq(projectPreferenceQuestionnaires.id, id));
      return questionnaire;
    } catch (error) {
      console.error('Error getting project preference questionnaire:', error);
      return undefined;
    }
  }

  async updateProjectPreferenceQuestionnaire(id: number, questionnaire: Partial<ProjectPreferenceQuestionnaire>): Promise<ProjectPreferenceQuestionnaire | undefined> {
    try {
      const [updatedQuestionnaire] = await db.update(projectPreferenceQuestionnaires)
        .set(questionnaire)
        .where(eq(projectPreferenceQuestionnaires.id, id))
        .returning();
      return updatedQuestionnaire;
    } catch (error) {
      console.error('Error updating project preference questionnaire:', error);
      return undefined;
    }
  }

  async deleteProjectPreferenceQuestionnaire(id: number): Promise<boolean> {
    try {
      await db.delete(projectPreferenceQuestionnaires).where(eq(projectPreferenceQuestionnaires.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting project preference questionnaire:', error);
      return false;
    }
  }

  // Working style questionnaires
  async createWorkingStyleQuestionnaire(questionnaire: Omit<WorkingStyleQuestionnaire, 'id'>): Promise<WorkingStyleQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(workingStyleQuestionnaires).values(questionnaire).returning();
      return newQuestionnaire;
    } catch (error) {
      console.error('Error creating working style questionnaire:', error);
      throw error;
    }
  }

  async getWorkingStyleQuestionnaire(id: number): Promise<WorkingStyleQuestionnaire | undefined> {
    try {
      const [questionnaire] = await db.select().from(workingStyleQuestionnaires)
        .where(eq(workingStyleQuestionnaires.id, id));
      return questionnaire;
    } catch (error) {
      console.error('Error getting working style questionnaire:', error);
      return undefined;
    }
  }

  async updateWorkingStyleQuestionnaire(id: number, questionnaire: Partial<WorkingStyleQuestionnaire>): Promise<WorkingStyleQuestionnaire | undefined> {
    try {
      const [updatedQuestionnaire] = await db.update(workingStyleQuestionnaires)
        .set(questionnaire)
        .where(eq(workingStyleQuestionnaires.id, id))
        .returning();
      return updatedQuestionnaire;
    } catch (error) {
      console.error('Error updating working style questionnaire:', error);
      return undefined;
    }
  }

  async deleteWorkingStyleQuestionnaire(id: number): Promise<boolean> {
    try {
      await db.delete(workingStyleQuestionnaires).where(eq(workingStyleQuestionnaires.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting working style questionnaire:', error);
      return false;
    }
  }

  // Career focus questionnaires
  async createCareerFocusQuestionnaire(questionnaire: Omit<CareerFocusQuestionnaire, 'id'>): Promise<CareerFocusQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(careerFocusQuestionnaires).values(questionnaire).returning();
      return newQuestionnaire;
    } catch (error) {
      console.error('Error creating career focus questionnaire:', error);
      throw error;
    }
  }

  async getCareerFocusQuestionnaire(id: number): Promise<CareerFocusQuestionnaire | undefined> {
    try {
      const [questionnaire] = await db.select().from(careerFocusQuestionnaires)
        .where(eq(careerFocusQuestionnaires.id, id));
      return questionnaire;
    } catch (error) {
      console.error('Error getting career focus questionnaire:', error);
      return undefined;
    }
  }

  async updateCareerFocusQuestionnaire(id: number, questionnaire: Partial<CareerFocusQuestionnaire>): Promise<CareerFocusQuestionnaire | undefined> {
    try {
      const [updatedQuestionnaire] = await db.update(careerFocusQuestionnaires)
        .set(questionnaire)
        .where(eq(careerFocusQuestionnaires.id, id))
        .returning();
      return updatedQuestionnaire;
    } catch (error) {
      console.error('Error updating career focus questionnaire:', error);
      return undefined;
    }
  }

  async deleteCareerFocusQuestionnaire(id: number): Promise<boolean> {
    try {
      await db.delete(careerFocusQuestionnaires).where(eq(careerFocusQuestionnaires.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting career focus questionnaire:', error);
      return false;
    }
  }

  // Open-ended responses
  async createOpenEndedResponse(response: Omit<OpenEndedResponse, 'id'>): Promise<OpenEndedResponse> {
    try {
      const [newResponse] = await db.insert(openEndedResponses).values(response).returning();
      return newResponse;
    } catch (error) {
      console.error('Error creating open-ended response:', error);
      throw error;
    }
  }

  async getOpenEndedResponse(id: number): Promise<OpenEndedResponse | undefined> {
    try {
      const [response] = await db.select().from(openEndedResponses)
        .where(eq(openEndedResponses.id, id));
      return response;
    } catch (error) {
      console.error('Error getting open-ended response:', error);
      return undefined;
    }
  }

  async updateOpenEndedResponse(id: number, response: Partial<OpenEndedResponse>): Promise<OpenEndedResponse | undefined> {
    try {
      const [updatedResponse] = await db.update(openEndedResponses)
        .set(response)
        .where(eq(openEndedResponses.id, id))
        .returning();
      return updatedResponse;
    } catch (error) {
      console.error('Error updating open-ended response:', error);
      return undefined;
    }
  }

  async deleteOpenEndedResponse(id: number): Promise<boolean> {
    try {
      await db.delete(openEndedResponses).where(eq(openEndedResponses.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting open-ended response:', error);
      return false;
    }
  }

  // Production docs
  async createProductionDoc(doc: Omit<ProductionDoc, 'id' | 'createdAt'>): Promise<ProductionDoc> {
    try {
      const [newDoc] = await db.insert(productionDocs)
        .values({
          ...doc,
          createdAt: new Date()
        })
        .returning();
      return newDoc;
    } catch (error) {
      console.error('Error creating production doc:', error);
      throw error;
    }
  }

  async getProductionDoc(id: number): Promise<ProductionDoc | undefined> {
    try {
      const [doc] = await db.select().from(productionDocs).where(eq(productionDocs.id, id));
      return doc;
    } catch (error) {
      console.error('Error getting production doc:', error);
      return undefined;
    }
  }

  async updateProductionDoc(id: number, doc: Partial<ProductionDoc>): Promise<ProductionDoc | undefined> {
    try {
      const [updatedDoc] = await db.update(productionDocs)
        .set(doc)
        .where(eq(productionDocs.id, id))
        .returning();
      return updatedDoc;
    } catch (error) {
      console.error('Error updating production doc:', error);
      return undefined;
    }
  }

  async deleteProductionDoc(id: number): Promise<boolean> {
    try {
      await db.delete(productionDocs).where(eq(productionDocs.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting production doc:', error);
      return false;
    }
  }

  async getProductionDocsByProject(projectId: number): Promise<ProductionDoc[]> {
    try {
      return await db.select().from(productionDocs)
        .where(eq(productionDocs.projectId, projectId))
        .orderBy(desc(productionDocs.createdAt));
    } catch (error) {
      console.error('Error getting production docs by project:', error);
      return [];
    }
  }

  // System settings
  async getSystemSetting(key: string): Promise<SystemSettings | undefined> {
    try {
      const [setting] = await db.select().from(systemSettings)
        .where(eq(systemSettings.key, key));
      return setting;
    } catch (error) {
      console.error('Error getting system setting:', error);
      return undefined;
    }
  }

  async setSystemSetting(key: string, value: any): Promise<SystemSetting> {
    try {
      const [setting] = await db.insert(systemSettings)
        .values({ key, value })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value }
        })
        .returning();
      return setting;
    } catch (error) {
      console.error('Error setting system setting:', error);
      throw error;
    }
  }

  async deleteSystemSetting(key: string): Promise<boolean> {
    try {
      await db.delete(systemSettings).where(eq(systemSettings.key, key));
      return true;
    } catch (error) {
      console.error('Error deleting system setting:', error);
      return false;
    }
  }

  async getAllSystemSettings(): Promise<SystemSetting[]> {
    try {
      return await db.select().from(systemSettings);
    } catch (error) {
      console.error('Error getting all system settings:', error);
      return [];
    }
  }

  // Photographer profiles
  async createPhotographerProfile(profile: Omit<PhotographerProfile, 'id'>): Promise<PhotographerProfile> {
    try {
      const [newProfile] = await db.insert(photographerProfiles).values(profile).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating photographer profile:', error);
      throw error;
    }
  }

  async getPhotographerProfile(userId: number): Promise<PhotographerProfile | undefined> {
    try {
      const [profile] = await db.select().from(photographerProfiles)
        .where(eq(photographerProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting photographer profile:', error);
      return undefined;
    }
  }

  async updatePhotographerProfile(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined> {
    try {
      const [updatedProfile] = await db.update(photographerProfiles)
        .set(profile)
        .where(eq(photographerProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error('Error updating photographer profile:', error);
      return undefined;
    }
  }

  async deletePhotographerProfile(id: number): Promise<boolean> {
    try {
      await db.delete(photographerProfiles).where(eq(photographerProfiles.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting photographer profile:', error);
      return false;
    }
  }

  async getPhotographerProfiles(): Promise<PhotographerProfile[]> {
    try {
      return await db.select().from(photographerProfiles);
    } catch (error) {
      console.error('Error getting photographer profiles:', error);
      return [];
    }
  }

  // Editor profiles
  async createEditorProfile(profile: Omit<EditorProfile, 'id'>): Promise<EditorProfile> {
    try {
      const [newProfile] = await db.insert(editorProfiles).values(profile).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating editor profile:', error);
      throw error;
    }
  }

  async getEditorProfile(userId: number): Promise<EditorProfile | undefined> {
    try {
      const [profile] = await db.select().from(editorProfiles)
        .where(eq(editorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting editor profile:', error);
      return undefined;
    }
  }

  async updateEditorProfile(id: number, profile: Partial<EditorProfile>): Promise<EditorProfile | undefined> {
    try {
      const [updatedProfile] = await db.update(editorProfiles)
        .set(profile)
        .where(eq(editorProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error('Error updating editor profile:', error);
      return undefined;
    }
  }

  async deleteEditorProfile(id: number): Promise<boolean> {
    try {
      await db.delete(editorProfiles).where(eq(editorProfiles.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting editor profile:', error);
      return false;
    }
  }

  async getEditorProfiles(): Promise<EditorProfile[]> {
    try {
      return await db.select().from(editorProfiles);
    } catch (error) {
      console.error('Error getting editor profiles:', error);
      return [];
    }
  }

  // Project role requirements
  async createProjectRoleRequirement(requirement: Omit<ProjectRoleRequirement, 'id'>): Promise<ProjectRoleRequirement> {
    try {
      const [newRequirement] = await db.insert(projectRoleRequirements).values(requirement).returning();
      return newRequirement;
    } catch (error) {
      console.error('Error creating project role requirement:', error);
      throw error;
    }
  }

  async getProjectRoleRequirement(id: number): Promise<ProjectRoleRequirement | undefined> {
    try {
      const [requirement] = await db.select().from(projectRoleRequirements)
        .where(eq(projectRoleRequirements.id, id));
      return requirement;
    } catch (error) {
      console.error('Error getting project role requirement:', error);
      return undefined;
    }
  }

  async updateProjectRoleRequirement(id: number, requirement: Partial<ProjectRoleRequirement>): Promise<ProjectRoleRequirement | undefined> {
    try {
      const [updatedRequirement] = await db.update(projectRoleRequirements)
        .set(requirement)
        .where(eq(projectRoleRequirements.id, id))
        .returning();
      return updatedRequirement;
    } catch (error) {
      console.error('Error updating project role requirement:', error);
      return undefined;
    }
  }

  async deleteProjectRoleRequirement(id: number): Promise<boolean> {
    try {
      await db.delete(projectRoleRequirements).where(eq(projectRoleRequirements.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting project role requirement:', error);
      return false;
    }
  }

  async getProjectRoleRequirements(projectId: number): Promise<ProjectRoleRequirement[]> {
    try {
      return await db.select().from(projectRoleRequirements)
        .where(eq(projectRoleRequirements.projectId, projectId));
    } catch (error) {
      console.error('Error getting project role requirements:', error);
      return [];
    }
  }

  // Creator profiles
  async createCreatorProfile(profile: Omit<CreatorProfile, 'id'>): Promise<CreatorProfile> {
    try {
      const [newProfile] = await db.insert(creatorProfiles).values(profile).returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating creator profile:', error);
      throw error;
    }
  }

  async getCreatorProfile(userId: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile:', error);
      return undefined;
    }
  }

  async updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined> {
    try {
      const [updatedProfile] = await db.update(creatorProfiles)
        .set(profile)
        .where(eq(creatorProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error('Error updating creator profile:', error);
      return undefined;
    }
  }

  async deleteCreatorProfile(id: number): Promise<boolean> {
    try {
      await db.delete(creatorProfiles).where(eq(creatorProfiles.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator profile:', error);
      return false;
    }
  }

  async getCreatorProfiles(): Promise<CreatorProfile[]> {
    try {
      return await db.select().from(creatorProfiles);
    } catch (error) {
      console.error('Error getting creator profiles:', error);
      return [];
    }
  }

  // Creator social accounts
  async createCreatorSocialAccount(account: Omit<CreatorSocialAccount, 'id'>): Promise<CreatorSocialAccount> {
    try {
      const [newAccount] = await db.insert(creatorSocialAccounts).values(account).returning();
      return newAccount;
    } catch (error) {
      console.error('Error creating creator social account:', error);
      throw error;
    }
  }

  async getCreatorSocialAccount(id: number): Promise<CreatorSocialAccount | undefined> {
    try {
      const [account] = await db.select().from(creatorSocialAccounts)
        .where(eq(creatorSocialAccounts.id, id));
      return account;
    } catch (error) {
      console.error('Error getting creator social account:', error);
      return undefined;
    }
  }

  async updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount | undefined> {
    try {
      const [updatedAccount] = await db.update(creatorSocialAccounts)
        .set(account)
        .where(eq(creatorSocialAccounts.id, id))
        .returning();
      return updatedAccount;
    } catch (error) {
      console.error('Error updating creator social account:', error);
      return undefined;
    }
  }

  async deleteCreatorSocialAccount(id: number): Promise<boolean> {
    try {
      await db.delete(creatorSocialAccounts).where(eq(creatorSocialAccounts.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator social account:', error);
      return false;
    }
  }

  async getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]> {
    try {
      return await db.select().from(creatorSocialAccounts)
        .where(eq(creatorSocialAccounts.creatorId, creatorId));
    } catch (error) {
      console.error('Error getting creator social accounts:', error);
      return [];
    }
  }

  // Creator content packages
  async createCreatorContentPackage(package_: Omit<CreatorContentPackage, 'id' | 'createdAt'>): Promise<CreatorContentPackage> {
    try {
      const [newPackage] = await db.insert(creatorContentPackages)
        .values({
          ...package_,
          createdAt: new Date()
        })
        .returning();
      return newPackage;
    } catch (error) {
      console.error('Error creating creator content package:', error);
      throw error;
    }
  }

  async getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined> {
    try {
      const [package_] = await db.select().from(creatorContentPackages)
        .where(eq(creatorContentPackages.id, id));
      return package_;
    } catch (error) {
      console.error('Error getting creator content package:', error);
      return undefined;
    }
  }

  async updateCreatorContentPackage(id: number, package_: Partial<CreatorContentPackage>): Promise<CreatorContentPackage | undefined> {
    try {
      const [updatedPackage] = await db.update(creatorContentPackages)
        .set(package_)
        .where(eq(creatorContentPackages.id, id))
        .returning();
      return updatedPackage;
    } catch (error) {
      console.error('Error updating creator content package:', error);
      return undefined;
    }
  }

  async deleteCreatorContentPackage(id: number): Promise<boolean> {
    try {
      await db.delete(creatorContentPackages).where(eq(creatorContentPackages.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator content package:', error);
      return false;
    }
  }

  async getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]> {
    try {
      return await db.select().from(creatorContentPackages)
        .where(eq(creatorContentPackages.creatorId, creatorId));
    } catch (error) {
      console.error('Error getting creator content packages:', error);
      return [];
    }
  }

  // Creator portfolio items
  async createCreatorPortfolioItem(item: Omit<CreatorPortfolioItem, 'id' | 'createdAt'>): Promise<CreatorPortfolioItem> {
    try {
      const [newItem] = await db.insert(creatorPortfolioItems)
        .values({
          ...item,
          createdAt: new Date()
        })
        .returning();
      return newItem;
    } catch (error) {
      console.error('Error creating creator portfolio item:', error);
      throw error;
    }
  }

  async getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined> {
    try {
      const [item] = await db.select().from(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.id, id));
      return item;
    } catch (error) {
      console.error('Error getting creator portfolio item:', error);
      return undefined;
    }
  }

  async updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem | undefined> {
    try {
      const [updatedItem] = await db.update(creatorPortfolioItems)
        .set(item)
        .where(eq(creatorPortfolioItems.id, id))
        .returning();
      return updatedItem;
    } catch (error) {
      console.error('Error updating creator portfolio item:', error);
      return undefined;
    }
  }

  async deleteCreatorPortfolioItem(id: number): Promise<boolean> {
    try {
      await db.delete(creatorPortfolioItems).where(eq(creatorPortfolioItems.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator portfolio item:', error);
      return false;
    }
  }

  async getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]> {
    try {
      return await db.select().from(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.creatorId, creatorId))
        .orderBy(desc(creatorPortfolioItems.createdAt));
    } catch (error) {
      console.error('Error getting creator portfolio items:', error);
      return [];
    }
  }

  // Creator analytics history
  async createCreatorAnalyticsHistory(analytics: Omit<CreatorAnalyticsHistory, 'id' | 'createdAt'>): Promise<CreatorAnalyticsHistory> {
    try {
      const [newAnalytics] = await db.insert(creatorAnalyticsHistory)
        .values({
          ...analytics,
          createdAt: new Date()
        })
        .returning();
      return newAnalytics;
    } catch (error) {
      console.error('Error creating creator analytics history:', error);
      throw error;
    }
  }

  async getCreatorAnalyticsHistory(id: number): Promise<CreatorAnalyticsHistory | undefined> {
    try {
      const [analytics] = await db.select().from(creatorAnalyticsHistory)
        .where(eq(creatorAnalyticsHistory.id, id));
      return analytics;
    } catch (error) {
      console.error('Error getting creator analytics history:', error);
      return undefined;
    }
  }

  async updateCreatorAnalyticsHistory(id: number, analytics: Partial<CreatorAnalyticsHistory>): Promise<CreatorAnalyticsHistory | undefined> {
    try {
      const [updatedAnalytics] = await db.update(creatorAnalyticsHistory)
        .set(analytics)
        .where(eq(creatorAnalyticsHistory.id, id))
        .returning();
      return updatedAnalytics;
    } catch (error) {
      console.error('Error updating creator analytics history:', error);
      return undefined;
    }
  }

  async deleteCreatorAnalyticsHistory(id: number): Promise<boolean> {
    try {
      await db.delete(creatorAnalyticsHistory).where(eq(creatorAnalyticsHistory.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator analytics history:', error);
      return false;
    }
  }

  async getCreatorAnalyticsHistoryByCreator(creatorId: number): Promise<CreatorAnalyticsHistory[]> {
    try {
      return await db.select().from(creatorAnalyticsHistory)
        .where(eq(creatorAnalyticsHistory.creatorId, creatorId))
        .orderBy(desc(creatorAnalyticsHistory.createdAt));
    } catch (error) {
      console.error('Error getting creator analytics history by creator:', error);
      return [];
    }
  }

  // Creator project matches
  async createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch> {
    try {
      const [newMatch] = await db.insert(creatorProjectMatches)
        .values({
          ...match,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();
      return newMatch;
    } catch (error) {
      console.error('Error creating creator project match:', error);
      throw error;
    }
  }

  async getCreatorProjectMatch(id: number): Promise<CreatorProjectMatch | undefined> {
    try {
      const [match] = await db.select().from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.id, id));
      return match;
    } catch (error) {
      console.error('Error getting creator project match:', error);
      return undefined;
    }
  }

  async updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch | undefined> {
    try {
      const [updatedMatch] = await db.update(creatorProjectMatches)
        .set({
          ...match,
          updatedAt: new Date()
        })
        .where(eq(creatorProjectMatches.id, id))
        .returning();
      return updatedMatch;
    } catch (error) {
      console.error('Error updating creator project match:', error);
      return undefined;
    }
  }

  async deleteCreatorProjectMatch(id: number): Promise<boolean> {
    try {
      await db.delete(creatorProjectMatches).where(eq(creatorProjectMatches.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting creator project match:', error);
      return false;
    }
  }

  async getCreatorProjectMatches(projectId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select().from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, projectId))
        .orderBy(desc(creatorProjectMatches.createdAt));
    } catch (error) {
      console.error('Error getting creator project matches:', error);
      return [];
    }
  }

  async getCreatorProjectMatchesByCreator(creatorId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select().from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.creatorId, creatorId))
        .orderBy(desc(creatorProjectMatches.createdAt));
    } catch (error) {
      console.error('Error getting creator project matches by creator:', error);
      return [];
    }
  }

  // Search and filtering
  async searchDirectors(query: string): Promise<DirectorProfile[]> {
    try {
      return await db.select().from(directorProfiles)
        .where(
          or(
            like(directorProfiles.bio, `%${query}%`),
            like(directorProfiles.location, `%${query}%`)
          )
        );
    } catch (error) {
      console.error('Error searching directors:', error);
      return [];
    }
  }

  async searchProjects(query: string): Promise<Project[]> {
    try {
      return await db.select().from(projects)
        .where(
          or(
            like(projects.title, `%${query}%`),
            like(projects.description, `%${query}%`)
          )
        );
    } catch (error) {
      console.error('Error searching projects:', error);
      return [];
    }
  }

  async getDirectorsByLocation(location: string): Promise<DirectorProfile[]> {
    try {
      return await db.select().from(directorProfiles)
        .where(like(directorProfiles.location, `%${location}%`));
    } catch (error) {
      console.error('Error getting directors by location:', error);
      return [];
    }
  }

  async getProjectsByBudgetRange(minBudget: number, maxBudget: number): Promise<Project[]> {
    try {
      return await db.select().from(projects)
        .where(
          and(
            gte(projects.extractedBudgetMin, minBudget),
            lte(projects.extractedBudgetMax, maxBudget)
          )
        );
    } catch (error) {
      console.error('Error getting projects by budget range:', error);
      return [];
    }
  }

  // Analytics and reporting
  async getProjectStats(): Promise<any> {
    try {
      const totalProjects = await db.select({ count: count() }).from(projects);
      const activeProjects = await db.select({ count: count() }).from(projects)
        .where(ne(projects.status, 'completed'));
      
      return {
        total: totalProjects[0]?.count || 0,
        active: activeProjects[0]?.count || 0
      };
    } catch (error) {
      console.error('Error getting project stats:', error);
      return { total: 0, active: 0 };
    }
  }

  async getDirectorStats(): Promise<any> {
    try {
      const totalDirectors = await db.select({ count: count() }).from(directorProfiles);
      const availableDirectors = await db.select({ count: count() }).from(directorProfiles)
        .where(eq(directorProfiles.availableForWork, true));
      
      return {
        total: totalDirectors[0]?.count || 0,
        available: availableDirectors[0]?.count || 0
      };
    } catch (error) {
      console.error('Error getting director stats:', error);
      return { total: 0, available: 0 };
    }
  }

  async getClientStats(): Promise<any> {
    try {
      const totalClients = await db.select({ count: count() }).from(clientProfiles);
      
      return {
        total: totalClients[0]?.count || 0
      };
    } catch (error) {
      console.error('Error getting client stats:', error);
      return { total: 0 };
    }
  }

  async getRecentActivity(): Promise<any> {
    try {
      const recentProjects = await db.select().from(projects)
        .orderBy(desc(projects.createdAt))
        .limit(5);
      
      const recentMessages = await db.select().from(messages)
        .orderBy(desc(messages.createdAt))
        .limit(10);
      
      return {
        recentProjects,
        recentMessages
      };
    } catch (error) {
      console.error('Error getting recent activity:', error);
      return { recentProjects: [], recentMessages: [] };
    }
  }

  // Bulk operations
  async bulkCreateUsers(users_: Omit<User, 'id' | 'createdAt'>[]): Promise<User[]> {
    try {
      return await db.insert(users).values(users_).returning();
    } catch (error) {
      console.error('Error bulk creating users:', error);
      return [];
    }
  }

  async bulkUpdateUsers(updates: { id: number; data: Partial<User> }[]): Promise<User[]> {
    try {
      const results: User[] = [];
      for (const update of updates) {
        const [updatedUser] = await db.update(users)
          .set(update.data)
          .where(eq(users.id, update.id))
          .returning();
        if (updatedUser) results.push(updatedUser);
      }
      return results;
    } catch (error) {
      console.error('Error bulk updating users:', error);
      return [];
    }
  }

  async bulkDeleteUsers(ids: number[]): Promise<boolean> {
    try {
      await db.delete(users).where(inArray(users.id, ids));
      return true;
    } catch (error) {
      console.error('Error bulk deleting users:', error);
      return false;
    }
  }
}

// Legacy MemStorage class for backwards compatibility
export class MemStorage implements IStorage {
  // Add minimal implementation to satisfy interface
  async getUserById(id: number): Promise<User | undefined> { return undefined; }
  async getUserByEmail(email: string): Promise<User | undefined> { return undefined; }
  async createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User> { throw new Error('Not implemented'); }
  async updateUser(id: number, user: Partial<User>): Promise<User | undefined> { return undefined; }
  async deleteUser(id: number): Promise<boolean> { return false; }
  async getUsers(): Promise<User[]> { return []; }
  async getReplitUser(replitId: string): Promise<ReplitUser | undefined> { return undefined; }
  async upsertReplitUser(replitUser: Omit<ReplitUser, 'createdAt' | 'updatedAt'>): Promise<ReplitUser> { throw new Error('Not implemented'); }
  async updateReplitUserRole(replitId: string, role: string): Promise<ReplitUser | undefined> { return undefined; }
  async getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined> { return undefined; }
  async upsertProviderUser(providerUser: Omit<ProviderUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProviderUser> { throw new Error('Not implemented'); }
  async updateProviderUserRole(provider: string, providerId: string, role: string): Promise<ProviderUser | undefined> { return undefined; }
  async createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken> { throw new Error('Not implemented'); }
  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> { return undefined; }
  async markPasswordResetTokenAsUsed(token: string): Promise<boolean> { return false; }
  async deleteExpiredPasswordResetTokens(): Promise<void> { }
  async createDirectorProfile(profile: Omit<DirectorProfile, 'id'>): Promise<DirectorProfile> { throw new Error('Not implemented'); }
  async getDirectorProfile(userId: number): Promise<DirectorProfile | undefined> { return undefined; }
  async updateDirectorProfile(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined> { return undefined; }
  async deleteDirectorProfile(id: number): Promise<boolean> { return false; }
  async getDirectorProfiles(): Promise<DirectorProfile[]> { return []; }
  async createClientProfile(profile: Omit<ClientProfile, 'id'>): Promise<ClientProfile> { throw new Error('Not implemented'); }
  async getClientProfile(userId: number): Promise<ClientProfile | undefined> { return undefined; }
  async updateClientProfile(id: number, profile: Partial<ClientProfile>): Promise<ClientProfile | undefined> { return undefined; }
  async deleteClientProfile(id: number): Promise<boolean> { return false; }
  async getClientProfiles(): Promise<ClientProfile[]> { return []; }
  async createProject(project: Omit<Project, 'id' | 'createdAt'>): Promise<Project> { throw new Error('Not implemented'); }
  async getProject(id: number): Promise<Project | undefined> { return undefined; }
  async updateProject(id: number, project: Partial<Project>): Promise<Project | undefined> { return undefined; }
  async deleteProject(id: number): Promise<boolean> { return false; }
  async getProjects(): Promise<Project[]> { return []; }
  async getProjectsByClient(clientId: number): Promise<Project[]> { return []; }
  async getProjectsByStatus(status: string): Promise<Project[]> { return []; }
  async createShortlistItem(item: Omit<ShortlistItem, 'id' | 'createdAt'>): Promise<ShortlistItem> { throw new Error('Not implemented'); }
  async getShortlistItem(id: number): Promise<ShortlistItem | undefined> { return undefined; }
  async updateShortlistItem(id: number, item: Partial<ShortlistItem>): Promise<ShortlistItem | undefined> { return undefined; }
  async deleteShortlistItem(id: number): Promise<boolean> { return false; }
  async getShortlistsByProject(projectId: number): Promise<ShortlistItem[]> { return []; }
  async getShortlistsByDirector(directorId: number): Promise<ShortlistItem[]> { return []; }
  async createAvailabilityRequest(request: Omit<AvailabilityRequest, 'id' | 'createdAt'>): Promise<AvailabilityRequest> { throw new Error('Not implemented'); }
  async getAvailabilityRequest(id: number): Promise<AvailabilityRequest | undefined> { return undefined; }
  async updateAvailabilityRequest(id: number, request: Partial<AvailabilityRequest>): Promise<AvailabilityRequest | undefined> { return undefined; }
  async deleteAvailabilityRequest(id: number): Promise<boolean> { return false; }
  async getAvailabilityRequestsByProject(projectId: number): Promise<AvailabilityRequest[]> { return []; }
  async getAvailabilityRequestsByDirector(directorId: number): Promise<AvailabilityRequest[]> { return []; }
  async createMessage(message: Omit<Message, 'id' | 'createdAt'>): Promise<Message> { throw new Error('Not implemented'); }
  async getMessage(id: number): Promise<Message | undefined> { return undefined; }
  async updateMessage(id: number, message: Partial<Message>): Promise<Message | undefined> { return undefined; }
  async deleteMessage(id: number): Promise<boolean> { return false; }
  async getMessagesByProject(projectId: number): Promise<Message[]> { return []; }
  async getMessagesByUser(userId: number): Promise<Message[]> { return []; }
  async getConversation(user1Id: number, user2Id: number): Promise<Message[]> { return []; }
  async createTag(tag: Omit<Tag, 'id'>): Promise<Tag> { throw new Error('Not implemented'); }
  async getTag(id: number): Promise<Tag | undefined> { return undefined; }
  async updateTag(id: number, tag: Partial<Tag>): Promise<Tag | undefined> { return undefined; }
  async deleteTag(id: number): Promise<boolean> { return false; }
  async getTags(): Promise<Tag[]> { return []; }
  async getTagsByCategory(category: string): Promise<Tag[]> { return []; }
  async addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag> { throw new Error('Not implemented'); }
  async removeDirectorTag(directorId: number, tagId: number): Promise<boolean> { return false; }
  async getDirectorTags(directorId: number): Promise<Tag[]> { return []; }
  async getDirectorsByTag(tagId: number): Promise<DirectorProfile[]> { return []; }
  async createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt'>): Promise<ProjectMetrics> { throw new Error('Not implemented'); }
  async getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined> { return undefined; }
  async updateProjectMetrics(projectId: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined> { return undefined; }
  async deleteProjectMetrics(projectId: number): Promise<boolean> { return false; }
  async createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt'>): Promise<Treatment> { throw new Error('Not implemented'); }
  async getTreatment(id: number): Promise<Treatment | undefined> { return undefined; }
  async updateTreatment(id: number, treatment: Partial<Treatment>): Promise<Treatment | undefined> { return undefined; }
  async deleteTreatment(id: number): Promise<boolean> { return false; }
  async getTreatmentsByProject(projectId: number): Promise<Treatment[]> { return []; }
  async getTreatmentsByDirector(directorId: number): Promise<Treatment[]> { return []; }
  async createDirectorQuestionnaire(questionnaire: Omit<DirectorQuestionnaire, 'id' | 'createdAt'>): Promise<DirectorQuestionnaire> { throw new Error('Not implemented'); }
  async getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined> { return undefined; }
  async updateDirectorQuestionnaire(id: number, questionnaire: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire | undefined> { return undefined; }
  async deleteDirectorQuestionnaire(id: number): Promise<boolean> { return false; }
  async createCreativeStyleQuestionnaire(questionnaire: Omit<CreativeStyleQuestionnaire, 'id'>): Promise<CreativeStyleQuestionnaire> { throw new Error('Not implemented'); }
  async getCreativeStyleQuestionnaire(id: number): Promise<CreativeStyleQuestionnaire | undefined> { return undefined; }
  async updateCreativeStyleQuestionnaire(id: number, questionnaire: Partial<CreativeStyleQuestionnaire>): Promise<CreativeStyleQuestionnaire | undefined> { return undefined; }
  async deleteCreativeStyleQuestionnaire(id: number): Promise<boolean> { return false; }
  async createProjectPreferenceQuestionnaire(questionnaire: Omit<ProjectPreferenceQuestionnaire, 'id'>): Promise<ProjectPreferenceQuestionnaire> { throw new Error('Not implemented'); }
  async getProjectPreferenceQuestionnaire(id: number): Promise<ProjectPreferenceQuestionnaire | undefined> { return undefined; }
  async updateProjectPreferenceQuestionnaire(id: number, questionnaire: Partial<ProjectPreferenceQuestionnaire>): Promise<ProjectPreferenceQuestionnaire | undefined> { return undefined; }
  async deleteProjectPreferenceQuestionnaire(id: number): Promise<boolean> { return false; }
  async createWorkingStyleQuestionnaire(questionnaire: Omit<WorkingStyleQuestionnaire, 'id'>): Promise<WorkingStyleQuestionnaire> { throw new Error('Not implemented'); }
  async getWorkingStyleQuestionnaire(id: number): Promise<WorkingStyleQuestionnaire | undefined> { return undefined; }
  async updateWorkingStyleQuestionnaire(id: number, questionnaire: Partial<WorkingStyleQuestionnaire>): Promise<WorkingStyleQuestionnaire | undefined> { return undefined; }
  async deleteWorkingStyleQuestionnaire(id: number): Promise<boolean> { return false; }
  async createCareerFocusQuestionnaire(questionnaire: Omit<CareerFocusQuestionnaire, 'id'>): Promise<CareerFocusQuestionnaire> { throw new Error('Not implemented'); }
  async getCareerFocusQuestionnaire(id: number): Promise<CareerFocusQuestionnaire | undefined> { return undefined; }
  async updateCareerFocusQuestionnaire(id: number, questionnaire: Partial<CareerFocusQuestionnaire>): Promise<CareerFocusQuestionnaire | undefined> { return undefined; }
  async deleteCareerFocusQuestionnaire(id: number): Promise<boolean> { return false; }
  async createOpenEndedResponse(response: Omit<OpenEndedResponse, 'id'>): Promise<OpenEndedResponse> { throw new Error('Not implemented'); }
  async getOpenEndedResponse(id: number): Promise<OpenEndedResponse | undefined> { return undefined; }
  async updateOpenEndedResponse(id: number, response: Partial<OpenEndedResponse>): Promise<OpenEndedResponse | undefined> { return undefined; }
  async deleteOpenEndedResponse(id: number): Promise<boolean> { return false; }
  async createProductionDoc(doc: Omit<ProductionDoc, 'id' | 'createdAt'>): Promise<ProductionDoc> { throw new Error('Not implemented'); }
  async getProductionDoc(id: number): Promise<ProductionDoc | undefined> { return undefined; }
  async updateProductionDoc(id: number, doc: Partial<ProductionDoc>): Promise<ProductionDoc | undefined> { return undefined; }
  async deleteProductionDoc(id: number): Promise<boolean> { return false; }
  async getProductionDocsByProject(projectId: number): Promise<ProductionDoc[]> { return []; }
  async getSystemSetting(key: string): Promise<SystemSetting | undefined> { return undefined; }
  async setSystemSetting(key: string, value: any): Promise<SystemSetting> { throw new Error('Not implemented'); }
  async deleteSystemSetting(key: string): Promise<boolean> { return false; }
  async getAllSystemSettings(): Promise<SystemSetting[]> { return []; }
  async createPhotographerProfile(profile: Omit<PhotographerProfile, 'id'>): Promise<PhotographerProfile> { throw new Error('Not implemented'); }
  async getPhotographerProfile(userId: number): Promise<PhotographerProfile | undefined> { return undefined; }
  async updatePhotographerProfile(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined> { return undefined; }
  async deletePhotographerProfile(id: number): Promise<boolean> { return false; }
  async getPhotographerProfiles(): Promise<PhotographerProfile[]> { return []; }
  async createEditorProfile(profile: Omit<EditorProfile, 'id'>): Promise<EditorProfile> { throw new Error('Not implemented'); }
  async getEditorProfile(userId: number): Promise<EditorProfile | undefined> { return undefined; }
  async updateEditorProfile(id: number, profile: Partial<EditorProfile>): Promise<EditorProfile | undefined> { return undefined; }
  async deleteEditorProfile(id: number): Promise<boolean> { return false; }
  async getEditorProfiles(): Promise<EditorProfile[]> { return []; }
  async createProjectRoleRequirement(requirement: Omit<ProjectRoleRequirement, 'id'>): Promise<ProjectRoleRequirement> { throw new Error('Not implemented'); }
  async getProjectRoleRequirement(id: number): Promise<ProjectRoleRequirement | undefined> { return undefined; }
  async updateProjectRoleRequirement(id: number, requirement: Partial<ProjectRoleRequirement>): Promise<ProjectRoleRequirement | undefined> { return undefined; }
  async deleteProjectRoleRequirement(id: number): Promise<boolean> { return false; }
  async getProjectRoleRequirements(projectId: number): Promise<ProjectRoleRequirement[]> { return []; }
  async createCreatorProfile(profile: Omit<CreatorProfile, 'id'>): Promise<CreatorProfile> { throw new Error('Not implemented'); }
  async getCreatorProfile(userId: number): Promise<CreatorProfile | undefined> { return undefined; }
  async updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined> { return undefined; }
  async deleteCreatorProfile(id: number): Promise<boolean> { return false; }
  async getCreatorProfiles(): Promise<CreatorProfile[]> { return []; }
  async createCreatorSocialAccount(account: Omit<CreatorSocialAccount, 'id'>): Promise<CreatorSocialAccount> { throw new Error('Not implemented'); }
  async getCreatorSocialAccount(id: number): Promise<CreatorSocialAccount | undefined> { return undefined; }
  async updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount | undefined> { return undefined; }
  async deleteCreatorSocialAccount(id: number): Promise<boolean> { return false; }
  async getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]> { return []; }
  async createCreatorContentPackage(package_: Omit<CreatorContentPackage, 'id' | 'createdAt'>): Promise<CreatorContentPackage> { throw new Error('Not implemented'); }
  async getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined> { return undefined; }
  async updateCreatorContentPackage(id: number, package_: Partial<CreatorContentPackage>): Promise<CreatorContentPackage | undefined> { return undefined; }
  async deleteCreatorContentPackage(id: number): Promise<boolean> { return false; }
  async getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]> { return []; }
  async createCreatorPortfolioItem(item: Omit<CreatorPortfolioItem, 'id' | 'createdAt'>): Promise<CreatorPortfolioItem> { throw new Error('Not implemented'); }
  async getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined> { return undefined; }
  async updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem | undefined> { return undefined; }
  async deleteCreatorPortfolioItem(id: number): Promise<boolean> { return false; }
  async getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]> { return []; }
  async createCreatorAnalyticsHistory(analytics: Omit<CreatorAnalyticsHistory, 'id' | 'createdAt'>): Promise<CreatorAnalyticsHistory> { throw new Error('Not implemented'); }
  async getCreatorAnalyticsHistory(id: number): Promise<CreatorAnalyticsHistory | undefined> { return undefined; }
  async updateCreatorAnalyticsHistory(id: number, analytics: Partial<CreatorAnalyticsHistory>): Promise<CreatorAnalyticsHistory | undefined> { return undefined; }
  async deleteCreatorAnalyticsHistory(id: number): Promise<boolean> { return false; }
  async getCreatorAnalyticsHistoryByCreator(creatorId: number): Promise<CreatorAnalyticsHistory[]> { return []; }
  async createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch> { throw new Error('Not implemented'); }
  async getCreatorProjectMatch(id: number): Promise<CreatorProjectMatch | undefined> { return undefined; }
  async updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch | undefined> { return undefined; }
  async deleteCreatorProjectMatch(id: number): Promise<boolean> { return false; }
  async getCreatorProjectMatches(projectId: number): Promise<CreatorProjectMatch[]> { return []; }
  async getCreatorProjectMatchesByCreator(creatorId: number): Promise<CreatorProjectMatch[]> { return []; }
  async searchDirectors(query: string): Promise<DirectorProfile[]> { return []; }
  async searchProjects(query: string): Promise<Project[]> { return []; }
  async getDirectorsByLocation(location: string): Promise<DirectorProfile[]> { return []; }
  async getProjectsByBudgetRange(minBudget: number, maxBudget: number): Promise<Project[]> { return []; }
  async getProjectStats(): Promise<any> { return {}; }
  async getDirectorStats(): Promise<any> { return {}; }
  async getClientStats(): Promise<any> { return {}; }
  async getRecentActivity(): Promise<any> { return {}; }
  async bulkCreateUsers(users: Omit<User, 'id' | 'createdAt'>[]): Promise<User[]> { return []; }
  async bulkUpdateUsers(updates: { id: number; data: Partial<User> }[]): Promise<User[]> { return []; }
  async bulkDeleteUsers(ids: number[]): Promise<boolean> { return false; }
}

export const storage = new DBStorage();