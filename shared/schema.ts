import { pgTable, text, serial, integer, boolean, jsonb, timestamp, real, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Contact form schema (not stored in database)
export const contactFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  subject: z.string().min(5, { message: "Subject must be at least 5 characters." }),
  message: z.string().min(10, { message: "Message must be at least 10 characters." }),
  recaptchaToken: z.string().min(1, { message: "Please complete the reCAPTCHA verification." }),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

// User types and roles
export const userRoles = ["director", "client", "admin"] as const;
export type UserRole = typeof userRoles[number];

// User status types
export const userStatuses = ["active", "inactive", "suspended"] as const;
export type UserStatus = typeof userStatuses[number];

// User table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").$type<UserRole>().notNull().default("client"),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  profileImageUrl: text("profile_image_url"),
  verified: boolean("verified").default(false),
  status: text("status").$type<UserStatus>().notNull().default("active"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
  role: true,
  name: true,
  profileImageUrl: true,
  verified: true,
  status: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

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
  photoUrl: text("photo_url"),
  gender: text("gender"),
  nationality: text("nationality"),
  territories: text("territories"),
  dayRate: integer("day_rate"),
  passports: jsonb("passports").$type<string[]>(),
  instagramUrl: text("instagram_url"),
  snapchatUrl: text("snapchat_url"),
  phoneNumber: text("phone_number"),
  immigrationStatus: text("immigration_status"),
  agreementAccepted: boolean("agreement_accepted").default(false),
  agreementAcceptedDate: timestamp("agreement_accepted_date"),
  lastAgreementReminderSent: timestamp("last_agreement_reminder_sent"),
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
  photoUrl: true,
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
  lastAgreementReminderSent: true,
});

export type InsertDirectorProfile = z.infer<typeof insertDirectorProfileSchema>;
export type DirectorProfile = typeof directorProfiles.$inferSelect;

// Client profile table
export const clientProfiles = pgTable("client_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  companyName: text("company_name").notNull(),
  industry: text("industry"),
  website: text("website"),
  companySize: text("company_size"),
});

export const insertClientProfileSchema = createInsertSchema(clientProfiles).pick({
  userId: true,
  companyName: true,
  industry: true,
  website: true,
  companySize: true,
});

export type InsertClientProfile = z.infer<typeof insertClientProfileSchema>;
export type ClientProfile = typeof clientProfiles.$inferSelect;

// Tags table
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull(),
  type: text("type").notNull(), // "self" or "curator"
});

export const insertTagSchema = createInsertSchema(tags).pick({
  name: true,
  category: true,
  type: true,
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

// Project status enum
export const projectStatuses = [
  "draft",
  "matching",
  "shortlisting",
  "selection",
  "completed",
  "cancelled",
] as const;
export type ProjectStatus = typeof projectStatuses[number];

// Projects table
export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull().references(() => clientProfiles.id),
  title: text("title").notNull(),
  description: text("description").notNull(),
  brief: text("brief"),
  creativeLinks: jsonb("creative_links").$type<string[]>(),
  budgetMin: integer("budget_min"),
  budgetMax: integer("budget_max"),
  projectType: text("project_type"),
  location: text("location"),
  buildRequired: boolean("build_required").default(false),
  prelightDays: integer("prelight_days"),
  fullProductionBid: boolean("full_production_bid").default(false),
  awardDate: timestamp("award_date"),
  deadline: timestamp("deadline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  status: text("status").$type<ProjectStatus>().notNull().default("draft"),
});

export const insertProjectSchema = createInsertSchema(projects).pick({
  clientId: true,
  title: true,
  description: true,
  brief: true,
  creativeLinks: true,
  budgetMin: true,
  budgetMax: true,
  projectType: true,
  location: true, 
  buildRequired: true,
  prelightDays: true,
  fullProductionBid: true,
  awardDate: true,
  deadline: true,
  status: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

// Project Tags junction table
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

// Director Interest/Availability Status types
export const availabilityStatuses = ["available", "unavailable", "tentative"] as const;
export type AvailabilityStatus = typeof availabilityStatuses[number];

export const interestStatuses = ["interested", "not_interested", "no_response"] as const;
export type InterestStatus = typeof interestStatuses[number];

// Director Project Interests table (Step 4)
export const directorProjectInterests = pgTable("director_project_interests", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id),
  directorId: integer("director_id").notNull().references(() => directorProfiles.id),
  availabilityStatus: text("availability_status").$type<AvailabilityStatus>().default("tentative"),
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
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  fromUserId: true,
  toUserId: true,
  projectId: true,
  content: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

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
