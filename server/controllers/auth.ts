import { Request, Response, NextFunction } from "express";
import { storage } from "../storage";
import * as bcrypt from "bcrypt";
import { scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { insertUserSchema, UserRole } from "../../shared/schema";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { initDirectorProfile, initEditorProfile } from "./questionnaire";
import { oneSignalUserManagement } from "../services/onesignal-user-management";
import { oneSignalUserSync } from "../services/onesignal-user-sync";
import { oneSignalProjectorSync } from "../services/onesignal-projector-sync";
import { sendEmailVerification } from "../services/emailVerification";

const scryptAsync = promisify(scrypt);

// Custom password comparison for scrypt-based hashes
async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  try {
    // Check if this is a scrypt hash (contains a dot separator)
    if (stored.includes('.')) {
      const [hashed, salt] = stored.split('.');
      const hashedBuf = Buffer.from(hashed, 'hex');
      const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
      const result = timingSafeEqual(hashedBuf, suppliedBuf);
      // Security: Never log password verification results
      return result;
    } else {
      // Fall back to bcrypt for other hashes
      const result = bcrypt.compareSync(supplied, stored);
      // Security: Never log password verification results
      return result;
    }
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

// Custom type for the session with user
declare module "express-session" {
  interface SessionData {
    userId: number;
    tiktokState?: string;
    tiktokCreatorId?: number;
  }
}

// Login validation schema
const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Password change validation schema
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(1, "Password confirmation is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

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
      const passwordMatch = bcrypt.compareSync(currentPassword, user.password);
      if (!passwordMatch) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
    } else {
      // This is a social auth user (Google/Replit) - they need to set up a password
      // We'll allow them to set a password without verifying current password
    }
    
    // Hash new password and update
    const hashedPassword = bcrypt.hashSync(newPassword, 10);
    await storage.updateUser(userId, { password: hashedPassword });
    
    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    return res.status(500).json({ message: "Failed to change password" });
  }
}

// Registration handler
export async function register(req: Request, res: Response) {
  try {
    // Validate request data
    const userData = insertUserSchema.parse(req.body);
    
    // Check if user already exists (including archived users)
    const existingUser = await storage.getUserByEmail(userData.email);
    
    if (existingUser) {
      // Check if this is an archived user trying to re-register
      if (existingUser.status === "archived") {
        // Reactivate the account by updating the status to active
        const updatedUser = await storage.updateUser(existingUser.id, {
          status: "active",
          password: bcrypt.hashSync(userData.password, 10), // Update password
          name: userData.name, // Update name if it changed
          role: userData.role as UserRole, // Update role if it changed
          profileImageUrl: existingUser.profileImageUrl,
          onesignalPlayerIds: existingUser.onesignalPlayerIds,
          onesignalExternalId: existingUser.onesignalExternalId,
          pushOptInStatus: existingUser.pushOptInStatus,
          pushOptInDate: existingUser.pushOptInDate,
          lastNotificationSentAt: existingUser.lastNotificationSentAt,
        });
        
        // ATOMIC PROFILE CREATION FOR REACTIVATION: Create role-specific profile BEFORE login
        // If profile creation fails, re-archive the user and fail the reactivation
        try {
          if (updatedUser.role === "client") {
            console.log(`Checking client profile for reactivated user ${updatedUser.id}`);
            const clientProfile = await storage.getClientProfileByUserId(updatedUser.id);
            
            if (!clientProfile) {
              console.log(`Creating missing client profile for reactivated user ${updatedUser.id}`);
              
              await storage.createClientProfile({
                userId: updatedUser.id,
                companyName: userData.company || 'Unknown Company',
                bio: null,
                jobTitle: userData.jobTitle || null,
                projectDescription: userData.projectDescription || null,
                industry: null,
                website: null,
                companySize: null,
                companyId: null,
                useCompanyResources: false,
                signatureRequestId: null,
                signatureUrl: null,
                signatureCompletedAt: null,
                signatureStatus: null,
                agreementAccepted: false,
                agreementAcceptedDate: null,
                cellPhone: null,
                businessPhone: null,
                phoneNumber: null,
                emailNotifications: true,
                pushNotifications: true,
                smsNotifications: false,
                projectUpdates: true,
                marketingEmails: false,
              });
              
              console.log(`✅ Client profile created for reactivated user ${updatedUser.id}`);
            }
          } else if (updatedUser.role === "director") {
            const profileReq = { params: { directorId: updatedUser.id.toString() } } as unknown as Request;
            const profileRes = {
              status: () => ({ 
                json: (data: any) => {
                  console.log(`Director profile created or found for reactivated user`);
                } 
              })
            } as unknown as Response;
            
            await initDirectorProfile(profileReq, profileRes);
            console.log(`Director profile initialization complete for reactivated user`);
          } else if (updatedUser.role === "editor") {
            const profileReq = { params: { editorId: updatedUser.id.toString() } } as unknown as Request;
            const profileRes = {
              status: () => ({ 
                json: (data: any) => {
                  console.log(`Editor profile created or found for reactivated user`);
                } 
              })
            } as unknown as Response;
            
            await initEditorProfile(profileReq, profileRes);
            console.log(`Editor profile initialization complete for reactivated user`);
          }
        } catch (profileError) {
          // CRITICAL: Profile creation failed - re-archive the user and fail reactivation
          console.error(`❌ REACTIVATION FAILED - Profile creation error for user ${updatedUser.id}:`, profileError);
          
          try {
            await storage.updateUser(updatedUser.id, { status: 'archived' });
            console.log(`✅ Re-archived user ${updatedUser.id} due to profile creation failure`);
          } catch (archiveError) {
            console.error(`❌ Failed to re-archive user ${updatedUser.id}:`, archiveError);
          }
          
          return res.status(500).json({ 
            message: "Registration failed - unable to create user profile. Please try again or contact support.",
            error: profileError instanceof Error ? profileError.message : String(profileError)
          });
        }
        
        // Profile created successfully - now proceed with login
        req.login(updatedUser as any, (loginErr) => {
          if (loginErr) {
            console.error("❌ Login error for reactivated user: [ERROR_DETAILS_REDACTED]");
            return res.status(500).json({ message: "Authentication failed" });
          }
          
          // Also set session userId for backward compatibility
          req.session.userId = updatedUser.id;
          
          // Force session save for PostgreSQL persistence
          req.session.save(async (saveErr) => {
            if (saveErr) {
              console.error("❌ Session save error for reactivated user: [ERROR_DETAILS_REDACTED]");
              return res.status(500).json({ message: "Session save failed" });
            }
            
            console.log("✅ Session saved successfully for reactivated user");
            
            // Send back user without password
            const { password, ...userWithoutPassword } = updatedUser;
            return res.status(200).json({
              ...userWithoutPassword,
              reactivated: true // Signal that this was a reactivation
            });
          });
        });
      } else {
        // Regular active user with this email already exists
        return res.status(400).json({ message: "User with this email already exists" });
      }
    }
    
    // Hash password for new user
    const hashedPassword = bcrypt.hashSync(userData.password, 10);
    
    // Ensure name is provided and not empty (required for OneSignal personalization)
    if (!userData.name || userData.name.trim().length < 2) {
      return res.status(400).json({ message: "Name is required and must be at least 2 characters" });
    }

    // Create user with hashed password and enhanced OneSignal fields
    const user = await storage.createUser({
      name: userData.name.trim(),
      email: userData.email,
      password: hashedPassword,
      role: userData.role as UserRole,
      verified: false,
      status: "active",
      profileImageUrl: null,
      urlSlug: null,
      onesignalPlayerIds: null,
      onesignalExternalId: null,
      pushOptInStatus: false,
      pushOptInDate: null,
      lastNotificationSentAt: null,
      // Enhanced OneSignal sync fields
      homeCityNormalized: null,
      homeCountryCode: null,
      onesignalSyncHash: null,
      onesignalLastSyncedAt: null,
      // Communication preferences
      newsletterOptIn: false,
      jobAlertsOptIn: false,
      // Journey tracking
      welcomeEventSentAt: null,
      // Persona verification fields
      personaInquiryId: null,
      personaVerificationStatus: null,
      personaVerified: false,
      personaVerifiedAt: null,
      personaReferenceId: null,
    });
    
    // ATOMIC PROFILE CREATION: Create role-specific profile BEFORE login
    // If profile creation fails, delete the user and fail the registration
    try {
      if (user.role === "client") {
        console.log(`Creating client profile for user ${user.id}`);
        
        // Create client profile with form data
        const clientProfileData = {
          userId: user.id,
          companyName: userData.company || 'Unknown Company',
          bio: null,
          jobTitle: userData.jobTitle || null,
          projectDescription: userData.projectDescription || null,
          industry: null,
          website: null,
          companySize: null,
          companyId: null,
          useCompanyResources: false,
          signatureRequestId: null,
          signatureUrl: null,
          signatureCompletedAt: null,
          signatureStatus: null,
          agreementAccepted: false,
          agreementAcceptedDate: null,
          cellPhone: null,
          businessPhone: null,
          phoneNumber: null,
          // Set default notification preferences
          emailNotifications: true,
          pushNotifications: true,
          smsNotifications: false,
          projectUpdates: true,
          marketingEmails: false,
        };
        
        await storage.createClientProfile(clientProfileData);
        console.log(`✅ Client profile created successfully for user ${user.id}`);
      } else if (user.role === "director") {
        // Create a fake request and response to use the initDirectorProfile function
        const profileReq = { params: { directorId: user.id.toString() } } as unknown as Request;
        const profileRes = {
          status: () => ({ 
            json: (data: any) => {
              console.log(`Director profile created or found for user ${user.id}:`, data);
            } 
          })
        } as unknown as Response;
        
        // Initialize the director profile
        await initDirectorProfile(profileReq, profileRes);
        console.log(`Director profile initialization complete for user ${user.id}`);
      } else if (user.role === "editor") {
        // Create a fake request and response to use the initEditorProfile function
        const profileReq = { params: { editorId: user.id.toString() } } as unknown as Request;
        const profileRes = {
          status: () => ({ 
            json: (data: any) => {
              console.log(`Editor profile created or found for user ${user.id}:`, data);
            } 
          })
        } as unknown as Response;
        
        // Initialize the editor profile
        await initEditorProfile(profileReq, profileRes);
        console.log(`Editor profile initialization complete for user ${user.id}`);
      }
    } catch (profileError) {
      // CRITICAL: Profile creation failed - rollback user creation by archiving
      console.error(`❌ REGISTRATION FAILED - Profile creation error for user ${user.id}:`, profileError);
      
      try {
        await storage.updateUser(user.id, { status: 'archived' });
        console.log(`✅ Rolled back user ${user.id} (archived) due to profile creation failure`);
      } catch (archiveError) {
        console.error(`❌ Failed to rollback user ${user.id}:`, archiveError);
      }
      
      return res.status(500).json({ 
        message: "Registration failed - unable to create user profile. Please try again or contact support.",
        error: profileError instanceof Error ? profileError.message : String(profileError)
      });
    }
    
    // Profile created successfully - now proceed with login
    req.login(user as any, (loginErr) => {
      if (loginErr) {
        console.error("❌ Login error for new user:", loginErr);
        return res.status(500).json({ message: "Authentication failed" });
      }
      
      // Also set session userId for backward compatibility (like login function does)
      req.session.userId = user.id;
      
      // Force session save for PostgreSQL persistence
      req.session.save(async (saveErr) => {
        if (saveErr) {
          console.error("❌ Session save error for new user:", saveErr);
          return res.status(500).json({ message: "Session save failed" });
        }
        
        console.log("✅ Session saved successfully for new user");
        
        // Send ONLY email verification during registration 
        // (OneSignal sync and journey happen after verification)
        try {
          await sendEmailVerification(user.id);
          console.log(`✅ Email verification sent for user ${user.id}`);
        } catch (verificationError) {
          console.error(`Email verification failed for user ${user.id}:`, verificationError);
          // Don't fail registration if verification email fails
        }
        
        // Send back user without password
        const { password, ...userWithoutPassword } = user;
        return res.status(201).json(userWithoutPassword);
      });
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error("Registration error:", error);
    return res.status(500).json({ message: "Failed to register user", error: error instanceof Error ? error.message : String(error) });
  }
}

// Login handler
export async function login(req: Request, res: Response) {
  try {
    // Validate request data
    const { email, password } = loginSchema.parse(req.body);
    
    // Find user by email (security: mask email in logs)
    console.log("🔍 Looking up user with email:", email.replace(/(.{2}).*(@.*)/, '$1***$2'));
    const user = await storage.getUserByEmail(email);
    console.log("🔍 User lookup result:", user ? `Found user ID ${user.id}` : "User not found");
    
    if (!user) {
      console.log("User not found with email:", email.replace(/(.{2}).*(@.*)/, '$1***$2'));
      return res.status(401).json({ message: "Invalid email or password" });
    }
    
    // Check if user is archived
    if (user.status === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Verify password (security: never log passwords or hashes)
    console.log("Login attempt for:", email.replace(/(.{2}).*(@.*)/, '$1***$2'));
    
    try {
      let passwordMatch = false;
      
      // Check if password is bcrypt format (starts with $2b$)
      if (user.password.startsWith('$2b$')) {
        passwordMatch = await bcrypt.compare(password, user.password);
      } else if (user.password.includes('.')) {
        passwordMatch = await comparePasswords(password, user.password);
      } else {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      
      // Security: Never log password verification results
      if (!passwordMatch) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
    } catch (error) {
      console.error("Error during password verification:", error);
      return res.status(401).json({ message: "Invalid email or password" });
    }
    
    // Use Passport's req.login() for proper authentication
    console.log("🔐 Authenticating user with Passport:", user.id);
    req.login(user as any, (err) => {
      if (err) {
        console.error("❌ Passport login error:", err);
        return res.status(500).json({ message: "Authentication failed" });
      }
      
      // Also set session userId for backward compatibility
      req.session.userId = user.id;
      
      console.log("✅ User authenticated successfully:", user.id);
      console.log("🔍 Authentication status:", {
        sessionId: req.sessionID,
        userId: req.session.userId,
        isAuthenticated: req.isAuthenticated(),
        passportUser: req.user?.id
      });
      
      // Force session save for PostgreSQL store reliability
      req.session.save(async (saveErr) => {
        if (saveErr) {
          console.error("❌ Session save error:", saveErr);
          return res.status(500).json({ message: "Session save failed" });
        }
        
        console.log("✅ Session saved successfully to PostgreSQL");
        
        // INTEGRITY CHECK: Auto-repair missing client profiles on login
        if (user.role === 'client') {
          try {
            const clientProfile = await storage.getClientProfileByUserId(user.id);
            
            if (!clientProfile) {
              console.log(`⚠️ LOGIN INTEGRITY CHECK: User ${user.id} (${user.email}) has no client profile - creating now`);
              
              // Create missing client profile with default values
              await storage.createClientProfile({
                userId: user.id,
                companyName: 'Unknown Company',
                bio: null,
                jobTitle: null,
                projectDescription: null,
                industry: null,
                website: null,
                companySize: null,
                companyId: null,
                useCompanyResources: false,
                signatureRequestId: null,
                signatureUrl: null,
                signatureCompletedAt: null,
                signatureStatus: null,
                agreementAccepted: false,
                agreementAcceptedDate: null,
                cellPhone: null,
                businessPhone: null,
                phoneNumber: null,
                emailNotifications: true,
                pushNotifications: true,
                smsNotifications: false,
                projectUpdates: true,
                marketingEmails: false,
              });
              
              console.log(`✅ LOGIN INTEGRITY CHECK: Created missing client profile for user ${user.id}`);
            }
          } catch (integrityError) {
            console.error(`❌ LOGIN INTEGRITY CHECK FAILED for user ${user.id}:`, integrityError);
            // Don't fail login if integrity check fails - just log the error
          }
        }
        
        // HARDENED: Consistent response contract
        const { password, ...userWithoutPassword } = user;
        return res.status(200).json({
          success: true,
          message: "Login successful",
          user: {
            id: userWithoutPassword.id,
            email: userWithoutPassword.email,
            name: userWithoutPassword.name,
            role: userWithoutPassword.role
          }
        });
      });
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    return res.status(500).json({ message: "Failed to login" });
  }
}

// Logout handler
export async function logout(req: Request, res: Response) {
  try {
    console.log('🔓 Logout request received for user:', req.session.userId);
    
    // Set a timeout to prevent hanging
    const timeoutId = setTimeout(() => {
      console.log('🔓 Logout timeout - forcing completion');
      if (!res.headersSent) {
        res.clearCookie("connect.sid");
        res.status(200).json({ message: "Logged out successfully" });
      }
    }, 5000); // 5 second timeout
    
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
        res.clearCookie("connect.sid");
        res.clearCookie("connect.sid", { path: "/" });
        res.clearCookie("connect.sid", { domain: req.hostname });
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
  // Ensure we always return JSON, never HTML
  res.setHeader('Content-Type', 'application/json');
  
  // CACHE FIX: Force fresh data on every request to prevent 304 responses
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ user: null });
    }
    
    const user = await storage.getUserById(userId);
    if (!user || user.status === "archived") {
      req.session.destroy(() => {});
      return res.status(401).json({ user: null });
    }
    
    // Send back user without password in correct format
    const { password, ...userWithoutPassword } = user;
    return res.status(200).json({ user: userWithoutPassword });
  } catch (error) {
    return res.status(500).json({ user: null });
  }
}

// Middleware to require authentication
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const sessionToken = req.headers['x-session-token'] as string;
    const isSafari = req.headers['user-agent']?.includes('Safari');
    
    console.log("🔍 Safari Debug - Session check:", {
      sessionId: req.sessionID,
      userId: req.session?.userId,
      isAuthenticated: req.isAuthenticated?.(),
      userAgent: isSafari ? 'Safari' : 'Other',
      cookies: req.headers.cookie ? 'Present' : 'Missing',
      hasSessionToken: !!sessionToken,
      url: req.url,
      method: req.method,
      sessionExists: !!req.session,
      sessionData: req.session
    });
    
    // Session token workaround: try to restore session from token if no session
    if (sessionToken && !req.session.userId) {
      // Simple token lookup - the token is the session ID
      const userId = global.safariSessionStore?.[sessionToken];
      if (userId) {
        req.session.userId = userId;
        console.log("🔍 Session restored from token for user:", userId);
      }
    }
    
    // Check for traditional session auth or Google auth
    if (!req.session.userId && !req.isAuthenticated()) {
      console.log("🔍 Safari Debug - Auth failed, no session or passport auth");
      return res.status(401).json({ message: "Authentication required" });
    }
    
    let user;
    if (req.session.userId) {
      // Traditional session-based auth with enhanced error handling for database issues
      try {
        user = await storage.getUserById(req.session.userId);
      } catch (dbError: any) {
        console.error("❌ Database error in auth, attempting retry:", dbError);
        const isDatabaseIssue = dbError.message?.includes('Cannot use a pool after calling end') || 
                               dbError.message?.includes('terminating connection due to administrator command') ||
                               dbError.code === '57P01';
        
        if (isDatabaseIssue) {
          console.log('🔄 Database connection issue in auth, attempting one retry...');
          try {
            // Wait a moment and try once more
            await new Promise(resolve => setTimeout(resolve, 1500));
            user = await storage.getUserById(req.session.userId);
            console.log('✅ Auth retry successful');
          } catch (retryError) {
            console.error('❌ Auth retry also failed:', retryError);
            return res.status(500).json({ message: "Server error" });
          }
        } else {
          return res.status(500).json({ message: "Server error" });
        }
      }
    } else if (req.isAuthenticated() && req.user) {
      // Google auth or other passport-based auth
      user = req.user;
    }
    
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    
    // Check if user is archived
    if (user.status === "archived") {
      console.log("🔍 Safari Debug - User is archived:", user.email);
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Attach the user to the request
    req.user = user;
    console.log("🔍 Safari Debug - Auth success, proceeding to next middleware");
    
    next();
  } catch (error) {
    console.error("Error in requireAuth middleware:", error);
    return res.status(500).json({ message: "Server error" });
  }
}

// Middleware to require admin role
export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    // Use the user already attached by requireAuth middleware
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Check if user is archived (type guard for admin middleware)
    if ((user.status as any) === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Set req.user for compatibility with other middleware
    req.user = user;
    
    if (user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    
    next();
  } catch (error) {
    console.error("Error in requireAdmin middleware:", error);
    return res.status(500).json({ message: "Server error" });
  }
}

// Middleware to require photographer role
export async function requirePhotographer(req: Request, res: Response, next: NextFunction) {
  try {
    // Use the user already attached by requireAuth middleware
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    // Check if user is archived (type guard for photographer middleware)
    if ((user.status as any) === "archived") {
      return res.status(403).json({ 
        message: "This account has been archived. Please contact support for assistance.",
        archived: true
      });
    }
    
    // Set req.user for compatibility with other middleware
    req.user = user;
    
    if (user.role !== "photographer") {
      return res.status(403).json({ message: "Photographer access required" });
    }
    
    next();
  } catch (error) {
    console.error("Error in requirePhotographer middleware:", error);
    return res.status(500).json({ message: "Server error" });
  }
}



// Get all users (limited data for UI purposes)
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
