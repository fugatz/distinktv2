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
  // Users
  createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User>;
  getUserById(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUser(id: number, user: Partial<User>): Promise<User | undefined>;
  deleteUser(id: number): Promise<boolean>;
  getUsers(): Promise<User[]>;
  updateUserPassword(id: number, password: string): Promise<boolean>;

  // Replit users
  createReplitUser(replitUser: Omit<ReplitUser, 'createdAt' | 'updatedAt'>): Promise<ReplitUser>;
  getReplitUserById(id: string): Promise<ReplitUser | undefined>;
  updateReplitUser(id: string, updates: Partial<ReplitUser>): Promise<ReplitUser | undefined>;
  deleteReplitUser(id: string): Promise<boolean>;
  getReplitUsers(): Promise<ReplitUser[]>;

  // Provider users
  createProviderUser(providerUser: Omit<ProviderUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProviderUser>;
  getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined>;
  updateProviderUser(id: number, updates: Partial<ProviderUser>): Promise<ProviderUser | undefined>;
  deleteProviderUser(id: number): Promise<boolean>;
  getProviderUsers(): Promise<ProviderUser[]>;

  // Password reset tokens
  createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenAsUsed(tokenId: number): Promise<boolean>;
  deletePasswordResetToken(id: number): Promise<boolean>;

  // Director profiles
  createDirectorProfile(profile: Omit<DirectorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<DirectorProfile>;
  getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined>;
  updateDirectorProfile(id: number, profile: Partial<DirectorProfile>): Promise<DirectorProfile | undefined>;
  deleteDirectorProfile(id: number): Promise<boolean>;
  getDirectorProfiles(): Promise<DirectorProfile[]>;
  getDirectorStats(): Promise<any>;

  // Client profiles
  createClientProfile(profile: Omit<ClientProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<ClientProfile>;
  getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined>;
  updateClientProfile(id: number, profile: Partial<ClientProfile>): Promise<ClientProfile | undefined>;
  deleteClientProfile(id: number): Promise<boolean>;
  getClientProfiles(): Promise<ClientProfile[]>;
  getClientProjects(clientId: number): Promise<Project[]>;

  // Projects
  createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project>;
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

  // Messages
  createMessage(message: Omit<Message, 'id' | 'createdAt'>): Promise<Message>;
  getMessage(id: number): Promise<Message | undefined>;
  updateMessage(id: number, message: Partial<Message>): Promise<Message | undefined>;
  deleteMessage(id: number): Promise<boolean>;
  getMessagesBetweenUsers(user1Id: number, user2Id: number): Promise<Message[]>;
  getMessagesForUser(userId: number): Promise<Message[]>;

  // Tags
  createTag(tag: Omit<Tag, 'id'>): Promise<Tag>;
  getTag(id: number): Promise<Tag | undefined>;
  updateTag(id: number, tag: Partial<Tag>): Promise<Tag | undefined>;
  deleteTag(id: number): Promise<boolean>;
  getTags(): Promise<Tag[]>;
  getTagByName(name: string): Promise<Tag | undefined>;

  // Director tags
  createDirectorTag(directorTag: Omit<DirectorTag, 'id'>): Promise<DirectorTag>;
  getDirectorTag(id: number): Promise<DirectorTag | undefined>;
  deleteDirectorTag(id: number): Promise<boolean>;
  getDirectorTagsByDirector(directorId: number): Promise<DirectorTag[]>;
  getDirectorTagsByTag(tagId: number): Promise<DirectorTag[]>;

  // Project metrics
  createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectMetrics>;
  getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined>;
  updateProjectMetrics(id: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined>;
  deleteProjectMetrics(id: number): Promise<boolean>;

  // Treatments
  createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Treatment>;
  getTreatment(id: number): Promise<Treatment | undefined>;
  updateTreatment(id: number, treatment: Partial<Treatment>): Promise<Treatment | undefined>;
  deleteTreatment(id: number): Promise<boolean>;
  getTreatmentsByShortlist(shortlistId: number): Promise<Treatment[]>;

  // Director questionnaires
  createDirectorQuestionnaire(questionnaire: Omit<DirectorQuestionnaire, 'id' | 'createdAt' | 'updatedAt'>): Promise<DirectorQuestionnaire>;
  getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined>;
  updateDirectorQuestionnaire(id: number, questionnaire: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire | undefined>;
  deleteDirectorQuestionnaire(id: number): Promise<boolean>;

  // System settings
  getSystemSetting(key: string): Promise<SystemSettings | undefined>;
  setSystemSetting(key: string, value: any): Promise<SystemSettings>;
  deleteSystemSetting(key: string): Promise<boolean>;
  getAllSystemSettings(): Promise<SystemSettings[]>;

  // Photographer profiles
  createPhotographerProfile(profile: Omit<PhotographerProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<PhotographerProfile>;
  getPhotographerProfile(id: number): Promise<PhotographerProfile | undefined>;
  getPhotographerProfileByUserId(userId: number): Promise<PhotographerProfile | undefined>;
  updatePhotographerProfile(id: number, profile: Partial<PhotographerProfile>): Promise<PhotographerProfile | undefined>;
  deletePhotographerProfile(id: number): Promise<boolean>;
  getPhotographerProfiles(): Promise<PhotographerProfile[]>;

  // Editor profiles
  createEditorProfile(profile: Omit<EditorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<EditorProfile>;
  getEditorProfile(id: number): Promise<EditorProfile | undefined>;
  getEditorProfileByUserId(userId: number): Promise<EditorProfile | undefined>;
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
  createCreatorProfile(profile: Omit<CreatorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProfile>;
  getCreatorProfile(id: number): Promise<CreatorProfile | undefined>;
  getCreatorProfileByUserId(userId: number): Promise<CreatorProfile | undefined>;
  updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile | undefined>;
  deleteCreatorProfile(id: number): Promise<boolean>;
  getCreatorProfiles(): Promise<CreatorProfile[]>;

  // Creator social accounts
  createCreatorSocialAccount(account: Omit<CreatorSocialAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorSocialAccount>;
  getCreatorSocialAccount(id: number): Promise<CreatorSocialAccount | undefined>;
  updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount | undefined>;
  deleteCreatorSocialAccount(id: number): Promise<boolean>;
  getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]>;

  // Creator content packages
  createCreatorContentPackage(pkg: Omit<CreatorContentPackage, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorContentPackage>;
  getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined>;
  updateCreatorContentPackage(id: number, pkg: Partial<CreatorContentPackage>): Promise<CreatorContentPackage | undefined>;
  deleteCreatorContentPackage(id: number): Promise<boolean>;
  getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]>;

  // Creator portfolio items
  createCreatorPortfolioItem(item: Omit<CreatorPortfolioItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorPortfolioItem>;
  getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined>;
  updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem | undefined>;
  deleteCreatorPortfolioItem(id: number): Promise<boolean>;
  getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]>;

  // Creator analytics history
  createCreatorAnalyticsHistory(analytics: Omit<CreatorAnalyticsHistory, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorAnalyticsHistory>;
  getCreatorAnalyticsHistory(id: number): Promise<CreatorAnalyticsHistory | undefined>;
  updateCreatorAnalyticsHistory(id: number, analytics: Partial<CreatorAnalyticsHistory>): Promise<CreatorAnalyticsHistory | undefined>;
  deleteCreatorAnalyticsHistory(id: number): Promise<boolean>;
  getCreatorAnalyticsHistoryByCreator(creatorId: number): Promise<CreatorAnalyticsHistory[]>;

  // Creator project matches
  createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch>;
  getCreatorProjectMatch(id: number): Promise<CreatorProjectMatch | undefined>;
  updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch | undefined>;
  deleteCreatorProjectMatch(id: number): Promise<boolean>;
  getCreatorProjectMatches(creatorId: number): Promise<CreatorProjectMatch[]>;
  getProjectCreatorMatches(projectId: number): Promise<CreatorProjectMatch[]>;
}

export class DBStorage implements IStorage {
  // Users
  async createUser(user: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    try {
      const [newUser] = await db.insert(users)
        .values({
          ...user,
          profileImageUrl: user.profileImageUrl || '',
          verified: user.verified || false,
          status: user.status || 'active'
        })
        .returning();
      return newUser;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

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

  async updateUser(id: number, user: Partial<User>): Promise<User | undefined> {
    try {
      const [updatedUser] = await db.update(users)
        .set(user)
        .where(eq(users.id, id))
        .returning();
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

  async updateUserPassword(id: number, password: string): Promise<boolean> {
    try {
      await db.update(users)
        .set({ password })
        .where(eq(users.id, id));
      return true;
    } catch (error) {
      console.error('Error updating user password:', error);
      return false;
    }
  }

  // Replit users
  async createReplitUser(replitUser: Omit<ReplitUser, 'createdAt' | 'updatedAt'>): Promise<ReplitUser> {
    try {
      const [newUser] = await db.insert(replitUsers)
        .values(replitUser)
        .returning();
      return newUser;
    } catch (error) {
      console.error('Error creating Replit user:', error);
      throw error;
    }
  }

  async getReplitUserById(id: string): Promise<ReplitUser | undefined> {
    try {
      const [user] = await db.select().from(replitUsers).where(eq(replitUsers.id, id));
      return user;
    } catch (error) {
      console.error('Error getting Replit user:', error);
      return undefined;
    }
  }

  async updateReplitUser(id: string, updates: Partial<ReplitUser>): Promise<ReplitUser | undefined> {
    try {
      const [updatedUser] = await db.update(replitUsers)
        .set(updates)
        .where(eq(replitUsers.id, id))
        .returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating Replit user:', error);
      return undefined;
    }
  }

  async deleteReplitUser(id: string): Promise<boolean> {
    try {
      await db.delete(replitUsers).where(eq(replitUsers.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting Replit user:', error);
      return false;
    }
  }

  async getReplitUsers(): Promise<ReplitUser[]> {
    try {
      return await db.select().from(replitUsers);
    } catch (error) {
      console.error('Error getting Replit users:', error);
      return [];
    }
  }

  // Provider users
  async createProviderUser(providerUser: Omit<ProviderUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProviderUser> {
    try {
      const [newUser] = await db.insert(providerUsers)
        .values(providerUser)
        .returning();
      return newUser;
    } catch (error) {
      console.error('Error creating provider user:', error);
      throw error;
    }
  }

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

  async updateProviderUser(id: number, updates: Partial<ProviderUser>): Promise<ProviderUser | undefined> {
    try {
      const [updatedUser] = await db.update(providerUsers)
        .set(updates)
        .where(eq(providerUsers.id, id))
        .returning();
      return updatedUser;
    } catch (error) {
      console.error('Error updating provider user:', error);
      return undefined;
    }
  }

  async deleteProviderUser(id: number): Promise<boolean> {
    try {
      await db.delete(providerUsers).where(eq(providerUsers.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting provider user:', error);
      return false;
    }
  }

  async getProviderUsers(): Promise<ProviderUser[]> {
    try {
      return await db.select().from(providerUsers);
    } catch (error) {
      console.error('Error getting provider users:', error);
      return [];
    }
  }

  // Password reset tokens
  async createPasswordResetToken(token: Omit<PasswordResetToken, 'id' | 'createdAt'>): Promise<PasswordResetToken> {
    try {
      const [newToken] = await db.insert(passwordResetTokens)
        .values({
          ...token,
          used: false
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

  async markPasswordResetTokenAsUsed(tokenId: number): Promise<boolean> {
    try {
      await db.update(passwordResetTokens)
        .set({ used: true })
        .where(eq(passwordResetTokens.id, tokenId));
      return true;
    } catch (error) {
      console.error('Error marking password reset token as used:', error);
      return false;
    }
  }

  async deletePasswordResetToken(id: number): Promise<boolean> {
    try {
      await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting password reset token:', error);
      return false;
    }
  }

  // Director profiles
  async createDirectorProfile(profile: Omit<DirectorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<DirectorProfile> {
    try {
      const [newProfile] = await db.insert(directorProfiles)
        .values(profile)
        .returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating director profile:', error);
      throw error;
    }
  }

  async getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined> {
    try {
      const [profile] = await db.select().from(directorProfiles)
        .where(eq(directorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting director profile by user ID:', error);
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

  async getDirectorStats(): Promise<any> {
    try {
      const [stats] = await db.select({
        totalDirectors: count(),
        averageExperience: avg(directorProfiles.yearsExperience)
      }).from(directorProfiles);
      return stats;
    } catch (error) {
      console.error('Error getting director stats:', error);
      return { totalDirectors: 0, averageExperience: 0 };
    }
  }

  // Client profiles
  async createClientProfile(profile: Omit<ClientProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<ClientProfile> {
    try {
      const [newProfile] = await db.insert(clientProfiles)
        .values(profile)
        .returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating client profile:', error);
      throw error;
    }
  }

  async getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined> {
    try {
      const [profile] = await db.select().from(clientProfiles)
        .where(eq(clientProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting client profile by user ID:', error);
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

  async getClientProjects(clientId: number): Promise<Project[]> {
    try {
      return await db.select().from(projects)
        .where(eq(projects.clientId, clientId))
        .orderBy(desc(projects.createdAt));
    } catch (error) {
      console.error('Error getting client projects:', error);
      return [];
    }
  }

  // Projects
  async createProject(project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Promise<Project> {
    try {
      const [newProject] = await db.insert(projects)
        .values(project)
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
      return await db.select().from(projects).orderBy(desc(projects.createdAt));
    } catch (error) {
      console.error('Error getting projects:', error);
      return [];
    }
  }

  async getProjectsByClient(clientId: number): Promise<Project[]> {
    try {
      return await db.select().from(projects)
        .where(eq(projects.clientId, clientId))
        .orderBy(desc(projects.createdAt));
    } catch (error) {
      console.error('Error getting projects by client:', error);
      return [];
    }
  }

  async getProjectsByStatus(status: string): Promise<Project[]> {
    try {
      return await db.select().from(projects)
        .where(eq(projects.status, status as any))
        .orderBy(desc(projects.createdAt));
    } catch (error) {
      console.error('Error getting projects by status:', error);
      return [];
    }
  }

  // Shortlists
  async createShortlistItem(item: Omit<Shortlist, 'id' | 'createdAt'>): Promise<Shortlist> {
    try {
      const [newItem] = await db.insert(shortlists)
        .values(item)
        .returning();
      return newItem;
    } catch (error) {
      console.error('Error creating shortlist item:', error);
      throw error;
    }
  }

  async getShortlistItem(id: number): Promise<Shortlist | undefined> {
    try {
      const [item] = await db.select().from(shortlists)
        .where(eq(shortlists.id, id));
      return item;
    } catch (error) {
      console.error('Error getting shortlist item:', error);
      return undefined;
    }
  }

  async updateShortlistItem(id: number, item: Partial<Shortlist>): Promise<Shortlist | undefined> {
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

  async getShortlistsByProject(projectId: number): Promise<Shortlist[]> {
    try {
      return await db.select().from(shortlists)
        .where(eq(shortlists.projectId, projectId));
    } catch (error) {
      console.error('Error getting shortlists by project:', error);
      return [];
    }
  }

  async getShortlistsByDirector(directorId: number): Promise<Shortlist[]> {
    try {
      return await db.select().from(shortlists)
        .where(eq(shortlists.directorId, directorId));
    } catch (error) {
      console.error('Error getting shortlists by director:', error);
      return [];
    }
  }

  // Messages
  async createMessage(message: Omit<Message, 'id' | 'createdAt'>): Promise<Message> {
    try {
      const [newMessage] = await db.insert(messages)
        .values(message)
        .returning();
      return newMessage;
    } catch (error) {
      console.error('Error creating message:', error);
      throw error;
    }
  }

  async getMessage(id: number): Promise<Message | undefined> {
    try {
      const [message] = await db.select().from(messages)
        .where(eq(messages.id, id));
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

  async getMessagesBetweenUsers(user1Id: number, user2Id: number): Promise<Message[]> {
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
      console.error('Error getting messages between users:', error);
      return [];
    }
  }

  async getMessagesForUser(userId: number): Promise<Message[]> {
    try {
      return await db.select().from(messages)
        .where(or(eq(messages.fromUserId, userId), eq(messages.toUserId, userId)))
        .orderBy(desc(messages.createdAt));
    } catch (error) {
      console.error('Error getting messages for user:', error);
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

  async getTagByName(name: string): Promise<Tag | undefined> {
    try {
      const [tag] = await db.select().from(tags).where(eq(tags.name, name));
      return tag;
    } catch (error) {
      console.error('Error getting tag by name:', error);
      return undefined;
    }
  }

  // Director tags
  async createDirectorTag(directorTag: Omit<DirectorTag, 'id'>): Promise<DirectorTag> {
    try {
      const [newDirectorTag] = await db.insert(directorTags).values(directorTag).returning();
      return newDirectorTag;
    } catch (error) {
      console.error('Error creating director tag:', error);
      throw error;
    }
  }

  async getDirectorTag(id: number): Promise<DirectorTag | undefined> {
    try {
      const [directorTag] = await db.select().from(directorTags).where(eq(directorTags.id, id));
      return directorTag;
    } catch (error) {
      console.error('Error getting director tag:', error);
      return undefined;
    }
  }

  async deleteDirectorTag(id: number): Promise<boolean> {
    try {
      await db.delete(directorTags).where(eq(directorTags.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting director tag:', error);
      return false;
    }
  }

  async getDirectorTagsByDirector(directorId: number): Promise<DirectorTag[]> {
    try {
      return await db.select().from(directorTags)
        .where(eq(directorTags.directorId, directorId));
    } catch (error) {
      console.error('Error getting director tags by director:', error);
      return [];
    }
  }

  async getDirectorTagsByTag(tagId: number): Promise<DirectorTag[]> {
    try {
      return await db.select().from(directorTags)
        .where(eq(directorTags.tagId, tagId));
    } catch (error) {
      console.error('Error getting director tags by tag:', error);
      return [];
    }
  }

  // Project metrics
  async createProjectMetrics(metrics: Omit<ProjectMetrics, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProjectMetrics> {
    try {
      const [newMetrics] = await db.insert(projectMetrics)
        .values(metrics)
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

  async updateProjectMetrics(id: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics | undefined> {
    try {
      const [updatedMetrics] = await db.update(projectMetrics)
        .set(metrics)
        .where(eq(projectMetrics.id, id))
        .returning();
      return updatedMetrics;
    } catch (error) {
      console.error('Error updating project metrics:', error);
      return undefined;
    }
  }

  async deleteProjectMetrics(id: number): Promise<boolean> {
    try {
      await db.delete(projectMetrics).where(eq(projectMetrics.id, id));
      return true;
    } catch (error) {
      console.error('Error deleting project metrics:', error);
      return false;
    }
  }

  // Treatments
  async createTreatment(treatment: Omit<Treatment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Treatment> {
    try {
      const [newTreatment] = await db.insert(treatments)
        .values(treatment)
        .returning();
      return newTreatment;
    } catch (error) {
      console.error('Error creating treatment:', error);
      throw error;
    }
  }

  async getTreatment(id: number): Promise<Treatment | undefined> {
    try {
      const [treatment] = await db.select().from(treatments)
        .where(eq(treatments.id, id));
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

  async getTreatmentsByShortlist(shortlistId: number): Promise<Treatment[]> {
    try {
      return await db.select().from(treatments)
        .where(eq(treatments.shortlistId, shortlistId))
        .orderBy(desc(treatments.createdAt));
    } catch (error) {
      console.error('Error getting treatments by shortlist:', error);
      return [];
    }
  }

  // Director questionnaires
  async createDirectorQuestionnaire(questionnaire: Omit<DirectorQuestionnaire, 'id' | 'createdAt' | 'updatedAt'>): Promise<DirectorQuestionnaire> {
    try {
      const [newQuestionnaire] = await db.insert(directorQuestionnaires)
        .values(questionnaire)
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

  async setSystemSetting(key: string, value: any): Promise<SystemSettings> {
    try {
      const [setting] = await db.insert(systemSettings)
        .values({
          key,
          value: JSON.stringify(value)
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: {
            value: JSON.stringify(value)
          }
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

  async getAllSystemSettings(): Promise<SystemSettings[]> {
    try {
      return await db.select().from(systemSettings);
    } catch (error) {
      console.error('Error getting all system settings:', error);
      return [];
    }
  }

  // Photographer profiles
  async createPhotographerProfile(profile: Omit<PhotographerProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<PhotographerProfile> {
    try {
      const [newProfile] = await db.insert(photographerProfiles)
        .values(profile)
        .returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating photographer profile:', error);
      throw error;
    }
  }

  async getPhotographerProfile(id: number): Promise<PhotographerProfile | undefined> {
    try {
      const [profile] = await db.select().from(photographerProfiles)
        .where(eq(photographerProfiles.id, id));
      return profile;
    } catch (error) {
      console.error('Error getting photographer profile:', error);
      return undefined;
    }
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
  async createEditorProfile(profile: Omit<EditorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<EditorProfile> {
    try {
      const [newProfile] = await db.insert(editorProfiles)
        .values(profile)
        .returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating editor profile:', error);
      throw error;
    }
  }

  async getEditorProfile(id: number): Promise<EditorProfile | undefined> {
    try {
      const [profile] = await db.select().from(editorProfiles)
        .where(eq(editorProfiles.id, id));
      return profile;
    } catch (error) {
      console.error('Error getting editor profile:', error);
      return undefined;
    }
  }

  async getEditorProfileByUserId(userId: number): Promise<EditorProfile | undefined> {
    try {
      const [profile] = await db.select().from(editorProfiles)
        .where(eq(editorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting editor profile by user ID:', error);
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
      const [newRequirement] = await db.insert(projectRoleRequirements)
        .values(requirement)
        .returning();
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
  async createCreatorProfile(profile: Omit<CreatorProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProfile> {
    try {
      const [newProfile] = await db.insert(creatorProfiles)
        .values(profile)
        .returning();
      return newProfile;
    } catch (error) {
      console.error('Error creating creator profile:', error);
      throw error;
    }
  }

  async getCreatorProfile(id: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.id, id));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile:', error);
      return undefined;
    }
  }

  async getCreatorProfileByUserId(userId: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile by user ID:', error);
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
  async createCreatorSocialAccount(account: Omit<CreatorSocialAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorSocialAccount> {
    try {
      const [newAccount] = await db.insert(creatorSocialAccounts)
        .values(account)
        .returning();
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
  async createCreatorContentPackage(pkg: Omit<CreatorContentPackage, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorContentPackage> {
    try {
      const [newPackage] = await db.insert(creatorContentPackages)
        .values(pkg)
        .returning();
      return newPackage;
    } catch (error) {
      console.error('Error creating creator content package:', error);
      throw error;
    }
  }

  async getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined> {
    try {
      const [pkg] = await db.select().from(creatorContentPackages)
        .where(eq(creatorContentPackages.id, id));
      return pkg;
    } catch (error) {
      console.error('Error getting creator content package:', error);
      return undefined;
    }
  }

  async updateCreatorContentPackage(id: number, pkg: Partial<CreatorContentPackage>): Promise<CreatorContentPackage | undefined> {
    try {
      const [updatedPackage] = await db.update(creatorContentPackages)
        .set(pkg)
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
  async createCreatorPortfolioItem(item: Omit<CreatorPortfolioItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorPortfolioItem> {
    try {
      const [newItem] = await db.insert(creatorPortfolioItems)
        .values(item)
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
  async createCreatorAnalyticsHistory(analytics: Omit<CreatorAnalyticsHistory, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorAnalyticsHistory> {
    try {
      const [newAnalytics] = await db.insert(creatorAnalyticsHistory)
        .values(analytics)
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
        .orderBy(desc(creatorAnalyticsHistory.recordDate));
    } catch (error) {
      console.error('Error getting creator analytics history by creator:', error);
      return [];
    }
  }

  // Creator project matches
  async createCreatorProjectMatch(match: Omit<CreatorProjectMatch, 'id' | 'createdAt' | 'updatedAt'>): Promise<CreatorProjectMatch> {
    try {
      const [newMatch] = await db.insert(creatorProjectMatches)
        .values(match)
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
        .set(match)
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

  async getCreatorProjectMatches(creatorId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select().from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.creatorId, creatorId))
        .orderBy(desc(creatorProjectMatches.createdAt));
    } catch (error) {
      console.error('Error getting creator project matches:', error);
      return [];
    }
  }

  async getProjectCreatorMatches(projectId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select().from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, projectId))
        .orderBy(desc(creatorProjectMatches.matchScore));
    } catch (error) {
      console.error('Error getting project creator matches:', error);
      return [];
    }
  }
}