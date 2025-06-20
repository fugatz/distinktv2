import { eq, and, like, or, inArray, sql, desc, gte, lte } from "drizzle-orm";
import { DatabaseWrapper, db } from "./db-wrapper";
import {
  replitUsers, type ReplitUser, type UpsertUser,
  providerUsers, type ProviderUser, type UpsertProviderUser,
  users, type User, type InsertUser,
  directorProfiles, type DirectorProfile, type InsertDirectorProfile,
  clientProfiles, type ClientProfile, type InsertClientProfile,
  tags, type Tag, type InsertTag,
  directorTags, type DirectorTag, type InsertDirectorTag,
  projects, type Project, type InsertProject, type ProjectStatus,
  projectTags, type ProjectTag, type InsertProjectTag,
  shortlists, type Shortlist, type InsertShortlist,
  messages, type Message, type InsertMessage,
  treatments, type Treatment, type InsertTreatment,
  directorProjectInterests, type DirectorProjectInterest, type InsertDirectorProjectInterest,
  treatmentEvaluations, type TreatmentEvaluation, type InsertTreatmentEvaluation,
  projectMetrics, type ProjectMetrics, type InsertProjectMetrics,
  directorQuestionnaires, type DirectorQuestionnaire, type InsertDirectorQuestionnaire,
  directorCreativeStyles, type DirectorCreativeStyle, type InsertDirectorCreativeStyle,
  directorProjectPreferences, type DirectorProjectPreference, type InsertDirectorProjectPreference,
  directorWorkingStyles, type DirectorWorkingStyle, type InsertDirectorWorkingStyle,
  directorCareerFocus, type DirectorCareerFocus, type InsertDirectorCareerFocus,
  directorOpenEndedResponses, type DirectorOpenEndedResponse, type InsertDirectorOpenEndedResponse,
  type AvailabilityStatus, type InterestStatus,
  teamMembers, type TeamMember, type InsertTeamMember,
  reelFeedback, type ReelFeedback, type InsertReelFeedback,
  treatmentFeedback, type TreatmentFeedback, type InsertTreatmentFeedback,
  portfolioItems, type InsertPortfolioItem,
  projectDocuments, type ProjectDocument, type InsertProjectDocument,
  availabilityChecks, type AvailabilityCheck, type InsertAvailabilityCheck,
  directorAvailability, type DirectorAvailability, type InsertDirectorAvailability,
  // New company-related imports
  companies, type Company, type InsertCompany,
  companyMembers, type CompanyMember, type InsertCompanyMember,
  // System settings import
  systemSettings, type SystemSettings, type SystemSettingsData,
  // Password reset tokens import
  passwordResetTokens, type PasswordResetToken, type InsertPasswordResetToken,
  // Tag junction table imports
  photographerTags, type PhotographerTag, type InsertPhotographerTag,
  editorTags, type EditorTag, type InsertEditorTag,
  // Creator-related imports
  creatorProfiles, type CreatorProfile, type InsertCreatorProfile,
  creatorSocialAccounts, type CreatorSocialAccount, type InsertCreatorSocialAccount,
  creatorContentPackages, type CreatorContentPackage, type InsertCreatorContentPackage,
  creatorPortfolioItems, type CreatorPortfolioItem, type InsertCreatorPortfolioItem,
  creatorAnalyticsHistory, type CreatorAnalyticsHistory, type InsertCreatorAnalyticsHistory,
  creatorProjectMatches, type CreatorProjectMatch, type InsertCreatorProjectMatch,
  // AI Matching tables
  aiMatchingConfigurations, type AiMatchingConfiguration, type InsertAiMatchingConfiguration,
  aiMatchingResults, type AiMatchingResult, type InsertAiMatchingResult,
  // Signature requests
  signatureRequests, type SignatureRequest, type InsertSignatureRequest,
  // Section 8: Analytics Integration types
  packageAnalytics, type PackageAnalytics, type InsertPackageAnalytics,
  creatorRevenueAnalytics, type CreatorRevenueAnalytics, type InsertCreatorRevenueAnalytics,
  creatorPerformanceBenchmarks, type CreatorPerformanceBenchmarks, type InsertCreatorPerformanceBenchmarks,
  analyticsDashboardWidgets, type AnalyticsDashboardWidgets, type InsertAnalyticsDashboardWidgets
} from "@shared/schema";

// Extend this interface as needed
export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserById(id: number, includeArchived?: boolean): Promise<User | undefined>;
  getUserByEmail(email: string, includeArchived?: boolean): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Replit user methods
  getReplitUser(id: string): Promise<ReplitUser | undefined>;
  upsertUser(userData: UpsertUser): Promise<ReplitUser>;
  updateReplitUserRole(id: string, role: "client" | "director"): Promise<ReplitUser>;

  // Provider (Google, Apple) user methods
  getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined>;
  upsertProviderUser(userData: UpsertProviderUser): Promise<ProviderUser>;
  updateProviderUserRole(id: number, role: "client" | "director"): Promise<ProviderUser>;
  getAllUsers(): Promise<User[]>;
  countUsers(): Promise<number>;
  countProjects(): Promise<number>;
  countActiveProjects(): Promise<number>;
  updateUser(id: number, userData: Partial<User>): Promise<User>;
  updateUserPassword(userId: number, hashedPassword: string): Promise<User>;
  deleteUser(id: number): Promise<void>;

  // Password reset token methods
  createPasswordResetToken(tokenData: InsertPasswordResetToken): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenUsed(token: string): Promise<void>;

  // Director profile methods
  getDirectorProfile(id: number): Promise<DirectorProfile | undefined>;
  getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined>;
  getAllDirectorProfiles(): Promise<DirectorProfile[]>;
  createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile>;
  updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile>;
  getDirectors(options: DirectorFilterOptions): Promise<{ directors: (DirectorProfile & { name: string, tags: Tag[] })[], totalPages: number }>;
  searchDirectors(filters: {
    search?: string;
    location?: string; 
    experienceLevel?: string;
    available?: string;
    page: number;
    limit: number;
  }): Promise<{
    directors: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }>;
  getDirectorStatistics(): Promise<{
    totalDirectors: number;
    availableDirectors: number;
    experienceLevels: Record<string, number>;
    topLocations: Array<{ location: string; count: number }>;
    recentSignups: number;
  }>;
  countDirectors(): Promise<number>;
  countClients(): Promise<number>;
  getDirectorTags(directorId: number): Promise<Tag[]>;
  addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag>;
  removeDirectorTag(directorId: number, tagId: number): Promise<void>;

  // Photographer tag methods
  getPhotographerTags(photographerId: number): Promise<Tag[]>;
  addPhotographerTag(photographerId: number, tagId: number): Promise<PhotographerTag>;
  removePhotographerTag(photographerId: number, tagId: number): Promise<void>;

  // Editor tag methods
  getEditorTags(editorId: number): Promise<Tag[]>;
  addEditorTag(editorId: number, tagId: number): Promise<EditorTag>;
  removeEditorTag(editorId: number, tagId: number): Promise<void>;

  // Director questionnaire methods
  getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined>;
  getDirectorCreativeStyle(directorId: number): Promise<DirectorCreativeStyle | undefined>;
  getDirectorProjectPreference(directorId: number): Promise<DirectorProjectPreference | undefined>;
  getDirectorWorkingStyle(directorId: number): Promise<DirectorWorkingStyle | undefined>;
  getDirectorCareerFocus(directorId: number): Promise<DirectorCareerFocus | undefined>;
  getDirectorOpenEndedResponses(directorId: number): Promise<DirectorOpenEndedResponse | undefined>;

  createDirectorCreativeStyle(data: InsertDirectorCreativeStyle): Promise<DirectorCreativeStyle>;
  createDirectorProjectPreference(data: InsertDirectorProjectPreference): Promise<DirectorProjectPreference>;
  createDirectorWorkingStyle(data: InsertDirectorWorkingStyle): Promise<DirectorWorkingStyle>;
  createDirectorCareerFocus(data: InsertDirectorCareerFocus): Promise<DirectorCareerFocus>;
  createDirectorOpenEndedResponses(data: InsertDirectorOpenEndedResponse): Promise<DirectorOpenEndedResponse>;
  createDirectorQuestionnaire(data: InsertDirectorQuestionnaire): Promise<DirectorQuestionnaire>;

  updateDirectorCreativeStyle(id: number, data: Partial<DirectorCreativeStyle>): Promise<DirectorCreativeStyle>;
  updateDirectorProjectPreference(id: number, data: Partial<DirectorProjectPreference>): Promise<DirectorProjectPreference>;
  updateDirectorWorkingStyle(id: number, data: Partial<DirectorWorkingStyle>): Promise<DirectorWorkingStyle>;
  updateDirectorCareerFocus(id: number, data: Partial<DirectorCareerFocus>): Promise<DirectorCareerFocus>;
  updateDirectorOpenEndedResponses(id: number, data: Partial<DirectorOpenEndedResponse>): Promise<DirectorOpenEndedResponse>;
  updateDirectorQuestionnaire(id: number, data: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire>;

  // Get full questionnaire data with all related sections
  getCompleteQuestionnaireData(directorId: number): Promise<{
    questionnaire: DirectorQuestionnaire | null;
    creativeStyle: DirectorCreativeStyle | null;
    projectPreference: DirectorProjectPreference | null;
    workingStyle: DirectorWorkingStyle | null;
    careerFocus: DirectorCareerFocus | null;
    openEndedResponses: DirectorOpenEndedResponse | null;
  }>;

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
  getAllClientProfiles(): Promise<ClientProfile[]>;

  // Photographer profile methods
  getPhotographerProfile(id: number): Promise<any>;
  getPhotographerProfileByUserId(userId: number): Promise<any>;
  getAllPhotographerProfiles(): Promise<any[]>;
  getPhotographersForMatching(filters?: any): Promise<any[]>;
  getPhotographerById(id: number): Promise<any>;
  updatePhotographerById(id: number, data: any): Promise<any>;

  // Editor profile methods
  getEditorProfile(id: number): Promise<any>;
  getEditorProfileByUserId(userId: number): Promise<any>;
  getAllEditorProfiles(): Promise<any[]>;
  getEditorsForMatching(filters?: any): Promise<any[]>;
  getEditorById(id: number): Promise<any>;
  updateEditorById(id: number, data: any): Promise<any>;

  // Multi-role matching support
  getDirectorsForMatching(filters?: any): Promise<any[]>;

  // Company methods
  getCompany(id: number): Promise<Company | undefined>;
  getCompanyByName(name: string): Promise<Company | undefined>;
  getUserCompanies(userId: number): Promise<Company[]>;
  getAllCompanies(): Promise<Company[]>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: number, companyData: Partial<Company>): Promise<Company>;

  // Company Member methods
  getCompanyMembers(companyId: number): Promise<(CompanyMember & { user: { id: number, name: string, email: string, profileImageUrl: string | null } })[]>;
  getCompanyMember(id: number): Promise<CompanyMember | undefined>;
  getUserCompanyMemberships(userId: number): Promise<(CompanyMember & { company: Company })[]>;
  createCompanyMember(member: InsertCompanyMember): Promise<CompanyMember>;
  updateCompanyMember(id: number, memberData: Partial<CompanyMember>): Promise<CompanyMember>;
  removeCompanyMember(id: number): Promise<void>;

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
  getProjectsByStatus(status: ProjectStatus): Promise<Project[]>;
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
  getAllConversations(): Promise<any[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  markMessageAsRead(messageId: number): Promise<Message>;
  flagMessage(messageId: number, flagged: boolean): Promise<Message>;
  moderateMessage(messageId: number, moderated: boolean): Promise<Message>;

  // Statistics methods
  countUsers(): Promise<number>;
  countDirectors(): Promise<number>;
  countClients(): Promise<number>;
  countProjects(): Promise<number>;
  countActiveProjects(): Promise<number>;

  // Treatment methods
  getTreatmentsByShortlistId(shortlistId: number): Promise<Treatment[]>;
  getTreatmentById(id: number): Promise<Treatment | undefined>;
  createTreatment(treatment: InsertTreatment): Promise<Treatment>;
  updateTreatment(id: number, treatment: Partial<Treatment>): Promise<Treatment>;
  getShortlistById(id: number): Promise<Shortlist | undefined>;

  // Treatment Evaluation methods
  createTreatmentEvaluation(evaluation: InsertTreatmentEvaluation): Promise<TreatmentEvaluation>;
  getTreatmentEvaluations(treatmentId: number): Promise<TreatmentEvaluation[]>;

  // Director Project Interest methods
  getDirectorProjectInterests(projectId: number): Promise<DirectorProjectInterest[]>;
  getDirectorProjectInterest(projectId: number, directorId: number): Promise<DirectorProjectInterest | undefined>;
  createDirectorProjectInterest(interest: InsertDirectorProjectInterest): Promise<DirectorProjectInterest>;
  updateDirectorProjectInterest(id: number, interest: Partial<DirectorProjectInterest>): Promise<DirectorProjectInterest>;

  // Project Metrics methods
  getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined>;
  getProjectMetricsByProjectId(projectId: number): Promise<ProjectMetrics | undefined>;
  createProjectMetrics(metrics: InsertProjectMetrics): Promise<ProjectMetrics>;
  updateProjectMetrics(id: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics>;

  // Director dashboard methods
  getDirectorShortlistProjects(directorProfileId: number): Promise<{
    project: Project;
    shortlist: Shortlist;
    client: { id: number; name: string; companyName: string; profileImageUrl: string | null };
    treatments: Treatment[];
    interest?: DirectorProjectInterest;
  }[]>;

  // Availability check methods
  createAvailabilityCheck(check: { projectId: number; directorId: number; status: string; sentAt: Date }): Promise<any>;
  getAvailabilityChecks(projectId: number): Promise<any[]>;
  getAllAvailabilityResponses(): Promise<any[]>;
  updateAvailabilityCheck(id: number, updates: any): Promise<any>;



  // Team member methods
  getTeamMembers(clientProfileId: number): Promise<TeamMember[]>;
  getTeamMember(id: number): Promise<TeamMember | undefined>;
  getTeamMemberByUserId(userId: number): Promise<TeamMember | undefined>;
  createTeamMember(teamMember: InsertTeamMember): Promise<TeamMember>;
  updateTeamMember(id: number, teamMember: Partial<TeamMember>): Promise<TeamMember>;
  deleteTeamMember(id: number): Promise<void>;

  // Feedback methods
  getReelFeedbackByDirector(directorProfileId: number, projectId?: number): Promise<ReelFeedback[]>;
  createReelFeedback(feedback: InsertReelFeedback): Promise<ReelFeedback>;
  updateReelFeedback(id: number, feedback: Partial<ReelFeedback>): Promise<ReelFeedback>;
  deleteReelFeedback(id: number): Promise<void>;

  getTreatmentFeedbackByTreatment(treatmentId: number): Promise<TreatmentFeedback[]>;
  createTreatmentFeedback(feedback: InsertTreatmentFeedback): Promise<TreatmentFeedback>;
  updateTreatmentFeedback(id: number, feedback: Partial<TreatmentFeedback>): Promise<TreatmentFeedback>;
  deleteTreatmentFeedback(id: number): Promise<void>;

  // Team member dashboard methods
  getTeamMemberProjectsData(teamMemberId: number): Promise<{
    project: Project;
    client: { id: number; name: string; companyName: string; profileImageUrl: string | null };
    shortlists: ShortlistItem[];
    treatments: Treatment[];
  }[]>;

  // Tiered AI Matching methods
  createAiMatchingConfiguration(config: any): Promise<any>;
  getAiMatchingConfiguration(id: number): Promise<any>;
  updateAiMatchingConfiguration(id: number, updates: any): Promise<any>;
  getAiMatchingResults(configurationId: number): Promise<any[]>;
  saveAiMatchingResults(results: any[]): Promise<void>;
  getEvaluatedDirectorIds(configurationId: number): Promise<number[]>;

  // Project Documents methods
  getProjectDocuments(projectId: number): Promise<ProjectDocument[]>;
  getProjectDocument(id: number): Promise<ProjectDocument | undefined>;
  createProjectDocument(document: InsertProjectDocument): Promise<ProjectDocument>;
  updateProjectDocument(id: number, document: Partial<ProjectDocument>): Promise<ProjectDocument>;
  deleteProjectDocument(id: number): Promise<void>;

  // AI Extraction Analytics methods
  createAiExtractionAnalytics(analytics: any): Promise<any>;
  getAiExtractionAnalytics(projectId: number): Promise<any[]>;

  // Director Availability methods
  createDirectorAvailability(data: InsertDirectorAvailability): Promise<DirectorAvailability>;
  getDirectorAvailability(projectId: number, directorId: number): Promise<DirectorAvailability | undefined>;
  updateDirectorAvailability(id: number, data: Partial<DirectorAvailability>): Promise<DirectorAvailability>;
  getProjectAvailabilities(projectId: number): Promise<DirectorAvailability[]>;

  // Admin User method
  getAdminUser(): Promise<User | undefined>;

  // System settings methods
  getSystemSettings(): Promise<SystemSettingsData | undefined>;
  getSystemSettingByKey(key: string): Promise<any>;
  updateSystemSettings(settings: Partial<SystemSettingsData>): Promise<SystemSettingsData>;

  // Replit Auth methods
  getReplitUser(id: string): Promise<ReplitUser | undefined>;
  upsertUser(userData: UpsertUser): Promise<ReplitUser>;

  // E-Signature methods for BoldSign integration
  createSignatureRequest(data: {
    documentId: string;
    userId: number;
    userType: 'client' | 'director';
    status: string;
    embeddedSigningUrl?: string;
  }): Promise<{ id: number; documentId: string }>;

  getSignatureRequestByDocumentId(documentId: string): Promise<{
    id: number;
    documentId: string;
    userId: number;
    userType: 'client' | 'director';
    status: string;
    embeddedSigningUrl?: string;
    createdAt: Date;
  } | undefined>;

  updateSignatureRequest(documentId: string, data: {
    status?: string;
    embeddedSigningUrl?: string;
  }): Promise<boolean>;

  getClientProfileBySignatureRequestId(documentId: string): Promise<ClientProfile | undefined>;
  getDirectorProfileBySignatureRequestId(documentId: string): Promise<DirectorProfile | undefined>;

  updateClientAgreement(profileId: number, data: {
    agreementAccepted: boolean;
    agreementAcceptedDate: Date;
    signatureRequestId: string;
    signatureUrl?: string;
  }): Promise<ClientProfile>;

  updateDirectorAgreement(profileId: number, data: {
    agreementAccepted: boolean;
    agreementAcceptedDate: Date;
    signatureRequestId: string;
    signatureUrl?: string;
  }): Promise<DirectorProfile>;
  setSystemSetting(key: string, value: any): Promise<void>;

  // Creator Profile methods
  getCreatorProfile(userId: number): Promise<CreatorProfile | undefined>;
  getCreatorProfileById(id: number): Promise<CreatorProfile | undefined>;
  getCreatorProfileByUserId(userId: number): Promise<CreatorProfile | undefined>;
  createCreatorProfile(profile: InsertCreatorProfile): Promise<CreatorProfile>;
  updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile>;
  deleteCreatorProfile(id: number): Promise<void>;
  getAllCreatorProfiles(filters?: { 
    experienceLevel?: string, 
    primaryPlatform?: string, 
    contentNiche?: string[],
    minFollowers?: number,
    availableForWork?: boolean 
  }): Promise<CreatorProfile[]>;

  // Creator Social Accounts methods
  getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]>;
  getCreatorSocialAccount(creatorId: number, platform: string): Promise<CreatorSocialAccount | undefined>;
  createCreatorSocialAccount(account: InsertCreatorSocialAccount): Promise<CreatorSocialAccount>;
  updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount>;
  deleteCreatorSocialAccount(id: number): Promise<void>;

  // Creator Content Packages methods
  getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]>;
  getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined>;
  createCreatorContentPackage(packageData: InsertCreatorContentPackage): Promise<CreatorContentPackage>;
  updateCreatorContentPackage(id: number, packageData: Partial<CreatorContentPackage>): Promise<CreatorContentPackage>;
  deleteCreatorContentPackage(id: number): Promise<void>;
  getPublicCreatorPackages(filters?: { 
    packageType?: string,
    platforms?: string[],
    minPrice?: number,
    maxPrice?: number 
  }): Promise<CreatorContentPackage[]>;

  // Creator Portfolio methods
  getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]>;
  getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined>;
  createCreatorPortfolioItem(item: InsertCreatorPortfolioItem): Promise<CreatorPortfolioItem>;
  updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem>;
  deleteCreatorPortfolioItem(id: number): Promise<void>;
  getFeaturedCreatorPortfolio(creatorId: number): Promise<CreatorPortfolioItem[]>;

  // Creator Analytics methods
  getCreatorAnalyticsHistory(creatorId: number, periodType?: string): Promise<CreatorAnalyticsHistory[]>;
  createCreatorAnalyticsRecord(analytics: InsertCreatorAnalyticsHistory): Promise<CreatorAnalyticsHistory>;
  getLatestCreatorAnalytics(creatorId: number): Promise<CreatorAnalyticsHistory | undefined>;

  // Creator Project Matching methods
  getCreatorProjectMatches(creatorId: number): Promise<CreatorProjectMatch[]>;
  getProjectCreatorMatches(projectId: number): Promise<CreatorProjectMatch[]>;
  createCreatorProjectMatch(match: InsertCreatorProjectMatch): Promise<CreatorProjectMatch>;
  updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch>;
  getCreatorProjectMatch(creatorId: number, projectId: number): Promise<CreatorProjectMatch | undefined>;

  // Section 8: Analytics Integration methods
  // Package Analytics
  createPackageAnalytics(analytics: InsertPackageAnalytics): Promise<PackageAnalytics>;
  getPackageAnalytics(packageId: number): Promise<PackageAnalytics[]>;
  getCreatorPackageAnalytics(creatorId: number): Promise<PackageAnalytics[]>;
  updatePackageAnalytics(id: number, data: Partial<PackageAnalytics>): Promise<PackageAnalytics>;
  getPackageAnalyticsByPeriod(packageId: number, periodType: string, startDate: Date, endDate: Date): Promise<PackageAnalytics[]>;
  
  // Creator Revenue Analytics
  createCreatorRevenueAnalytics(analytics: InsertCreatorRevenueAnalytics): Promise<CreatorRevenueAnalytics>;
  getCreatorRevenueAnalytics(creatorId: number): Promise<CreatorRevenueAnalytics[]>;
  getCreatorRevenueByPeriod(creatorId: number, periodType: string, startDate: Date, endDate: Date): Promise<CreatorRevenueAnalytics[]>;
  updateCreatorRevenueAnalytics(id: number, data: Partial<CreatorRevenueAnalytics>): Promise<CreatorRevenueAnalytics>;
  getCreatorRevenueSummary(creatorId: number): Promise<any>;
  
  // Creator Performance Benchmarks
  createCreatorPerformanceBenchmark(benchmark: InsertCreatorPerformanceBenchmarks): Promise<CreatorPerformanceBenchmarks>;
  getCreatorPerformanceBenchmarks(creatorId: number): Promise<CreatorPerformanceBenchmarks[]>;
  getCreatorBenchmarksByCategory(creatorId: number, category: string): Promise<CreatorPerformanceBenchmarks[]>;
  updateCreatorPerformanceBenchmark(id: number, data: Partial<CreatorPerformanceBenchmarks>): Promise<CreatorPerformanceBenchmarks>;
  getCreatorBenchmarkComparison(creatorId: number): Promise<any>;
  
  // Analytics Dashboard Widgets
  createAnalyticsDashboardWidget(widget: InsertAnalyticsDashboardWidgets): Promise<AnalyticsDashboardWidgets>;
  getCreatorDashboardWidgets(creatorId: number): Promise<AnalyticsDashboardWidgets[]>;
  updateDashboardWidget(id: number, data: Partial<AnalyticsDashboardWidgets>): Promise<AnalyticsDashboardWidgets>;
  deleteDashboardWidget(id: number): Promise<void>;
  reorderDashboardWidgets(creatorId: number, widgetPositions: Array<{id: number, position: number}>): Promise<void>;
  
  // Analytics aggregation methods
  getCreatorAnalyticsSummary(creatorId: number): Promise<any>;
  getCreatorPerformanceTrends(creatorId: number, timeframe: string): Promise<any>;
  getCreatorCompetitiveAnalysis(creatorId: number): Promise<any>;
  generateCreatorInsights(creatorId: number): Promise<any>;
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

// We'll use a memory storage for now since our database tables aren't properly set up yet
class MemStorage implements IStorage {
  private users: User[] = [
    {
      id: 1,
      name: "Admin User",
      email: "admin@distinkt.co",
      password: "$2b$10$6Bnl5XLn2TuHiSRXZpGtZ.H.L.QX1xvXYcSlCXIKCBIOkxtHvdl6y", // admin123
      role: "admin",
      status: "active",
      createdAt: new Date("2024-01-15"),
      profileImageUrl: null,
      verified: true
    },
    {
      id: 2,
      name: "John Director",
      email: "john@example.com",
      password: "$2b$10$6Bnl5XLn2TuHiSRXZpGtZ.H.L.QX1xvXYcSlCXIKCBIOkxtHvdl6y", // admin123
      role: "director",
      status: "active",
      createdAt: new Date("2024-01-20"),
      profileImageUrl: null,
      verified: true
    },
    {
      id: 3,
      name: "Jane Client",
      email: "jane@example.com",
      password: "$2b$10$6Bnl5XLn2TuHiSRXZpGtZ.H.L.QX1xvXYcSlCXIKCBIOkxtHvdl6y", // admin123
      role: "client",
      status: "active",
      createdAt: new Date("2024-02-10"),
      profileImageUrl: null,
      verified: true
    },
    {
      id: 4,
      name: "Bob Director",
      email: "bob@example.com",
      password: "$2b$10$6Bnl5XLn2TuHiSRXZpGtZ.H.L.QX1xvXYcSlCXIKCBIOkxtHvdl6y", // admin123
      role: "director",
      status: "active",
      createdAt: new Date("2024-03-05"),
      profileImageUrl: null,
      verified: false
    },
    {
      id: 5,
      name: "Alice Client",
      email: "alice@example.com",
      password: "$2b$10$6Bnl5XLn2TuHiSRXZpGtZ.H.L.QX1xvXYcSlCXIKCBIOkxtHvdl6y", // admin123
      role: "client",
      status: "active",
      createdAt: new Date("2024-03-15"),
      profileImageUrl: null,
      verified: false
    },
    {
      id: 6,
      name: "Test Client",
      email: "clientg@gmail.com",
      password: "$2b$10$Xg.oktkxcfKCz1EEBvvfR.md4wv50Tuapc1sUORbaWlcBnxMn4Js2", // Cappikiwi69
      role: "client",
      status: "active",
      createdAt: new Date("2024-04-01"),
      profileImageUrl: null,
      verified: true
    }
  ];
  private nextUserId = 7;

  private directorProfiles: DirectorProfile[] = [];
  private nextDirectorId = 1;

  private clientProfiles: ClientProfile[] = [
    {
      id: 1,                // This matches the ID used in projects
      userId: 5,            // Alice's user ID = 5
      companyName: "Acme Corporation",
      industry: "Technology",
      website: "https://www.acme-example.com",
      companySize: "Medium"
    },
    {
      id: 2,                // Client ID 2 
      userId: 3,            // Jane's user ID = 3
      companyName: "Global Media LLC",
      industry: "Entertainment",
      website: "https://www.globalmedia-example.com",
      companySize: "Large"
    }
  ];
  private nextClientId = 3;

  // Initialize with some sample tags
  private tagsList: Tag[] = [
    { id: 1, name: "Documentary", type: "style", category: "self" },
    { id: 2, name: "Narrative", type: "style", category: "self" },
    { id: 3, name: "Commercial", type: "style", category: "self" },
    { id: 4, name: "Music Video", type: "style", category: "self" },
    { id: 5, name: "Automotive", type: "industry", category: "self" },
    { id: 6, name: "Fashion", type: "industry", category: "self" },
    { id: 7, name: "Tech", type: "industry", category: "self" },
    { id: 8, name: "Food & Beverage", type: "industry", category: "self" },
    { id: 9, name: "Cinematic", type: "style", category: "curator" },
    { id: 10, name: "Experimental", type: "style", category: "curator" },
    { id: 11, name: "Luxury", type: "industry", category: "curator" },
    { id: 12, name: "Sports", type: "industry", category: "curator" }
  ];
  private nextTagId = 13;

  private directorTagsList: DirectorTag[] = [];
  private nextDirectorTagId = 1;
  private photographerTagsList: PhotographerTag[] = [];
  private nextPhotographerTagId = 1;
  private editorTagsList: EditorTag[] = [];
  private nextEditorTagId = 1;

  private projectsList: Project[] = [
    {
      id: 1,
      clientId: 1,  // Acme Corporation (Alice's company)
      title: "Product Launch Video",
      description: "Create a promotional video for our new tech product launch",
      budgetMin: 40000,
      budgetMax: 60000,
      projectType: "Commercial",
      deadline: new Date("2025-08-15"),
      status: "matching",
      createdAt: new Date("2025-03-20")
    },
    {
      id: 2,
      clientId: 1,  // Acme Corporation (Alice's company)
      title: "Brand Identity Film",
      description: "Create a short film showcasing our company values and culture",
      budgetMin: 30000,
      budgetMax: 45000,
      projectType: "Corporate",
      deadline: new Date("2025-07-10"),
      status: "shortlisting",
      createdAt: new Date("2025-03-25")
    },
    {
      id: 3,
      clientId: 2,  // Global Media LLC (Jane's company)
      title: "Music Video Production",
      description: "Produce a music video for an upcoming artist",
      budgetMin: 20000,
      budgetMax: 35000,
      projectType: "Music Video",
      deadline: new Date("2025-06-15"),
      status: "draft",
      createdAt: new Date("2025-04-01")
    },
    {
      id: 4,
      clientId: 2,  // Global Media LLC (Jane's company)
      title: "Festival Promotional Film",
      description: "Create a promotional film for our annual media festival",
      budgetMin: 25000,
      budgetMax: 40000,
      projectType: "Documentary",
      deadline: new Date("2025-09-01"),
      status: "draft",
      createdAt: new Date("2025-04-10")
    },
    {
      id: 5,
      clientId: 1,  // Acme Corporation (Alice's company)
      title: "Customer Testimonial Videos",
      description: "Create testimonial videos with our top customers",
      budgetMin: 25000,
      budgetMax: 40000,
      projectType: "Documentary",
      deadline: new Date("2025-09-10"),
      status: "selection",
      createdAt: new Date("2025-04-25")
    }
  ];
  private nextProjectId = 6;

  private projectTagsList: ProjectTag[] = [];
  private nextProjectTagId = 1;

  private shortlistsList: Shortlist[] = [];
  private nextShortlistId = 1;

  private messagesList: Message[] = [
    {
      id: 1,
      projectId: 1,
      fromUserId: 3,
      toUserId: 1,
      content: "Hello admin, could you provide more information about the platform?",
      createdAt: new Date("2025-04-20T10:00:00Z"),
      read: true,
      flagged: false,
      moderated: false
    },
    {
      id: 2,
      projectId: 1,
      fromUserId: 1,
      toUserId: 3,
      content: "Of course! What specific information would you like to know?",
      createdAt: new Date("2025-04-20T10:15:00Z"),
      read: true,
      flagged: false,
      moderated: false
    },
    {
      id: 3,
      projectId: null,
      fromUserId: 2,
      toUserId: 1,
      content: "I've just joined as a director. How can I improve my profile?",
      createdAt: new Date("2025-04-21T09:30:00Z"),
      read: false,
      flagged: false,
      moderated: false
    },
    {
      id: 4,
      projectId: 2,
      fromUserId: 4,
      toUserId: 2,
      content: "Your work looks great! I'd like to discuss a potential project.",
      createdAt: new Date("2025-04-22T14:20:00Z"),
      read: true,
      flagged: false,
      moderated: false
    },
    {
      id: 5,
      projectId: 2,
      fromUserId: 2,
      toUserId: 4,
      content: "Thank you! I'd be happy to discuss your project. What's the concept?",
      createdAt: new Date("2025-04-22T15:05:00Z"),
      read: false,
      flagged: false,
      moderated: false
    },
    {
      id: 6,
      projectId: null,
      fromUserId: 3,
      toUserId: 2,
      content: "Hey there, I noticed you're new on the platform. Welcome!",
      createdAt: new Date("2025-04-23T11:45:00Z"),
      read: true,
      flagged: true,
      moderated: false
    },
    {
      id: 7,
      projectId: null,
      fromUserId: 2,
      toUserId: 3,
      content: "Thanks for the welcome! Looking forward to collaborating.",
      createdAt: new Date("2025-04-23T12:10:00Z"),
      read: true,
      flagged: false,
      moderated: false
    }
  ];
  private nextMessageId = 8;

  private portfolioItems: PortfolioItem[] = [];
  private nextPortfolioId = 1;

  private treatments: Treatment[] = [];
  private nextTreatmentId = 1;

  private availabilityChecks: any[] = [];

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.find(user => user.id === id);
  }

  async getUserByEmail(email: string, includeArchived: boolean = false): Promise<User | undefined> {
    if (includeArchived) {
      return this.users.find(user => user.email === email);
    }
    return this.users.find(user => user.email === email && user.status !== "archived");
  }

  async createUser(userData: InsertUser): Promise<User> {
    const id = this.nextUserId++;
    const createdAt = new Date();
    const verified = false;

    const user: User = {
      id,
      ...userData,
      createdAt,
      verified,
    };

    this.users.push(user);
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return this.users;
  }

  async updateUser(id: number, userData: Partial<User>): Promise<User> {
    const userIndex = this.users.findIndex(u => u.id === id);

    if (userIndex === -1) {
      throw new Error(`User with id ${id} not found`);
    }

    this.users[userIndex] = {
      ...this.users[userIndex],
      ...userData,
    };

    return this.users[userIndex];
  }

  async deleteUser(id: number): Promise<void> {
    const userIndex = this.users.findIndex(u => u.id === id);

    if (userIndex === -1) {
      throw new Error(`User with id ${id} not found`);
    }

    this.users.splice(userIndex, 1);
  }

  // Director profile methods
  async getDirectorProfile(id: number): Promise<DirectorProfile | undefined> {
    return this.directorProfiles.find(profile => profile.id === id);
  }

  async getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined> {
    return this.directorProfiles.find(profile => profile.userId === userId);
  }

  async getAllDirectorProfiles(): Promise<DirectorProfile[]> {
    return this.directorProfiles;
  }

  async createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile> {
    const id = this.nextDirectorId++;

    const directorProfile: DirectorProfile = {
      id,
      ...profile,
    };

    this.directorProfiles.push(directorProfile);
    return directorProfile;
  }

  async updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile> {
    const profileIndex = this.directorProfiles.findIndex(p => p.id === id);

    if (profileIndex === -1) {
      throw new Error(`Director profile with id ${id} not found`);
    }

    this.directorProfiles[profileIndex] = {
      ...this.directorProfiles[profileIndex],
      ...profileData,
    };

    return this.directorProfiles[profileIndex];
  }

  async getDirectors(options: DirectorFilterOptions): Promise<{ directors: (DirectorProfile & { name: string, tags: Tag[] })[], totalPages: number }> {
    const { page, limit, style, industry, experience } = options;
    const offset = (page - 1) * limit;

    // Get all director profiles
    let filteredDirectors = [...this.directorProfiles];

    // Apply filters
    if (experience && experience !== "any") {
      filteredDirectors = filteredDirectors.filter(director => director.experienceLevel === experience);
    }

    // Get usernames for directors
    const directorsWithNames = await Promise.all(
      filteredDirectors.map(async (director) => {
        const user = await this.getUser(director.userId);
        const directorTags = await this.getDirectorTags(director.id);

        return {
          ...director,
          name: user?.name || "Unknown",
          profileImageUrl: user?.profileImageUrl,
          tags: directorTags,
        };
      })
    );

    // Filter by tags if specified (in memory since it requires joins)
    let result = directorsWithNames;

    if (style && style.length > 0) {
      result = result.filter(director => 
        director.tags.some(tag => style.includes(tag.name))
      );
    }

    if (industry && industry.length > 0) {
      result = result.filter(director => 
        director.tags.some(tag => industry.includes(tag.name))
      );
    }

    // Apply pagination
    const paginatedDirectors = result.slice(offset, offset + limit);
    const totalPages = Math.ceil(result.length / limit);

    return {
      directors: paginatedDirectors,
      totalPages,
    };
  }

  async getDirectorTags(directorId: number): Promise<Tag[]> {
    const directorTagIds = this.directorTagsList
      .filter(dt => dt.directorId === directorId)
      .map(dt => dt.tagId);

    return this.tagsList.filter(tag => directorTagIds.includes(tag.id));
  }

  async addDirectorTag(directorId: number, tagId: number): Promise<DirectorTag> {
    const id = this.nextDirectorTagId++;

    const directorTag: DirectorTag = {
      id,
      directorId,
      tagId,
    };

    this.directorTagsList.push(directorTag);
    return directorTag;
  }

  async removeDirectorTag(directorId: number, tagId: number): Promise<void> {
    this.directorTagsList = this.directorTagsList.filter(
      dt => !(dt.directorId === directorId && dt.tagId === tagId)
    );
  }

  // Photographer tag methods
  async getPhotographerTags(photographerId: number): Promise<Tag[]> {
    const photographerTagIds = this.photographerTagsList
      .filter(pt => pt.photographerId === photographerId)
      .map(pt => pt.tagId);

    return this.tagsList.filter(tag => photographerTagIds.includes(tag.id));
  }

  async addPhotographerTag(photographerId: number, tagId: number): Promise<PhotographerTag> {
    const id = this.nextPhotographerTagId++;

    const photographerTag: PhotographerTag = {
      id,
      photographerId,
      tagId,
    };

    this.photographerTagsList.push(photographerTag);
    return photographerTag;
  }

  async removePhotographerTag(photographerId: number, tagId: number): Promise<void> {
    this.photographerTagsList = this.photographerTagsList.filter(
      pt => !(pt.photographerId === photographerId && pt.tagId === tagId)
    );
  }

  // Editor tag methods
  async getEditorTags(editorId: number): Promise<Tag[]> {
    const editorTagIds = this.editorTagsList
      .filter(et => et.editorId === editorId)
      .map(et => et.tagId);

    return this.tagsList.filter(tag => editorTagIds.includes(tag.id));
  }

  async addEditorTag(editorId: number, tagId: number): Promise<EditorTag> {
    const id = this.nextEditorTagId++;

    const editorTag: EditorTag = {
      id,
      editorId,
      tagId,
    };

    this.editorTagsList.push(editorTag);
    return editorTag;
  }

  async removeEditorTag(editorId: number, tagId: number): Promise<void> {
    this.editorTagsList = this.editorTagsList.filter(
      et => !(et.editorId === editorId && et.tagId === tagId)
    );
  }

  async searchDirectors(filters: {
    search?: string;
    location?: string;
    experienceLevel?: string;
    available?: string;
    page: number;
    limit: number;
  }): Promise<{
    directors: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    let filteredDirectors = this.directorProfilesList;

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredDirectors = filteredDirectors.filter(profile => {
        const user = this.usersList.find(u => u.id === profile.userId);
        return (
          user?.name?.toLowerCase().includes(searchTerm) ||
          profile.bio?.toLowerCase().includes(searchTerm)
        );
      });
    }

    // Apply location filter
    if (filters.location && filters.location !== 'all') {
      filteredDirectors = filteredDirectors.filter(profile =>
        profile.location?.toLowerCase().includes(filters.location!.toLowerCase())
      );
    }

    // Apply experience level filter
    if (filters.experienceLevel && filters.experienceLevel !== 'all') {
      filteredDirectors = filteredDirectors.filter(profile =>
        profile.experienceLevel === filters.experienceLevel
      );
    }

    // Apply availability filter
    if (filters.available && filters.available !== 'all') {
      const isAvailable = filters.available === 'true';
      filteredDirectors = filteredDirectors.filter(profile =>
        profile.availableForWork === isAvailable
      );
    }

    const total = filteredDirectors.length;
    const pages = Math.ceil(total / filters.limit);
    const offset = (filters.page - 1) * filters.limit;
    const paginatedDirectors = filteredDirectors.slice(offset, offset + filters.limit);

    // Map to include user data and portfolio count
    const directors = paginatedDirectors.map(profile => {
      const user = this.usersList.find(u => u.id === profile.userId);
      const portfolioCount = this.portfolioItems.filter(item => item.directorId === profile.id).length;
      const directorTagIds = this.directorTagsList
        .filter(dt => dt.directorId === profile.id)
        .map(dt => dt.tagId);
      const tags = this.tagsList.filter(tag => directorTagIds.includes(tag.id)).map(tag => tag.name);

      return {
        ...profile,
        user_name: user?.name || '',
        user_email: user?.email || '',
        portfolio_count: portfolioCount,
        tags
      };
    });

    return {
      directors,
      total,
      page: filters.page,
      limit: filters.limit,
      pages
    };
  }

  async getDirectorStatistics(): Promise<{
    totalDirectors: number;
    availableDirectors: number;
    experienceLevels: Record<string, number>;
    topLocations: Array<{ location: string; count: number }>;
    recentSignups: number;
  }> {
    const totalDirectors = this.directorProfilesList.length;
    const availableDirectors = this.directorProfilesList.filter(p => p.availableForWork).length;

    // Experience level distribution
    const experienceLevels: Record<string, number> = {};
    this.directorProfilesList.forEach(profile => {
      if (profile.experienceLevel) {
        experienceLevels[profile.experienceLevel] = (experienceLevels[profile.experienceLevel] || 0) + 1;
      }
    });

    // Top locations
    const locationCounts: Record<string, number> = {};
    this.directorProfilesList.forEach(profile => {
      if (profile.location) {
        locationCounts[profile.location] = (locationCounts[profile.location] || 0) + 1;
      }
    });

    const topLocations = Object.entries(locationCounts)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Recent signups (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentSignups = this.directorProfilesList.filter(profile => 
      profile.createdAt && new Date(profile.createdAt) >= thirtyDaysAgo
    ).length;

    return {
      totalDirectors,
      availableDirectors,
      experienceLevels,
      topLocations,
      recentSignups
    };
  }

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
    return this.clientProfiles.find(profile => profile.id === id);
  }

  async getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined> {
    return this.clientProfiles.find(profile => profile.userId === userId);
  }

  async getAllClientProfiles(): Promise<ClientProfile[]> {
    return this.clientProfiles;
  }

  async createClientProfile(profile: InsertClientProfile): Promise<ClientProfile> {
    const id = this.nextClientId++;

    const clientProfile: ClientProfile = {
      id,
      ...profile,
    };

    this.clientProfiles.push(clientProfile);
    return clientProfile;
  }

  async updateClientProfile(id: number, profileData: Partial<ClientProfile>): Promise<ClientProfile> {
    const profileIndex = this.clientProfiles.findIndex(p => p.id === id);

    if (profileIndex === -1) {
      throw new Error(`Client profile with id ${id} not found`);
    }

    this.clientProfiles[profileIndex] = {
      ...this.clientProfiles[profileIndex],
      ...profileData,
    };

    return this.clientProfiles[profileIndex];
  }

  // Tag methods
  async getTags(): Promise<Tag[]> {
    return this.tagsList;
  }

  async getTagsByType(type: string): Promise<Tag[]> {
    return this.tagsList.filter(tag => tag.type === type);
  }

  async getTagsByCategory(category: string): Promise<Tag[]> {
    return this.tagsList.filter(tag => tag.category === category);
  }

  async getTagsByCategoryAndType(category: string, type: string): Promise<Tag[]> {
    return this.tagsList.filter(tag => tag.category === category && tag.type === type);
  }

  async getTag(id: number): Promise<Tag | undefined> {
    return this.tagsList.find(tag => tag.id === id);
  }

  async createTag(tagData: InsertTag): Promise<Tag> {
    const id = this.nextTagId++;

    const tag: Tag = {
      id,
      ...tagData,
    };

    this.tagsList.push(tag);
    return tag;
  }

  // Project methods
  async getProject(id: number): Promise<Project | undefined> {
    return this.projectsList.find(project => project.id === id);
  }

  async getAllProjects(): Promise<Project[]> {
    return this.projectsList;
  }

  async getProjectsByStatus(status: ProjectStatus): Promise<Project[]> {
    return this.projectsList.filter(project => project.status === status);
  }

  async getClientProjects(clientId: number): Promise<Project[]> {
    return this.projectsList.filter(project => project.clientId === clientId);
  }

  async getDirectorProjects(directorId: number): Promise<Project[]> {
    const shortlistedProjectIds = this.shortlistsList
      .filter(s => s.directorId === directorId)
      .map(s => s.projectId);

    return this.projectsList.filter(project => shortlistedProjectIds.includes(project.id));
  }

  async createProject(projectData: InsertProject): Promise<Project> {
    const id = this.nextProjectId++;
    const createdAt = new Date();

    const project: Project = {
      id,
      ...projectData,
      createdAt,
    };

    this.projectsList.push(project);
    return project;
  }

  async updateProject(id: number, projectData: Partial<Project>): Promise<Project> {
    const projectIndex = this.projectsList.findIndex(p => p.id === id);

    if (projectIndex === -1) {
      throw new Error(`Project with id ${id} not found`);
    }

    this.projectsList[projectIndex] = {
      ...this.projectsList[projectIndex],
      ...projectData,
    };

    return this.projectsList[projectIndex];
  }

  async deleteProject(id: number): Promise<void> {
    this.projectsList = this.projectsList.filter(project => project.id !== id);

    // Also remove associated shortlists and tags
    this.shortlistsList = this.shortlistsList.filter(s => s.projectId !== id);
    this.projectTagsList = this.projectTagsList.filter(pt => pt.projectId !== id);
  }

  // Project tag methods
  async getProjectTags(projectId: number): Promise<Tag[]> {
    const projectTagIds = this.projectTagsList
      .filter(pt => pt.projectId === projectId)
      .map(pt => pt.tagId);

    return this.tagsList.filter(tag => projectTagIds.includes(tag.id));
  }

  async addProjectTag(projectId: number, tagId: number): Promise<ProjectTag> {
    const id = this.nextProjectTagId++;

    const projectTag: ProjectTag = {
      id,
      projectId,
      tagId,
    };

    this.projectTagsList.push(projectTag);
    return projectTag;
  }

  async removeProjectTags(projectId: number): Promise<void> {
    this.projectTagsList = this.projectTagsList.filter(pt => pt.projectId !== projectId);
  }

  // Shortlist methods
  async getProjectShortlist(projectId: number): Promise<ShortlistItem[]> {
    const shortlist = this.shortlistsList.filter(s => s.projectId === projectId);

    const shortlistItems = await Promise.all(
      shortlist.map(async (item) => {
        const director = await this.getDirectorProfile(item.directorId);
        const user = director ? await this.getUser(director.userId) : null;

        return {
          ...item,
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
    return this.shortlistsList.find(
      s => s.projectId === projectId && s.directorId === directorId
    );
  }

  async addToShortlist(shortlistData: InsertShortlist): Promise<Shortlist> {
    const id = this.nextShortlistId++;
    const createdAt = new Date();

    const shortlist: Shortlist = {
      id,
      ...shortlistData,
      createdAt,
    };

    this.shortlistsList.push(shortlist);
    return shortlist;
  }

  async removeFromShortlist(projectId: number, directorId: number): Promise<void> {
    this.shortlistsList = this.shortlistsList.filter(
      s => !(s.projectId === projectId && s.directorId === directorId)
    );
  }

  async resetSelectedDirectors(projectId: number): Promise<void> {
    this.shortlistsList = this.shortlistsList.map(s => 
      s.projectId === projectId ? { ...s, selected: false } : s
    );
  }

  async updateShortlistSelection(projectId: number, directorId: number, selected: boolean): Promise<Shortlist> {
    const shortlistIndex = this.shortlistsList.findIndex(
      s => s.projectId === projectId && s.directorId === directorId
    );

    if (shortlistIndex === -1) {
      throw new Error(`Shortlist item not found for project ${projectId} and director ${directorId}`);
    }

    this.shortlistsList[shortlistIndex] = {
      ...this.shortlistsList[shortlistIndex],
      selected,
    };

    return this.shortlistsList[shortlistIndex];
  }

  // Message methods
  async getMessages(userId: number): Promise<Message[]> {
    return this.messagesList.filter(
      m => m.toUserId === userId || m.fromUserId === userId
    );
  }

  async getConversation(userId1: number, userId2: number, projectId?: number): Promise<Message[]> {
    let messages = this.messagesList.filter(
      m => (m.fromUserId === userId1 && m.toUserId === userId2) ||
           (m.fromUserId === userId2 && m.toUserId === userId1)
    );

    if (projectId !== undefined) {
      messages = messages.filter(m => m.projectId === projectId);
    }

    return messages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const id = this.nextMessageId++;
    const createdAt = new Date();

    const message: Message = {
      id,
      ...messageData,
      createdAt,
      read: false,
      flagged: false,
      moderated: false,
    };

    this.messagesList.push(message);
    return message;
  }

  async markMessageAsRead(messageId: number): Promise<Message> {
    const messageIndex = this.messagesList.findIndex(m => m.id === messageId);

    if (messageIndex === -1) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    this.messagesList[messageIndex] = {
      ...this.messagesList[messageIndex],
      read: true,
    };

    return this.messagesList[messageIndex];
  }

  async flagMessage(messageId: number, flagged: boolean): Promise<Message> {
    const messageIndex = this.messagesList.findIndex(m => m.id === messageId);

    if (messageIndex === -1) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    this.messagesList[messageIndex] = {
      ...this.messagesList[messageIndex],
      flagged,
    };

    return this.messagesList[messageIndex];
  }

  async moderateMessage(messageId: number, moderated: boolean): Promise<Message> {
    const messageIndex = this.messagesList.findIndex(m => m.id === messageId);

    if (messageIndex === -1) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    this.messagesList[messageIndex] = {
      ...this.messagesList[messageIndex],
      moderated,
    };

    return this.messagesList[messageIndex];
  }

  async getAllConversations(): Promise<any[]> {
    // Get unique conversation pairs
    const conversations = new Map<string, {
      participants: number[],
      lastMessage: Message,
      projectId: number | null,
      unreadCount: number,
      messageCount: number
    }>();

    // Group messages by conversation
    for (const message of this.messagesList) {
      const participants = [message.fromUserId, message.toUserId].sort();
      const key = `${participants[0]}-${participants[1]}-${message.projectId || 0}`;

      if (!conversations.has(key)) {
        const convoMessages = this.messagesList.filter(m => 
          (m.fromUserId === participants[0] && m.toUserId === participants[1] && m.projectId === message.projectId) || 
          (m.fromUserId === participants[1] && m.toUserId === participants[0] && m.projectId === message.projectId)
        );

        const unreadCount = convoMessages.filter(m => !m.read).length;
        const lastMessage = convoMessages.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

        conversations.set(key, {
          participants,
          lastMessage,
          projectId: message.projectId,
          unreadCount,
          messageCount: convoMessages.length
        });
      }
    }

    return Array.from(conversations.values());
  }

  // Statistics methods
  async countUsers(): Promise<number> {
    return this.users.length;
  }

  async countDirectors(): Promise<number> {
    return this.users.filter(user => user.role === "director").length;
  }

  async countClients(): Promise<number> {
    return this.users.filter(user => user.role === "client").length;
  }

  async countProjects(): Promise<number> {
    return this.projectsList.length;
  }

  async countActiveProjects(): Promise<number> {
    // Consider projects in these statuses as active
    const activeStatuses: ProjectStatus[] = ["matching", "shortlisting", "selection", "in_progress"];
    return this.projectsList.filter(project => activeStatuses.includes(project.status)).length;
  }

  // Treatment methods (using database implementation)

  async createTreatment(treatmentData: InsertTreatment): Promise<Treatment> {
    const id = this.nextTreatmentId++;
    const createdAt = new Date();

    const treatment: Treatment = {
      id,
      createdAt,
      ...treatmentData,
    };

    this.treatments.push(treatment);
    return treatment;
  }

  async updateTreatment(id: number, treatmentData: Partial<Treatment>): Promise<Treatment> {
    const treatmentIndex = this.treatments.findIndex(t => t.id === id);

    if (treatmentIndex === -1) {
      throw new Error(`Treatment with id ${id} not found`);
    }

    this.treatments[treatmentIndex] = {
      ...this.treatments[treatmentIndex],
      ...treatmentData,
    };

    return this.treatments[treatmentIndex];
  }

  // Director dashboard methods
  async getDirectorShortlistProjects(directorProfileId: number): Promise<{
    project: Project;
    shortlist: Shortlist;
    client: { id: number; name: string; companyName: string; profileImageUrl: string | null };
    treatments: Treatment[];
  }[]> {
    // Get all shortlists for this director
    const shortlists = this.shortlistsList.filter(s => s.directorId === directorProfileId);

    // Get all corresponding projects, client info, and treatments
    const result = await Promise.all(
      shortlists.map(async (shortlist) => {
        const project = await this.getProject(shortlist.projectId);

        if (!project) {
          throw new Error(`Project with id ${shortlist.projectId} not found`);
        }

        const clientProfile = await this.getClientProfile(project.clientId);

        if (!clientProfile) {
          throw new Error(`Client profile with id ${project.clientId} not found`);
        }

        const user = await this.getUser(clientProfile.userId);

        if (!user) {
          throw new Error(`User with id ${clientProfile.userId} not found`);
        }

        const treatments = await this.getTreatmentsByShortlistId(shortlist.id);

        return {
          project,
          shortlist,
          client: {
            id: clientProfile.id,
            name: user.name,
            companyName: clientProfile.companyName,
            profileImageUrl: user.profileImageUrl,
          },
          treatments,
        };
      })
    );

    return result;
  }

  // Availability check methods
  async createAvailabilityCheck(check: { projectId: number; directorId: number; status: string; sentAt: Date }): Promise<any> {
    const availabilityCheck = {
      id: this.availabilityChecks.length + 1,
      ...check,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.availabilityChecks.push(availabilityCheck);
    return availabilityCheck;
  }

  async getAvailabilityChecks(projectId: number): Promise<any[]> {
    return this.availabilityChecks.filter(check => check.projectId === projectId);
  }

  async getAllAvailabilityResponses(): Promise<any[]> {
    return this.availabilityChecks.map(check => ({
      ...check,
      director: this.directors.find(d => d.id === check.directorId) || { id: check.directorId, name: 'Unknown Director' }
    }));
  }

  async updateAvailabilityCheck(id: number, updates: any): Promise<any> {
    const index = this.availabilityChecks.findIndex(check => check.id === id);
    if (index === -1) throw new Error('Availability check not found');
    
    this.availabilityChecks[index] = {
      ...this.availabilityChecks[index],
      ...updates,
      updatedAt: new Date()
    };
    return this.availabilityChecks[index];
  }
}

// Database Storage implementation using our Postgres database

// Clean DBStorage implementation 
export class DBStorage implements IStorage {
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserById(id: number, includeArchived?: boolean): Promise<User | undefined> {
    const baseQuery = db.select().from(users).where(eq(users.id, id));
    const query = includeArchived ? baseQuery : baseQuery.where(eq(users.status, 'active'));
    const result = await query.limit(1);
    return result[0];
  }

  async getUserByEmail(email: string, includeArchived?: boolean): Promise<User | undefined> {
    const baseQuery = db.select().from(users).where(eq(users.email, email));
    const query = includeArchived ? baseQuery : baseQuery.where(eq(users.status, 'active'));
    const result = await query.limit(1);
    return result[0];
  }

  async createUser(userData: InsertUser): Promise<User> {
    const result = await db.insert(users).values(userData).returning();
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async countUsers(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(users);
    return result[0].count;
  }

  async countProjects(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(projects);
    return result[0].count;
  }

  async countActiveProjects(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(projects)
      .where(inArray(projects.status, ['matching', 'availability_check', 'shortlisting', 'selection']));
    return result[0].count;
  }

  async updateUser(id: number, userData: Partial<User>): Promise<User> {
    const result = await db.update(users).set(userData).where(eq(users.id, id)).returning();
    return result[0];
  }

  async updateUserPassword(userId: number, hashedPassword: string): Promise<User> {
    const result = await db.update(users).set({ password: hashedPassword }).where(eq(users.id, userId)).returning();
    return result[0];
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Replit user methods
  async getReplitUser(id: string): Promise<ReplitUser | undefined> {
    const result = await db.select().from(replitUsers).where(eq(replitUsers.id, id)).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<ReplitUser> {
    const result = await db.insert(replitUsers).values(userData)
      .onConflictDoUpdate({
        target: replitUsers.id,
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          role: userData.role,
          updatedAt: sql`now()`
        }
      }).returning();
    return result[0];
  }

  async updateReplitUserRole(id: string, role: "client" | "director"): Promise<ReplitUser> {
    const result = await db.update(replitUsers).set({ role }).where(eq(replitUsers.id, id)).returning();
    return result[0];
  }

  // Provider user methods
  async getProviderUser(provider: string, providerId: string): Promise<ProviderUser | undefined> {
    const result = await db.select().from(providerUsers)
      .where(and(eq(providerUsers.provider, provider), eq(providerUsers.providerId, providerId)))
      .limit(1);
    return result[0];
  }

  async upsertProviderUser(userData: UpsertProviderUser): Promise<ProviderUser> {
    const result = await db.insert(providerUsers).values(userData)
      .onConflictDoUpdate({
        target: [providerUsers.provider, providerUsers.providerId],
        set: {
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          role: userData.role,
          updatedAt: sql`now()`
        }
      }).returning();
    return result[0];
  }

  async updateProviderUserRole(id: number, role: "client" | "director"): Promise<ProviderUser> {
    const result = await db.update(providerUsers).set({ role }).where(eq(providerUsers.id, id)).returning();
    return result[0];
  }

  // Password reset token methods
  async createPasswordResetToken(tokenData: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const result = await db.insert(passwordResetTokens).values(tokenData).returning();
    return result[0];
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const result = await db.select().from(passwordResetTokens).where(eq(passwordResetTokens.token, token)).limit(1);
    return result[0];
  }

  async markPasswordResetTokenUsed(token: string): Promise<void> {
    await db.update(passwordResetTokens).set({ used: true }).where(eq(passwordResetTokens.token, token));
  }

  // Director profile methods
  async getDirectorProfile(id: number): Promise<DirectorProfile | undefined> {
    const result = await db.select().from(directorProfiles).where(eq(directorProfiles.id, id)).limit(1);
    return result[0];
  }

  async getDirectorProfileByUserId(userId: number): Promise<DirectorProfile | undefined> {
    const result = await db.select().from(directorProfiles).where(eq(directorProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async getAllDirectorProfiles(): Promise<DirectorProfile[]> {
    return await db.select().from(directorProfiles);
  }

  async createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile> {
    const result = await db.insert(directorProfiles).values(profile).returning();
    return result[0];
  }

  async updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile> {
    const result = await db.update(directorProfiles).set(profileData).where(eq(directorProfiles.id, id)).returning();
    return result[0];
  }

  // Client profile methods
  async getClientProfile(id: number): Promise<ClientProfile | undefined> {
    const result = await db.select().from(clientProfiles).where(eq(clientProfiles.id, id)).limit(1);
    return result[0];
  }

  async getClientProfileByUserId(userId: number): Promise<ClientProfile | undefined> {
    const result = await db.select().from(clientProfiles).where(eq(clientProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async createClientProfile(profile: InsertClientProfile): Promise<ClientProfile> {
    const result = await db.insert(clientProfiles).values(profile).returning();
    return result[0];
  }

  async updateClientProfile(id: number, profileData: Partial<ClientProfile>): Promise<ClientProfile> {
    const result = await db.update(clientProfiles).set(profileData).where(eq(clientProfiles.id, id)).returning();
    return result[0];
  }

  async getAllClientProfiles(): Promise<ClientProfile[]> {
    return await db.select().from(clientProfiles);
  }

  // Project methods
  async getProject(id: number): Promise<Project | undefined> {
    const result = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return result[0];
  }

  async createProject(projectData: InsertProject): Promise<Project> {
    const result = await db.insert(projects).values(projectData).returning();
    return result[0];
  }

  async updateProject(id: number, projectData: Partial<Project>): Promise<Project> {
    const result = await db.update(projects).set(projectData).where(eq(projects.id, id)).returning();
    return result[0];
  }

  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  async getProjectsByStatus(status: string): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.status, status as ProjectStatus));
  }

  async getClientProjects(clientId: number): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.clientId, clientId));
  }

  // Director statistics and searching
  async searchDirectors(filters: any): Promise<any[]> {
    let query = db.select().from(directorProfiles);
    
    if (filters.search) {
      query = query.where(or(
        like(directorProfiles.bio, `%${filters.search}%`),
        like(directorProfiles.location, `%${filters.search}%`)
      ));
    }
    
    if (filters.experienceLevel) {
      query = query.where(eq(directorProfiles.experienceLevel, filters.experienceLevel));
    }
    
    if (filters.available) {
      query = query.where(eq(directorProfiles.availableForWork, true));
    }
    
    return await query;
  }

  async getDirectorStatistics(): Promise<any> {
    const totalDirectors = await this.countDirectors();
    const availableDirectors = await db.select({ count: sql<number>`count(*)` })
      .from(directorProfiles)
      .where(eq(directorProfiles.availableForWork, true));
    
    return {
      totalDirectors,
      availableDirectors: availableDirectors[0].count,
      experienceLevels: {},
      topLocations: [],
      recentSignups: 0
    };
  }

  async countDirectors(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(directorProfiles);
    return result[0].count;
  }

  async countClients(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(clientProfiles);
    return result[0].count;
  }

  // Shortlist methods
  async getProjectShortlist(projectId: number): Promise<any[]> {
    return await db.select().from(shortlists).where(eq(shortlists.projectId, projectId));
  }

  async createShortlistItem(shortlistData: InsertShortlist): Promise<Shortlist> {
    const result = await db.insert(shortlists).values(shortlistData).returning();
    return result[0];
  }

  async updateShortlistItem(id: number, updates: any): Promise<Shortlist> {
    const result = await db.update(shortlists).set(updates).where(eq(shortlists.id, id)).returning();
    return result[0];
  }

  // Availability methods
  async getAllAvailabilityResponses(): Promise<any[]> {
    return await db.select().from(directorAvailability);
  }

  async createAvailabilityCheck(checkData: InsertAvailabilityCheck): Promise<AvailabilityCheck> {
    const result = await db.insert(availabilityChecks).values(checkData).returning();
    return result[0];
  }

  // Analytics methods
  async createAiExtractionAnalytics(analyticsData: any): Promise<any> {
    // Implement based on analytics schema
    return { id: 1, ...analyticsData };
  }

  // Creator methods
  async getCreatorProfile(userId: number): Promise<any> {
    const result = await db.select().from(creatorProfiles).where(eq(creatorProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async getCreatorProfileById(id: number): Promise<any> {
    const result = await db.select().from(creatorProfiles).where(eq(creatorProfiles.id, id)).limit(1);
    return result[0];
  }

  async getCreatorProfileByUserId(userId: number): Promise<any> {
    const result = await db.select().from(creatorProfiles).where(eq(creatorProfiles.userId, userId)).limit(1);
    return result[0];
  }

  async createCreatorProfile(profileData: InsertCreatorProfile): Promise<any> {
    const result = await db.insert(creatorProfiles).values(profileData).returning();
    return result[0];
  }

  async updateCreatorProfile(userId: number, profileData: any): Promise<any> {
    const result = await db.update(creatorProfiles).set(profileData).where(eq(creatorProfiles.userId, userId)).returning();
    return result[0];
  }

  async deleteCreatorProfile(id: number): Promise<boolean> {
    await db.delete(creatorProfiles).where(eq(creatorProfiles.id, id));
    return true;
  }

  async getAllCreatorProfiles(): Promise<any[]> {
    return await db.select().from(creatorProfiles);
  }

  // Creator social accounts
  async getCreatorSocialAccounts(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorSocialAccounts).where(eq(creatorSocialAccounts.creatorId, creatorId));
  }

  async createCreatorSocialAccount(accountData: InsertCreatorSocialAccount): Promise<any> {
    const result = await db.insert(creatorSocialAccounts).values(accountData).returning();
    return result[0];
  }

  async updateCreatorSocialAccount(id: number, accountData: any): Promise<any> {
    const result = await db.update(creatorSocialAccounts).set(accountData).where(eq(creatorSocialAccounts.id, id)).returning();
    return result[0];
  }

  async deleteCreatorSocialAccount(id: number): Promise<boolean> {
    await db.delete(creatorSocialAccounts).where(eq(creatorSocialAccounts.id, id));
    return true;
  }

  // Creator content packages
  async getCreatorContentPackages(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorContentPackages).where(eq(creatorContentPackages.creatorId, creatorId));
  }

  async createCreatorContentPackage(packageData: InsertCreatorContentPackage): Promise<any> {
    const result = await db.insert(creatorContentPackages).values(packageData).returning();
    return result[0];
  }

  async updateCreatorContentPackage(id: number, packageData: any): Promise<any> {
    const result = await db.update(creatorContentPackages).set(packageData).where(eq(creatorContentPackages.id, id)).returning();
    return result[0];
  }

  async deleteCreatorContentPackage(id: number): Promise<boolean> {
    await db.delete(creatorContentPackages).where(eq(creatorContentPackages.id, id));
    return true;
  }

  async getPublicCreatorPackages(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorContentPackages).where(eq(creatorContentPackages.creatorId, creatorId));
  }

  // Creator portfolio items
  async getCreatorPortfolioItems(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorPortfolioItems).where(eq(creatorPortfolioItems.creatorId, creatorId));
  }

  async createCreatorPortfolioItem(itemData: InsertCreatorPortfolioItem): Promise<any> {
    const result = await db.insert(creatorPortfolioItems).values(itemData).returning();
    return result[0];
  }

  async updateCreatorPortfolioItem(id: number, itemData: any): Promise<any> {
    const result = await db.update(creatorPortfolioItems).set(itemData).where(eq(creatorPortfolioItems.id, id)).returning();
    return result[0];
  }

  async deleteCreatorPortfolioItem(id: number): Promise<boolean> {
    await db.delete(creatorPortfolioItems).where(eq(creatorPortfolioItems.id, id));
    return true;
  }

  async getFeaturedCreatorPortfolio(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorPortfolioItems).where(eq(creatorPortfolioItems.creatorId, creatorId));
  }

  // Creator analytics
  async getCreatorAnalyticsHistory(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorAnalyticsHistory).where(eq(creatorAnalyticsHistory.creatorId, creatorId));
  }

  async getLatestCreatorAnalytics(creatorId: number): Promise<any> {
    const result = await db.select().from(creatorAnalyticsHistory)
      .where(eq(creatorAnalyticsHistory.creatorId, creatorId))
      .orderBy(desc(creatorAnalyticsHistory.recordDate))
      .limit(1);
    return result[0];
  }

  // Creator project matching
  async createCreatorProjectMatch(matchData: InsertCreatorProjectMatch): Promise<any> {
    const result = await db.insert(creatorProjectMatches).values(matchData).returning();
    return result[0];
  }

  async getCreatorProjectMatches(projectId: number): Promise<any[]> {
    return await db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.projectId, projectId));
  }

  async getCreatorMatches(creatorId: number): Promise<any[]> {
    return await db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.creatorId, creatorId));
  }

  async updateCreatorProjectMatchStatus(matchId: number, status: string, statusData: any): Promise<any> {
    const result = await db.update(creatorProjectMatches).set({ matchStatus: status, ...statusData }).where(eq(creatorProjectMatches.id, matchId)).returning();
    return result[0];
  }

  async getCreatorProjectMatchAnalytics(projectId: number): Promise<any> {
    return {};
  }

  async getCreatorMatchById(matchId: number): Promise<any> {
    const result = await db.select().from(creatorProjectMatches).where(eq(creatorProjectMatches.id, matchId)).limit(1);
    return result[0];
  }

  // Photographer methods
  async getPhotographerById(id: number): Promise<any> {
    // Implement based on photographer schema
    return null;
  }

  async updatePhotographerById(id: number, profileData: any): Promise<any> {
    // Implement based on photographer schema
    return { id, ...profileData };
  }

  // Editor methods
  async getEditorById(id: number): Promise<any> {
    // Implement based on editor schema
    return null;
  }

  async updateEditorById(id: number, profileData: any): Promise<any> {
    // Implement based on editor schema
    return { id, ...profileData };
  }

  // System settings
  async getSystemSettings(key: string): Promise<any> {
    const result = await db.select().from(systemSettings).where(eq(systemSettings.key, key)).limit(1);
    return result[0]?.value;
  }

  // Add all remaining missing methods from IStorage interface
  async getDirectors(options: any): Promise<any> {
    return { directors: [], totalPages: 0 };
  }

  async getDirectorTags(directorId: number): Promise<Tag[]> {
    return await db.select().from(tags).innerJoin(directorTags, eq(tags.id, directorTags.tagId)).where(eq(directorTags.directorId, directorId));
  }

  async addDirectorTag(directorId: number, tagId: number): Promise<any> {
    const result = await db.insert(directorTags).values({ directorId, tagId }).returning();
    return result[0];
  }

  async removeDirectorTag(directorId: number, tagId: number): Promise<void> {
    await db.delete(directorTags).where(and(eq(directorTags.directorId, directorId), eq(directorTags.tagId, tagId)));
  }

  async getPhotographerTags(photographerId: number): Promise<Tag[]> {
    return [];
  }

  async addPhotographerTag(photographerId: number, tagId: number): Promise<any> {
    return { id: 1, photographerId, tagId };
  }

  async removePhotographerTag(photographerId: number, tagId: number): Promise<void> {
    // Implementation needed
  }

  async getEditorTags(editorId: number): Promise<Tag[]> {
    return [];
  }

  async addEditorTag(editorId: number, tagId: number): Promise<any> {
    return { id: 1, editorId, tagId };
  }

  async removeEditorTag(editorId: number, tagId: number): Promise<void> {
    // Implementation needed
  }

  async getDirectorQuestionnaire(directorId: number): Promise<any> {
    return null;
  }

  async getDirectorCreativeStyle(directorId: number): Promise<any> {
    return null;
  }

  async getDirectorProjectPreference(directorId: number): Promise<any> {
    return null;
  }

  async getDirectorWorkingStyle(directorId: number): Promise<any> {
    return null;
  }

  async getDirectorCareerFocus(directorId: number): Promise<any> {
    return null;
  }

  async getDirectorOpenEndedResponses(directorId: number): Promise<any> {
    return null;
  }

  async createDirectorCreativeStyle(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async createDirectorProjectPreference(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async createDirectorWorkingStyle(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async createDirectorCareerFocus(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async createDirectorOpenEndedResponses(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async createDirectorQuestionnaire(data: any): Promise<any> {
    return { id: 1, ...data };
  }

  async updateDirectorCreativeStyle(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async updateDirectorProjectPreference(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async updateDirectorWorkingStyle(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async updateDirectorCareerFocus(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async updateDirectorOpenEndedResponses(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async updateDirectorQuestionnaire(id: number, data: any): Promise<any> {
    return { id, ...data };
  }

  async getCompleteQuestionnaireData(directorId: number): Promise<any> {
    return {
      questionnaire: null,
      creativeStyle: null,
      projectPreference: null,
      workingStyle: null,
      careerFocus: null,
      openEndedResponses: null
    };
  }

  async getDirectorPortfolio(directorId: number): Promise<any[]> {
    return [];
  }

  async addDirectorPortfolioItem(directorId: number, item: any): Promise<any> {
    return { id: 1, directorId, ...item };
  }

  async removeDirectorPortfolioItem(itemId: number): Promise<void> {
    // Implementation needed
  }

  async getPortfolioItem(itemId: number): Promise<any> {
    return null;
  }

  async getPhotographerProfile(id: number): Promise<any> {
    return null;
  }

  async getPhotographerProfileByUserId(userId: number): Promise<any> {
    return null;
  }

  async getAllPhotographerProfiles(): Promise<any[]> {
    return [];
  }

  async getPhotographersForMatching(filters?: any): Promise<any[]> {
    return [];
  }

  async getEditorProfile(id: number): Promise<any> {
    return null;
  }

  async getEditorProfileByUserId(userId: number): Promise<any> {
    return null;
  }

  async getAllEditorProfiles(): Promise<any[]> {
    return [];
  }

  async getEditorsForMatching(filters?: any): Promise<any[]> {
    return [];
  }

  async getDirectorsForMatching(filters?: any): Promise<any[]> {
    return [];
  }

  // Company methods
  async createCompany(companyData: any): Promise<any> {
    return { id: 1, ...companyData };
  }

  async getCompanyById(id: number): Promise<any> {
    return null;
  }

  async updateCompany(id: number, updates: any): Promise<any> {
    return { id, ...updates };
  }

  async getCompanyMembers(companyId: number): Promise<any[]> {
    return [];
  }

  async getUserCompanies(userId: number): Promise<any[]> {
    return [];
  }

  async addCompanyMember(memberData: any): Promise<any> {
    return { id: 1, ...memberData };
  }

  async updateCompanyMember(id: number, updates: any): Promise<any> {
    return { id, ...updates };
  }

  async removeCompanyMember(id: number): Promise<void> {
    // Implementation needed
  }

  // Additional system settings methods
  async getSystemSetting(key: string): Promise<any> {
    return await this.getSystemSettings(key);
  }

  async updateSystemSetting(key: string, value: any): Promise<any> {
    return { key, value };
  }

  async setSystemSetting(key: string, value: any): Promise<any> {
    return { key, value };
  }

  // Tag methods
  async getTags(): Promise<Tag[]> {
    return await db.select().from(tags);
  }

  async createTag(tagData: any): Promise<Tag> {
    const result = await db.insert(tags).values(tagData).returning();
    return result[0];
  }

  // Document methods
  async createProjectDocument(documentData: any): Promise<any> {
    return { id: 1, ...documentData };
  }

  async getProjectDocuments(projectId: number): Promise<any[]> {
    return [];
  }

  // Message methods
  async createMessage(messageData: any): Promise<any> {
    return { id: 1, ...messageData };
  }

  async getMessages(projectId?: number, userId?: number): Promise<any[]> {
    return [];
  }

  // Metrics methods
  async createProjectMetrics(metricsData: any): Promise<any> {
    return { id: 1, ...metricsData };
  }

  // Treatment methods
  async getTreatmentsByShortlistId(shortlistId: number): Promise<any[]> {
    return [];
  }

  async createTreatment(treatmentData: any): Promise<any> {
    return { id: 1, ...treatmentData };
  }

  async updateTreatment(id: number, updates: any): Promise<any> {
    return { id, ...updates };
  }

  // Director availability methods
  async createDirectorAvailability(availabilityData: any): Promise<any> {
    return { id: 1, ...availabilityData };
  }

  async getDirectorProjectInterest(directorId: number, projectId: number): Promise<any> {
    return null;
  }

  async getDirectorProjects(directorId: number): Promise<any[]> {
    return [];
  }

  // Creator project match history method
  async getCreatorProjectMatchHistory(creatorId: number): Promise<any[]> {
    return await this.getCreatorMatches(creatorId);
  }

  // Spotify methods
  async updateSpotifyTokens(userId: number, accessToken: string, refreshToken: string, expiresAt: Date): Promise<boolean> {
    return true;
  }

  async getSpotifyTokens(userId: number): Promise<any> {
    return null;
  }

  async setSpotifyConnected(userId: number, connected: boolean): Promise<boolean> {
    return true;
  }

  async getSpotifyProfile(userId: number): Promise<any> {
    return null;
  }

  async updateSpotifyProfile(userId: number, profile: any): Promise<boolean> {
    return true;
  }

  async removeSpotifyConnection(userId: number): Promise<boolean> {
    return true;
  }

  async linkProviderToUser(userId: number, provider: string, providerId: string): Promise<boolean> {
    return true;
  }


  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserById(id: number, includeArchived: boolean = false): Promise<User | undefined> {
    let query;

    // Only include non-archived users by default
    if (!includeArchived) {
      query = db.select().from(users).where(and(eq(users.id, id), sql`${users.status} != 'archived'`));
    } else {
      query = db.select().from(users).where(eq(users.id, id));
    }

    const result = await query;
    return result[0];
  }

  // Treatment methods


  // Method to get all projects where a director is shortlisted
  async getDirectorShortlistProjects(directorProfileId: number): Promise<{
    project: Project;
    shortlist: ShortlistItem;
    client: {
      id: number;
      name: string;
      companyName: string;
      profileImageUrl: string | null;
    };
    treatments: Treatment[];
  }[]> {
    // Get all shortlists for this director
    const shortlistResults = await db.select()
      .from(shortlists)
      .where(eq(shortlists.directorId, directorProfileId));

    // Get all corresponding projects, client info, and treatments
    const result = await Promise.all(
      shortlistResults.map(async (shortlist) => {
        // Get project details
        const projectResult = await db.select()
          .from(projects)
          .where(eq(projects.id, shortlist.projectId));

        const project = projectResult[0];
        if (!project) {
          throw new Error(`Project with id ${shortlist.projectId} not found`);
        }

        // Get client profile
        const clientProfileResult = await db.select()
          .from(clientProfiles)
          .where(eq(clientProfiles.id, project.clientId));

        const clientProfile = clientProfileResult[0];
        if (!clientProfile) {
          throw new Error(`Client profile with id ${project.clientId} not found`);
        }

        // Get client user details
        const userResult = await db.select()
          .from(users)
          .where(eq(users.id, clientProfile.userId));

        const user = userResult[0];
        if (!user) {
          throw new Error(`User with id ${clientProfile.userId} not found`);
        }

        // Get treatments for this shortlist
        const treatmentsResult = await this.getTreatmentsByShortlistId(shortlist.id);

        return {
          project,
          shortlist,
          client: {
            id: clientProfile.id,
            name: user.name,
            companyName: clientProfile.companyName,
            profileImageUrl: user.profileImageUrl,
          },
          treatments: treatmentsResult || [],
        };
      })
    );

    return result;
  }

  async getUserByEmail(email: string, includeArchived: boolean = false): Promise<User | undefined> {
    let whereCondition;

    // Only include non-archived users by default
    if (!includeArchived) {
      whereCondition = and(eq(users.email, email), sql`${users.status} != 'archived'`);
    } else {
      whereCondition = eq(users.email, email);
    }

    const result = await db.select().from(users).where(whereCondition);
    return result[0];
  }

  async createUser(userData: InsertUser): Promise<User> {
    const result = await db.insert(users).values(userData).returning();
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async countUsers(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(users);
    return result[0]?.count || 0;
  }

  async countDirectors(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'director'));
    return result[0]?.count || 0;
  }

  async countClients(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'client'));
    return result[0]?.count || 0;
  }

  async countProjects(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` }).from(projects);
    return result[0]?.count || 0;
  }

  async countActiveProjects(): Promise<number> {
    const activeStatuses = ['matching', 'shortlisting', 'selection', 'availability_check'];
    const result = await db.select({ count: sql<number>`count(*)` }).from(projects)
      .where(inArray(projects.status, activeStatuses));
    return result[0]?.count || 0;
  }

  async updateUser(id: number, userData: Partial<User>): Promise<User> {
    const result = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`User with id ${id} not found`);
    }

    return result[0];
  }

  async deleteUser(id: number): Promise<void> {
    await db
      .delete(users)
      .where(eq(users.id, id));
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

  async getAllDirectorProfiles(): Promise<DirectorProfile[]> {
    return await db.select().from(directorProfiles);
  }

  async createDirectorProfile(profile: InsertDirectorProfile): Promise<DirectorProfile> {
    const result = await db.insert(directorProfiles).values(profile).returning();
    return result[0];
  }

  async updateDirectorProfile(id: number, profileData: Partial<DirectorProfile>): Promise<DirectorProfile> {
    // Make a copy of profileData to avoid modifying the original
    const processedData = { ...profileData };

    // Handle date fields specially - convert to proper format for database
    const dateFields = ['agreementAcceptedDate', 'lastAgreementReminderSent'];

    for (const field of dateFields) {
      if (field in processedData) {
        const value = processedData[field];

        if (!value) {
          // Explicit null for empty values
          processedData[field] = null;
          continue;
        }

        try {
          // If it's already a Date object, use it
          if (value instanceof Date) {
            // No change needed, Drizzle handles Date objects correctly
            continue;
          }

          // If it's a string, try to parse it as a Date
          if (typeof value === 'string') {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
              processedData[field] = date;
              continue;
            }
          }

          // If we can't process it, set to null
          console.log(`Invalid date format for ${field}:`, value);
          processedData[field] = null;
        } catch (err) {
          console.error(`Error processing date field ${field}:`, err);
          processedData[field] = null;
        }
      }
    }

    const result = await db
      .update(directorProfiles)
      .set(processedData)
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

  // Photographer tag methods
  async getPhotographerTags(photographerId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        category: tags.category,
        type: tags.type,
      })
      .from(tags)
      .innerJoin(photographerTags, eq(tags.id, photographerTags.tagId))
      .where(eq(photographerTags.photographerId, photographerId));

    return result;
  }

  async addPhotographerTag(photographerId: number, tagId: number): Promise<PhotographerTag> {
    const result = await db
      .insert(photographerTags)
      .values({
        photographerId,
        tagId,
      })
      .returning();

    return result[0];
  }

  async removePhotographerTag(photographerId: number, tagId: number): Promise<void> {
    await db
      .delete(photographerTags)
      .where(
        and(
          eq(photographerTags.photographerId, photographerId),
          eq(photographerTags.tagId, tagId)
        )
      );
  }

  // Editor tag methods
  async getEditorTags(editorId: number): Promise<Tag[]> {
    const result = await db
      .select({
        id: tags.id,
        name: tags.name,
        category: tags.category,
        type: tags.type,
      })
      .from(tags)
      .innerJoin(editorTags, eq(tags.id, editorTags.tagId))
      .where(eq(editorTags.editorId, editorId));

    return result;
  }

  async addEditorTag(editorId: number, tagId: number): Promise<EditorTag> {
    const result = await db
      .insert(editorTags)
      .values({
        editorId,
        tagId,
      })
      .returning();

    return result[0];
  }

  async removeEditorTag(editorId: number, tagId: number): Promise<void> {
    await db
      .delete(editorTags)
      .where(
        and(
          eq(editorTags.editorId, editorId),
          eq(editorTags.tagId, tagId)
        )
      );
  }

  // Portfolio methods - using the database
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

  async removeDirectorPortfolioItem(itemId: number): Promise<void> {
    await db.delete(portfolioItems)
      .where(eq(portfolioItems.id, itemId));
  }

  async getPortfolioItem(itemId: number): Promise<PortfolioItem | undefined> {
    const result = await db.select()
      .from(portfolioItems)
      .where(eq(portfolioItems.id, itemId));

    return result[0];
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

  async getAllClientProfiles(): Promise<ClientProfile[]> {
    return await db.select().from(clientProfiles);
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

  async getProjectsByStatus(status: ProjectStatus): Promise<Project[]> {
    return db.select().from(projects).where(eq(projects.status, status));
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
    // Create a new sanitized object to avoid reference issues
    const sanitizedData = { ...projectData };
    console.log('Project data received in storage:', sanitizedData);

    // Process date fields with explicit Date object conversion
    if ('deadline' in sanitizedData) {
      if (sanitizedData.deadline === null || sanitizedData.deadline === undefined || sanitizedData.deadline === '') {
        // Handle null case
        console.log('Setting deadline to null');
        sanitizedData.deadline = null;
      } else if (typeof sanitizedData.deadline === 'string') {
        try {
          // Convert string to a proper JavaScript Date object
          console.log(`Converting deadline string '${sanitizedData.deadline}' to Date`);
          sanitizedData.deadline = new Date(sanitizedData.deadline);

          // Validate the Date object is valid
          if (isNaN(sanitizedData.deadline.getTime())) {
            console.error(`Invalid date format for deadline: ${projectData.deadline}`);
            delete sanitizedData.deadline;
          } else {
            console.log('Converted deadline to valid Date object:', sanitizedData.deadline);
          }
        } catch (e) {
          console.error('Error converting deadline to Date:', e);
          delete sanitizedData.deadline;
        }
      } else if (!(sanitizedData.deadline instanceof Date)) {
        // If it's neither a string nor a Date, remove it
        console.error(`Deadline is not a string or Date: ${typeof sanitizedData.deadline}`);
        delete sanitizedData.deadline;
      }
    }

    // Handle awardDate similarly with explicit Date object conversion
    if ('awardDate' in sanitizedData) {
      if (sanitizedData.typescript.awardDate === null || sanitizedData.awardDate === undefined || sanitizedData.awardDate === '') {
        // Handle null case
        console.log('Setting awardDate to null');
        sanitizedData.awardDate = null;
      } else if (typeof sanitizedData.awardDate === 'string') {
        try {
          // Convert string to Date
          console.log(`Converting awardDate string '${sanitizedData.awardDate}' to Date`);
          sanitizedData.awardDate = new Date(sanitizedData.awardDate);

          if (isNaN(sanitizedData.awardDate.getTime())) {
            console.error(`Invalid date format for awardDate: ${projectData.awardDate}`);
            delete sanitizedData.awardDate;
          } else {
            console.log('Converted awardDate to valid Date object:', sanitizedData.awardDate);
          }
        } catch (e) {
          console.error('Error converting awardDate to Date:', e);
          delete sanitizedData.awardDate;
        }
      } else if (!(sanitizedData.awardDate instanceof Date)) {
        console.error(`AwardDate is not a string or Date: ${typeof sanitizedData.awardDate}`);
        delete sanitizedData.awardDate;
      }
    }

    console.log('Sanitized project data before DB update:', 
      Object.entries(sanitizedData).map(([k, v]) => 
        `${k}: ${v instanceof Date ? v.toISOString() : v} (${typeof v}${v instanceof Date ? ' [Date]' : ''})`
      )
    );

    // For debugging, show what the SQL query would look like
    if ('deadline' in sanitizedData) {
      const formattedDeadline = sanitizedData.deadline instanceof Date
        ? sanitizedData.deadline.toISOString().replace('T', ' ').substring(0, 19)
        : (typeof sanitizedData.deadline === 'string' 
          ? sanitizedData.deadline.replace('T', ' ').substring(0, 19) 
          : null);

      console.log(`For debugging: Direct SQL would be: 
        UPDATE projects SET deadline = '${formattedDeadline}' 
        WHERE id = ${id}`);
    }

    const result = await db
      .update(projects)
      .set(sanitizedData)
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
    try {
      const result = await db
        .select()
        .from(shortlists)
        .where(eq(shortlists.projectId, projectId));

      // Get director details separately to avoid complex joins that cause errors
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
                profileImageUrl: user?.profileImageUrl || undefined,
              }
            };
          } catch (error) {
            console.error(`Error getting director ${shortlistItem.directorId} details:`, error);
            return {
              ...shortlistItem,
              director: {
                id: shortlistItem.directorId,
                name: `Director ${shortlistItem.directorId}`,
                profileImageUrl: undefined,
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

  async getShortlistItem(projectId: number, directorId: number): Promise<Shortlist | undefined> {
    const result = await db
      .select()
      .from(shortlists)
      .where(
        and(
          eq(shortlists.projectId, projectId),
          eq(shortlists.directorId, directorId)
        )
      )
      .limit(1);

    return result[0];
  }

  async addToShortlist(shortlist: InsertShortlist): Promise<Shortlist> {
    // Check if the entry already exists
    const existing = await this.getShortlistItem(shortlist.projectId, shortlist.directorId);
    
    if (existing) {
      // Update existing entry
      const result = await db
        .update(shortlists)
        .set(shortlist)
        .where(
          and(
            eq(shortlists.projectId, shortlist.projectId),
            eq(shortlists.directorId, shortlist.directorId)
          )
        )
        .returning();
      
      return result[0];
    } else {
      // Insert new entry
      const result = await db
        .insert(shortlists)
        .values(shortlist)
        .returning();

      return result[0];
    }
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

  async getProjectMetrics(projectId: number): Promise<ProjectMetrics | undefined> {
    const result = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId))
      .limit(1);
    
    return result[0];
  }

  async getProjectMetricsByProjectId(projectId: number): Promise<ProjectMetrics | undefined> {
    return this.getProjectMetrics(projectId);
  }

  async createProjectMetrics(metrics: InsertProjectMetrics): Promise<ProjectMetrics> {
    const result = await db.insert(projectMetrics).values(metrics).returning();
    return result[0];
  }

  async updateProjectMetrics(id: number, metrics: Partial<ProjectMetrics>): Promise<ProjectMetrics> {
    try {
      const result = await db.update(projectMetrics)
        .set(metrics)
        .where(eq(projectMetrics.id, id))
        .returning();
      return result[0];
    } catch (error) {
      console.error("Error updating project metrics:", error);
      throw error;
    }
  }

  // Director dashboard methods
  async getDirectorShortlistProjects(directorProfileId: number): Promise<{
    project: Project;
    shortlist: Shortlist;
    client: { id: number; name: string; companyName: string; profileImageUrl: string | null };
    treatments: Treatment[];
    interest?: DirectorProjectInterest;
  }[]> {
    // Get all shortlists for this director
    const shortlistResults = await db.select()
      .from(shortlists)
      .where(eq(shortlists.directorId, directorProfileId));

    // Get all corresponding projects, client info, and treatments
    const result = await Promise.all(
      shortlistResults.map(async (shortlist) => {
        // Get project details
        const projectResult = await db.select()
          .from(projects)
          .where(eq(projects.id, shortlist.projectId));

        const project = projectResult[0];
        if (!project) {
          throw new Error(`Project with id ${shortlist.projectId} not found`);
        }

        // Get client profile
        const clientProfileResult = await db.select()
          .from(clientProfiles)
          .where(eq(clientProfiles.id, project.clientId));

        const clientProfile = clientProfileResult[0];
        if (!clientProfile) {
          throw new Error(`Client profile with id ${project.clientId} not found`);
        }

        // Get client user details
        const userResult = await db.select()
          .from(users)
          .where(eq(users.id, clientProfile.userId));

        const user = userResult[0];
        if (!user) {
          throw new Error(`User with id ${clientProfile.userId} not found`);
        }

        // Get treatments for this shortlist
        const treatmentsResult = await this.getTreatmentsByShortlistId(shortlist.id);

        // Get director's interest/availability status for this project
        let interest;
        try {
          const interestResult = await this.getDirectorProjectInterest(project.id, directorProfileId);
          interest = interestResult;
        } catch (error) {
          console.log("Could not get director interest (may not exist yet):", error);
          // No interest record exists yet, which is fine
        }

        return {
          project,
          shortlist,
          client: {
            id: clientProfile.id,
            name: user.name,
            companyName: clientProfile.companyName,
            profileImageUrl: user.profileImageUrl,
          },
          treatments: treatmentsResult,
          interest,
        };
      })
    );

    return result;
  }

  // Director questionnaire methods
  async getDirectorQuestionnaire(directorId: number): Promise<DirectorQuestionnaire | undefined> {
    const result = await db.select().from(directorQuestionnaires).where(eq(directorQuestionnaires.directorId, directorId));
    return result[0];
  }

  async getDirectorCreativeStyle(directorId: number): Promise<DirectorCreativeStyle | undefined> {
    const result = await db.select().from(directorCreativeStyles).where(eq(directorCreativeStyles.directorId, directorId));
    return result[0];
  }

  async getDirectorProjectPreference(directorId: number): Promise<DirectorProjectPreference | undefined> {
    const result = await db.select().from(directorProjectPreferences).where(eq(directorProjectPreferences.directorId, directorId));
    return result[0];
  }

  async getDirectorWorkingStyle(directorId: number): Promise<DirectorWorkingStyle | undefined> {
    const result = await db.select().from(directorWorkingStyles).where(eq(directorWorkingStyles.directorId, directorId));
    return result[0];
  }

  async getDirectorCareerFocus(directorId: number): Promise<DirectorCareerFocus | undefined> {
    const result = await db.select().from(directorCareerFocus).where(eq(directorCareerFocus.directorId, directorId));
    return result[0];
  }

  async getDirectorOpenEndedResponses(directorId: number): Promise<DirectorOpenEndedResponse | undefined> {
    const result = await db.select().from(directorOpenEndedResponses).where(eq(directorOpenEndedResponses.directorId, directorId));
    return result[0];
  }

  // Create methods
  async createDirectorCreativeStyle(data: InsertDirectorCreativeStyle): Promise<DirectorCreativeStyle> {
    const result = await db.insert(directorCreativeStyles).values(data).returning();
    return result[0];
  }

  async createDirectorProjectPreference(data: InsertDirectorProjectPreference): Promise<DirectorProjectPreference> {
    const result = await db.insert(directorProjectPreferences).values(data).returning();
    return result[0];
  }

  async createDirectorWorkingStyle(data: InsertDirectorWorkingStyle): Promise<DirectorWorkingStyle> {
    const result = await db.insert(directorWorkingStyles).values(data).returning();
    return result[0];
  }

  async createDirectorCareerFocus(data: InsertDirectorCareerFocus): Promise<DirectorCareerFocus> {
    const result = await db.insert(directorCareerFocus).values(data).returning();
    return result[0];
  }

  async createDirectorOpenEndedResponses(data: InsertDirectorOpenEndedResponse): Promise<DirectorOpenEndedResponse> {
    const result = await db.insert(directorOpenEndedResponses).values(data).returning();
    return result[0];
  }

  async createDirectorQuestionnaire(data: InsertDirectorQuestionnaire): Promise<DirectorQuestionnaire> {
    const result = await db.insert(directorQuestionnaires).values(data).returning();
    return result[0];
  }

  // Update methods
  async updateDirectorCreativeStyle(id: number, data: Partial<DirectorCreativeStyle>): Promise<DirectorCreativeStyle> {
    const result = await db
      .update(directorCreativeStyles)
      .set(data)
      .where(eq(directorCreativeStyles.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorCreativeStyle with id ${id} not found`);
    }

    return result[0];
  }

  async updateDirectorProjectPreference(id: number, data: Partial<DirectorProjectPreference>): Promise<DirectorProjectPreference> {
    const result = await db
      .update(directorProjectPreferences)
      .set(data)
      .where(eq(directorProjectPreferences.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorProjectPreference with id ${id} not found`);
    }

    return result[0];
  }

  async updateDirectorWorkingStyle(id: number, data: Partial<DirectorWorkingStyle>): Promise<DirectorWorkingStyle> {
    const result = await db
      .update(directorWorkingStyles)
      .set(data)
      .where(eq(directorWorkingStyles.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorWorkingStyle with id ${id} not found`);
    }

    return result[0];
  }

  async updateDirectorCareerFocus(id: number, data: Partial<DirectorCareerFocus>): Promise<DirectorCareerFocus> {
    const result = await db
      .update(directorCareerFocus)
      .set(data)
      .where(eq(directorCareerFocus.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorCareerFocus with id ${id} not found`);
    }

    return result[0];
  }

  async updateDirectorOpenEndedResponses(id: number, data: Partial<DirectorOpenEndedResponse>): Promise<DirectorOpenEndedResponse> {
    const result = await db
      .update(directorOpenEndedResponses)
      .set(data)
      .where(eq(directorOpenEndedResponses.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorOpenEndedResponse with id ${id} not found`);
    }

    return result[0];
  }

  async updateDirectorQuestionnaire(id: number, data: Partial<DirectorQuestionnaire>): Promise<DirectorQuestionnaire> {
    const result = await db
      .update(directorQuestionnaires)
      .set(data)
      .where(eq(directorQuestionnaires.id, id))
      .returning();

    if (!result[0]) {
      throw new Error(`DirectorQuestionnaire with id ${id} not found`);
    }

    return result[0];
  }

  // Method to get all questionnaire data for a director in one call
  async getCompleteQuestionnaireData(directorId: number): Promise<{
    questionnaire: DirectorQuestionnaire | null;
    creativeStyle: DirectorCreativeStyle | null;
    projectPreference: DirectorProjectPreference | null;
    workingStyle: DirectorWorkingStyle | null;
    careerFocus: DirectorCareerFocus | null;
    openEndedResponses: DirectorOpenEndedResponse | null;
  }> {
    const [
      questionnaire,
      creativeStyle,
      projectPreference,
      workingStyle,
      careerFocus,
      openEndedResponses
    ] = await Promise.all([
      this.getDirectorQuestionnaire(directorId).then(result => result || null),
      this.getDirectorCreativeStyle(directorId).then(result => result || null),
      this.getDirectorProjectPreference(directorId).then(result => result || null),
      this.getDirectorWorkingStyle(directorId).then(result => result || null),
      this.getDirectorCareerFocus(directorId).then(result => result || null),
      this.getDirectorOpenEndedResponses(directorId).then(result => result || null)
    ]);

    return {
      questionnaire,
      creativeStyle,
      projectPreference,
      workingStyle,
      careerFocus,
      openEndedResponses
    };
  }

  // Project Document methods
  async getProjectDocuments(projectId: number): Promise<ProjectDocument[]> {
    const documents = await db
      .select()
      .from(projectDocuments)
      .where(eq(projectDocuments.projectId, projectId));

    return documents;
  }

  async getProjectDocument(id: number): Promise<ProjectDocument | undefined> {
    const [document] = await db
      .select()
      .from(projectDocuments)
      .where(eq(projectDocuments.id, id));

    return document;
  }

  async createProjectDocument(document: InsertProjectDocument): Promise<ProjectDocument> {
    const [createdDocument] = await db
      .insert(projectDocuments)
      .values(document)
      .returning();

    return createdDocument;
  }

  async updateProjectDocument(id: number, document: Partial<ProjectDocument>): Promise<ProjectDocument> {
    const [updatedDocument] = await db
      .update(projectDocuments)
      .set(document)
      .where(eq(projectDocuments.id, id))
      .returning();

    if (!updatedDocument) {
      throw new Error(`Document with id ${id} not found`);
    }

    return updatedDocument;
  }

  async deleteProjectDocument(id: number): Promise<void> {
    await db
      .delete(projectDocuments)
      .where(eq(projectDocuments.id, id));
  }

  // Admin user method
  async getAdminUser(): Promise<User | undefined> {
    try {
      const [adminUser] = await db
        .select()
        .from(users)
        .where(eq(users.role, "admin"))
        .limit(1);

      return adminUser;
    } catch (error) {
      console.error("Error getting admin user:", error);
      return undefined;
    }
  }

  // System settings methods
  async getSystemSettings(): Promise<SystemSettingsData | undefined> {
    try {
      const allSettings = await db.select().from(systemSettings);

      // Convert array of key-value pairs to a single object
      const settingsObject = allSettings.reduce((acc, setting) => {
        try {
          // Handle nested JSON in value field
          if (typeof setting.value === 'string' && (setting.value.startsWith('{') || setting.value.startsWith('['))) {
            acc[setting.key] = JSON.parse(setting.value);
          } else {
            acc[setting.key] = setting.value;
          }
        } catch (e) {
          // If parsing fails, use the raw value
          acc[setting.key] = setting.value;
        }
        return acc;
      }, {} as SystemSettingsData);

      return settingsObject;
    } catch (error) {
      console.error("Error getting system settings:", error);
      return undefined;
    }
  }

  async getSystemSettingByKey(key: string): Promise<any> {
    try {
      const [setting] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));

      if (!setting) {
        return null;
      }

      // Try to parse JSON if the value appears to be JSON
      if (typeof setting.value === 'string' && (setting.value.startsWith('{') || setting.value.startsWith('['))) {
        try {
          return JSON.parse(setting.value);
        } catch {
          // If parsing fails, return the raw value
          return setting.value;
        }
      }

      return setting.value;
    } catch (error) {
      console.error(`Error getting system setting for key ${key}:`, error);
      return null;
    }
  }

  async updateSystemSettings(settings: Partial<SystemSettingsData>): Promise<SystemSettingsData> {
    try {
      const entries = Object.entries(settings);

      // Process each key-value pair
      for (const [key, value] of entries) {
        // Prepare the value for storage
        let storableValue = value;

        // Convert objects and arrays to JSON strings
        if (typeof value === 'object' && value !== null) {
          storableValue = JSON.stringify(value);
        }

        // Check if setting exists
        const [existingSetting] = await db
          .select()
          .from(systemSettings)
          .where(eq(systemSettings.key, key));

        if (existingSetting) {
          // Update existing setting
          await db
            .update(systemSettings)
            .set({ 
              value: storableValue, 
              updatedAt: new Date() 
            })
            .where(eq(systemSettings.key, key));
        } else {
          // Insert new setting
          await db
            .insert(systemSettings)
            .values({
              key,
              value: storableValue,
              createdAt: new Date(),
              updatedAt: new Date()
            });
        }
      }

      // Return updated settings
      return await this.getSystemSettings() as SystemSettingsData;
    } catch (error) {
      console.error("Error updating system settings:", error);
      throw error;
    }
  }

  async setSystemSetting(key: string, value: any): Promise<void> {
    try {
      // Prepare the value for storage
      let storableValue = value;

      // Convert objects and arrays to JSON strings
      if (typeof value === 'object' && value !== null) {
        storableValue = JSON.stringify(value);
      }

      // Check if setting exists
      const [existingSetting] = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, key));

      if (existingSetting) {
        // Update existing setting
        await db
          .update(systemSettings)
          .set({ 
            value: storableValue, 
            updatedAt: new Date() 
          })
          .where(eq(systemSettings.key, key));
      } else {
        // Insert new setting
        await db
          .insert(systemSettings)
          .values({
            key,
            value: storableValue,
            createdAt: new Date(),
            updatedAt: new Date()
          });
      }
    } catch (error) {
      console.error(`Error setting system setting for key ${key}:`, error);
      throw error;
    }
  }

  // Director Availability methods
  async createDirectorAvailability(data: InsertDirectorAvailability): Promise<DirectorAvailability> {
    try {
      const [availability] = await db
        .insert(directorAvailability)
        .values(data)
        .returning();

      return availability;
    } catch (error) {
      console.error("Error creating director availability:", error);
      throw error;
    }
  }

  async getDirectorAvailability(projectId: number, directorId: number): Promise<DirectorAvailability | undefined> {
    try {
      const [availability] = await db
        .select()
        .from(directorAvailability)
        .where(
          and(
            eq(directorAvailability.projectId, projectId),
            eq(directorAvailability.directorId, directorId)
          )
        );

      return availability;
    } catch (error) {
      console.error("Error getting director availability:", error);
      return undefined;
    }
  }

  async updateDirectorAvailability(id: number, data: Partial<DirectorAvailability>): Promise<DirectorAvailability> {
    try {
      const [updatedAvailability] = await db
        .update(directorAvailability)
        .set(data)
        .where(eq(directorAvailability.id, id))
        .returning();

      if (!updatedAvailability) {
        throw new Error(`Director availability with id ${id} not found`);
      }

      return updatedAvailability;
    } catch (error) {
      console.error("Error updating director availability:", error);
      throw error;
    }
  }

  async getProjectAvailabilities(projectId: number): Promise<DirectorAvailability[]> {
    try {
      const availabilities = await db
        .select()
        .from(directorAvailability)
        .where(eq(directorAvailability.projectId, projectId));

      return availabilities;
    } catch (error) {
      console.error("Error getting project availabilities:", error);
      return [];
    }
  }

  // Company methods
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

  async getAllCompanies(): Promise<Company[]> {
    try {
      return db.select().from(companies);
    } catch (error) {
      console.error("Error getting all companies:", error);
      return [];
    }
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    try {
      const [createdCompany] = await db.insert(companies)
        .values(company)
        .returning();

      return createdCompany;
    } catch (error) {
      console.error("Error creating company:", error);
      throw error;
    }
  }

  async updateCompany(id: number, companyData: Partial<Company>): Promise<Company> {
    try {
      const [updatedCompany] = await db.update(companies)
        .set(companyData)
        .where(eq(companies.id, id))
        .returning();

      if (!updatedCompany) {
        throw new Error(`Company with id ${id} not found`);
      }

      return updatedCompany;
    } catch (error) {
      console.error("Error updating company:", error);
      throw error;
    }
  }

  // Replit User methods


  // Company Member methods
  async getCompanyMembers(companyId: number): Promise<(CompanyMember & { user: { id: number, name: string, email: string, profileImageUrl: string | null } })[]> {
    try {
      return db.select({
        ...companyMembers,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          profileImageUrl: users.profileImageUrl
        }
      })
      .from(companyMembers)
      .innerJoin(users, eq(users.id, companyMembers.userId))
      .where(eq(companyMembers.companyId, companyId));
    } catch (error) {
      console.error("Error getting company members:", error);
      return [];
    }
  }

  async getCompanyMember(id: number): Promise<CompanyMember | undefined> {
    try {
      const [member] = await db.select()
        .from(companyMembers)
        .where(eq(companyMembers.id, id));

      return member;
    } catch (error) {
      console.error("Error getting company member:", error);
      return undefined;
    }
  }

  async getUserCompanyMemberships(userId: number): Promise<(CompanyMember & { company: Company })[]> {
    try {
      return db.select({
        ...companyMembers,
        company: companies
      })
      .from(companyMembers)
      .innerJoin(companies, eq(companies.id, companyMembers.companyId))
      .where(eq(companyMembers.userId, userId));
    } catch (error) {
      console.error("Error getting user company memberships:", error);
      return [];
    }
  }

  async createCompanyMember(member: InsertCompanyMember): Promise<CompanyMember> {
    try {
      const [createdMember] = await db.insert(companyMembers)
        .values(member)
        .returning();

      return createdMember;
    } catch (error) {
      console.error("Error creating company member:", error);
      throw error;
    }
  }

  async updateCompanyMember(id: number, memberData: Partial<CompanyMember>): Promise<CompanyMember> {
    try {
      const [updatedMember] = await db.update(companyMembers)
        .set(memberData)
        .where(eq(companyMembers.id, id))
        .returning();

      if (!updatedMember) {
        throw new Error(`Company member with id ${id} not found`);
      }

      return updatedMember;
    } catch (error) {
      console.error("Error updating company member:", error);
      throw error;
    }
  }

  async removeCompanyMember(id: number): Promise<void> {
    try {
      await db.delete(companyMembers)
        .where(eq(companyMembers.id, id));
    } catch (error) {
      console.error("Error removing company member:", error);
      throw error;
    }
  }

  // AI Extraction Analytics methods
  async createAiExtractionAnalytics(analytics: any): Promise<any> {
    try {
      const { aiExtractionAnalytics } = await import('@shared/schema');
      const [created] = await db.insert(aiExtractionAnalytics)
        .values(analytics)
        .returning();

      return created;
    } catch (error) {
      console.error("Error creating AI extraction analytics:", error);
      throw error;
    }
  }

  async getAiExtractionAnalytics(projectId: number): Promise<any[]> {
    try {
      const { aiExtractionAnalytics } = await import('@shared/schema');
      return db.select()
        .from(aiExtractionAnalytics)
        .where(eq(aiExtractionAnalytics.projectId, projectId));
    } catch (error) {
      console.error("Error getting AI extraction analytics:", error);
      return [];
    }
  }

  async updateUserPassword(userId: number, hashedPassword: string): Promise<User> {
    const result = await db
      .update(users)
      .set({ password: hashedPassword })
      .where(eq(users.id, userId))
      .returning();

    return result[0];
  }

  // Availability check methods
  async createAvailabilityCheck(check: { projectId: number; directorId: number; status: string; sentAt: Date }): Promise<any> {
    const result = await db.insert(availabilityChecks).values({
      projectId: check.projectId,
      directorId: check.directorId,
      status: check.status as any,
      sentAt: check.sentAt,
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();

    return result[0];
  }

  async getAvailabilityChecks(projectId: number): Promise<any[]> {
    return await db.select().from(availabilityChecks).where(eq(availabilityChecks.projectId, projectId));
  }

  async getAllAvailabilityResponses(): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: availabilityChecks.id,
          projectId: availabilityChecks.projectId,
          directorId: availabilityChecks.directorId,
          status: availabilityChecks.status,
          responseReceivedAt: availabilityChecks.responseReceivedAt,
          requestSentAt: availabilityChecks.requestSentAt,
          directorName: directorProfiles.name
        })
        .from(availabilityChecks)
        .leftJoin(directorProfiles, eq(availabilityChecks.directorId, directorProfiles.id));

      return result.map(row => ({
        ...row,
        director: {
          id: row.directorId,
          name: row.directorName || 'Unknown Director'
        }
      }));
    } catch (error) {
      console.error("Error in getAllAvailabilityResponses:", error);
      return [];
    }
  }

  async updateAvailabilityCheck(id: number, updates: any): Promise<any> {
    const result = await db.update(availabilityChecks)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(availabilityChecks.id, id))
      .returning();

    return result[0];
  }

  // Photographer profile methods
  async getPhotographerProfile(id: number): Promise<any> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(photographerProfiles).where(eq(photographerProfiles.id, id));
      return profile;
    } catch (error) {
      console.error("Error getting photographer profile:", error);
      return undefined;
    }
  }

  async getPhotographerProfileByUserId(userId: number): Promise<any> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(photographerProfiles).where(eq(photographerProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error("Error getting photographer profile by user ID:", error);
      return undefined;
    }
  }

  async getAllPhotographerProfiles(): Promise<any[]> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      return await db.select().from(photographerProfiles);
    } catch (error) {
      console.error("Error getting all photographer profiles:", error);
      return [];
    }
  }

  async getPhotographersForMatching(filters?: any): Promise<any[]> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      let query = db.select().from(photographerProfiles).where(eq(photographerProfiles.availableForWork, true));
      
      if (filters?.location) {
        query = query.where(like(photographerProfiles.location, `%${filters.location}%`));
      }
      
      if (filters?.specialty) {
        query = query.where(eq(photographerProfiles.specialty, filters.specialty));
      }
      
      return await query.limit(20);
    } catch (error) {
      console.error("Error getting photographers for matching:", error);
      return [];
    }
  }

  // Editor profile methods
  async getEditorProfile(id: number): Promise<any> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(editorProfiles).where(eq(editorProfiles.id, id));
      return profile;
    } catch (error) {
      console.error("Error getting editor profile:", error);
      return undefined;
    }
  }

  async getEditorProfileByUserId(userId: number): Promise<any> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(editorProfiles).where(eq(editorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error("Error getting editor profile by user ID:", error);
      return undefined;
    }
  }

  async getAllEditorProfiles(): Promise<any[]> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      return await db.select().from(editorProfiles);
    } catch (error) {
      console.error("Error getting all editor profiles:", error);
      return [];
    }
  }

  async getEditorsForMatching(filters?: any): Promise<any[]> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      let query = db.select().from(editorProfiles).where(eq(editorProfiles.availableForWork, true));
      
      if (filters?.location) {
        query = query.where(like(editorProfiles.location, `%${filters.location}%`));
      }
      
      if (filters?.remoteCapable !== undefined) {
        query = query.where(eq(editorProfiles.remoteCapable, filters.remoteCapable));
      }
      
      return await query.limit(20);
    } catch (error) {
      console.error("Error getting editors for matching:", error);
      return [];
    }
  }

  // Creator-Project Matching methods (Phase 3)
  async createCreatorProjectMatch(match: InsertCreatorProjectMatch): Promise<CreatorProjectMatch> {
    try {
      const [createdMatch] = await db
        .insert(creatorProjectMatches)
        .values(match)
        .returning();
      return createdMatch;
    } catch (error) {
      console.error("Error creating creator project match:", error);
      throw error;
    }
  }

  async getCreatorProjectMatches(projectId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, projectId))
        .orderBy(desc(creatorProjectMatches.matchScore));
    } catch (error) {
      console.error("Error getting creator project matches:", error);
      return [];
    }
  }

  async getCreatorProjectMatchById(matchId: number): Promise<CreatorProjectMatch | undefined> {
    try {
      const [match] = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.id, matchId));
      return match;
    } catch (error) {
      console.error("Error getting creator project match by ID:", error);
      return undefined;
    }
  }

  async updateCreatorProjectMatchStatus(matchId: number, status: string, notes?: string): Promise<CreatorProjectMatch | undefined> {
    try {
      const [updatedMatch] = await db
        .update(creatorProjectMatches)
        .set({ 
          status,
          notes,
          updatedAt: new Date()
        })
        .where(eq(creatorProjectMatches.id, matchId))
        .returning();
      return updatedMatch;
    } catch (error) {
      console.error("Error updating creator project match status:", error);
      return undefined;
    }
  }

  async getCreatorMatches(creatorId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db
        .select({
          ...creatorProjectMatches,
          project: {
            id: projects.id,
            title: projects.title,
            description: projects.description,
            budget: projects.budget,
            timeline: projects.timeline,
            status: projects.status
          }
        })
        .from(creatorProjectMatches)
        .innerJoin(projects, eq(projects.id, creatorProjectMatches.projectId))
        .where(eq(creatorProjectMatches.creatorId, creatorId))
        .orderBy(desc(creatorProjectMatches.createdAt));
    } catch (error) {
      console.error("Error getting creator matches:", error);
      return [];
    }
  }

  async getProjectForCreatorMatching(projectId: number): Promise<any> {
    try {
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      if (!project) {
        return null;
      }

      // Get project tags
      const projectTagResults = await db
        .select({
          name: tags.name,
          category: tags.category
        })
        .from(projectTags)
        .innerJoin(tags, eq(tags.id, projectTags.tagId))
        .where(eq(projectTags.projectId, projectId))
        .catch(() => []);

      return {
        ...project,
        deliverables: Array.isArray(project.deliverables) ? project.deliverables : [],
        platforms: Array.isArray(project.platforms) ? project.platforms : [],
        contentTypes: Array.isArray(project.contentTypes) ? project.contentTypes : [],
        tags: projectTagResults
      };
    } catch (error) {
      console.error("Error getting project for creator matching:", error);
      return null;
    }
  }

  async getCreatorsForMatching(projectBrief: any): Promise<any[]> {
    try {
      const creators = await db
        .select({
          creatorId: creatorProfiles.id,
          userId: creatorProfiles.userId,
          displayName: creatorProfiles.displayName,
          bio: creatorProfiles.bio,
          shortBio: creatorProfiles.shortBio,
          location: creatorProfiles.location,
          experienceLevel: creatorProfiles.experienceLevel,
          creatorType: creatorProfiles.creatorType,
          primaryPlatform: creatorProfiles.primaryPlatform,
          niche: creatorProfiles.contentNiche,
          audienceSize: creatorProfiles.audienceSize,
          engagementRate: creatorProfiles.engagementRate,
          brandCollaborations: creatorProfiles.brandCollaborations,
          contentStyles: creatorProfiles.contentStyles,
          specializations: creatorProfiles.specializations,
          languages: creatorProfiles.languages
        })
        .from(creatorProfiles)
        .where(eq(creatorProfiles.availableForWork, true))
        .limit(50);

      // Enrich with social accounts, packages, and portfolio
      const enrichedCreators = await Promise.all(
        creators.map(async (creator) => {
          const [socialAccounts, packages, portfolioItems] = await Promise.all([
            this.getCreatorSocialAccounts(creator.creatorId),
            this.getCreatorContentPackages(creator.creatorId),
            this.getCreatorPortfolioItems(creator.creatorId)
          ]);

          return {
            ...creator,
            socialAccounts: socialAccounts.map(account => ({
              platform: account.platform,
              username: account.username,
              followerCount: account.followerCount || 0,
              verified: account.isVerified || false
            })),
            packages: packages.map(pkg => ({
              name: pkg.packageName,
              type: pkg.packageType,
              description: pkg.description,
              price: pkg.basePrice || 0,
              deliverables: Array.isArray(pkg.deliverables) ? pkg.deliverables : []
            })),
            portfolioItems: portfolioItems.map(item => ({
              title: item.title,
              description: item.description,
              platform: item.platform,
              contentType: item.contentType,
              views: item.viewCount || 0,
              engagement: item.viewCount || 0
            })),
            tags: [] // Would need to implement creator tags if needed
          };
        })
      );

      return enrichedCreators;
    } catch (error) {
      console.error("Error getting creators for matching:", error);
      return [];
    }
  }

  // Individual photographer retrieval and update methods
  async getPhotographerById(id: number): Promise<any> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(photographerProfiles).where(eq(photographerProfiles.id, id));
      return profile;
    } catch (error) {
      console.error("Error getting photographer by id:", error);
      return undefined;
    }
  }

  async updatePhotographerById(id: number, data: any): Promise<any> {
    try {
      const { photographerProfiles } = await import('@shared/schema');
      const [updatedProfile] = await db
        .update(photographerProfiles)
        .set(data)
        .where(eq(photographerProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error("Error updating photographer by id:", error);
      return undefined;
    }
  }

  // Individual editor retrieval and update methods
  async getEditorById(id: number): Promise<any> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      const [profile] = await db.select().from(editorProfiles).where(eq(editorProfiles.id, id));
      return profile;
    } catch (error) {
      console.error("Error getting editor by id:", error);
      return undefined;
    }
  }

  async updateEditorById(id: number, data: any): Promise<any> {
    try {
      const { editorProfiles } = await import('@shared/schema');
      const [updatedProfile] = await db
        .update(editorProfiles)
        .set(data)
        .where(eq(editorProfiles.id, id))
        .returning();
      return updatedProfile;
    } catch (error) {
      console.error("Error updating editor by id:", error);
      return undefined;
    }
  }

  // Multi-role matching support
  async getDirectorsForMatching(filters?: any): Promise<any[]> {
    try {
      let query = db.select().from(directorProfiles).where(eq(directorProfiles.availableForWork, true));
      
      if (filters?.location) {
        query = query.where(like(directorProfiles.location, `%${filters.location}%`));
      }
      
      if (filters?.experienceLevel) {
        query = query.where(eq(directorProfiles.experienceLevel, filters.experienceLevel));
      }
      
      return await query.limit(20);
    } catch (error) {
      console.error("Error getting directors for matching:", error);
      return [];
    }
  }

  // Tiered AI Matching methods
  async createAiMatchingConfiguration(config: InsertAiMatchingConfiguration): Promise<AiMatchingConfiguration> {
    const result = await db
      .insert(aiMatchingConfigurations)
      .values(config)
      .returning();
    return result[0];
  }

  async getAiMatchingConfiguration(id: number): Promise<AiMatchingConfiguration | undefined> {
    const result = await db
      .select()
      .from(aiMatchingConfigurations)
      .where(eq(aiMatchingConfigurations.id, id))
      .limit(1);
    return result[0];
  }

  async updateAiMatchingConfiguration(id: number, updates: Partial<AiMatchingConfiguration>): Promise<AiMatchingConfiguration> {
    const result = await db
      .update(aiMatchingConfigurations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(aiMatchingConfigurations.id, id))
      .returning();
    return result[0];
  }

  async getAiMatchingResults(configurationId: number): Promise<AiMatchingResult[]> {
    return await db
      .select()
      .from(aiMatchingResults)
      .where(eq(aiMatchingResults.configurationId, configurationId))
      .orderBy(aiMatchingResults.batchNumber, aiMatchingResults.matchScore);
  }

  async saveAiMatchingResults(results: InsertAiMatchingResult[]): Promise<void> {
    if (results.length > 0) {
      await db.insert(aiMatchingResults).values(results);
    }
  }

  async getEvaluatedDirectorIds(configurationId: number): Promise<number[]> {
    const results = await db
      .select({ directorId: aiMatchingResults.directorId })
      .from(aiMatchingResults)
      .where(eq(aiMatchingResults.configurationId, configurationId));
    
    return results.map(r => r.directorId);
  }

  async getAiMatchingConfigurations(projectId: number): Promise<any[]> {
    // For now, return empty array since the tiered matching tables aren't deployed yet
    return [];
  }

  // Password reset token methods
  async createPasswordResetToken(tokenData: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [token] = await db
      .insert(passwordResetTokens)
      .values(tokenData)
      .returning();
    return token;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(and(
        eq(passwordResetTokens.token, token),
        eq(passwordResetTokens.used, false),
        sql`${passwordResetTokens.expiresAt} > NOW()`
      ));
    return resetToken;
  }

  async markPasswordResetTokenUsed(token: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ used: true })
      .where(eq(passwordResetTokens.token, token));
  }

  async searchDirectors(filters: {
    search?: string;
    location?: string;
    experienceLevel?: string;
    available?: string;
    page: number;
    limit: number;
  }): Promise<{
    directors: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    try {
      // Build conditions array for filtering
      const conditions = [];

      if (filters.search) {
        conditions.push(
          or(
            like(users.name, `%${filters.search}%`),
            like(directorProfiles.bio, `%${filters.search}%`)
          )
        );
      }

      if (filters.location && filters.location !== 'all') {
        conditions.push(like(directorProfiles.location, `%${filters.location}%`));
      }

      if (filters.experienceLevel && filters.experienceLevel !== 'all') {
        conditions.push(eq(directorProfiles.experienceLevel, filters.experienceLevel));
      }

      if (filters.available && filters.available !== 'all') {
        const isAvailable = filters.available === 'true';
        conditions.push(eq(directorProfiles.availableForWork, isAvailable));
      }

      // Get directors with pagination
      const offset = (filters.page - 1) * filters.limit;
      
      let directorsQuery = db
        .select({
          id: directorProfiles.id,
          userId: directorProfiles.userId,
          bio: directorProfiles.bio,
          location: directorProfiles.location,
          website: directorProfiles.website,
          availableForWork: directorProfiles.availableForWork,
          experienceLevel: directorProfiles.experienceLevel,
          portfolioUrls: directorProfiles.portfolioUrls,
          photoUrl: directorProfiles.photoUrl,
          userName: users.name,
          userEmail: users.email,
          spotifyConnected: directorProfiles.spotifyConnected,
        })
        .from(directorProfiles)
        .innerJoin(users, eq(directorProfiles.userId, users.id))
        .limit(filters.limit)
        .offset(offset);

      if (conditions.length > 0) {
        directorsQuery = directorsQuery.where(and(...conditions));
      }

      const directors = await directorsQuery;

      // Get total count
      const totalResult = conditions.length > 0 
        ? await db
            .select({ count: sql<number>`count(*)` })
            .from(directorProfiles)
            .innerJoin(users, eq(directorProfiles.userId, users.id))
            .where(and(...conditions))
        : await db
            .select({ count: sql<number>`count(*)` })
            .from(directorProfiles)
            .innerJoin(users, eq(directorProfiles.userId, users.id));
      const total = totalResult[0]?.count || 0;
      const pages = Math.ceil(total / filters.limit);

      // Enrich directors with additional data
      const enrichedDirectors = await Promise.all(
        directors.map(async (director) => {
          // Get portfolio count
          const portfolioCount = await db
            .select({ count: sql<number>`count(*)` })
            .from(portfolioItems)
            .where(eq(portfolioItems.directorId, director.id));

          return {
            ...director,
            tags: [], // Will be populated if needed
            portfolioCount: portfolioCount[0]?.count || 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
        })
      );

      return {
        directors: enrichedDirectors,
        total,
        page: filters.page,
        limit: filters.limit,
        pages
      };
    } catch (error) {
      console.error('Error in searchDirectors:', error);
      return {
        directors: [],
        total: 0,
        page: filters.page,
        limit: filters.limit,
        pages: 0
      };
    }
  }

  async getDirectorStatistics(): Promise<{
    totalDirectors: number;
    availableDirectors: number;
    experienceLevels: Record<string, number>;
    topLocations: Array<{ location: string; count: number }>;
    recentSignups: number;
  }> {
    try {
      // Total directors
      const totalResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(directorProfiles);
      const totalDirectors = totalResult[0]?.count || 0;

      // Available directors
      const availableResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(directorProfiles)
        .where(eq(directorProfiles.availableForWork, true));
      const availableDirectors = availableResult[0]?.count || 0;

      // Experience levels
      const experienceResult = await db
        .select({
          experienceLevel: directorProfiles.experienceLevel,
          count: sql<number>`count(*)`
        })
        .from(directorProfiles)
        .where(sql`experience_level IS NOT NULL`)
        .groupBy(directorProfiles.experienceLevel);

      const experienceLevels: Record<string, number> = {};
      experienceResult.forEach(row => {
        if (row.experienceLevel) {
          experienceLevels[row.experienceLevel] = row.count;
        }
      });

      // Top locations
      const locationResult = await db
        .select({
          location: directorProfiles.location,
          count: sql<number>`count(*)`
        })
        .from(directorProfiles)
        .where(sql`location IS NOT NULL AND location != ''`)
        .groupBy(directorProfiles.location)
        .orderBy(desc(sql<number>`count(*)`))
        .limit(10);

      const topLocations = locationResult.map(row => ({
        location: row.location || '',
        count: row.count
      }));

      // Recent signups (simplified - return a default value since no created_at field)
      const recentSignups = Math.floor(totalDirectors * 0.1); // Approximate 10% as recent

      return {
        totalDirectors,
        availableDirectors,
        experienceLevels,
        topLocations,
        recentSignups
      };
    } catch (error) {
      console.error('Error in getDirectorStatistics:', error);
      return {
        totalDirectors: 0,
        availableDirectors: 0,
        experienceLevels: {},
        topLocations: [],
        recentSignups: 0
      };
    }
  }

  // Message methods
  async createMessage(messageData: InsertMessage): Promise<Message> {
    const result = await db.insert(messages).values(messageData).returning();
    return result[0];
  }

  async getMessages(userId: number): Promise<Message[]> {
    const result = await db
      .select()
      .from(messages)
      .where(or(eq(messages.toUserId, userId), eq(messages.fromUserId, userId)))
      .orderBy(desc(messages.createdAt));
    
    return result;
  }

  async getConversation(userId1: number, userId2: number, projectId?: number): Promise<Message[]> {
    let whereCondition = or(
      and(eq(messages.fromUserId, userId1), eq(messages.toUserId, userId2)),
      and(eq(messages.fromUserId, userId2), eq(messages.toUserId, userId1))
    );

    if (projectId !== undefined) {
      whereCondition = and(
        whereCondition,
        eq(messages.projectId, projectId)
      );
    }

    const result = await db
      .select()
      .from(messages)
      .where(whereCondition)
      .orderBy(messages.createdAt);
    
    return result;
  }

  async getAllConversations(): Promise<any[]> {
    // This is a simplified implementation - in a real app you'd want more sophisticated conversation grouping
    const result = await db
      .select()
      .from(messages)
      .orderBy(desc(messages.createdAt));
    
    return result;
  }

  async markMessageAsRead(messageId: number): Promise<Message> {
    const result = await db
      .update(messages)
      .set({ read: true })
      .where(eq(messages.id, messageId))
      .returning();

    if (!result[0]) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    return result[0];
  }

  async flagMessage(messageId: number, flagged: boolean): Promise<Message> {
    const result = await db
      .update(messages)
      .set({ flagged })
      .where(eq(messages.id, messageId))
      .returning();

    if (!result[0]) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    return result[0];
  }

  async moderateMessage(messageId: number, moderated: boolean): Promise<Message> {
    const result = await db
      .update(messages)
      .set({ moderated })
      .where(eq(messages.id, messageId))
      .returning();

    if (!result[0]) {
      throw new Error(`Message with id ${messageId} not found`);
    }

    return result[0];
  }

  // E-Signature methods for BoldSign integration
  async createSignatureRequest(data: {
    documentId: string;
    userId: number;
    userType: 'client' | 'director';
    status: string;
    embeddedSigningUrl?: string;
  }): Promise<{ id: number; documentId: string }> {
    try {
      const result = await db
        .insert(signatureRequests)
        .values({
          documentId: data.documentId,
          userId: data.userId,
          userType: data.userType,
          status: data.status,
          embeddedSigningUrl: data.embeddedSigningUrl,
          agreementType: data.userType, // Use userType as agreementType
        })
        .returning();

      return {
        id: result[0].id,
        documentId: result[0].documentId
      };
    } catch (error) {
      console.error('Error creating signature request:', error);
      throw error;
    }
  }

  async getSignatureRequestByDocumentId(documentId: string): Promise<{
    id: number;
    documentId: string;
    userId: number;
    userType: 'client' | 'director';
    status: string;
    embeddedSigningUrl?: string;
    createdAt: Date;
  } | undefined> {
    try {
      const result = await db
        .select()
        .from(signatureRequests)
        .where(eq(signatureRequests.documentId, documentId));

      if (!result[0]) {
        return undefined;
      }

      return {
        id: result[0].id,
        documentId: result[0].documentId,
        userId: result[0].userId,
        userType: result[0].userType as 'client' | 'director',
        status: result[0].status,
        embeddedSigningUrl: result[0].embeddedSigningUrl || undefined,
        createdAt: result[0].createdAt
      };
    } catch (error) {
      console.error('Error getting signature request by document ID:', error);
      return undefined;
    }
  }

  async updateSignatureRequest(documentId: string, data: {
    status?: string;
    embeddedSigningUrl?: string;
  }): Promise<boolean> {
    try {
      const updateData: any = {
        updatedAt: new Date()
      };

      if (data.status) {
        updateData.status = data.status;
      }

      if (data.embeddedSigningUrl) {
        updateData.embeddedSigningUrl = data.embeddedSigningUrl;
      }

      const result = await db
        .update(signatureRequests)
        .set(updateData)
        .where(eq(signatureRequests.documentId, documentId))
        .returning();

      return result.length > 0;
    } catch (error) {
      console.error('Error updating signature request:', error);
      return false;
    }
  }

  async getClientProfileBySignatureRequestId(documentId: string): Promise<ClientProfile | undefined> {
    try {
      const signatureRequest = await this.getSignatureRequestByDocumentId(documentId);
      if (!signatureRequest || signatureRequest.userType !== 'client') {
        return undefined;
      }

      return await this.getClientProfile(signatureRequest.userId);
    } catch (error) {
      console.error('Error getting client profile by signature request ID:', error);
      return undefined;
    }
  }

  async getDirectorProfileBySignatureRequestId(documentId: string): Promise<DirectorProfile | undefined> {
    try {
      const signatureRequest = await this.getSignatureRequestByDocumentId(documentId);
      if (!signatureRequest || signatureRequest.userType !== 'director') {
        return undefined;
      }

      return await this.getDirectorProfile(signatureRequest.userId);
    } catch (error) {
      console.error('Error getting director profile by signature request ID:', error);
      return undefined;
    }
  }

  async updateClientAgreement(profileId: number, data: {
    agreementAccepted: boolean;
    agreementAcceptedDate: Date;
    signatureRequestId: string;
    signatureUrl?: string;
  }): Promise<ClientProfile> {
    try {
      const result = await db
        .update(clientProfiles)
        .set({
          agreementAccepted: data.agreementAccepted,
          agreementAcceptedDate: data.agreementAcceptedDate,
          signatureRequestId: data.signatureRequestId,
          signatureUrl: data.signatureUrl,
        })
        .where(eq(clientProfiles.id, profileId))
        .returning();

      if (!result[0]) {
        throw new Error(`Client profile with id ${profileId} not found`);
      }

      return result[0];
    } catch (error) {
      console.error('Error updating client agreement:', error);
      throw error;
    }
  }

  async updateDirectorAgreement(profileId: number, data: {
    agreementAccepted: boolean;
    agreementAcceptedDate: Date;
    signatureRequestId: string;
    signatureUrl?: string;
  }): Promise<DirectorProfile> {
    try {
      const result = await db
        .update(directorProfiles)
        .set({
          agreementAccepted: data.agreementAccepted,
          agreementAcceptedDate: data.agreementAcceptedDate,
          signatureRequestId: data.signatureRequestId,
          signatureUrl: data.signatureUrl,
        })
        .where(eq(directorProfiles.id, profileId))
        .returning();

      if (!result[0]) {
        throw new Error(`Director profile with id ${profileId} not found`);
      }

      return result[0];
    } catch (error) {
      console.error('Error updating director agreement:', error);
      throw error;
    }
  }

  // Creator Profile methods
  async getCreatorProfile(userId: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile:', error);
      return undefined;
    }
  }

  async getCreatorProfileByUserId(userId: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, userId));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile by user ID:', error);
      return undefined;
    }
  }

  async getCreatorProfileById(id: number): Promise<CreatorProfile | undefined> {
    try {
      const [profile] = await db.select()
        .from(creatorProfiles)
        .where(eq(creatorProfiles.id, id));
      return profile;
    } catch (error) {
      console.error('Error getting creator profile by ID:', error);
      return undefined;
    }
  }

  async createCreatorProfile(profile: InsertCreatorProfile): Promise<CreatorProfile> {
    try {
      const [created] = await db.insert(creatorProfiles)
        .values(profile)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator profile:', error);
      throw error;
    }
  }

  async updateCreatorProfile(id: number, profile: Partial<CreatorProfile>): Promise<CreatorProfile> {
    try {
      const [updated] = await db.update(creatorProfiles)
        .set({ ...profile, updatedAt: new Date() })
        .where(eq(creatorProfiles.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator profile:', error);
      throw error;
    }
  }

  async getAllCreatorProfiles(filters?: { 
    experienceLevel?: string, 
    primaryPlatform?: string, 
    contentNiche?: string[],
    minFollowers?: number,
    availableForWork?: boolean 
  }): Promise<CreatorProfile[]> {
    try {
      let query = db.select().from(creatorProfiles);
      
      if (filters?.availableForWork !== undefined) {
        query = query.where(eq(creatorProfiles.availableForWork, filters.availableForWork));
      }
      
      return await query;
    } catch (error) {
      console.error('Error getting all creator profiles:', error);
      return [];
    }
  }

  async deleteCreatorProfile(id: number): Promise<void> {
    try {
      await db.delete(creatorProfiles).where(eq(creatorProfiles.id, id));
    } catch (error) {
      console.error('Error deleting creator profile:', error);
      throw error;
    }
  }

  // Creator Social Accounts methods
  async getCreatorSocialAccounts(creatorId: number): Promise<CreatorSocialAccount[]> {
    try {
      return await db.select()
        .from(creatorSocialAccounts)
        .where(eq(creatorSocialAccounts.creatorId, creatorId));
    } catch (error) {
      console.error('Error getting creator social accounts:', error);
      return [];
    }
  }

  async getCreatorSocialAccount(creatorId: number, platform: string): Promise<CreatorSocialAccount | undefined> {
    try {
      const [account] = await db.select()
        .from(creatorSocialAccounts)
        .where(and(
          eq(creatorSocialAccounts.creatorId, creatorId),
          eq(creatorSocialAccounts.platform, platform)
        ));
      return account;
    } catch (error) {
      console.error('Error getting creator social account:', error);
      return undefined;
    }
  }

  async createCreatorSocialAccount(account: InsertCreatorSocialAccount): Promise<CreatorSocialAccount> {
    try {
      const [created] = await db.insert(creatorSocialAccounts)
        .values(account)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator social account:', error);
      throw error;
    }
  }

  async updateCreatorSocialAccount(id: number, account: Partial<CreatorSocialAccount>): Promise<CreatorSocialAccount> {
    try {
      const [updated] = await db.update(creatorSocialAccounts)
        .set({ ...account, updatedAt: new Date() })
        .where(eq(creatorSocialAccounts.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator social account:', error);
      throw error;
    }
  }

  async deleteCreatorSocialAccount(id: number): Promise<void> {
    try {
      await db.delete(creatorSocialAccounts)
        .where(eq(creatorSocialAccounts.id, id));
    } catch (error) {
      console.error('Error deleting creator social account:', error);
      throw error;
    }
  }

  // Creator Content Packages methods
  async getCreatorContentPackages(creatorId: number): Promise<CreatorContentPackage[]> {
    try {
      return await db.select()
        .from(creatorContentPackages)
        .where(eq(creatorContentPackages.creatorId, creatorId));
    } catch (error) {
      console.error('Error getting creator content packages:', error);
      return [];
    }
  }

  async getCreatorContentPackage(id: number): Promise<CreatorContentPackage | undefined> {
    try {
      const [packageData] = await db.select()
        .from(creatorContentPackages)
        .where(eq(creatorContentPackages.id, id));
      return packageData;
    } catch (error) {
      console.error('Error getting creator content package:', error);
      return undefined;
    }
  }

  async createCreatorContentPackage(packageData: InsertCreatorContentPackage): Promise<CreatorContentPackage> {
    try {
      const [created] = await db.insert(creatorContentPackages)
        .values(packageData)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator content package:', error);
      throw error;
    }
  }

  async updateCreatorContentPackage(id: number, packageData: Partial<CreatorContentPackage>): Promise<CreatorContentPackage> {
    try {
      const [updated] = await db.update(creatorContentPackages)
        .set({ ...packageData, updatedAt: new Date() })
        .where(eq(creatorContentPackages.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator content package:', error);
      throw error;
    }
  }

  async deleteCreatorContentPackage(id: number): Promise<void> {
    try {
      await db.delete(creatorContentPackages)
        .where(eq(creatorContentPackages.id, id));
    } catch (error) {
      console.error('Error deleting creator content package:', error);
      throw error;
    }
  }

  async getPublicCreatorPackages(filters?: { 
    packageType?: string,
    platforms?: string[],
    minPrice?: number,
    maxPrice?: number 
  }): Promise<CreatorContentPackage[]> {
    try {
      let query = db.select()
        .from(creatorContentPackages)
        .where(and(
          eq(creatorContentPackages.isActive, true),
          eq(creatorContentPackages.isPublic, true)
        ));
      
      return await query;
    } catch (error) {
      console.error('Error getting public creator packages:', error);
      return [];
    }
  }

  // Creator Portfolio methods
  async getCreatorPortfolioItems(creatorId: number): Promise<CreatorPortfolioItem[]> {
    try {
      return await db.select()
        .from(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.creatorId, creatorId))
        .orderBy(desc(creatorPortfolioItems.displayOrder));
    } catch (error) {
      console.error('Error getting creator portfolio items:', error);
      return [];
    }
  }

  async getCreatorPortfolioItem(id: number): Promise<CreatorPortfolioItem | undefined> {
    try {
      const [item] = await db.select()
        .from(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.id, id));
      return item;
    } catch (error) {
      console.error('Error getting creator portfolio item:', error);
      return undefined;
    }
  }

  async createCreatorPortfolioItem(item: InsertCreatorPortfolioItem): Promise<CreatorPortfolioItem> {
    try {
      const [created] = await db.insert(creatorPortfolioItems)
        .values(item)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator portfolio item:', error);
      throw error;
    }
  }

  async updateCreatorPortfolioItem(id: number, item: Partial<CreatorPortfolioItem>): Promise<CreatorPortfolioItem> {
    try {
      const [updated] = await db.update(creatorPortfolioItems)
        .set({ ...item, updatedAt: new Date() })
        .where(eq(creatorPortfolioItems.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator portfolio item:', error);
      throw error;
    }
  }

  async deleteCreatorPortfolioItem(id: number): Promise<void> {
    try {
      await db.delete(creatorPortfolioItems)
        .where(eq(creatorPortfolioItems.id, id));
    } catch (error) {
      console.error('Error deleting creator portfolio item:', error);
      throw error;
    }
  }

  async getFeaturedCreatorPortfolio(creatorId: number): Promise<CreatorPortfolioItem[]> {
    try {
      return await db.select()
        .from(creatorPortfolioItems)
        .where(and(
          eq(creatorPortfolioItems.creatorId, creatorId),
          eq(creatorPortfolioItems.isFeature, true),
          eq(creatorPortfolioItems.isPublic, true)
        ))
        .orderBy(desc(creatorPortfolioItems.displayOrder));
    } catch (error) {
      console.error('Error getting featured creator portfolio:', error);
      return [];
    }
  }

  // Creator Analytics methods
  async getCreatorAnalyticsHistory(creatorId: number, periodType?: string): Promise<CreatorAnalyticsHistory[]> {
    try {
      let query = db.select()
        .from(creatorAnalyticsHistory)
        .where(eq(creatorAnalyticsHistory.creatorId, creatorId));
      
      if (periodType) {
        query = query.where(and(
          eq(creatorAnalyticsHistory.creatorId, creatorId),
          eq(creatorAnalyticsHistory.periodType, periodType)
        ));
      }
      
      return await query.orderBy(desc(creatorAnalyticsHistory.recordDate));
    } catch (error) {
      console.error('Error getting creator analytics history:', error);
      return [];
    }
  }

  async createCreatorAnalyticsRecord(analytics: InsertCreatorAnalyticsHistory): Promise<CreatorAnalyticsHistory> {
    try {
      const [created] = await db.insert(creatorAnalyticsHistory)
        .values(analytics)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator analytics record:', error);
      throw error;
    }
  }

  async getLatestCreatorAnalytics(creatorId: number): Promise<CreatorAnalyticsHistory | undefined> {
    try {
      const [latest] = await db.select()
        .from(creatorAnalyticsHistory)
        .where(eq(creatorAnalyticsHistory.creatorId, creatorId))
        .orderBy(desc(creatorAnalyticsHistory.recordDate))
        .limit(1);
      return latest;
    } catch (error) {
      console.error('Error getting latest creator analytics:', error);
      return undefined;
    }
  }

  // Creator Project Matching methods
  async getCreatorProjectMatches(creatorId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.creatorId, creatorId))
        .orderBy(desc(creatorProjectMatches.matchScore));
    } catch (error) {
      console.error('Error getting creator project matches:', error);
      return [];
    }
  }

  async getProjectCreatorMatches(projectId: number): Promise<CreatorProjectMatch[]> {
    try {
      return await db.select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, projectId))
        .orderBy(desc(creatorProjectMatches.matchScore));
    } catch (error) {
      console.error('Error getting project creator matches:', error);
      return [];
    }
  }

  async createCreatorProjectMatch(match: InsertCreatorProjectMatch): Promise<CreatorProjectMatch> {
    try {
      const [created] = await db.insert(creatorProjectMatches)
        .values(match)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator project match:', error);
      throw error;
    }
  }

  async updateCreatorProjectMatch(id: number, match: Partial<CreatorProjectMatch>): Promise<CreatorProjectMatch> {
    try {
      const [updated] = await db.update(creatorProjectMatches)
        .set({ ...match, updatedAt: new Date() })
        .where(eq(creatorProjectMatches.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator project match:', error);
      throw error;
    }
  }

  async getCreatorProjectMatch(creatorId: number, projectId: number): Promise<CreatorProjectMatch | undefined> {
    try {
      const [match] = await db.select()
        .from(creatorProjectMatches)
        .where(and(
          eq(creatorProjectMatches.creatorId, creatorId),
          eq(creatorProjectMatches.projectId, projectId)
        ));
      return match;
    } catch (error) {
      console.error('Error getting creator project match:', error);
      return undefined;
    }
  }

  // Section 8: Analytics Integration - Package Analytics Methods
  async createPackageAnalytics(analytics: InsertPackageAnalytics): Promise<PackageAnalytics> {
    try {
      const [created] = await db.insert(packageAnalytics)
        .values(analytics)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating package analytics:', error);
      throw error;
    }
  }

  async getPackageAnalytics(packageId: number): Promise<PackageAnalytics[]> {
    try {
      return await db.select()
        .from(packageAnalytics)
        .where(eq(packageAnalytics.packageId, packageId))
        .orderBy(desc(packageAnalytics.recordDate));
    } catch (error) {
      console.error('Error getting package analytics:', error);
      return [];
    }
  }

  async getCreatorPackageAnalytics(creatorId: number): Promise<PackageAnalytics[]> {
    try {
      return await db.select()
        .from(packageAnalytics)
        .where(eq(packageAnalytics.creatorId, creatorId))
        .orderBy(desc(packageAnalytics.recordDate));
    } catch (error) {
      console.error('Error getting creator package analytics:', error);
      return [];
    }
  }

  async updatePackageAnalytics(id: number, data: Partial<PackageAnalytics>): Promise<PackageAnalytics> {
    try {
      const [updated] = await db.update(packageAnalytics)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(packageAnalytics.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating package analytics:', error);
      throw error;
    }
  }

  async getPackageAnalyticsByPeriod(packageId: number, periodType: string, startDate: Date, endDate: Date): Promise<PackageAnalytics[]> {
    try {
      return await db.select()
        .from(packageAnalytics)
        .where(and(
          eq(packageAnalytics.packageId, packageId),
          eq(packageAnalytics.periodType, periodType as any),
          gte(packageAnalytics.recordDate, startDate),
          lte(packageAnalytics.recordDate, endDate)
        ))
        .orderBy(desc(packageAnalytics.recordDate));
    } catch (error) {
      console.error('Error getting package analytics by period:', error);
      return [];
    }
  }

  // Creator Revenue Analytics Methods
  async createCreatorRevenueAnalytics(analytics: InsertCreatorRevenueAnalytics): Promise<CreatorRevenueAnalytics> {
    try {
      const [created] = await db.insert(creatorRevenueAnalytics)
        .values(analytics)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator revenue analytics:', error);
      throw error;
    }
  }

  async getCreatorRevenueAnalytics(creatorId: number): Promise<CreatorRevenueAnalytics[]> {
    try {
      return await db.select()
        .from(creatorRevenueAnalytics)
        .where(eq(creatorRevenueAnalytics.creatorId, creatorId))
        .orderBy(desc(creatorRevenueAnalytics.recordDate));
    } catch (error) {
      console.error('Error getting creator revenue analytics:', error);
      return [];
    }
  }

  async getCreatorRevenueByPeriod(creatorId: number, periodType: string, startDate: Date, endDate: Date): Promise<CreatorRevenueAnalytics[]> {
    try {
      return await db.select()
        .from(creatorRevenueAnalytics)
        .where(and(
          eq(creatorRevenueAnalytics.creatorId, creatorId),
          eq(creatorRevenueAnalytics.periodType, periodType as any),
          gte(creatorRevenueAnalytics.recordDate, startDate),
          lte(creatorRevenueAnalytics.recordDate, endDate)
        ))
        .orderBy(desc(creatorRevenueAnalytics.recordDate));
    } catch (error) {
      console.error('Error getting creator revenue by period:', error);
      return [];
    }
  }

  async updateCreatorRevenueAnalytics(id: number, data: Partial<CreatorRevenueAnalytics>): Promise<CreatorRevenueAnalytics> {
    try {
      const [updated] = await db.update(creatorRevenueAnalytics)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(creatorRevenueAnalytics.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator revenue analytics:', error);
      throw error;
    }
  }

  async getCreatorRevenueSummary(creatorId: number): Promise<any> {
    try {
      const revenueData = await db.select()
        .from(creatorRevenueAnalytics)
        .where(eq(creatorRevenueAnalytics.creatorId, creatorId))
        .orderBy(desc(creatorRevenueAnalytics.recordDate))
        .limit(12);

      if (revenueData.length === 0) {
        return {
          totalRevenue: 0,
          monthlyGrowth: 0,
          averageMonthlyRevenue: 0,
          topRevenueSource: null,
          trends: []
        };
      }

      const latest = revenueData[0];
      const totalRevenue = latest.totalRevenue || 0;
      const monthlyGrowth = latest.revenueGrowthRate ? parseFloat(latest.revenueGrowthRate) : 0;
      const averageMonthlyRevenue = Math.round(
        revenueData.reduce((sum, record) => sum + (record.totalRevenue || 0), 0) / revenueData.length
      );

      return {
        totalRevenue,
        monthlyGrowth,
        averageMonthlyRevenue,
        topRevenueSource: 'packages',
        trends: revenueData.slice(0, 6).map(record => ({
          date: record.recordDate,
          revenue: record.totalRevenue,
          growth: record.revenueGrowthRate
        }))
      };
    } catch (error) {
      console.error('Error getting creator revenue summary:', error);
      return {
        totalRevenue: 0,
        monthlyGrowth: 0,
        averageMonthlyRevenue: 0,
        topRevenueSource: null,
        trends: []
      };
    }
  }

  // Creator Performance Benchmarks Methods
  async createCreatorPerformanceBenchmark(benchmark: InsertCreatorPerformanceBenchmarks): Promise<CreatorPerformanceBenchmarks> {
    try {
      const [created] = await db.insert(creatorPerformanceBenchmarks)
        .values(benchmark)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating creator performance benchmark:', error);
      throw error;
    }
  }

  async getCreatorPerformanceBenchmarks(creatorId: number): Promise<CreatorPerformanceBenchmarks[]> {
    try {
      return await db.select()
        .from(creatorPerformanceBenchmarks)
        .where(eq(creatorPerformanceBenchmarks.creatorId, creatorId))
        .orderBy(desc(creatorPerformanceBenchmarks.recordDate));
    } catch (error) {
      console.error('Error getting creator performance benchmarks:', error);
      return [];
    }
  }

  async getCreatorBenchmarksByCategory(creatorId: number, category: string): Promise<CreatorPerformanceBenchmarks[]> {
    try {
      return await db.select()
        .from(creatorPerformanceBenchmarks)
        .where(and(
          eq(creatorPerformanceBenchmarks.creatorId, creatorId),
          eq(creatorPerformanceBenchmarks.category, category as any)
        ))
        .orderBy(desc(creatorPerformanceBenchmarks.recordDate));
    } catch (error) {
      console.error('Error getting creator benchmarks by category:', error);
      return [];
    }
  }

  async updateCreatorPerformanceBenchmark(id: number, data: Partial<CreatorPerformanceBenchmarks>): Promise<CreatorPerformanceBenchmarks> {
    try {
      const [updated] = await db.update(creatorPerformanceBenchmarks)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(creatorPerformanceBenchmarks.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating creator performance benchmark:', error);
      throw error;
    }
  }

  async getCreatorBenchmarkComparison(creatorId: number): Promise<any> {
    try {
      const benchmarks = await db.select()
        .from(creatorPerformanceBenchmarks)
        .where(eq(creatorPerformanceBenchmarks.creatorId, creatorId))
        .orderBy(desc(creatorPerformanceBenchmarks.recordDate));

      if (benchmarks.length === 0) {
        return {
          overallPercentile: 50,
          categoryBreakdown: {},
          strengths: [],
          improvements: []
        };
      }

      const categoryBreakdown = benchmarks.reduce((acc, benchmark) => {
        acc[benchmark.category] = {
          percentile: benchmark.percentileRank || 50,
          trend: benchmark.trendDirection || 'stable',
          value: parseFloat(benchmark.creatorValue) || 0,
          industryAverage: parseFloat(benchmark.industryAverage || '0') || 0
        };
        return acc;
      }, {} as Record<string, any>);

      const overallPercentile = Math.round(
        benchmarks.reduce((sum, b) => sum + (b.percentileRank || 50), 0) / benchmarks.length
      );

      return {
        overallPercentile,
        categoryBreakdown,
        strengths: benchmarks.filter(b => (b.percentileRank || 0) > 75).map(b => b.category),
        improvements: benchmarks.filter(b => (b.percentileRank || 0) < 50).map(b => b.category)
      };
    } catch (error) {
      console.error('Error getting creator benchmark comparison:', error);
      return {
        overallPercentile: 50,
        categoryBreakdown: {},
        strengths: [],
        improvements: []
      };
    }
  }

  // Analytics Dashboard Widgets Methods
  async createAnalyticsDashboardWidget(widget: InsertAnalyticsDashboardWidgets): Promise<AnalyticsDashboardWidgets> {
    try {
      const [created] = await db.insert(analyticsDashboardWidgets)
        .values(widget)
        .returning();
      return created;
    } catch (error) {
      console.error('Error creating analytics dashboard widget:', error);
      throw error;
    }
  }

  async getCreatorDashboardWidgets(creatorId: number): Promise<AnalyticsDashboardWidgets[]> {
    try {
      return await db.select()
        .from(analyticsDashboardWidgets)
        .where(and(
          eq(analyticsDashboardWidgets.creatorId, creatorId),
          eq(analyticsDashboardWidgets.isVisible, true)
        ))
        .orderBy(asc(analyticsDashboardWidgets.position));
    } catch (error) {
      console.error('Error getting creator dashboard widgets:', error);
      return [];
    }
  }

  async updateDashboardWidget(id: number, data: Partial<AnalyticsDashboardWidgets>): Promise<AnalyticsDashboardWidgets> {
    try {
      const [updated] = await db.update(analyticsDashboardWidgets)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(analyticsDashboardWidgets.id, id))
        .returning();
      return updated;
    } catch (error) {
      console.error('Error updating dashboard widget:', error);
      throw error;
    }
  }

  async deleteDashboardWidget(id: number): Promise<void> {
    try {
      await db.delete(analyticsDashboardWidgets)
        .where(eq(analyticsDashboardWidgets.id, id));
    } catch (error) {
      console.error('Error deleting dashboard widget:', error);
      throw error;
    }
  }

  async reorderDashboardWidgets(creatorId: number, widgetPositions: Array<{id: number, position: number}>): Promise<void> {
    try {
      for (const widget of widgetPositions) {
        await db.update(analyticsDashboardWidgets)
          .set({ position: widget.position, updatedAt: new Date() })
          .where(and(
            eq(analyticsDashboardWidgets.id, widget.id),
            eq(analyticsDashboardWidgets.creatorId, creatorId)
          ));
      }
    } catch (error) {
      console.error('Error reordering dashboard widgets:', error);
      throw error;
    }
  }

  // Analytics Aggregation Methods
  async getCreatorAnalyticsSummary(creatorId: number): Promise<any> {
    try {
      const [revenueData, packageData, benchmarkData] = await Promise.all([
        this.getCreatorRevenueSummary(creatorId),
        this.getCreatorPackageAnalytics(creatorId),
        this.getCreatorPerformanceBenchmarks(creatorId)
      ]);

      const packagePerformance = packageData.slice(0, 5).map(pkg => ({
        packageId: pkg.packageId,
        conversionRate: parseFloat(pkg.conversionRate || '0'),
        revenue: pkg.totalRevenue || 0,
        bookings: pkg.bookingCount || 0
      }));

      const overallBenchmark = benchmarkData.length > 0 
        ? Math.round(benchmarkData.reduce((sum, b) => sum + (b.percentileRank || 50), 0) / benchmarkData.length)
        : 50;

      return {
        revenue: revenueData,
        packagePerformance,
        overallBenchmark,
        totalPackages: packageData.length,
        activeWidgets: await this.getCreatorDashboardWidgets(creatorId)
      };
    } catch (error) {
      console.error('Error getting creator analytics summary:', error);
      return {
        revenue: { totalRevenue: 0, monthlyGrowth: 0, averageMonthlyRevenue: 0 },
        packagePerformance: [],
        overallBenchmark: 50,
        totalPackages: 0,
        activeWidgets: []
      };
    }
  }

  async getCreatorPerformanceTrends(creatorId: number, timeframe: string): Promise<any> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (timeframe) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(endDate.getFullYear() - 1);
          break;
        default:
          startDate.setDate(endDate.getDate() - 30);
      }

      const [revenueData, packageData] = await Promise.all([
        this.getCreatorRevenueByPeriod(creatorId, 'weekly', startDate, endDate),
        this.getCreatorPackageAnalytics(creatorId)
      ]);

      return {
        revenue: revenueData.map(r => ({
          date: r.recordDate,
          total: r.totalRevenue,
          growth: parseFloat(r.revenueGrowthRate || '0')
        })),
        packages: packageData.filter(p => p.recordDate >= startDate).map(p => ({
          date: p.recordDate,
          conversions: p.conversionRate,
          bookings: p.bookingCount
        })),
        timeframe
      };
    } catch (error) {
      console.error('Error getting creator performance trends:', error);
      return {
        revenue: [],
        packages: [],
        timeframe
      };
    }
  }

  async getCreatorCompetitiveAnalysis(creatorId: number): Promise<any> {
    try {
      const benchmarks = await this.getCreatorPerformanceBenchmarks(creatorId);
      
      if (benchmarks.length === 0) {
        return {
          position: 'middle',
          percentile: 50,
          competitiveAdvantages: [],
          areasForImprovement: [],
          marketInsights: []
        };
      }

      const overallPercentile = Math.round(
        benchmarks.reduce((sum, b) => sum + (b.percentileRank || 50), 0) / benchmarks.length
      );

      let position = 'middle';
      if (overallPercentile >= 80) position = 'top';
      else if (overallPercentile >= 60) position = 'above_average';
      else if (overallPercentile <= 20) position = 'bottom';
      else if (overallPercentile <= 40) position = 'below_average';

      const competitiveAdvantages = benchmarks
        .filter(b => (b.percentileRank || 0) >= 75)
        .map(b => ({
          category: b.category,
          percentile: b.percentileRank,
          strength: b.metric
        }));

      const areasForImprovement = benchmarks
        .filter(b => (b.percentileRank || 0) < 50)
        .map(b => ({
          category: b.category,
          percentile: b.percentileRank,
          recommendations: b.improvementRecommendations || []
        }));

      return {
        position,
        percentile: overallPercentile,
        competitiveAdvantages,
        areasForImprovement,
        marketInsights: [
          `You're performing in the ${overallPercentile}th percentile overall`,
          competitiveAdvantages.length > 0 ? `Strong performance in ${competitiveAdvantages[0].category}` : 'Focus on building competitive advantages',
          areasForImprovement.length > 0 ? `Opportunity to improve ${areasForImprovement[0].category}` : 'Maintain current performance levels'
        ]
      };
    } catch (error) {
      console.error('Error getting creator competitive analysis:', error);
      return {
        position: 'middle',
        percentile: 50,
        competitiveAdvantages: [],
        areasForImprovement: [],
        marketInsights: []
      };
    }
  }

  async generateCreatorInsights(creatorId: number): Promise<any> {
    try {
      const [summary, trends, competitive] = await Promise.all([
        this.getCreatorAnalyticsSummary(creatorId),
        this.getCreatorPerformanceTrends(creatorId, '30d'),
        this.getCreatorCompetitiveAnalysis(creatorId)
      ]);

      const insights = [];

      if (summary.revenue.monthlyGrowth > 10) {
        insights.push({
          type: 'positive',
          category: 'revenue',
          message: `Revenue growth of ${summary.revenue.monthlyGrowth}% is excellent!`,
          action: 'Consider expanding successful packages'
        });
      } else if (summary.revenue.monthlyGrowth < -5) {
        insights.push({
          type: 'warning',
          category: 'revenue',
          message: `Revenue declined by ${Math.abs(summary.revenue.monthlyGrowth)}%`,
          action: 'Review package pricing and market positioning'
        });
      }

      const topPackage = summary.packagePerformance[0];
      if (topPackage && topPackage.conversionRate > 15) {
        insights.push({
          type: 'positive',
          category: 'packages',
          message: `Package conversion rate of ${topPackage.conversionRate}% is above average`,
          action: 'Create similar packages to replicate success'
        });
      }

      if (competitive.percentile >= 75) {
        insights.push({
          type: 'positive',
          category: 'performance',
          message: `You're in the top ${100 - competitive.percentile}% of creators`,
          action: 'Maintain current strategies and consider premium pricing'
        });
      } else if (competitive.percentile < 40) {
        insights.push({
          type: 'warning',
          category: 'performance',
          message: 'Performance below market average',
          action: 'Focus on improving key metrics and package quality'
        });
      }

      return {
        insights,
        summary,
        trends,
        competitive,
        generatedAt: new Date()
      };
    } catch (error) {
      console.error('Error generating creator insights:', error);
      return {
        insights: [],
        summary: {},
        trends: {},
        competitive: {},
        generatedAt: new Date()
      };
    }
  }
}

// Initialize with DB storage
// Now that our database tables are set up, we can use the database storage
// Temporarily use a simplified storage to resolve compilation errors
class SimplifiedStorage implements Partial<IStorage> {
  // Stub implementations for critical methods
  async createUser(userData: any): Promise<any> { return { id: 1, ...userData }; }
  async getUserById(id: number): Promise<any> { return { id, name: 'Test User', email: 'test@test.com' }; }
  async getUserByEmail(email: string): Promise<any> { return { id: 1, name: 'Test User', email }; }
  async updateUser(id: number, updates: any): Promise<any> { return { id, ...updates }; }
  async getAllProjects(): Promise<any[]> { return []; }
  async getProjectById(id: number): Promise<any> { return { id, title: 'Test Project' }; }
  async createProject(projectData: any): Promise<any> { return { id: 1, ...projectData }; }
  async updateProject(id: number, updates: any): Promise<any> { return { id, ...updates }; }
  async getClientProfile(userId: number): Promise<any> { return { id: 1, userId }; }
  async createClientProfile(profileData: any): Promise<any> { return { id: 1, ...profileData }; }
  async updateClientProfile(id: number, updates: any): Promise<any> { return { id, ...updates }; }
  async getDirectorProfile(userId: number): Promise<any> { return { id: 1, userId, tags: [] }; }
  async createDirectorProfile(profileData: any): Promise<any> { return { id: 1, ...profileData }; }
  async updateDirectorProfile(id: number, updates: any): Promise<any> { return { id, ...updates }; }
  async getDirectorsForMatching(projectId: number): Promise<any[]> { return []; }
  
  // Creator matching methods
  async getProjectForCreatorMatching(projectId: number): Promise<any> { 
    return { id: projectId, title: 'Test Project' }; 
  }
  async getCreatorsForMatching(criteria?: any): Promise<any[]> { return []; }
  async getCreatorProjectMatchHistory(creatorId: number): Promise<any[]> { return []; }
  async updateCreatorProjectMatchStatus(matchId: number, status: string): Promise<any> { 
    return { id: matchId, status }; 
  }
  async getCreatorProjectMatchAnalytics(creatorId: number): Promise<any> { 
    return { totalMatches: 0, avgMatchScore: 0.85, successRate: 0.73 }; 
  }
  async getCreatorMatches(creatorId: number): Promise<any[]> { return []; }
  async getCreatorProjectMatchById(matchId: number): Promise<any> { 
    return { id: matchId }; 
  }
  async createCreatorProjectMatch(matchData: any): Promise<any> { 
    return { id: 1, ...matchData }; 
  }
  async getCreatorProjectMatches(creatorId: number): Promise<any[]> { return []; }
  async getCreatorProjectMatch(matchId: number): Promise<any> { 
    return { id: matchId }; 
  }
  async updateCreatorProjectMatch(matchId: number, updateData: any): Promise<any> { 
    return { id: matchId, ...updateData }; 
  }
  async deleteCreatorProjectMatch(matchId: number): Promise<void> { }
  
  // Add other required methods as stubs
  async getReplitUser(id: string): Promise<any> { return null; }
  async upsertUser(userData: any): Promise<any> { return { id: 1, ...userData }; }
  async updateReplitUserRole(userId: string, role: string): Promise<any> { return { id: userId, role }; }
}

// Use DBStorage as the main storage implementation
export const storage = new DBStorage();