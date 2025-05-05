import { pgTable, serial, integer, text, timestamp, date, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Curation notes table - Stores individual notes about directors for specific projects
export const curationNotes = pgTable("curation_notes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  directorId: integer("director_id").notNull(),
  curatorId: integer("curator_id").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCurationNoteSchema = createInsertSchema(curationNotes).pick({
  projectId: true,
  directorId: true,
  curatorId: true,
  note: true,
});

export type InsertCurationNote = z.infer<typeof insertCurationNoteSchema>;
export type CurationNote = typeof curationNotes.$inferSelect;

// Director curation status table - Tracks the curation status for each director for a project
export const directorCurationStatus = pgTable("director_curation_status", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  directorId: integer("director_id").notNull(),
  curatorId: integer("curator_id").notNull(),
  status: text("status").notNull().$type<"approved" | "rejected" | "pending">().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDirectorCurationStatusSchema = createInsertSchema(directorCurationStatus).pick({
  projectId: true,
  directorId: true,
  curatorId: true,
  status: true,
});

export type InsertDirectorCurationStatus = z.infer<typeof insertDirectorCurationStatusSchema>;
export type DirectorCurationStatus = typeof directorCurationStatus.$inferSelect;

// Project team notes table - Stores team-wide notes and documentation for project curation
export const projectCurationTeamNotes = pgTable("project_curation_team_notes", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().unique(),
  notes: text("notes").notNull(),
  createdBy: integer("created_by").notNull(),
  updatedBy: integer("updated_by").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProjectCurationTeamNotesSchema = createInsertSchema(projectCurationTeamNotes).pick({
  projectId: true,
  notes: true,
  createdBy: true,
  updatedBy: true,
});

export type InsertProjectCurationTeamNotes = z.infer<typeof insertProjectCurationTeamNotesSchema>;
export type ProjectCurationTeamNotes = typeof projectCurationTeamNotes.$inferSelect;

// Curation metrics table - Tracks curation activity metrics
export const curationMetrics = pgTable("curation_metrics", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().unique(),
  totalDirectorsCurated: integer("total_directors_curated").default(0),
  totalDirectorsApproved: integer("total_directors_approved").default(0),
  totalDirectorsRejected: integer("total_directors_rejected").default(0),
  curationStartedAt: timestamp("curation_started_at"),
  curationCompletedAt: timestamp("curation_completed_at"),
  lastCurationActivityAt: timestamp("last_curation_activity_at"),
  curatorId: integer("curator_id"),
  averageDirectorScore: real("average_director_score"),
});

export const insertCurationMetricsSchema = createInsertSchema(curationMetrics).pick({
  projectId: true,
  totalDirectorsCurated: true,
  totalDirectorsApproved: true,
  totalDirectorsRejected: true,
  curationStartedAt: true,
  curationCompletedAt: true,
  lastCurationActivityAt: true,
  curatorId: true,
  averageDirectorScore: true,
});

export type InsertCurationMetrics = z.infer<typeof insertCurationMetricsSchema>;
export type CurationMetrics = typeof curationMetrics.$inferSelect;