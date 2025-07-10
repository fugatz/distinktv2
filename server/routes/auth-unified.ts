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
}