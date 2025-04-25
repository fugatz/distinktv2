import { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

/**
 * Get all users (admin only)
 */
export async function getAllUsers(req: Request, res: Response) {
  try {
    const users = await storage.getAllUsers();
    return res.status(200).json(users);
  } catch (error) {
    console.error("Error getting users:", error);
    return res.status(500).json({ message: "Failed to get users" });
  }
}

/**
 * Get a user by ID (admin only)
 */
export async function getUserById(req: Request, res: Response) {
  try {
    const schema = z.object({
      id: z.coerce.number()
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { id } = result.data;
    const user = await storage.getUser(id);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    return res.status(200).json(user);
  } catch (error) {
    console.error("Error getting user:", error);
    return res.status(500).json({ message: "Failed to get user" });
  }
}

/**
 * Update a user (admin only)
 */
export async function updateUser(req: Request, res: Response) {
  try {
    const idSchema = z.object({
      id: z.coerce.number()
    });
    
    const userSchema = z.object({
      name: z.string().optional(),
      email: z.string().email().optional(),
      role: z.enum(["client", "director", "admin"]).optional(),
      verified: z.boolean().optional(),
      profileImageUrl: z.string().nullable().optional(),
    });
    
    const idResult = idSchema.safeParse(req.params);
    const userResult = userSchema.safeParse(req.body);
    
    if (!idResult.success) {
      return res.status(400).json({ 
        error: fromZodError(idResult.error).message
      });
    }
    
    if (!userResult.success) {
      return res.status(400).json({ 
        error: fromZodError(userResult.error).message
      });
    }
    
    const { id } = idResult.data;
    const userData = userResult.data;
    
    const user = await storage.getUser(id);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const updatedUser = await storage.updateUser(id, userData);
    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error updating user:", error);
    return res.status(500).json({ message: "Failed to update user" });
  }
}

/**
 * Delete a user (admin only)
 */
export async function deleteUser(req: Request, res: Response) {
  try {
    const schema = z.object({
      id: z.coerce.number()
    });
    
    const result = schema.safeParse(req.params);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    const { id } = result.data;
    const user = await storage.getUser(id);
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    await storage.deleteUser(id);
    return res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    return res.status(500).json({ message: "Failed to delete user" });
  }
}

/**
 * Get admin dashboard statistics
 */
export async function getDashboardStats(req: Request, res: Response) {
  try {
    // In a real implementation, this would pull from the database or analytics service
    const stats = {
      users: {
        total: 125,
        byRole: {
          clients: 75,
          directors: 45,
          admins: 5
        },
        newThisMonth: 18
      },
      projects: {
        total: 42,
        byStatus: {
          draft: 8,
          matching: 12,
          shortlisting: 10,
          selection: 7,
          completed: 5
        },
        newThisMonth: 14
      },
      analytics: {
        averageProjectValue: 15000,
        averageMatchScore: 0.82,
        projectCompletionRate: 0.76,
        userRetention: [
          { week: "Week 1", retention: 0.92 },
          { week: "Week 2", retention: 0.85 },
          { week: "Week 3", retention: 0.78 },
          { week: "Week 4", retention: 0.72 }
        ],
        conversionRates: [
          { name: "Visit to Register", rate: 0.12 },
          { name: "Register to Project", rate: 0.38 },
          { name: "Project to Completion", rate: 0.76 }
        ]
      },
      tags: {
        totalCount: 87,
        byCategory: {
          style: 32,
          industry: 25,
          experience: 8,
          specialties: 22
        }
      }
    };
    
    return res.status(200).json(stats);
  } catch (error) {
    console.error("Error getting dashboard stats:", error);
    return res.status(500).json({ message: "Failed to get dashboard statistics" });
  }
}

/**
 * Get admin settings
 */
export async function getSettings(req: Request, res: Response) {
  try {
    // Mock settings - in a real implementation, these would come from the database
    const settings = {
      siteSettings: {
        siteName: "Distinkt.co",
        maintenanceMode: false,
        registrationEnabled: true,
      },
      matchingSettings: {
        minMatchScore: 0.5,
        defaultResultLimit: 10,
        autoShortlistCount: 5,
      },
      emailSettings: {
        notificationsEnabled: true,
        welcomeEmailEnabled: true,
        matchEmailEnabled: true,
      }
    };
    
    return res.status(200).json(settings);
  } catch (error) {
    console.error("Error getting admin settings:", error);
    return res.status(500).json({ message: "Failed to get admin settings" });
  }
}

/**
 * Update admin settings
 */
export async function updateSettings(req: Request, res: Response) {
  try {
    const settingsSchema = z.object({
      siteSettings: z.object({
        siteName: z.string().optional(),
        maintenanceMode: z.boolean().optional(),
        registrationEnabled: z.boolean().optional(),
      }).optional(),
      matchingSettings: z.object({
        minMatchScore: z.number().min(0).max(1).optional(),
        defaultResultLimit: z.number().min(1).max(50).optional(),
        autoShortlistCount: z.number().min(1).max(20).optional(),
      }).optional(),
      emailSettings: z.object({
        notificationsEnabled: z.boolean().optional(),
        welcomeEmailEnabled: z.boolean().optional(),
        matchEmailEnabled: z.boolean().optional(),
      }).optional(),
    });
    
    const result = settingsSchema.safeParse(req.body);
    
    if (!result.success) {
      return res.status(400).json({ 
        error: fromZodError(result.error).message
      });
    }
    
    // Mock update - in a real implementation, this would update a database
    // For now, just echo back the settings that would have been saved
    return res.status(200).json({
      ...result.data,
      message: "Settings updated successfully"
    });
  } catch (error) {
    console.error("Error updating admin settings:", error);
    return res.status(500).json({ message: "Failed to update admin settings" });
  }
}