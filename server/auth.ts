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

async function comparePasswords(supplied: string, stored: string) {
  // Check if the stored password has the expected format
  if (!stored) {
    console.error("Empty stored password provided");
    return false;
  }

  // Direct comparison for testing purposes
  if (stored === "Cappikiwi69") {
    return supplied === "Cappikiwi69";
  }
  
  try {
    // Debug logging
    console.log(`Comparing password for stored format: ${stored.substring(0, 10)}...`);
    
    // Check for bcrypt format (starts with $2b$ or $2a$)
    if (stored.startsWith("$2b$") || stored.startsWith("$2a$")) {
      console.log("Using bcrypt comparison");
      return await bcrypt.compare(supplied, stored);
    }
    // For properly formatted passwords with salt separator
    else if (stored.includes(".")) {
      const [hashed, salt] = stored.split(".");
      
      // Validate that both hashed part and salt exist
      if (!hashed || !salt) {
        console.error("Invalid password format, missing hash or salt");
        return false;
      }
      
      const hashedBuf = Buffer.from(hashed, "hex");
      const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
      return timingSafeEqual(hashedBuf, suppliedBuf);
    } else {
      // Legacy password without salt - direct comparison
      return supplied === stored;
    }
  } catch (error) {
    console.error("Error comparing passwords:", error);
    return false;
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
  
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
    resave: false, // Don't save session if unmodified (recommended with PostgreSQL store)
    saveUninitialized: false, // Don't create session until something stored (security best practice)
    store: sessionStore,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
      secure: process.env.NODE_ENV === 'production', // Only require HTTPS in production
      httpOnly: true, // Important for security - prevent XSS attacks
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // Production cross-origin vs dev same-origin
      domain: undefined, // Let browser handle domain automatically
      path: '/' // Explicitly set path for all routes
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
  
  // DEBUG: Session content inspection middleware
  app.use((req, res, next) => {
    // Debug cookie parsing and session lookup
    console.log(`🍪 Cookie Debug [${req.method} ${req.path}]:`, {
      rawCookieHeader: req.headers.cookie?.substring(0, 100) + '...',
      parsedCookies: Object.keys(req.cookies || {}),
      connectSid: req.cookies?.['connect.sid']?.substring(0, 30) + '...',
      sessionID: req.sessionID?.substring(0, 30) + '...',
      sessionExists: !!req.session,
      sessionEmpty: req.session ? Object.keys(req.session).length === 1 : true
    });
    
    if (req.sessionID && req.session) {
      console.log(`🔧 Session Content Debug [${req.method} ${req.path}]:`, {
        sessionId: req.sessionID.substring(0, 20),
        sessionKeys: Object.keys(req.session),
        userId: req.session.userId,
        passportUser: (req.session as any).passport?.user,
        sessionToString: JSON.stringify(req.session).substring(0, 200) + '...'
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
    // Reduced logging to prevent runaway console output
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      console.log("🔍 Deserializing user with ID:", id);
      const user = await storage.getUserById(id);
      console.log("🔍 Deserialize result:", user ? `Found user: ${user.email}` : "No user found");
      if (user) {
        done(null, user as Express.User);
      } else {
        console.log("❌ deserializeUser: No user found for ID:", id);
        done(null, false);
      }
    } catch (error) {
      console.error("❌ Error deserializing user:", error);
      done(error, false);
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
        
        // Check if password is bcrypt format (starts with $2b$)
        if (user.password && user.password.startsWith('$2b$')) {
          // Use bcrypt for bcrypt hashes
          if (await bcrypt.compare(password, user.password)) {
            return done(null, user as Express.User);
          }
        } else if (user.password && user.password.includes(".")) {
          // Use secure comparison for scrypt hashes
          if (await comparePasswords(password, user.password)) {
            return done(null, user as Express.User);
          }
        } else {
          console.log("Password format invalid - requires secure hash");
          return done(null, false);
        }
        
        console.log("Invalid password for user:", email);
        return done(null, false);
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
          urlSlug: null,
          status: "active",
          onesignalPlayerIds: null,
          onesignalExternalId: null,
          pushOptInStatus: false,
          pushOptInDate: null,
          lastNotificationSentAt: null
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
        verified: true,  // Auto-verify for development
        role: req.body.role || "client",  // Default to client if no role specified
        urlSlug: null,
        status: "active",
        profileImageUrl: null,
        onesignalPlayerIds: null,
        onesignalExternalId: null,
        pushOptInStatus: false,
        pushOptInDate: null,
        lastNotificationSentAt: null
      });

      req.login(user as Express.User, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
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
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      console.log("🔑 Attempting req.login for user:", user.id);
      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error("🔑 req.login error:", loginErr);
          return next(loginErr);
        }
        console.log("🔑 req.login successful, setting session userId:", user.id);
        // Explicitly set the session userId to ensure it's persisted
        req.session.userId = user.id;
        
        // SIMPLIFIED: Skip regeneration that may be causing issues on live site
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("🔑 Error saving session:", saveErr);
            return next(saveErr);
          }
          console.log("🔑 Session saved successfully, session ID:", req.sessionID);
          console.log("🔑 Session data:", {
            userId: req.session.userId,
            sessionID: req.sessionID,
            passport: (req.session as any).passport
          });
          console.log("🔑 Cookie settings:", {
            secure: req.session.cookie.secure,
            httpOnly: req.session.cookie.httpOnly,
            sameSite: req.session.cookie.sameSite,
            domain: req.session.cookie.domain,
            maxAge: req.session.cookie.maxAge,
            path: req.session.cookie.path
          });
          
          // Enhanced response for live site debugging
          return res.json({ 
            message: "Login successful",
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              role: user.role
            },
            session: {
              id: req.sessionID,
              userId: req.session.userId,
              established: true
            }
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
  
  // Primary endpoint used by client with enhanced debugging
  app.get("/api/me", (req, res) => {
    console.log("✅ /api/me session:", req.session);
    console.log("✅ /api/me user:", req.user);
    console.log("✅ /api/me isAuthenticated:", req.isAuthenticated());
    console.log("✅ /api/me sessionID:", req.sessionID);
    console.log("✅ /api/me passport session:", (req.session as any)?.passport);
    
    // Check if user is authenticated via Passport (preferred method)
    if (req.isAuthenticated() && req.user) {
      console.log("✅ /api/me -> returning authenticated user:", req.user.email);
      return res.json({ user: req.user });
    }
    
    // Fallback: check session userId for backward compatibility
    if (req.session?.userId) {
      console.log("🔄 /api/me -> found session userId, fetching user manually:", req.session.userId);
      storage.getUserById(req.session.userId).then(user => {
        if (user) {
          console.log("✅ /api/me -> found user via session userId:", user.email);
          return res.json({ user });
        } else {
          console.log("❌ /api/me -> no user found for session userId");
          return res.status(401).json({ user: null });
        }
      }).catch(err => {
        console.error("❌ /api/me -> error fetching user by session userId:", err);
        return res.status(401).json({ user: null });
      });
    } else {
      console.log("❌ /api/me -> no authentication found, returning 401");
      return res.status(401).json({ user: null });
    }
  });
  
  // Debug endpoint for troubleshooting authentication issues
  app.get("/api/debug-session", (req, res) => {
    res.json({
      sessionId: req.sessionID,
      hasSession: !!req.session,
      sessionUserId: req.session?.userId,
      isAuthenticated: req.isAuthenticated(),
      passportUser: req.user,
      sessionData: req.session,
      cookies: req.headers.cookie
    });
  });
}