import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as AppleStrategy } from "passport-apple";
import type { Express } from "express";
import { storage } from "./storage";

// Setup Google and Apple authentication
export function setupSocialProviders(app: Express) {
  // Configuration for Google OAuth
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
  const CALLBACK_URL = process.env.REPLIT_DOMAINS 
    ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}/api/auth/google/callback`
    : 'http://localhost:5000/api/auth/google/callback';

  // Configuration for Apple Sign In
  const APPLE_CLIENT_ID = process.env.APPLE_CLIENT_ID;
  const APPLE_TEAM_ID = process.env.APPLE_TEAM_ID;
  const APPLE_KEY_ID = process.env.APPLE_KEY_ID;
  const APPLE_PRIVATE_KEY = process.env.APPLE_PRIVATE_KEY;
  const APPLE_CALLBACK_URL = process.env.REPLIT_DOMAINS 
    ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}/api/auth/apple/callback`
    : 'http://localhost:5000/api/auth/apple/callback';

  // Set up Google Strategy if credentials are provided
  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: GOOGLE_CLIENT_ID,
          clientSecret: GOOGLE_CLIENT_SECRET,
          callbackURL: CALLBACK_URL,
          scope: ["profile", "email"],
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Check if we already have this Google user
            let user = await storage.getProviderUser("google", profile.id);
            
            if (!user) {
              // First time login with Google - create a new user record
              user = await storage.upsertProviderUser({
                provider: "google",
                providerId: profile.id,
                email: profile.emails?.[0]?.value || null,
                firstName: profile.name?.givenName || null,
                lastName: profile.name?.familyName || null,
                profileImageUrl: profile.photos?.[0]?.value || null,
                createdAt: new Date(),
                updatedAt: new Date(),
                role: null, // Will be set during role selection flow
              });
            }
            
            return done(null, user);
          } catch (error) {
            console.error("Error in Google auth strategy:", error);
            return done(error as Error);
          }
        }
      )
    );
    
    // Google Auth Routes
    app.get(
      "/api/auth/google",
      passport.authenticate("google", { scope: ["profile", "email"] })
    );
    
    app.get(
      "/api/auth/google/callback",
      passport.authenticate("google", { 
        failureRedirect: "/auth/login?error=google_auth_failed",
        session: true 
      }),
      (req, res) => {
        // Check if the user has a role
        const user = req.user as any;
        if (user && user.role) {
          // Redirect to appropriate dashboard based on role
          if (user.role === "director") {
            res.redirect("/director/dashboard");
          } else if (user.role === "client") {
            res.redirect("/client/dashboard");
          } else {
            res.redirect("/");
          }
        } else {
          // Redirect to role selection page
          res.redirect("/auth/select-role");
        }
      }
    );
    
    console.log("Google authentication initialized");
  } else {
    console.log("Google auth credentials not provided. Google auth will not work.");
  }
  
  // Set up Apple Strategy if credentials are provided
  if (APPLE_CLIENT_ID && APPLE_TEAM_ID && APPLE_KEY_ID && APPLE_PRIVATE_KEY) {
    passport.use(
      new AppleStrategy(
        {
          clientID: APPLE_CLIENT_ID,
          teamID: APPLE_TEAM_ID,
          keyID: APPLE_KEY_ID,
          privateKeyString: APPLE_PRIVATE_KEY,
          callbackURL: APPLE_CALLBACK_URL,
          scope: ["name", "email"],
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            // Check if we already have this Apple user
            let user = await storage.getProviderUser("apple", profile.id);
            
            if (!user) {
              // First time login with Apple - create a new user record
              user = await storage.upsertProviderUser({
                provider: "apple",
                providerId: profile.id,
                email: profile.email || null,
                firstName: profile.name?.firstName || null,
                lastName: profile.name?.lastName || null,
                profileImageUrl: null, // Apple doesn't provide profile images
                createdAt: new Date(),
                updatedAt: new Date(),
                role: null, // Will be set during role selection flow
              });
            }
            
            return done(null, user);
          } catch (error) {
            console.error("Error in Apple auth strategy:", error);
            return done(error as Error);
          }
        }
      )
    );
    
    // Apple Auth Routes
    app.get(
      "/api/auth/apple",
      passport.authenticate("apple", { scope: ["name", "email"] })
    );
    
    app.get(
      "/api/auth/apple/callback",
      passport.authenticate("apple", { 
        failureRedirect: "/auth/login?error=apple_auth_failed",
        session: true 
      }),
      (req, res) => {
        // Check if the user has a role
        const user = req.user as any;
        if (user && user.role) {
          // Redirect to appropriate dashboard based on role
          if (user.role === "director") {
            res.redirect("/director/dashboard");
          } else if (user.role === "client") {
            res.redirect("/client/dashboard");
          } else {
            res.redirect("/");
          }
        } else {
          // Redirect to role selection page
          res.redirect("/auth/select-role");
        }
      }
    );
    
    console.log("Apple authentication initialized");
  } else {
    console.log("Apple auth credentials not provided. Apple auth will not work.");
  }
  
  // Route for updating user role after OAuth authentication
  app.post("/api/auth/provider/set-role", async (req, res) => {
    try {
      if (!req.isAuthenticated()) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { role } = req.body;
      if (!role || !["director", "client"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      
      const user = req.user as any;
      
      // Update the user's role based on the provider type
      if (user.provider === "google" || user.provider === "apple") {
        await storage.updateProviderUserRole(user.id, role);
        
        // Update the session with the new role
        user.role = role;
        
        return res.status(200).json({ 
          success: true, 
          redirectTo: role === "director" ? "/director/dashboard" : "/client/dashboard"
        });
      } else {
        return res.status(400).json({ message: "Invalid provider" });
      }
    } catch (error) {
      console.error("Error setting provider user role:", error);
      return res.status(500).json({ message: "Server error" });
    }
  });
}