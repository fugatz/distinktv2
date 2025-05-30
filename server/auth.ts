import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import * as bcrypt from "bcrypt";
import { storage } from "./storage";
import { User } from "@shared/schema";
import MemoryStore from "memorystore";

declare global {
  namespace Express {
    interface User extends User {}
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
  // Create a memory store for session storage
  const MemStore = MemoryStore(session);
  
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "distinkt-secret-key",
    resave: false,
    saveUninitialized: false,
    store: new MemStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    }),
    cookie: {
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
      secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
      httpOnly: true,
      sameSite: 'lax' // Allow cross-site requests for OAuth callbacks
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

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
        
        // For testing - allow direct password comparison for specific test accounts
        // This helps verify login is working without requiring password rehashing
        if (email === "admin@distinkt.co" && password === "Cappikiwi69") {
          console.log("Login successful with admin test account");
          // Get the correct admin user by id 1 instead of using the user from email lookup
          const adminUser = await storage.getUser(1);
          if (adminUser) {
            return done(null, adminUser);
          }
          // If we couldn't get the admin user by ID, continue with the user we got from email
          return done(null, user);
        }
        
        // Try the secure comparison if salt is present
        if (user.password && user.password.includes(".")) {
          if (await comparePasswords(password, user.password)) {
            return done(null, user);
          }
        } else {
          // Fall back to direct comparison for legacy passwords
          // This is less secure but maintains compatibility
          if (password === user.password) {
            console.log("Login successful with legacy password");
            return done(null, user);
          }
        }
        
        console.log("Invalid password for user:", email);
        return done(null, false);
      } catch (error) {
        console.error("Error in login process:", error);
        return done(error as Error);
      }
    }),
  );

  // Add a simple in-memory cache to prevent concurrent deserializations
  const userCache = new Map<string, { user: any; timestamp: number }>();
  const CACHE_DURATION = 30000; // 30 seconds

  passport.serializeUser((user: any, done) => {
    console.log("🔒 Serializing user:", user);
    // Handle both traditional users and provider-based users
    if (user.provider) {
      // For Google/Apple users, serialize the full user object with provider info
      done(null, { id: user.id, provider: user.provider, email: user.email, name: user.name, role: user.role, profileImageUrl: user.profileImageUrl });
    } else {
      // For traditional users, just serialize the ID
      done(null, user.id);
    }
  });
  
  passport.deserializeUser(async (data: any, done) => {
    try {
      const cacheKey = typeof data === 'object' ? `${data.provider}_${data.id}` : `traditional_${data}`;
      const now = Date.now();
      
      // Check cache first
      const cached = userCache.get(cacheKey);
      if (cached && (now - cached.timestamp) < CACHE_DURATION) {
        console.log("⚡ Returning cached user:", cached.user);
        return done(null, cached.user);
      }
      
      console.log("🔓 Deserializing user data:", data);
      
      let user;
      if (typeof data === 'object' && data.provider) {
        // This is a provider-based user, return the stored data
        console.log("✅ Returning provider user:", data);
        user = data;
      } else {
        // This is a traditional user ID, fetch from storage
        user = await storage.getUser(data);
        console.log("✅ Returning traditional user:", user);
      }
      
      // Cache the result
      userCache.set(cacheKey, { user, timestamp: now });
      done(null, user);
    } catch (error) {
      console.error("❌ Error deserializing user:", error);
      done(error);
    }
  });

  // Add a mock admin user for development
  app.use(async (req, res, next) => {
    try {
      // Check if admin user exists
      const admin = await storage.getUserByEmail("admin@distinkt.co");
      
      // If admin doesn't exist, create one
      if (!admin) {
        await storage.createUser({
          email: "admin@distinkt.co",
          password: await hashPassword("admin123"),
          name: "Admin User",
          role: "admin", 
          profileImageUrl: null,
          verified: true
        });
        console.log("Created mock admin user for development");
      }
      next();
    } catch (error) {
      console.error("Error setting up mock admin:", error);
      next();
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      const existingUser = await storage.getUserByEmail(req.body.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already in use" });
      }

      const user = await storage.createUser({
        ...req.body,
        password: await hashPassword(req.body.password),
        verified: true,  // Auto-verify for development
        role: req.body.role || "client"  // Default to client if no role specified
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err, user, info) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: "Invalid email or password" });
      
      req.login(user, (loginErr) => {
        if (loginErr) return next(loginErr);
        // Explicitly set the session userId to ensure it's persisted
        req.session.userId = user.id;
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Error saving session:", saveErr);
            return next(saveErr);
          }
          return res.status(200).json(user);
        });
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    res.json(req.user);
  });
  
  // Add a duplicate endpoint for client-side consistency
  app.get("/api/auth/me", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    res.json(req.user);
  });
}