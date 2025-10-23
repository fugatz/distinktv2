import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as AppleStrategy } from "passport-apple";
import type { Express } from "express";
import { storage } from "./storage";
import { oneSignalUserSync } from "./services/onesignal-user-sync";

// Setup Google and Apple authentication
export function setupSocialProviders(app: Express) {
  // Configuration for Google OAuth
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
  const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
  
  // Callback URL resolution with explicit env var override
  // Priority: GOOGLE_CALLBACK_URL env var > localhost (true local dev) > distinkt.co (default)
  // True localhost: NODE_ENV=development AND no Replit environment vars
  const isLocalhost = process.env.NODE_ENV === 'development' && 
                      !process.env.REPLIT_DOMAINS && 
                      !process.env.REPL_SLUG;
  
  const CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL 
    ?? (isLocalhost 
      ? 'http://localhost:5000/auth/google/callback'
      : 'https://distinkt.co/auth/google/callback');
  
  console.log('🔧 Google OAuth Configuration:', {
    NODE_ENV: process.env.NODE_ENV,
    hasReplitVars: !!(process.env.REPLIT_DOMAINS || process.env.REPL_SLUG),
    isLocalhost,
    hasExplicitCallback: !!process.env.GOOGLE_CALLBACK_URL,
    callbackURL: CALLBACK_URL
  });

  // Configuration for Apple Sign In
  const APPLE_CLIENT_ID = process.env.APPLE_CLIENT_ID;
  const APPLE_TEAM_ID = process.env.APPLE_TEAM_ID;
  const APPLE_KEY_ID = process.env.APPLE_KEY_ID;
  const APPLE_PRIVATE_KEY = process.env.APPLE_PRIVATE_KEY;
  // Using distinkt.co as the primary domain for Apple auth
  const APPLE_CALLBACK_URL = 'https://distinkt.co/api/auth/apple/callback';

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
              console.log("✅ User exists but no password - allowing Google login");
              // User exists but no password means it was created via Google before
              return done(null, existingUser);
            }
            
            // Determine role from OAuth state (stored in session)
            let role: 'client' | 'director' | 'photographer' | 'editor' | 'creator' = 'client';
            
            // Try to get role from OAuth state
            // @ts-ignore - req is available in passport strategy context
            const req = arguments[arguments.length - 1];
            if (req?.session?.oauthState) {
              try {
                const stateRecord = await storage.getOAuthState(req.session.oauthState);
                if (stateRecord && stateRecord.additionalData && 'role' in stateRecord.additionalData) {
                  const stateRole = (stateRecord.additionalData as any).role;
                  if (['client', 'director', 'photographer', 'editor', 'creator'].includes(stateRole)) {
                    role = stateRole;
                    console.log("🎯 Using role from OAuth state:", role);
                  }
                  // Clean up used state
                  await storage.deleteOAuthState(req.session.oauthState);
                  delete req.session.oauthState;
                }
              } catch (error) {
                console.error("Error retrieving OAuth state:", error);
                // Continue with default role
              }
            }
            
            // No existing user found - create new Google user with determined role
            console.log("✨ Creating new user for Google account with role:", role);
            const user = await storage.createUser({
              email: email,
              name: profile.displayName || "Unknown",
              password: "", // Google users don't have passwords but field is required
              role: role, // Use role from OAuth state or default to 'client'
              profileImageUrl: profile.photos?.[0]?.value || null,
              verified: true, // Google accounts are pre-verified
              status: 'active',
              urlSlug: null,
              onesignalPlayerIds: null,
              onesignalExternalId: null,
              pushOptInStatus: false,
              pushOptInDate: null,
              lastNotificationSentAt: null,
              homeCityNormalized: null,
              homeCountryCode: null,
              onesignalSyncHash: null,
              onesignalLastSyncedAt: null,
              newsletterOptIn: false,
              jobAlertsOptIn: false,
              welcomeEventSentAt: null
            });
            console.log("✅ Created new user:", user);
            
            // Sync new Google user to OneSignal
            try {
              await oneSignalUserSync.syncUser({
                userId: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                language: 'en',
                isActive: true
              });
              console.log("✅ OneSignal sync complete for Google user:", user.email);
            } catch (onesignalError) {
              console.error("OneSignal sync failed for Google user:", onesignalError);
              // Don't fail OAuth if OneSignal fails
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
    
    // Google Auth Routes
    app.get(
      "/auth/google",
      async (req, res, next) => {
        console.log("🔗 Google Auth route hit! Host:", req.get('host'));
        console.log("🔗 Full URL:", req.url);
        console.log("🔗 Query params:", req.query);
        
        // Extract role from query parameter (director, photographer, editor, creator, client)
        const role = req.query.role as string | undefined;
        console.log("🔗 Requested role:", role);
        
        // Generate state token and store role in database
        if (role && ['client', 'director', 'photographer', 'editor', 'creator'].includes(role)) {
          const crypto = await import('crypto');
          const state = crypto.randomBytes(32).toString('hex');
          const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
          
          console.log("🔐 Storing OAuth state with role:", { state, role, expiresAt });
          
          // Store state in database with role
          await storage.createOAuthState({
            state,
            provider: 'google',
            creatorId: null,
            userId: null,
            additionalData: { role },
            expiresAt,
          });
          
          // Store state in session for passport to use
          req.session.oauthState = state;
          await new Promise((resolve, reject) => {
            req.session.save((err) => err ? reject(err) : resolve(undefined));
          });
        }
        
        next();
      },
      passport.authenticate("google", { scope: ["profile", "email"] })
    );
    
    app.get(
      "/auth/google/callback",
      (req, res, next) => {
        console.log("🔗 Google Auth callback route hit!");
        console.log("🔗 Query params:", req.query);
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
          
          // Log the user in with explicit session save
          req.login(user, (loginErr) => {
            if (loginErr) {
              console.log("❌ Login error:", loginErr);
              return res.redirect("/auth/login?error=google_auth_failed");
            }
            
            console.log("✅ User successfully logged in:", user);
            console.log("🔑 Session ID:", req.sessionID);
            console.log("🎭 User role:", user.role);
            
            // Force session save before redirect to ensure persistence
            req.session.save((saveErr) => {
              if (saveErr) {
                console.error("❌ Session save error:", saveErr);
              }
              
              // Check if the user has a role
              if (user.role) {
                console.log("➡️ User has role, redirecting to dashboard");
                // Redirect to appropriate dashboard based on role
                switch (user.role) {
                  case "director":
                    return res.redirect("/director/dashboard");
                  case "client":
                    return res.redirect("/client/");
                  case "photographer":
                    return res.redirect("/photographer/dashboard");
                  case "editor":
                    return res.redirect("/editor/dashboard");
                  case "creator":
                    return res.redirect("/creator/dashboard");
                  default:
                    return res.redirect("/");
                }
              } else {
                console.log("➡️ User has no role, redirecting to role selection");
                // Redirect to role selection page
                return res.redirect("/auth/select-role");
              }
            });
          });
        })(req, res, next);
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
            const email = profile.email;
            if (!email) {
              return done(new Error("No email provided from Apple account"), false);
            }
            
            // Check if we already have a user with this email
            let user = await storage.getUserByEmail(email);
            
            if (!user) {
              // First time login with Apple - create a new user record
              user = await storage.createUser({
                email: email,
                name: profile.name ? `${profile.name.firstName || ''} ${profile.name.lastName || ''}`.trim() : "Unknown",
                password: "", // Apple users don't have passwords but field is required
                role: "client", // Default role, can be changed later
                profileImageUrl: null, // Apple doesn't provide profile images
                verified: true, // Apple accounts are pre-verified
                status: 'active',
                urlSlug: null,
                onesignalPlayerIds: null,
                onesignalExternalId: null,
                pushOptInStatus: false,
                pushOptInDate: null,
                lastNotificationSentAt: null,
                homeCityNormalized: null,
                homeCountryCode: null,
                onesignalSyncHash: null,
                onesignalLastSyncedAt: null,
                newsletterOptIn: false,
                jobAlertsOptIn: false,
                welcomeEventSentAt: null
              });
              
              // Sync new Apple user to OneSignal
              try {
                await oneSignalUserSync.syncUser({
                  userId: user.id,
                  email: user.email,
                  role: user.role,
                  name: user.name,
                  language: 'en',
                  isActive: true
                });
                console.log("✅ OneSignal sync complete for Apple user:", user.email);
              } catch (onesignalError) {
                console.error("OneSignal sync failed for Apple user:", onesignalError);
                // Don't fail OAuth if OneSignal fails
              }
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
      (req, res, next) => {
        console.log("🍎 Apple Auth callback route hit!");
        passport.authenticate("apple", (err, user, info) => {
          if (err) {
            console.error("❌ Apple auth error:", err);
            return res.redirect("/auth/login?error=apple_auth_failed");
          }
          
          if (!user) {
            console.log("❌ No user returned from Apple auth");
            return res.redirect("/auth/login?error=apple_auth_failed");
          }
          
          // Use req.login() explicitly for Apple auth
          req.login(user, (loginErr) => {
            if (loginErr) {
              console.error("❌ Apple login error:", loginErr);
              return res.redirect("/auth/login?error=apple_auth_failed");
            }
            
            console.log("✅ Apple user successfully logged in:", user);
            
            // Force session save before redirect
            req.session.save((saveErr) => {
              if (saveErr) {
                console.error("❌ Apple session save error:", saveErr);
              }
              
              // Check if the user has a role
              if (user && user.role) {
                // Redirect to appropriate dashboard based on role
                switch (user.role) {
                  case "director":
                    return res.redirect("/director/dashboard");
                  case "client":
                    return res.redirect("/client/");
                  case "photographer":
                    return res.redirect("/photographer/dashboard");
                  case "editor":
                    return res.redirect("/editor/dashboard");
                  case "creator":
                    return res.redirect("/creator/dashboard");
                  default:
                    return res.redirect("/");
                }
              } else {
                // Redirect to role selection page
                return res.redirect("/auth/select-role");
              }
            });
          });
        })(req, res, next);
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
      
      if (!role || !["director", "client", "photographer", "editor", "creator"].includes(role)) {
        console.log("❌ Invalid role provided:", role);
        return res.status(400).json({ message: "Invalid role" });
      }
      
      const user = req.user as any;
      console.log("👤 Current user:", user);
      
      // Update the user's role using standard storage methods
      await storage.updateUser(user.id, { role });
      
      // Update the session with the new role
      user.role = role;
      
      // Determine redirect URL based on role
      let redirectTo = "/";
      switch (role) {
        case "director":
          redirectTo = "/director/dashboard";
          break;
        case "client":
          redirectTo = "/client/";
          break;
        case "photographer":
          redirectTo = "/photographer/dashboard";
          break;
        case "editor":
          redirectTo = "/editor/dashboard";
          break;
        case "creator":
          redirectTo = "/creator/dashboard";
          break;
      }
      
      // Force session save for PostgreSQL persistence
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("❌ Session save error after role update:", saveErr);
          return res.status(500).json({ message: "Session save failed" });
        }
        
        console.log("✅ Session saved successfully after role update");
        return res.status(200).json({ 
          success: true, 
          redirectTo
        });
      });
    } catch (error) {
      console.error("Error setting provider user role:", error);
      return res.status(500).json({ message: "Server error" });
    }
  });
}