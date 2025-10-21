import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as AppleStrategy } from "passport-apple";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { User } from "../shared/schema";
import MemoryStore from "memorystore";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
// Remove duplicate import - using local comparePasswords function

declare global {
  namespace Express {
    interface User {
      id: number;
      email: string;
      name: string;
      role: "director" | "photographer" | "editor" | "creator" | "client" | "admin" | "team_member";
    }
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string): Promise<{ match: boolean; method: 'bcrypt' | 'scrypt' | 'plaintext' | 'unknown' }> {
  // Check if the stored password has the expected format
  if (!stored) {
    console.error("Empty stored password provided");
    return { match: false, method: 'unknown' };
  }

  try {
    // Debug logging
    console.log(`Comparing password for stored format: ${stored.substring(0, 10)}...`);
    
    // Check for bcrypt format (starts with $2b$ or $2a$)
    if (stored.startsWith("$2b$") || stored.startsWith("$2a$")) {
      console.log("Using bcrypt comparison");
      const match = await bcrypt.compare(supplied, stored);
      return { match, method: 'bcrypt' };
    }
    
    // Try scrypt format (contains dot separator)
    if (stored.includes(".")) {
      const [hashed, salt] = stored.split(".");
      
      // Validate that both hashed part and salt exist and are valid hex
      if (hashed && salt && /^[0-9a-f]+$/i.test(hashed) && /^[0-9a-f]+$/i.test(salt)) {
        try {
          const hashedBuf = Buffer.from(hashed, "hex");
          const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
          
          // Verify buffers are the expected length
          if (hashedBuf.length === 64 && suppliedBuf.length === 64) {
            const match = timingSafeEqual(hashedBuf, suppliedBuf);
            console.log("Using scrypt comparison");
            return { match, method: 'scrypt' };
          }
        } catch (scryptError) {
          // Scrypt verification failed, will fall through to plaintext check
          console.log("Scrypt verification failed, trying plaintext comparison");
        }
      }
    }
    
    // Legacy plaintext password - direct comparison
    console.log("Using plaintext comparison");
    const match = supplied === stored;
    return { match, method: 'plaintext' };
    
  } catch (error) {
    console.error("Error comparing passwords:", error);
    return { match: false, method: 'unknown' };
  }
}

export function setupAuth(app: Express) {
  // Initialize Safari session store for Replit environments
  if (!global.safariSessionStore) {
    global.safariSessionStore = {};
  }
  
  // Use PostgreSQL session store for production persistence
  let sessionStore;
  
  if (process.env.DATABASE_URL) {
    // PostgreSQL session store for production
    const PgSession = connectPgSimple(session);
    const pgPool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    });
    
    sessionStore = new PgSession({
      pool: pgPool,
      tableName: 'sessions', // Match the existing schema table name
      createTableIfMissing: false, // Table already exists in schema
      pruneSessionInterval: 60 * 15 // Clean up expired sessions every 15 minutes
    });
    
    console.log("✅ Using PostgreSQL session store for production");
  } else {
    // Fallback to memory store for development
    const MemStore = MemoryStore(session);
    sessionStore = new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
    
    console.log("⚠️ Using memory session store - sessions won't persist across restarts");
  }
  
  // Detect production: check NODE_ENV OR if running on distinkt.co
  const isDistinkt = process.env.REPLIT_DOMAINS?.includes("distinkt.co") || 
                     process.env.REPL_SLUG === "distinkt";
  const isProd = process.env.NODE_ENV === "production" || isDistinkt;
  
  const isReplit = process.env.APP_HOST?.endsWith(".replit.dev") || 
                   process.env.REPLIT_DEV_DOMAIN?.endsWith(".replit.dev");
  const isLocal = process.env.APP_HOST === "localhost";

  // Always use secure cookies unless explicitly on localhost
  const useSecureCookies = !isLocal;

  // Log environment detection for debugging
  console.log("🔧 Environment Detection:", {
    isProd,
    isDistinkt,
    isReplit,
    isLocal,
    NODE_ENV: process.env.NODE_ENV,
    REPL_SLUG: process.env.REPL_SLUG,
    REPLIT_DOMAINS: process.env.REPLIT_DOMAINS,
    cookieDomain: isProd ? ".distinkt.co" : "none",
    cookieSecure: useSecureCookies
  });

  // Trust proxy for proper secure cookie handling
  app.set("trust proxy", 1);

  // Session settings with proper security
  const sessionSettings: session.SessionOptions = {
    name: "sid", // Standardized session cookie name
    secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false, // Don't create session until something stored
    store: sessionStore,
    cookie: {
      httpOnly: true,
      sameSite: "none", // Required for OAuth flows (cross-site redirects from TikTok, YouTube, etc.)
      secure: useSecureCookies, // Secure cookies for all HTTPS (prod + replit dev)
      domain: isProd ? ".distinkt.co" : undefined, // Set domain only for live site
      path: "/",
      maxAge: 24 * 60 * 60 * 1000
    },
    rolling: true // Extend session on each request
  };

  app.set("trust proxy", 1); // Required for secure cookies behind proxy/CDN
  
  // Add session debugging middleware for live site issues
  app.use((req, res, next) => {
    // Only log authentication-related requests to reduce noise
    if (req.path.includes('/api/auth') || req.path.includes('/api/me') || req.path.includes('/login')) {
      console.log(`🔍 Session Debug [${req.method} ${req.path}]:`, {
        sessionId: req.sessionID?.substring(0, 20) + '...',
        hasSession: !!req.session,
        sessionUserId: req.session?.userId,
        passportUser: (req.session as any)?.passport?.user,
        cookies: Object.keys(req.cookies || {}).join(', ') || 'none',
        userAgent: req.get('User-Agent')?.includes('Chrome') ? 'Chrome' : req.get('User-Agent')?.includes('Safari') ? 'Safari' : 'Other',
        host: req.get('host'),
        origin: req.get('origin'),
        referer: req.get('referer')
      });
    }
    next();
  });
  
  app.use(session(sessionSettings));
  
  // Minimal session debugging - only for critical issues
  app.use((req, res, next) => {
    // Only log for authentication issues, not every request
    if (req.path.includes('/api/auth') || (req.session?.userId && !req.user && req.path.includes('/api/'))) {
      console.log(`🔧 Auth Debug [${req.method} ${req.path}]:`, {
        sessionId: req.sessionID?.substring(0, 20),
        userId: req.session?.userId,
        isAuthenticated: req.isAuthenticated?.()
      });
    }
    next();
  });
  
  // Force session creation middleware for live site
  app.use((req, res, next) => {
    if (!req.session) {
      console.error("🚨 CRITICAL: Session not created by express-session middleware");
      return res.status(500).json({ error: "Session initialization failed" });
    }
    
    if (!req.sessionID) {
      console.error("🚨 CRITICAL: SessionID not generated");
      return res.status(500).json({ error: "SessionID generation failed" });
    }
    
    // Force session save to ensure persistence
    if (req.path.includes('/api/login') && req.method === 'POST') {
      req.session.save((err) => {
        if (err) {
          console.error("🚨 Session save error before login:", err);
        }
        next();
      });
    } else {
      next();
    }
  });
  
  app.use(passport.initialize());
  app.use(passport.session());

  // Passport serialization - CRITICAL for session persistence
  passport.serializeUser((user, done) => {
    console.log("🔄 Serializing user ID:", user.id);
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    let attempts = 0;
    const maxAttempts = 2;
    
    while (attempts < maxAttempts) {
      attempts++;
      try {
        console.log("🔍 Deserializing user with ID:", id, attempts > 1 ? `(attempt ${attempts})` : "");
        const user = await storage.getUserById(id);
        console.log("🔍 Deserialize result:", user ? `Found user: ${user.email}` : "No user found");
        
        if (user) {
          return done(null, user as Express.User);
        } else {
          console.log("❌ deserializeUser: No user found for ID:", id);
          return done(null, false);
        }
      } catch (error: any) {
        console.error(`❌ Error deserializing user (attempt ${attempts}/${maxAttempts}):`, error.message);
        
        // Check if this is a database connection issue that might be transient
        const isTransientError = 
          error.message?.includes('Database operation failed after') ||
          error.message?.includes('connection terminated') ||
          error.message?.includes('timeout') ||
          error.code === '57P01' ||
          error.code === '57P02' ||
          error.code === '57P03';
        
        if (isTransientError && attempts < maxAttempts) {
          console.log("🔄 Transient database error detected, retrying user deserialization...");
          // Short delay before retry
          await new Promise(resolve => setTimeout(resolve, 500));
          continue;
        }
        
        // For non-transient errors or max attempts reached, don't pass error to passport
        // This prevents the entire authentication middleware from breaking
        console.error("❌ User deserialization failed definitively, treating as unauthenticated");
        return done(null, false);
      }
    }
  });

  passport.use(
    new LocalStrategy({
      usernameField: 'email',
      passwordField: 'password'
    }, async (email, password, done) => {
      try {
        const user = await storage.getUserByEmail(email);
        if (!user) {
          console.log("User not found with email:", email);
          return done(null, false);
        }
        
        // Debug password verification
        console.log("🔑 Password verification for", email, "- stored format:", user.password?.substring(0, 10) + "...");
        
        // Use unified comparePasswords function for all password types
        const passwordResult = await comparePasswords(password, user.password);
        
        if (!passwordResult.match) {
          console.log("Invalid password for user:", email);
          return done(null, false);
        }
        
        console.log(`🔑 Password verified using method: ${passwordResult.method}`);
        
        // AUTO-REHASH legacy plain-text passwords to bcrypt
        if (passwordResult.method === 'plaintext') {
          console.log("⚠️ SECURITY REMEDIATION: Legacy plain-text password detected for user:", email);
          try {
            const bcryptHash = await bcrypt.hash(password, 10);
            await storage.updateUser(user.id, { password: bcryptHash });
            console.log("✅ SECURITY REMEDIATION: Auto-rehashed plain-text password to bcrypt for user:", user.id);
            
            // Update user object for this session
            user.password = bcryptHash;
          } catch (rehashError) {
            console.error("❌ SECURITY REMEDIATION FAILED: Could not rehash password for user:", user.id, rehashError);
            // Continue with login - the password was valid, just couldn't upgrade it
          }
        }
        
        // Check if user email is verified
        if (!user.verified) {
          console.log(`🔑 Login blocked - User ${email} not verified`);
          return done(null, false, { message: "Please verify your email address before logging in" });
        }
        
        console.log(`✅ Password and verification check passed for user: ${email}`);
        return done(null, user as Express.User);
      } catch (error) {
        console.error("Error in login process:", error);
        return done(error as Error);
      }
    }),
  );



  // Enhanced admin setup with security improvements
  let adminSetupComplete = false;
  let adminSetupRetryCount = 0;
  const MAX_RETRY_ATTEMPTS = 3;
  
  const setupAdmin = async () => {
    if (adminSetupComplete) return;
    
    // Check if admin setup is enabled
    const adminSetupEnabled = process.env.ADMIN_SETUP_ENABLED === 'true';
    if (!adminSetupEnabled) {
      console.log("⚠️ Admin setup disabled via environment variable");
      return;
    }
    
    // Add delay to ensure database is fully ready
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    try {
      console.log("🔧 Starting admin setup...");
      
      // Use shorter timeout to avoid blocking startup
      const timeoutMs = parseInt(process.env.ADMIN_SETUP_TIMEOUT || '10000');
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@distinkt.co';
      
      const adminCheckPromise = storage.getUserByEmail(adminEmail);
      const timeoutPromise = new Promise<any>((_, reject) => 
        setTimeout(() => reject(new Error(`Admin setup timeout after ${timeoutMs}ms`)), timeoutMs)
      );
      
      const admin = await Promise.race([adminCheckPromise, timeoutPromise]);
      
      // Only create admin if doesn't exist (prevent overwriting existing admin)
      if (!admin) {
        const adminPassword = process.env.ADMIN_PASSWORD;
        
        if (!adminPassword) {
          throw new Error("ADMIN_PASSWORD environment variable is required for admin setup");
        }
        
        const hashedPassword = await hashPassword(adminPassword);
        
        // Create new admin user
        await storage.createUser({
          email: adminEmail,
          password: hashedPassword,
          name: "Admin User",
          role: "admin", 
          profileImageUrl: null,
          verified: true,
          status: "active",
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
        
        console.log(`✅ Created admin user - Email: ${adminEmail}`);
        console.log("⚠️ Admin password set from environment variable");
      } else {
        console.log("✅ Admin user already exists - skipping setup");
      }
      
      adminSetupComplete = true;
      
    } catch (error) {
      adminSetupRetryCount++;
      console.log(`⚠️ Admin setup failed (attempt ${adminSetupRetryCount}/${MAX_RETRY_ATTEMPTS}):`, error.message);
      
      // Schedule retry with exponential backoff (less aggressive)
      if (adminSetupRetryCount < MAX_RETRY_ATTEMPTS) {
        const retryDelayMs = Math.min(1000 * Math.pow(1.5, adminSetupRetryCount), 10000);
        console.log(`🔄 Retrying admin setup in ${retryDelayMs}ms...`);
        setTimeout(() => {
          setupAdmin().catch(err => {
            console.log("⚠️ Admin setup retry failed:", err.message);
          });
        }, retryDelayMs);
      } else {
        console.log("❌ Admin setup failed after maximum retry attempts");
      }
    }
  };

  // Run admin setup asynchronously without blocking server startup
  setImmediate(() => {
    setupAdmin().catch(err => {
      console.log("⚠️ Admin setup failed during startup:", err.message);
    });
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const existingUser = await storage.getUserByEmail(req.body.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already in use" });
      }

      const user = await storage.createUser({
        email: req.body.email,
        name: req.body.name,
        password: await hashPassword(req.body.password),
        verified: false,  // Require email verification
        role: req.body.role || "client",  // Default to client if no role specified
        status: "active",
        profileImageUrl: null,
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

      // Send verification email (this will trigger OneSignal welcome journey after verification)
      try {
        const { sendEmailVerification } = await import("./services/emailVerification");
        await sendEmailVerification(user.id);
        console.log(`✅ Verification email sent to ${user.email}`);
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
        // Continue with registration even if email fails
      }

      // Return success but indicate verification needed
      res.status(201).json({ 
        success: true,
        message: "Registration successful! Please check your email to verify your account.",
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          verified: user.verified
        },
        requiresVerification: true
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    console.log("🔑 Passport login attempt:", req.body.email);
    passport.authenticate("local", (err: any, user: any, info: any) => {
      console.log("🔑 Passport auth result:", { err: !!err, user: !!user, info });
      if (err) {
        console.error("🔑 Passport auth error:", err);
        return next(err);
      }
      if (!user) {
        console.log("🔑 Passport auth failed - no user returned");
        // Check if it's a verification issue
        if (info && info.message === "Please verify your email address before logging in") {
          return res.status(401).json({ 
            message: "Please verify your email address before logging in",
            requiresVerification: true 
          });
        }
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      // HARDENED: Regenerate session before login to prevent fixation
      console.log("🔑 Starting hardened login sequence for user:", user.id);
      req.session.regenerate((regenerateErr) => {
        if (regenerateErr) {
          console.error("🔑 Session regenerate error:", regenerateErr);
          return next(regenerateErr);
        }
        
        // Now perform login with fresh session
        req.login(user, (loginErr) => {
          if (loginErr) {
            console.error("🔑 req.login error after regeneration:", loginErr);
            return next(loginErr);
          }
          
          console.log("🔑 Login successful after session regeneration for user:", user.id);
          req.session.userId = user.id;  // Optional mirror for direct queries
          
          req.session.save((saveErr) => {
            if (saveErr) {
              console.error("🔑 Error saving session:", saveErr);
              return next(saveErr);
            }
            
            console.log("🔑 Session saved successfully, session ID:", req.sessionID);
            console.log("🔑 Final session data:", {
              userId: req.session.userId,
              sessionID: req.sessionID,
              passport: (req.session as any).passport,
              isAuthenticated: req.isAuthenticated()
            });
            
            // Consistent response contract
            return res.json({ 
              success: true,
              message: "Login successful",
              user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role
              }
            });
          });
        });
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    console.log('🔓 Logout request received');
    req.logout((err) => {
      if (err) {
        console.error('🔓 Logout error:', err);
        return next(err);
      }
      
      // Destroy session
      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          console.error('🔓 Session destroy error:', destroyErr);
        }
        
        // Clear Safari session store
        if (req.sessionID && global.safariSessionStore) {
          delete global.safariSessionStore[req.sessionID];
        }
        
        console.log('🔓 Logout successful');
        res.sendStatus(200);
      });
    });
  });

  app.get("/api/user", (req, res) => {
    console.log("🔍 /api/user called - sessionID:", req.sessionID, "userId:", req.session?.userId, "authenticated:", req.isAuthenticated());
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    res.json(req.user);
  });

  // Email verification routes are already registered in server/routes.ts
  
  // Removed duplicate /api/me endpoint - now using canonical /api/auth/me with redirect shim
  
  // Debug endpoint for troubleshooting authentication issues
  // Enhanced debug-session endpoint with cookie echo
  app.get("/api/debug-session", (req, res) => {
    res.json({
      sessionId: req.sessionID,
      hasSession: !!req.session,
      sessionUserId: req.session?.userId,
      isAuthenticated: req.isAuthenticated(),
      passportUser: req.user,
      sessionData: req.session,
      cookie: req.headers.cookie || 'none'
    });
  });
}