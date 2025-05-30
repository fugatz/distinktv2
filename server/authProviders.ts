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
  // Dynamic callback URL based on environment
  const isDevelopment = process.env.NODE_ENV === 'development';
  const CALLBACK_URL = isDevelopment 
    ? 'http://localhost:5000/auth/google/callback'
    : 'https://distinkt.co/auth/google/callback';

  // Configuration for Apple Sign In
  const APPLE_CLIENT_ID = process.env.APPLE_CLIENT_ID;
  const APPLE_TEAM_ID = process.env.APPLE_TEAM_ID;
  const APPLE_KEY_ID = process.env.APPLE_KEY_ID;
  const APPLE_PRIVATE_KEY = process.env.APPLE_PRIVATE_KEY;
  // Using distinkt.co as the primary domain for Apple auth
  const APPLE_CALLBACK_URL = 'https://distinkt.co/api/auth/apple/callback';

  // Set up Google Strategy if credentials are provided
  // TEMPORARILY DISABLED TO FIX DOUBLE AUTHENTICATION ISSUE
  if (false && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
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
            // Get email from Google profile
            const email = profile.emails?.[0]?.value;
            
            console.log("🔍 GOOGLE AUTH DEBUG:");
            console.log("📧 Google account email:", email);
            console.log("👤 Google profile ID:", profile.id);
            
            if (!email) {
              console.log("❌ No email provided from Google account");
              return done(new Error("No email provided from Google account"), false);
            }
            
            // First check if there's an existing traditional account with this email
            console.log("🔍 Checking for existing traditional user...");
            const existingUser = await storage.getUserByEmail(email);
            console.log("🔍 Traditional user lookup result:", existingUser ? "FOUND" : "NOT FOUND");
            
            if (existingUser) {
              console.log("⚠️ Found existing user:", existingUser);
              // Only show existing account error if the user has a password (traditional account)
              if (existingUser.password) {
                console.log("❌ User has password - showing existing account error");
                return done(null, false, { 
                  message: "existing_account",
                  email: email
                });
              }
              console.log("✅ User exists but no password - proceeding");
            }
            
            // Check if we already have this Google user
            console.log("🔍 Checking for existing Google provider user...");
            let user = await storage.getProviderUser("google", profile.id);
            console.log("🔍 Google provider user lookup result:", user ? "FOUND" : "NOT FOUND");
            
            if (!user) {
              console.log("✨ Creating new Google provider user...");
              // First time login with Google - create a new user record
              user = await storage.upsertProviderUser({
                provider: "google",
                providerId: profile.id,
                email: email,
                firstName: profile.name?.givenName || null,
                lastName: profile.name?.familyName || null,
                profileImageUrl: profile.photos?.[0]?.value || null,
                createdAt: new Date(),
                updatedAt: new Date(),
                role: null, // Will be set during role selection flow
              });
              console.log("✅ Created new user:", user);
            } else {
              console.log("✅ Using existing Google user:", user);
            }
            
            console.log("🎉 Google auth successful - returning user");
            return done(null, user);
          } catch (error) {
            console.error("Error in Google auth strategy:", error);
            return done(error as Error);
          }
        }
      )
    );
    
    // Google Auth Routes - TEMPORARILY DISABLED
    app.get("/auth/google", (req, res) => {
      res.status(403).json({ error: "Google OAuth temporarily disabled" });
    });
    
    app.get("/auth/google/callback", (req, res) => {
      res.status(403).json({ error: "Google OAuth temporarily disabled" });
    });
    
    /*
    app.get(
      "/auth/google",
      passport.authenticate("google", { scope: ["profile", "email"] })
    );
    
    app.get(
      "/auth/google/callback",
      (req, res, next) => {
        passport.authenticate("google", (err, user, info) => {
          if (err) {
            return res.redirect("/auth/login?error=google_auth_failed");
          }
          
          // Check if we found an existing traditional account
          if (!user && info && info.message === "existing_account") {
            return res.redirect(`/auth/login?error=existing_account&email=${encodeURIComponent(info.email)}`);
          }
          
          if (!user) {
            return res.redirect("/auth/login?error=google_auth_failed");
          }
          
          // Log the user in
          req.login(user, (loginErr) => {
            if (loginErr) {
              console.log("❌ Login error:", loginErr);
              return res.redirect("/auth/login?error=google_auth_failed");
            }
            
            console.log("✅ User successfully logged in:", user);
            console.log("🔑 Session ID:", req.sessionID);
            console.log("🎭 User role:", user.role);
            
            // Check if the user has a role
            if (user.role) {
              console.log("➡️ User has role, redirecting to dashboard");
              // Redirect to appropriate dashboard based on role
              if (user.role === "director") {
                return res.redirect("/director/dashboard");
              } else if (user.role === "client") {
                return res.redirect("/client/dashboard");
              } else {
                return res.redirect("/");
              }
            } else {
              console.log("➡️ User has no role, redirecting to role selection");
              // Redirect to role selection page
              return res.redirect("/auth/select-role");
            }
          });
        })(req, res, next);
      }
    );
    */
    
    console.log("Google authentication temporarily disabled");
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
      "/auth/apple",
      passport.authenticate("apple", { scope: ["name", "email"] })
    );
    
    app.get(
      "/auth/apple/callback",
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
      console.log("🎯 SET ROLE REQUEST:");
      console.log("📝 Request body:", req.body);
      console.log("🔐 Is authenticated:", req.isAuthenticated());
      console.log("👤 User session:", req.user);
      
      if (!req.isAuthenticated()) {
        console.log("❌ User not authenticated - redirecting to login");
        return res.status(401).json({ message: "Not authenticated" });
      }
      
      const { role } = req.body;
      console.log("🎭 Requested role:", role);
      
      if (!role || !["director", "client"].includes(role)) {
        console.log("❌ Invalid role provided:", role);
        return res.status(400).json({ message: "Invalid role" });
      }
      
      const user = req.user as any;
      console.log("👤 Current user:", user);
      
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