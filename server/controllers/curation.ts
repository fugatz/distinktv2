import { Request, Response } from "express";
import { db } from "../db";
import { storage } from "../storage";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import { and, eq, sql } from "drizzle-orm";
import { curationNotes, directorCurationStatus, projectCurationTeamNotes } from "../schema";
import { projects } from "../../shared/schema";

/**
 * Add a curation note to a director for a specific project
 */
export async function addCurationNote(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can add curation notes)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to add curation notes" });
    }
    
    // Validate note data
    const noteSchema = z.object({
      directorId: z.number().int().positive(),
      note: z.string().min(1, "Note cannot be empty"),
      status: z.enum(["approved", "rejected", "pending"]).optional(),
    });
    
    const { directorId, note, status } = noteSchema.parse(req.body);
    
    // Check if director exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Add curation note
    const [curationNote] = await db.insert(curationNotes).values({
      projectId,
      directorId,
      curatorId: userId,
      note,
      createdAt: new Date(),
    }).returning();
    
    // Update director curation status if provided
    if (status) {
      // Check if status already exists
      const [existingStatus] = await db
        .select()
        .from(directorCurationStatus)
        .where(
          and(
            eq(directorCurationStatus.projectId, projectId),
            eq(directorCurationStatus.directorId, directorId)
          )
        );
      
      if (existingStatus) {
        // Update existing status
        await db
          .update(directorCurationStatus)
          .set({ status, updatedAt: new Date() })
          .where(eq(directorCurationStatus.id, existingStatus.id));
      } else {
        // Create new status
        await db
          .insert(directorCurationStatus)
          .values({
            projectId,
            directorId,
            status,
            curatorId: userId,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
      }
    }
    
    // Get user information for response
    const curator = await storage.getUser(userId);
    
    // Return the created note with curator info
    return res.status(201).json({
      ...curationNote,
      curatorName: curator?.name || "Unknown",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error adding curation note:", error);
    return res.status(500).json({ message: "Failed to add curation note" });
  }
}

/**
 * Get all curation notes for a project
 */
export async function getProjectCurationNotes(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can view curation notes)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view curation notes" });
    }
    
    // Get all notes for the project with curator information
    const notes = await db
      .select({
        id: curationNotes.id,
        directorId: curationNotes.directorId,
        projectId: curationNotes.projectId,
        note: curationNotes.note,
        createdAt: curationNotes.createdAt,
        curatorId: curationNotes.curatorId,
        curatorName: sql<string>`(SELECT name FROM users WHERE id = ${curationNotes.curatorId})`,
      })
      .from(curationNotes)
      .where(eq(curationNotes.projectId, projectId))
      .orderBy(curationNotes.createdAt);
    
    return res.json(notes);
  } catch (error) {
    console.error("Error getting curation notes:", error);
    return res.status(500).json({ message: "Failed to get curation notes" });
  }
}

/**
 * Update director curation status
 */
export async function updateDirectorCurationStatus(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    const directorId = parseInt(req.params.directorId);
    
    if (isNaN(projectId) || isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid ID parameter" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can update status)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update curation status" });
    }
    
    // Validate status data
    const statusSchema = z.object({
      status: z.enum(["approved", "rejected", "pending"]),
    });
    
    const { status } = statusSchema.parse(req.body);
    
    // Check if director exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director not found" });
    }
    
    // Check if status already exists
    const [existingStatus] = await db
      .select()
      .from(directorCurationStatus)
      .where(
        and(
          eq(directorCurationStatus.projectId, projectId),
          eq(directorCurationStatus.directorId, directorId)
        )
      );
    
    let result;
    if (existingStatus) {
      // Update existing status
      [result] = await db
        .update(directorCurationStatus)
        .set({ 
          status, 
          curatorId: userId,
          updatedAt: new Date() 
        })
        .where(eq(directorCurationStatus.id, existingStatus.id))
        .returning();
    } else {
      // Create new status
      [result] = await db
        .insert(directorCurationStatus)
        .values({
          projectId,
          directorId,
          status,
          curatorId: userId,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
    }
    
    return res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error updating curation status:", error);
    return res.status(500).json({ message: "Failed to update curation status" });
  }
}

/**
 * Update team notes for project curation
 */
export async function updateTeamNotes(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can update team notes)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update team notes" });
    }
    
    // Validate notes data
    const notesSchema = z.object({
      notes: z.string(),
    });
    
    const { notes } = notesSchema.parse(req.body);
    
    // Check if team notes already exist
    const [existingNotes] = await db
      .select()
      .from(projectCurationTeamNotes)
      .where(eq(projectCurationTeamNotes.projectId, projectId));
    
    let result;
    if (existingNotes) {
      // Update existing notes
      [result] = await db
        .update(projectCurationTeamNotes)
        .set({ 
          notes, 
          updatedBy: userId,
          updatedAt: new Date() 
        })
        .where(eq(projectCurationTeamNotes.id, existingNotes.id))
        .returning();
    } else {
      // Create new notes
      [result] = await db
        .insert(projectCurationTeamNotes)
        .values({
          projectId,
          notes,
          createdBy: userId,
          updatedBy: userId,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();
    }
    
    return res.json(result);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Error updating team notes:", error);
    return res.status(500).json({ message: "Failed to update team notes" });
  }
}

/**
 * Get team notes for project curation
 */
export async function getTeamNotes(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can view team notes)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view team notes" });
    }
    
    // Get team notes
    const [notes] = await db
      .select()
      .from(projectCurationTeamNotes)
      .where(eq(projectCurationTeamNotes.projectId, projectId));
    
    return res.json(notes || { notes: "" });
  } catch (error) {
    console.error("Error getting team notes:", error);
    return res.status(500).json({ message: "Failed to get team notes" });
  }
}

/**
 * Get all curation data for the project
 * This includes director statuses, notes, and enriched matching data
 */
export async function getProjectCurationData(req: Request, res: Response) {
  try {
    const userId = req.session.userId!;
    const projectId = parseInt(req.params.id);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    
    // Get project
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }
    
    // Check authorization (only admins can view curation data)
    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view curation data" });
    }
    
    // Get top matches with curation status
    const topMatches = await storage.getProjectTopMatches(projectId);
    
    // Enrich the matches with curation data
    const enrichedMatches = await Promise.all(
      topMatches.map(async (match) => {
        // Get curation status
        const [status] = await db
          .select()
          .from(directorCurationStatus)
          .where(
            and(
              eq(directorCurationStatus.projectId, projectId),
              eq(directorCurationStatus.directorId, match.id)
            )
          );
        
        // Check if director is in shortlist
        const shortlistItem = await storage.getShortlistItem(projectId, match.id);
        
        return {
          ...match,
          curationStatus: status?.status || "pending",
          alreadyInShortlist: !!shortlistItem,
        };
      })
    );
    
    return res.json(enrichedMatches);
  } catch (error) {
    console.error("Error getting curation data:", error);
    return res.status(500).json({ message: "Failed to get curation data" });
  }
}