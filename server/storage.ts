import { db } from "./services/supabase";
import { eq, and, like, or, inArray, sql } from "drizzle-orm";
import {
  users, type User, type InsertUser,
  directorProfiles, type DirectorProfile, type InsertDirectorProfile,
  clientProfiles, type ClientProfile, type InsertClientProfile,
  tags, type Tag, type InsertTag,
  directorTags, type DirectorTag, type InsertDirectorTag,
  projects, type Project, type InsertProject, type ProjectStatus,
  projectTags, type ProjectTag, type InsertProjectTag,
  shortlists, type Shortlist, type InsertShortlist,
  messages, type Message, type InsertMessage,
} from "@shared/schema";

// Extend this interface as needed
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Director profile methods
  getDirectorProfile(id: number): Promise<DirectorProfile | undefined>;
  getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined>;
  createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile>;
  updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile>;
  getDirectors(options: DirectorFilterOptions): Promise<{ directors: (DirectorProfile & { name: string, tags: Tag[] })[], totalPages: number }>;
  getDirectorTags(directorId: number): Promise<Tag[]>;
  addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag>;
  removeDirectorTag(directorId: number, tagId: number): Promise<void>;
  
  // Director portfolio methods
  getDirectorPortfolio(directorId: number): Promise<PortfolioItem[]>;
  addDirectorPortfolioItem(directorId: number, item: PortfolioItemData): Promise<PortfolioItem>;
  removeDirectorPortfolioItem(itemId: number): Promise<void>;
  getPortfolioItem(itemId: number): Promise<PortfolioItem | undefined>;
  
  // Client profile methods
  getClientProfile(id: number): Promise<ClientProfile | undefined>;
  getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined>;
  createClientProfile(profile: InsertClientProfile): Promise<ClientProfile>;
  updateClientProfile(id: number, profileData: Partial<ClientProfile>): Promise<ClientProfile>;
  
  // Tag methods
  getTags(): Promise<Tag[]>;
  getTagsByType(type: string): Promise<Tag[]>;
  getTagsByCategory(category: string): Promise<Tag[]>;
  getTagsByCategoryAndType(category: string, type: string): Promise<Tag[]>;
  getTag(id: number): Promise<Tag | undefined>;
  createTag(tag: InsertTag): Promise<Tag>;
  
  // Project methods
  getProject(id: number): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  getClientProjects(clientId: number): Promise<Project[]>;
  getDirectorProjects(directorId: number): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, projectData: Partial<Project>): Promise<Project>;
  deleteProject(id: number): Promise<void>;
  
  // Project tag methods
  getProjectTags(projectId: number): Promise<Tag[]>;
  addProjectTag(projectId: number, tagId: number): Promise<ProjectTag>;
  removeProjectTags(projectId: number): Promise<void>;
  
  // Shortlist methods
  getProjectShortlist(projectId: number): Promise<ShortlistItem[]>;
  getShortlistItem(projectId: number, directorId: number): Promise<Shortlist | undefined>;
  addToShortlist(shortlist: InsertShortlist): Promise<Shortlist>;
  removeFromShortlist(projectId: number, directorId: number): Promise<void>;
  resetSelectedDirectors(projectId: number): Promise<void>;
  updateShortlistSelection(projectId: number, directorId: number, selected: boolean): Promise<Shortlist>;
  
  // Message methods
  getMessages(userId: number): Promise<Message[]>;
  getConversation(userId1: number, userId2: number, projectId?: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(messageId: number): Promise<Message>;
}

// Additional interfaces for complex types
export interface DirectorFilterOptions {
  page: number;
  limit: number;
  style?: string[];
  industry?: string[];
  experience?: string;
  budgetMin?: number;
  budgetMax?: number | null;
}

export interface PortfolioItemData {
  title: string;
  description?: string;
  thumbnailUrl: string;
  videoUrl?: string;
  clientName?: string;
  year?: number;
}

export interface PortfolioItem extends PortfolioItemData {
  id: number;
  directorId: number;
}

export interface ShortlistItem extends Shortlist {
  director: {
    id: number;
    name: string;
    profileImageUrl?: string;
  };
}

export class DBStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }
  
  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }
  
  async createUser(userData: InsertUser): Promise<User> {
    const result = await db.insert(users).values(userData).returning();
    return result[0];
  }
  
  // Director profile methods
  async getDirectorProfile(id: number): Promise<DirectorProfile | undefined> {
    const result = await db.select().from(directorProfiles).where(eq(directorProfiles.id, id));
    return result[0];
  }
  
  async getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined> {
    const result = await db.select().from(directorProfiles).where(eq(directorProfiles.userId, userId));
    return result[0];
  }
  
  async createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile> {
    const result = await db.insert(directorProfiles).values(profile).returning();
    return result[0];
  }
  
  async updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile> {
    const result = await db
      .update(directorProfiles)
      .set(profileData)
      .where(eq(directorProfiles.id, id))
      .returning();
    return result[0];
  }
  
  async getDirectors(options: DirectorFilterOptions): Promise<{ directors: (DirectorProfile & { name: string, tags: Tag[] })[], totalPages: number }> {
    const { page, limit, style, industry, experience, budgetMin, budgetMax } = options;
    const offset = (page - 1) * limit;
    
    // Start with a base query
    let query = db
      .select({
        id: directorProfiles.id,
        userId: directorProfiles.userId,
        bio: directorProfiles.bio,
        location: directorProfiles.location,
        website: directorProfiles.website,
        availableForWork: directorProfiles.availableForWork,
        experienceLevel: directorProfiles.experienceLevel,
        reelUrl: directorProfiles.reelUrl,
        name: users.name,
        profileImageUrl: users.profileImageUrl,
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id));
    
    // Apply filters
    const conditions = [];
    
    if (experience && experience !== "any") {
      conditions.push(eq(directorProfiles.experienceLevel, experience));
    }
    
    // Execute the query
    const result = await query.limit(limit).offset(offset);
    
    // Get total count for pagination
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(directorProfiles);
    
    const totalCount = countResult[0]?.count || 0;
    const totalPages = Math.ceil(totalCount / limit);
    
    // Get tags for each director
    const directors = await Promise.all(
      result.map(async (director) => {
        const directorTags = await this.getDirectorTags(director.id);
        return {
          ...director,
          tags: directorTags,
        };
      })
    );
    
    // Filter by tags if specified (in memory since it requires joins)
    let filteredDirectors = directors;
    
    if (style && style.length > 0) {
      filteredDirectors = filteredDirectors.filter(director => 
        director.tags.some(tag => style.includes(tag.name))
      );
    }
    
    if (industry && industry.length > 0) {
      filteredDirectors = filteredDirectors.filter(director => 
        director.tags.some(tag => industry.includes(tag.name))
      );
    }
    
    return {
      directors: filteredDirectors,
      totalPages,
    };
  }
  
  async getDirectorTags(directorId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        category: tags.category,
        type: tags.type,
      })
      .from(tags)
      .innerJoin(directorTags, eq(tags.id, directorTags.tagId))
      .where(eq(directorTags.directorId, directorId));
    
    return result;
  }
  
  async addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag> {
    const result = await db
      .insert(directorTags)
      .values({
        directorId,
        tagId,
      })
      .returning();
    
    return result[0];
  }
  
  async removeDirectorTag(directorId: number, tagId: number): Promise<void> {
    await db
      .delete(directorTags)
      .where(
        and(
          eq(directorTags.directorId, directorId),
          eq(directorTags.tagId, tagId)
        )
      );
  }
  
  // Portfolio methods - for simplicity, we'll mock this in memory
  private portfolioItems: PortfolioItem[] = [];
  private nextPortfolioId = 1;
  
  async getDirectorPortfolio(directorId: number): Promise<PortfolioItem[]> {
    return this.portfolioItems.filter(item => item.directorId === directorId);
  }
  
  async addDirectorPortfolioItem(directorId: number, item: PortfolioItemData): Promise<PortfolioItem> {
    const newItem: PortfolioItem = {
      id: this.nextPortfolioId++,
      directorId,
      ...item,
    };
    
    this.portfolioItems.push(newItem);
    return newItem;
  }
  
  async removeDirectorPortfolioItem(itemId: number): Promise<void> {
    this.portfolioItems = this.portfolioItems.filter(item => item.id !== itemId);
  }
  
  async getPortfolioItem(itemId: number): Promise<PortfolioItem | undefined> {
    return this.portfolioItems.find(item => item.id === itemId);
  }
  
  // Client profile methods
  async getClientProfile(id: number): Promise<ClientProfile | undefined> {
    const result = await db.select().from(clientProfiles).where(eq(clientProfiles.id, id));
    return result[0];
  }
  
  async getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined> {
    const result = await db.select().from(clientProfiles).where(eq(clientProfiles.userId, userId));
    return result[0];
  }
  
  async createClientProfile(profile: InsertClientProfile): Promise<ClientProfile> {
    const result = await db.insert(clientProfiles).values(profile).returning();
    return result[0];
  }
  
  async updateClientProfile(id: number, profileData: Partial<ClientProfile>): Promise<ClientProfile> {
    const result = await db
      .update(clientProfiles)
      .set(profileData)
      .where(eq(clientProfiles.id, id))
      .returning();
    return result[0];
  }
  
  // Tag methods
  async getTags(): Promise<Tag[]> {
    return db.select().from(tags);
  }
  
  async getTagsByType(type: string): Promise<Tag[]> {
    return db.select().from(tags).where(eq(tags.type, type));
  }
  
  async getTagsByCategory(category: string): Promise<Tag[]> {
    return db.select().from(tags).where(eq(tags.category, category));
  }
  
  async getTagsByCategoryAndType(category: string, type: string): Promise<Tag[]> {
    return db.select().from(tags).where(
      and(
        eq(tags.category, category),
        eq(tags.type, type)
      )
    );
  }
  
  async getTag(id: number): Promise<Tag | undefined> {
    const result = await db.select().from(tags).where(eq(tags.id, id));
    return result[0];
  }
  
  async createTag(tagData: InsertTag): Promise<Tag> {
    const result = await db.insert(tags).values(tagData).returning();
    return result[0];
  }
  
  // Project methods
  async getProject(id: number): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id));
    return result[0];
  }
  
  async getAllProjects(): Promise<Project[]> {
    return db.select().from(projects);
  }
  
  async getClientProjects(clientId: number): Promise<Project[]> {
    return db.select().from(projects).where(eq(projects.clientId, clientId));
  }
  
  async getDirectorProjects(directorId: number): Promise<Project[]> {
    const result = await db
      .select({
        id: projects.id,
        clientId: projects.clientId,
        title: projects.title,
        description: projects.description,
        budgetMin: projects.budgetMin,
        budgetMax: projects.budgetMax,
        projectType: projects.projectType,
        deadline: projects.deadline,
        createdAt: projects.createdAt,
        status: projects.status,
      })
      .from(projects)
      .innerJoin(shortlists, eq(projects.id, shortlists.projectId))
      .where(eq(shortlists.directorId, directorId));
    
    return result;
  }
  
  async createProject(projectData: InsertProject): Promise<Project> {
    const result = await db.insert(projects).values(projectData).returning();
    return result[0];
  }
  
  async updateProject(id: number, projectData: Partial<Project>): Promise<Project> {
    const result = await db
      .update(projects)
      .set(projectData)
      .where(eq(projects.id, id))
      .returning();
    return result[0];
  }
  
  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }
  
  // Project tag methods
  async getProjectTags(projectId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        category: tags.category,
        type: tags.type,
      })
      .from(tags)
      .innerJoin(projectTags, eq(tags.id, projectTags.tagId))
      .where(eq(projectTags.projectId, projectId));
    
    return result;
  }
  
  async addProjectTag(projectId: number, tagId: number): Promise<ProjectTag> {
    const result = await db
      .insert(projectTags)
      .values({
        projectId,
        tagId,
      })
      .returning();
    
    return result[0];
  }
  
  async removeProjectTags(projectId: number): Promise<void> {
    await db
      .delete(projectTags)
      .where(eq(projectTags.projectId, projectId));
  }
  
  // Shortlist methods
  async getProjectShortlist(projectId: number): Promise<ShortlistItem[]> {
    const result = await db
      .select({
        id: shortlists.id,
        projectId: shortlists.projectId,
        directorId: shortlists.directorId,
        matchScore: shortlists.matchScore,
        selected: shortlists.selected,
        createdAt: shortlists.createdAt,
        directorUserId: directorProfiles.userId,
      })
      .from(shortlists)
      .innerJoin(directorProfiles, eq(shortlists.directorId, directorProfiles.id))
      .where(eq(shortlists.projectId, projectId));
    
    // Get director names and profile images
    const shortlistItems = await Promise.all(
      result.map(async (item) => {
        const user = await this.getUser(item.directorUserId);
        return {
          id: item.id,
          projectId: item.projectId,
          directorId: item.directorId,
          matchScore: item.matchScore,
          selected: item.selected,
          createdAt: item.createdAt,
          director: {
            id: item.directorId,
            name: user?.name || "Unknown",
            profileImageUrl: user?.profileImageUrl,
          },
        };
      })
    );
    
    return shortlistItems;
  }
  
  async getShortlistItem(projectId: number, directorId: number): Promise<Shortlist | undefined> {
    const result = await db
      .select()
      .from(shortlists)
      .where(
        and(
          eq(shortlists.projectId, projectId),
          eq(shortlists.directorId, directorId)
        )
      );
    
    return result[0];
  }
  
  async addToShortlist(shortlistData: InsertShortlist): Promise<Shortlist> {
    const result = await db.insert(shortlists).values(shortlistData).returning();
    return result[0];
  }
  
  async removeFromShortlist(projectId: number, directorId: number): Promise<void> {
    await db
      .delete(shortlists)
      .where(
        and(
          eq(shortlists.projectId, projectId),
          eq(shortlists.directorId, directorId)
        )
      );
  }
  
  async resetSelectedDirectors(projectId: number): Promise<void> {
    await db
      .update(shortlists)
      .set({ selected: false })
      .where(eq(shortlists.projectId, projectId));
  }
  
  async updateShortlistSelection(projectId: number, directorId: number, selected: boolean): Promise<Shortlist> {
    const result = await db
      .update(shortlists)
      .set({ selected })
      .where(
        and(
          eq(shortlists.projectId, projectId),
          eq(shortlists.directorId, directorId)
        )
      )
      .returning();
    
    return result[0];
  }
  
  // Message methods
  async getMessages(userId: number): Promise<Message[]> {
    return db
      .select()
      .from(messages)
      .where(
        or(
          eq(messages.toUserId, userId),
          eq(messages.fromUserId, userId)
        )
      )
      .orderBy(messages.createdAt);
  }
  
  async getConversation(userId1: number, userId2: number, projectId?: number): Promise<Message[]> {
    let query = db
      .select()
      .from(messages)
      .where(
        and(
          or(
            and(
              eq(messages.fromUserId, userId1),
              eq(messages.toUserId, userId2)
            ),
            and(
              eq(messages.fromUserId, userId2),
              eq(messages.toUserId, userId1)
            )
          )
        )
      );
    
    if (projectId !== undefined) {
      query = query.where(eq(messages.projectId, projectId));
    }
    
    return query.orderBy(messages.createdAt);
  }
  
  async createMessage(messageData: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values(messageData).returning();
    return result[0];
  }
  
  async markMessageAsRead(messageId: number): Promise<Message> {
    const result = await db
      .update(messages)
      .set({ read: true })
      .where(eq(messages.id, messageId))
      .returning();
    
    return result[0];
  }
}

// Initialize with DB storage
export const storage: IStorage = new DBStorage();
