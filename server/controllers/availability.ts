import { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { insertAvailabilityCheckSchema } from "@shared/schema";

// Get availability checks for a project
export async function getAvailabilityChecks(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const checks = await storage.getAvailabilityChecksByProject(projectId);
    res.json(checks);
  } catch (error) {
    console.error("Error fetching availability checks:", error);
    res.status(500).json({ error: "Failed to fetch availability checks" });
  }
}

// Create availability check for directors
export async function createAvailabilityCheck(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const { directorIds, role = "director", message, responseDeadlineHours = 48 } = req.body;
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    if (!Array.isArray(directorIds) || directorIds.length === 0) {
      return res.status(400).json({ error: "Director IDs are required" });
    }

    const responseDeadline = new Date();
    responseDeadline.setHours(responseDeadline.getHours() + responseDeadlineHours);

    const checks = [];
    for (const directorId of directorIds) {
      const checkData = {
        projectId,
        directorId: parseInt(directorId),
        role,
        status: "pending" as const,
        message,
        responseDeadline,
        requestSentAt: new Date(),
      };

      const check = await storage.createAvailabilityCheck(checkData);
      checks.push(check);
    }

    res.status(201).json(checks);
  } catch (error) {
    console.error("Error creating availability checks:", error);
    res.status(500).json({ error: "Failed to create availability checks" });
  }
}

// Update availability check status
export async function updateAvailabilityCheck(req: Request, res: Response) {
  try {
    const checkId = parseInt(req.params.checkId);
    const { status, directorResponse } = req.body;
    
    if (isNaN(checkId)) {
      return res.status(400).json({ error: "Invalid check ID" });
    }

    const statusSchema = z.enum(["pending", "available", "unavailable", "no_response"]);
    const validatedStatus = statusSchema.parse(status);

    const updateData: any = {
      status: validatedStatus,
      updatedAt: new Date(),
    };

    if (directorResponse) {
      updateData.directorResponse = directorResponse;
      updateData.responseReceivedAt = new Date();
    }

    const check = await storage.updateAvailabilityCheck(checkId, updateData);
    res.json(check);
  } catch (error) {
    console.error("Error updating availability check:", error);
    res.status(500).json({ error: "Failed to update availability check" });
  }
}

// Send availability reminders
export async function sendAvailabilityReminders(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    // Get pending availability checks that haven't been reminded recently
    const checks = await storage.getAvailabilityChecksByProject(projectId);
    const pendingChecks = checks.filter(check => 
      check.status === "pending" && 
      (!check.lastReminderSent || 
       new Date().getTime() - new Date(check.lastReminderSent).getTime() > 24 * 60 * 60 * 1000) // 24 hours
    );

    if (pendingChecks.length === 0) {
      return res.json({ message: "No reminders needed" });
    }

    // Update reminder timestamps
    for (const check of pendingChecks) {
      await storage.updateAvailabilityCheck(check.id, {
        remindersSent: (check.remindersSent || 0) + 1,
        lastReminderSent: new Date(),
      });
    }

    res.json({ 
      message: `Reminders sent to ${pendingChecks.length} directors`,
      count: pendingChecks.length 
    });
  } catch (error) {
    console.error("Error sending reminders:", error);
    res.status(500).json({ error: "Failed to send reminders" });
  }
}

// Generate client shortlist from available directors
export async function generateClientShortlist(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    // Get all availability checks for this project
    const checks = await storage.getAvailabilityChecksByProject(projectId);
    
    // Filter for available directors
    const availableDirectors = checks.filter(check => check.status === "available");
    
    if (availableDirectors.length === 0) {
      return res.status(400).json({ error: "No directors are currently available" });
    }

    // Create client shortlist entries from available directors
    const shortlistEntries = [];
    for (const check of availableDirectors) {
      const entry = await storage.addToShortlist({
        projectId,
        directorId: check.directorId,
        matchScore: null, // Will be populated from AI matching data if available
        selected: false,
        availabilityConfirmed: true,
        availabilityConfirmedAt: check.responseReceivedAt,
      });
      shortlistEntries.push(entry);
    }

    res.status(201).json({
      message: `Client shortlist created with ${shortlistEntries.length} available directors`,
      shortlist: shortlistEntries
    });
  } catch (error) {
    console.error("Error generating client shortlist:", error);
    res.status(500).json({ error: "Failed to generate client shortlist" });
  }
}