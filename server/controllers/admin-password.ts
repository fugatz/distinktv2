import { Request, Response } from "express";
import { storage } from "../storage";
import * as bcrypt from "bcrypt";
import { z } from "zod";

// Validation schema for password change
const changeAdminPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
  confirmPassword: z.string().min(1, "Password confirmation is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export async function changeAdminPassword(req: Request, res: Response) {
  try {
    // Ensure user is authenticated and is admin
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: "Only admin users can change admin password" 
      });
    }

    // Validate request data
    const { currentPassword, newPassword } = changeAdminPasswordSchema.parse(req.body);
    
    // Get current admin user
    const adminUser = await storage.getUserById(req.user.id);
    if (!adminUser) {
      return res.status(404).json({ message: "Admin user not found" });
    }
    
    // Verify current password
    const passwordMatch = await bcrypt.compare(currentPassword, adminUser.password);
    if (!passwordMatch) {
      return res.status(400).json({ 
        message: "Current password is incorrect" 
      });
    }
    
    // Hash new password
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    
    // Update password
    await storage.updateUser(adminUser.id, { 
      password: hashedPassword 
    });
    
    console.log(`🔐 Admin password changed successfully for user ${adminUser.id} (${adminUser.email})`);
    
    return res.status(200).json({ 
      message: "Admin password updated successfully" 
    });
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    
    console.error("Error changing admin password:", error);
    return res.status(500).json({ 
      message: "Failed to change password" 
    });
  }
}

export async function updateAdminUser(req: Request, res: Response) {
  try {
    // Ensure user is authenticated and is admin
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ 
        message: "Only admin users can update admin profile" 
      });
    }

    const adminId = req.user.id;
    const updateData = { ...req.body };
    
    // If password is being updated, hash it
    if (updateData.password) {
      updateData.password = bcrypt.hashSync(updateData.password, 10);
    }
    
    // Prevent role changes through this endpoint for security
    delete updateData.role;
    delete updateData.status;
    
    const updatedUser = await storage.updateUser(adminId, updateData);
    
    // Remove password from response
    const { password, ...userResponse } = updatedUser;
    
    console.log(`🔐 Admin user profile updated successfully for user ${adminId}`);
    
    return res.status(200).json(userResponse);
    
  } catch (error) {
    console.error("Error updating admin user:", error);
    return res.status(500).json({ 
      message: "Failed to update admin profile" 
    });
  }
}