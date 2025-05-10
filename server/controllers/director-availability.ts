import { Request, Response } from "express";
import { db } from "../db";
import { directorProfiles, directorUnavailableDates, insertDirectorUnavailableDateSchema } from "../../shared/schema";
import { eq, and, gte, lte, sql } from "drizzle-orm";

// Get all unavailable dates for a director
export async function getUnavailableDates(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const directorId = parseInt(req.params.directorId);
    
    // Verify the user owns this director profile or is an admin
    if (req.user?.role !== 'admin') {
      const directorProfile = await db.query.directorProfiles.findFirst({
        where: and(
          eq(directorProfiles.id, directorId),
          eq(directorProfiles.userId, userId)
        )
      });

      if (!directorProfile) {
        return res.status(403).json({ message: "You don't have permission to access this resource" });
      }
    }

    // Get all unavailable dates for the director
    const unavailableDates = await db.query.directorUnavailableDates.findMany({
      where: eq(directorUnavailableDates.directorId, directorId)
    });

    return res.status(200).json(unavailableDates);
  } catch (error) {
    console.error("Error getting unavailable dates:", error);
    return res.status(500).json({ message: "Failed to get unavailable dates" });
  }
}

// Add a new unavailable date range
export async function addUnavailableDate(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const directorId = parseInt(req.params.directorId);
    
    // Verify the user owns this director profile or is an admin
    if (req.user?.role !== 'admin') {
      const directorProfile = await db.query.directorProfiles.findFirst({
        where: and(
          eq(directorProfiles.id, directorId),
          eq(directorProfiles.userId, userId)
        )
      });

      if (!directorProfile) {
        return res.status(403).json({ message: "You don't have permission to access this resource" });
      }
    }

    // Validate request body
    const parseResult = insertDirectorUnavailableDateSchema.safeParse({
      ...req.body,
      directorId
    });

    if (!parseResult.success) {
      return res.status(400).json({ 
        message: "Invalid request data", 
        errors: parseResult.error.errors 
      });
    }

    // Check for overlapping date ranges
    const { startDate, endDate } = parseResult.data;
    const overlappingDates = await db.query.directorUnavailableDates.findMany({
      where: and(
        eq(directorUnavailableDates.directorId, directorId),
        and(
          sql`${directorUnavailableDates.startDate} <= ${endDate}`,
          sql`${directorUnavailableDates.endDate} >= ${startDate}`
        )
      )
    });

    if (overlappingDates.length > 0) {
      return res.status(400).json({ 
        message: "Date range overlaps with existing unavailable dates",
        overlappingDates
      });
    }

    // Add the new unavailable date range
    const [newUnavailableDate] = await db.insert(directorUnavailableDates)
      .values(parseResult.data)
      .returning();

    return res.status(201).json(newUnavailableDate);
  } catch (error) {
    console.error("Error adding unavailable date:", error);
    return res.status(500).json({ message: "Failed to add unavailable date" });
  }
}

// Update an existing unavailable date range
export async function updateUnavailableDate(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const directorId = parseInt(req.params.directorId);
    const unavailableDateId = parseInt(req.params.id);
    
    // Verify the user owns this director profile or is an admin
    if (req.user?.role !== 'admin') {
      const directorProfile = await db.query.directorProfiles.findFirst({
        where: and(
          eq(directorProfiles.id, directorId),
          eq(directorProfiles.userId, userId)
        )
      });

      if (!directorProfile) {
        return res.status(403).json({ message: "You don't have permission to access this resource" });
      }
    }

    // Check if the unavailable date exists
    const existingUnavailableDate = await db.query.directorUnavailableDates.findFirst({
      where: and(
        eq(directorUnavailableDates.id, unavailableDateId),
        eq(directorUnavailableDates.directorId, directorId)
      )
    });

    if (!existingUnavailableDate) {
      return res.status(404).json({ message: "Unavailable date not found" });
    }

    // Validate request body
    const { startDate, endDate, reason } = req.body;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ message: "Start date and end date are required" });
    }

    // Check for overlapping date ranges (excluding this record)
    const overlappingDates = await db.query.directorUnavailableDates.findMany({
      where: and(
        eq(directorUnavailableDates.directorId, directorId),
        and(
          sql`${directorUnavailableDates.startDate} <= ${endDate}`,
          sql`${directorUnavailableDates.endDate} >= ${startDate}`
        )
      )
    });

    const otherOverlappingDates = overlappingDates.filter(date => date.id !== unavailableDateId);
    
    if (otherOverlappingDates.length > 0) {
      return res.status(400).json({ 
        message: "Date range overlaps with existing unavailable dates",
        overlappingDates: otherOverlappingDates
      });
    }

    // Update the unavailable date - ensure proper date conversion
    const [updatedUnavailableDate] = await db.update(directorUnavailableDates)
      .set({
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        reason,
        updatedAt: sql`NOW()`
      })
      .where(eq(directorUnavailableDates.id, unavailableDateId))
      .returning();

    return res.status(200).json(updatedUnavailableDate);
  } catch (error) {
    console.error("Error updating unavailable date:", error);
    return res.status(500).json({ message: "Failed to update unavailable date" });
  }
}

// Delete an unavailable date range
export async function deleteUnavailableDate(req: Request, res: Response) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const directorId = parseInt(req.params.directorId);
    const unavailableDateId = parseInt(req.params.id);
    
    // Verify the user owns this director profile or is an admin
    if (req.user?.role !== 'admin') {
      const directorProfile = await db.query.directorProfiles.findFirst({
        where: and(
          eq(directorProfiles.id, directorId),
          eq(directorProfiles.userId, userId)
        )
      });

      if (!directorProfile) {
        return res.status(403).json({ message: "You don't have permission to access this resource" });
      }
    }

    // Check if the unavailable date exists
    const existingUnavailableDate = await db.query.directorUnavailableDates.findFirst({
      where: and(
        eq(directorUnavailableDates.id, unavailableDateId),
        eq(directorUnavailableDates.directorId, directorId)
      )
    });

    if (!existingUnavailableDate) {
      return res.status(404).json({ message: "Unavailable date not found" });
    }

    // Delete the unavailable date
    await db.delete(directorUnavailableDates)
      .where(eq(directorUnavailableDates.id, unavailableDateId));

    return res.status(200).json({ message: "Unavailable date deleted successfully" });
  } catch (error) {
    console.error("Error deleting unavailable date:", error);
    return res.status(500).json({ message: "Failed to delete unavailable date" });
  }
}