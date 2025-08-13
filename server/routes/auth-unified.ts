import type { Express } from "express";

export function registerUnifiedAuthRoutes(app: Express) {
  // Fix authentication conflict: Use session-based auth instead of Passport.js
  app.get('/api/me', async (req, res) => {
    try {
      // Use session-based authentication (same logic as /api/auth/me)
      const userId = req.session.userId;
      
      if (!userId) {
        return res.status(401).json({ user: null });
      }
      
      // Get user from storage (import at top if needed)
      const { storage } = await import('../storage.js');
      const user = await storage.getUserById(userId);
      
      if (!user || user.status === "archived") {
        req.session.destroy(() => {});
        return res.status(401).json({ user: null });
      }
      
      // Send back user without password
      const { password, ...userWithoutPassword } = user;
      return res.status(200).json({ user: userWithoutPassword });
      
    } catch (error) {
      console.error('Error in /api/me:', error);
      return res.status(500).json({ user: null });
    }
  });
}