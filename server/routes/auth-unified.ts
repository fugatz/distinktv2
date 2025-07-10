import type { Express } from "express";

export function registerUnifiedAuthRoutes(app: Express) {
  // Unified user endpoint that normalizes both auth strategies
  app.get('/api/me', (req, res) => {
    if (!req.isAuthenticated() || !req.user) {
      return res.status(401).json({ user: null });
    }

    // Normalize user data from both auth strategies
    const user = req.user as any;
    
    // Create consistent user object shape
    const normalizedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name || user.first_name || null,
      profileImageUrl: user.profileImageUrl || user.profile_image_url || null,
      verified: user.verified || null,
      status: user.status || 'active',
      createdAt: user.createdAt,
      sessionToken: req.sessionID // Include session ID for Safari fallback
    };

    res.json({ user: normalizedUser });
  });

  // Also add the /api/auth/me endpoint for consistency with auth-provider
  app.get('/api/auth/me', async (req, res) => {
    try {
      console.log("🔍 /api/auth/me Debug - Session info:", {
        sessionId: req.sessionID,
        userId: req.session?.userId,
        sessionExists: !!req.session,
        cookies: req.headers.cookie ? 'Present' : 'Missing',
        cookieContent: req.headers.cookie
      });
      
      const userId = req.session.userId;
      
      if (!userId) {
        console.log("🔍 /api/auth/me Debug - No userId in session");
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const { storage } = await import("../storage");
      const user = await storage.getUserById(userId);
      
      if (!user || user.status === "archived") {
        console.log("🔍 /api/auth/me Debug - User not found or archived");
        return res.status(401).json({ message: "User not found or archived" });
      }
      
      console.log("🔍 /api/auth/me Debug - User found:", user.email);
      
      // Send back user without password
      const { password, ...userWithoutPassword } = user;
      return res.status(200).json(userWithoutPassword);
    } catch (error) {
      console.error("Error in /api/auth/me:", error);
      return res.status(500).json({ message: "Failed to get current user" });
    }
  });
}