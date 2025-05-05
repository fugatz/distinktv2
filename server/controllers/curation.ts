import { Request, Response } from "express";
import { db } from "../db";
import {
  CurationNote,
  CurationMetrics,
  DirectorCurationStatus,
  curationNotes,
  curationMetrics,
  directorCurationStatus,
  insertCurationNoteSchema,
  insertCurationMetricsSchema,
  insertDirectorCurationStatusSchema,
} from "@shared/schema";
import { and, eq, desc } from "drizzle-orm";
import { getProjectById } from "./projects";
import { getDirectorById } from "./directors";
import { z } from "zod";

// Helper function to verify a project exists
async function verifyProject(projectId: number, res: Response): Promise<any | null> {
  // Create a mock response object to capture getProjectById output
  const mockRes = {
    status: function(code: number) {
      this.statusCode = code;
      return this;
    },
    json: function(data: any) {
      this.jsonData = data;
      return this;
    },
    statusCode: 200,
    jsonData: null
  };
  
  await getProjectById({ params: { id: projectId.toString() } } as Request, mockRes as any);
  
  if (mockRes.statusCode === 404) {
    res.status(404).json({
      success: false,
      message: "Project not found",
    });
    return null;
  }
  
  return mockRes.jsonData;
}

// Helper function to verify a director exists
async function verifyDirector(directorId: number, res: Response): Promise<any | null> {
  // Create a mock response object to capture getDirectorById output
  const mockRes = {
    status: function(code: number) {
      this.statusCode = code;
      return this;
    },
    json: function(data: any) {
      this.jsonData = data;
      return this;
    },
    statusCode: 200,
    jsonData: null
  };
  
  await getDirectorById({ params: { id: directorId.toString() } } as Request, mockRes as any);
  
  if (mockRes.statusCode === 404) {
    res.status(404).json({
      success: false,
      message: "Director not found",
    });
    return null;
  }
  
  return mockRes.jsonData;
}

// Get curation metrics for a specific project
export async function getCurationMetrics(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    // Verify the project exists
    const project = await verifyProject(projectId, res);
    if (!project) return;
    
    // Get existing metrics or create default
    const [existingMetrics] = await db
      .select()
      .from(curationMetrics)
      .where(eq(curationMetrics.projectId, projectId));
      
    if (!existingMetrics) {
      // Count directors by status
      const addedDirectors = await db
        .select()
        .from(directorCurationStatus)
        .where(
          and(
            eq(directorCurationStatus.projectId, projectId),
            eq(directorCurationStatus.status, "added")
          )
        );
        
      const removedDirectors = await db
        .select()
        .from(directorCurationStatus)
        .where(
          and(
            eq(directorCurationStatus.projectId, projectId),
            eq(directorCurationStatus.status, "removed")
          )
        );
      
      // Get latest curation action
      const [latestCuration] = await db
        .select()
        .from(directorCurationStatus)
        .where(eq(directorCurationStatus.projectId, projectId))
        .orderBy(desc(directorCurationStatus.curatedAt))
        .limit(1);
      
      // Create result object
      const metricsResult = {
        total: addedDirectors.length + removedDirectors.length,
        addedCount: addedDirectors.length,
        removedCount: removedDirectors.length,
        lastCuratedAt: latestCuration?.curatedAt || null,
        curatorName: null,
      };
      
      return res.status(200).json(metricsResult);
    }
    
    return res.status(200).json(existingMetrics);
  } catch (error) {
    console.error("Error getting curation metrics:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve curation metrics",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Get all curation notes for a specific project
export async function getCurationNotes(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    // Verify the project exists
    const project = await verifyProject(projectId, res);
    if (!project) return;
    
    const notes = await db
      .select()
      .from(curationNotes)
      .where(eq(curationNotes.projectId, projectId))
      .orderBy(desc(curationNotes.createdAt));
      
    return res.status(200).json(notes);
  } catch (error) {
    console.error("Error getting curation notes:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve curation notes",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Add a new curation note
export async function addCurationNote(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const { note } = req.body;
    const curatorId = req.user!.id;
    
    // Verify the project exists
    const project = await verifyProject(projectId, res);
    if (!project) return;
    
    // Validate input
    if (!note || typeof note !== "string") {
      return res.status(400).json({
        success: false,
        message: "Note content is required",
      });
    }
    
    // Create the note
    const insertData = {
      projectId,
      note,
      curatorId,
      curatorName: req.user!.name || req.user!.username,
      createdAt: new Date().toISOString(),
    };
    
    const [newNote] = await db
      .insert(curationNotes)
      .values(insertData)
      .returning();
      
    return res.status(201).json(newNote);
  } catch (error) {
    console.error("Error adding curation note:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to add curation note",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Update an existing curation note
export async function updateCurationNote(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const noteId = parseInt(req.params.noteId);
    const { note } = req.body;
    const curatorId = req.user!.id;
    
    // Verify the project exists
    const project = await verifyProject(projectId, res);
    if (!project) return;
    
    // Find the note
    const [existingNote] = await db
      .select()
      .from(curationNotes)
      .where(
        and(
          eq(curationNotes.id, noteId),
          eq(curationNotes.projectId, projectId)
        )
      );
      
    if (!existingNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found",
      });
    }
    
    // Verify ownership or admin rights
    if (existingNote.curatorId !== curatorId && !req.user!.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to update this note",
      });
    }
    
    // Validate input
    if (!note || typeof note !== "string") {
      return res.status(400).json({
        success: false,
        message: "Note content is required",
      });
    }
    
    // Update the note
    const [updatedNote] = await db
      .update(curationNotes)
      .set({ note })
      .where(eq(curationNotes.id, noteId))
      .returning();
      
    return res.status(200).json(updatedNote);
  } catch (error) {
    console.error("Error updating curation note:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update curation note",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Delete a curation note
export async function deleteCurationNote(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const noteId = parseInt(req.params.noteId);
    const curatorId = req.user!.id;
    
    // Verify the project exists
    const project = await getProject(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }
    
    // Find the note
    const [existingNote] = await db
      .select()
      .from(curationNotes)
      .where(
        and(
          eq(curationNotes.id, noteId),
          eq(curationNotes.projectId, projectId)
        )
      );
      
    if (!existingNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found",
      });
    }
    
    // Verify ownership or admin rights
    if (existingNote.curatorId !== curatorId && !req.user!.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "You don't have permission to delete this note",
      });
    }
    
    // Delete the note
    await db
      .delete(curationNotes)
      .where(eq(curationNotes.id, noteId));
      
    return res.status(200).json({
      success: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting curation note:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete curation note",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Get curation status for all directors in a project
export async function getCurationStatus(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    // Verify the project exists
    const project = await getProject(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }
    
    const status = await db
      .select()
      .from(directorCurationStatus)
      .where(eq(directorCurationStatus.projectId, projectId))
      .orderBy(desc(directorCurationStatus.curatedAt));
      
    return res.status(200).json(status);
  } catch (error) {
    console.error("Error getting curation status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve curation status",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Update a director's curation status (add/remove)
export async function updateDirectorCurationStatus(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const directorId = parseInt(req.params.directorId);
    const { status, reason } = req.body;
    const curatorId = req.user!.id;
    
    // Validate input
    const statusSchema = z.enum(["added", "removed"]);
    
    if (!statusSchema.safeParse(status).success) {
      return res.status(400).json({
        success: false,
        message: "Status must be either 'added' or 'removed'",
      });
    }
    
    if (!reason || typeof reason !== "string") {
      return res.status(400).json({
        success: false,
        message: "Reason is required",
      });
    }
    
    // Verify the project exists
    const project = await getProject(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }
    
    // Verify the director exists
    // Create a mock response object with methods we need
    const mockRes = {
      status: function(code: number) {
        this.statusCode = code;
        return this;
      },
      json: function(data: any) {
        this.jsonData = data;
        return this;
      },
      statusCode: 200,
      jsonData: null
    };
    
    await getDirectorById({ params: { id: directorId.toString() } } as Request, mockRes as any);
    
    if (mockRes.statusCode === 404) {
      return res.status(404).json({
        success: false,
        message: "Director not found",
      });
    }
    
    const director = mockRes.jsonData;
    
    // Check if there's an existing status
    const [existingStatus] = await db
      .select()
      .from(directorCurationStatus)
      .where(
        and(
          eq(directorCurationStatus.projectId, projectId),
          eq(directorCurationStatus.directorId, directorId)
        )
      );
      
    const now = new Date().toISOString();
    
    // Either update existing or create new
    if (existingStatus) {
      const [updatedStatus] = await db
        .update(directorCurationStatus)
        .set({
          status,
          reason,
          curatorId,
          curatedAt: now,
        })
        .where(eq(directorCurationStatus.id, existingStatus.id))
        .returning();
        
      return res.status(200).json(updatedStatus);
    } else {
      const insertData = {
        projectId,
        directorId,
        directorName: director.name,
        status,
        reason,
        curatorId,
        curatedAt: now,
      };
      
      const [newStatus] = await db
        .insert(directorCurationStatus)
        .values(insertData)
        .returning();
        
      // Update project shortlist if needed
      // This would usually use a service call, but directly integrating here for simplicity
      if (status === "added") {
        // Add to shortlist via appropriate endpoint or function
        // This will depend on how your shortlist is implemented
      } else if (status === "removed") {
        // Remove from shortlist via appropriate endpoint or function
      }
        
      return res.status(201).json(newStatus);
    }
  } catch (error) {
    console.error("Error updating curation status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update curation status",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// Reset a director's curation status
export async function resetDirectorCurationStatus(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const directorId = parseInt(req.params.directorId);
    
    // Verify the project exists
    const project = await getProject(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }
    
    // Check if there's an existing status
    const [existingStatus] = await db
      .select()
      .from(directorCurationStatus)
      .where(
        and(
          eq(directorCurationStatus.projectId, projectId),
          eq(directorCurationStatus.directorId, directorId)
        )
      );
      
    if (!existingStatus) {
      return res.status(404).json({
        success: false,
        message: "Curation status not found",
      });
    }
    
    // Delete the status
    await db
      .delete(directorCurationStatus)
      .where(eq(directorCurationStatus.id, existingStatus.id));
      
    return res.status(200).json({
      success: true,
      message: "Curation status reset successfully",
    });
  } catch (error) {
    console.error("Error resetting curation status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to reset curation status",
      error: error instanceof Error ? error.message : String(error),
    });
  }
}