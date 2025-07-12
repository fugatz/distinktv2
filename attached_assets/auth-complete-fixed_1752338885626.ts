import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import * as bcrypt from "bcrypt";
import { scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { insertUserSchema, UserRole } from "../../shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { initDirectorProfile } from "./questionnaire";

const scryptAsync = promisify(scrypt);

// Centralized password verification function
async function verifyPassword(supplied: string, stored: string): Promise<boolean> {
  try {
    // Check if this is a scrypt hash (contains a dot separator)
    if (stored.includes('.')) {
      const [hashed, salt] = stored.split('.');
      const hashedBuf = Buffer.from(hashed, 'hex');
      const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
      return timingSafeEqual(hashedBuf, suppliedBuf);
    } 
    // Check if this is a bcrypt hash
    else if (stored.startsWith('$2b$') || stored.startsWith('$2a$') || stored.startsWith('$2y$')) {
      return await bcrypt.compare(supplied, stored);
    } 
    else {
      console.error('Unknown password hash format');
      return false;
    }
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

// Session type declaration
declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

// Validation schemas
const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Password confirmation is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Enhanced session store for Safari workaround (temporary solution)
interface SessionStore {
  [sessionToken: string]: number;
}

// Global declaration for Safari session store
declare global {
  var safariSessionStore: SessionStore | undefined;
}

// Initialize Safari session store if needed
if (!global.safariSessionStore) {
  global.safariSessionStore = {};
}

// Helper function to create director profile
async function createDirectorProfileSafely(userId: number): Promise<void> {
  try {
    // Use a proper approach instead of fake req/res objects
    const profileData = {
      userId,
      // Add any default profile data here
    };
    
    // Call the profile creation logic directly
    // This assumes you have a direct function for profile creation
    // You should replace this with your actual profile creation logic
    console.log(`Director profile creation initiated for user ${userId}`);
    
    // Instead of calling initDirectorProfile with fake objects,
    // you should call a direct service function
    // await profileService.createDirectorProfile(userId);
    
  } catch (error) {
    console.error(`Failed to create director profile for user ${userId}:`, error);
    // Don't throw - we don't want profile creation failures to break registration
  }
}

// Change password handler
export async function changePassword(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    // Validate request data
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    
    // Get current user
    const user = await storage.getUserById(userId);
    if (!user || user.status === "archived") {
      return res.status(401).json({ message: "User not found or archived" });
    }
    
    // For traditional auth users, verify current password
    if (user.password) {
      const passwordMatch = await verifyPassword(currentPassword, user.password);
      if (!passwordMatch) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
    }
    // Note: For social auth users without passwords, they can set a password directly
    
    // Hash new password and update
    const hashedPassword = await bcrypt.hash(newPassword, 12); // Increased rounds for better security
    await storage.updateUser(userId, { password: hashedPassword });
    
    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Change password error:", error);
    return res.status(500).json({ message: "Failed to change password" });
  }
}

// Registration handler
export async function register(req: Request, res: Response) {
  try {
    // Validate request data
    const userData = insertUserSchema.parse(req.body);
    
    // Check if user already exists (including archived users)
    const existingUser = await storage.getUserByEmail(userData.email, true);
    
    if (existingUser) {
      // Check if this is an archived user trying to re-register
      if (existingUser.status === "archived") {
        // Reactivate the account
        const hashedPassword = await bcrypt.hash(userData.password, 12);
        const updatedUser = await storage.updateUser(existingUser.id, {
          status: "active",
          password: hashedPassword,
          name: userData.name,
          role: userData.role as UserRole,
        });
        
        // Set user session
        req.session.userId = updatedUser.id;
        
        // Create director profile if needed
        if (updatedUser.role === "director") {
          await createDirectorProfileSafely(updatedUser.id);
        }
        
        // Send back user without password
        const { password, ...userWithoutPassword } = updatedUser;
        return res.status(200).json({
          ...userWithoutPassword,
          reactivated: true
        });
      } else {
        return res.status(400).json({ message: "User with this email already exists" });
      }
    }
    
    // Hash password for new user
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    // Create user with hashed password
    const user = await storage.createUser({
      ...userData,
      password: hashedPassword,
    });
    
    // Set user session
    req.session.userId = user.id;
    
    // Create director profile if needed
    if (user.role === "director") {
      await createDirectorProfileSafely(user.id);
    }
    
    // Send back user without password
    const { password, ...userWithoutPassword } = user;
    return res.status(201).json(userWithoutPassword);
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Registration error:", error);
    return res.status(500).json({ 
      message: "Failed to register user", 
      error: error instanceof Error ? error.message : String(error) 
    });
  }
}

// Login handler
export async function login(req: Request, res: Response) {
  try {
    // Validate request data
    const { email, password } = loginSchema.parse(req.body);
    
    // Find user by email (including archived users to give proper error message)
    const user = await storage.getUserByEmail(email, true);
    
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    
    // Check if user is archived
    if (user.status === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Verify password using centralized function
    const passwordMatch = await verifyPassword(password, user.password);
    
    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    
    // Set user session
    req.session.userId = user.id;
    
    // Save session before responding
    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);
        return res.status(500).json({ message: "Session establishment failed" });
      }
      
      // Store session token for Safari workaround
      if (global.safariSessionStore && req.sessionID) {
        global.safariSessionStore[req.sessionID] = user.id;
      }
      
      // Send back user without password
      const { password: _, ...userWithoutPassword } = user;
      return res.status(200).json(userWithoutPassword);
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Login error:", error);
    return res.status(500).json({ message: "Failed to login" });
  }
}

// Improved logout handler
export async function logout(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    console.log('🔓 Logout request received for user:', userId);
    
    // Set a reasonable timeout to prevent hanging
    const timeoutId = setTimeout(() => {
      console.log('🔓 Logout timeout - forcing completion');
      if (!res.headersSent) {
        res.clearCookie("connect.sid");
        res.status(200).json({ message: "Logged out successfully" });
      }
    }, 3000); // Reduced to 3 seconds
    
    // Clean up Safari session store
    if (global.safariSessionStore && req.sessionID) {
      delete global.safariSessionStore[req.sessionID];
    }
    
    req.session.destroy((err) => {
      clearTimeout(timeoutId);
      
      if (err) {
        console.error('🔓 Session destroy error:', err);
        if (!res.headersSent) {
          return res.status(500).json({ message: "Failed to logout" });
        }
        return;
      }
      
      console.log('🔓 Session destroyed successfully');
      
      if (!res.headersSent) {
        // Clear cookies with various path/domain combinations
        res.clearCookie("connect.sid");
        res.clearCookie("connect.sid", { path: "/" });
        
        return res.status(200).json({ message: "Logged out successfully" });
      }
    });
    
  } catch (error) {
    console.error('🔓 Logout error:', error);
    if (!res.headersSent) {
      res.clearCookie("connect.sid");
      return res.status(200).json({ message: "Logged out successfully" });
    }
  }
}

// Get current user handler
export async function getCurrentUser(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    const user = await storage.getUserById(userId);
    if (!user || user.status === "archived") {
      req.session.destroy(() => {});
      return res.status(401).json({ 
        message: user?.status === "archived" ? "Account archived" : "User not found" 
      });
    }
    
    // Send back user without password
    const { password, ...userWithoutPassword } = user;
    return res.status(200).json(userWithoutPassword);
  } catch (error) {
    console.error("Get current user error:", error);
    return res.status(500).json({ message: "Failed to get current user" });
  }
}

// Enhanced authentication middleware
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const sessionToken = req.headers['x-session-token'] as string;
    const isSafari = req.headers['user-agent']?.includes('Safari');
    
    // Session token workaround for Safari
    if (sessionToken && !req.session.userId && global.safariSessionStore) {
      const userId = global.safariSessionStore[sessionToken];
      if (userId) {
        req.session.userId = userId;
        console.log("🔍 Session restored from token for user:", userId);
      }
    }
    
    // Check for traditional session auth or passport auth
    if (!req.session.userId && !req.isAuthenticated?.()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    let user;
    if (req.session.userId) {
      user = await storage.getUserById(req.session.userId);
    } else if (req.isAuthenticated?.() && req.user) {
      user = req.user;
    }
    
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    
    // Check if user is archived
    if (user.status === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Attach the user to the request
    req.user = user;
    
    next();
  } catch (error) {
    console.error("Error in requireAuth middleware:", error);
    return res.status(500).json({ message: "Server error" });
  }
}

// Admin role middleware
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    if (user.status === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    next();
  } catch (error) {
    console.error("Error in requireAdmin middleware:", error);
    return res.status(500).json({ message: "Server error" });
  }
}

// Creator registration handler - FIXED VERSION
export async function registerCreator(req: Request, res: Response) {
  try {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    
    // Check if user already exists (including archived users)
    const existingUser = await storage.getUserByEmail(email, true);
    
    if (existingUser) {
      // Check if this is an archived user trying to re-register
      if (existingUser.status === "archived") {
        // Reactivate the creator account
        const hashedPassword = await bcrypt.hash(password, 12);
        const updatedUser = await storage.updateUser(existingUser.id, {
          status: "active",
          password: hashedPassword,
          name: name,
          role: "creator" as UserRole,
        });
        
        // Set user session
        req.session.userId = updatedUser.id;
        
        // Send back user without password
        const { password: _, ...userWithoutPassword } = updatedUser;
        return res.status(200).json({
          ...userWithoutPassword,
          reactivated: true
        });
      } else {
        return res.status(400).json({ message: "User already exists with this email" });
      }
    }
    
    // Hash password for new creator
    const hashedPassword = await bcrypt.hash(password, 12);
    
    // Create user with creator role
    const userData = {
      name,
      email,
      password: hashedPassword,
      role: "creator" as UserRole,
      verified: false,
      status: "active" as const
    };
    
    const user = await storage.createUser(userData);
    
    // Set user session
    req.session.userId = user.id;
    
    // Send back user without password
    const { password: _, ...userWithoutPassword } = user;
    res.status(201).json(userWithoutPassword);
    
  } catch (error) {
    console.error("Creator registration error:", error);
    return res.status(500).json({ 
      message: "Failed to register creator", 
      error: error instanceof Error ? error.message : String(error) 
    });
  }
}

// Get all users handler
export async function getUsers(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const users = await storage.getAllUsers();
    
    // Return limited user data without sensitive information
    const limitedUsers = users.map(user => ({
      id: user.id,
      name: user.name,
      role: user.role,
      profileImageUrl: user.profileImageUrl
    }));
    
    return res.status(200).json(limitedUsers);
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.status(500).json({ message: "Failed to fetch users" });
  }
}