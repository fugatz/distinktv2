import { Express } from "express";
import { storage } from "../storage";
import { isAuthenticated } from "../replitAuth";

export function registerAuthRoutes(app: Express) {
  // Get the current authenticated user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      // If we get here, the user is authenticated (via isAuthenticated middleware)
      const userId = req.user.claims.sub;
      const user = await storage.getReplitUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Return the user without sensitive information
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        role: user.role || null // Return null if no role is set yet
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Set the user's role after Replit authentication
  app.post("/api/auth/set-role", isAuthenticated, async (req: any, res) => {
    try {
      const { role } = req.body;
      
      // Validate role
      if (!role || !["client", "director"].includes(role)) {
        return res.status(400).json({ message: "Invalid role. Must be either 'client' or 'director'" });
      }
      
      // Get Replit user ID from session
      const userId = req.user.claims.sub;
      
      // Get existing user
      const existingUser = await storage.getReplitUser(userId);
      
      if (!existingUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if role is already set
      if (existingUser.role) {
        return res.status(400).json({ 
          message: "Role already set", 
          role: existingUser.role 
        });
      }
      
      // Update user role
      const updatedUser = await storage.updateReplitUserRole(userId, role);
      
      res.status(200).json({
        message: "Role set successfully",
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          profileImageUrl: updatedUser.profileImageUrl,
          role: updatedUser.role
        }
      });
    } catch (error) {
      console.error("Error setting user role:", error);
      res.status(500).json({ message: "Failed to set user role" });
    }
  });
}