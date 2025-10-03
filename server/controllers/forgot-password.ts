import { Request, Response } from "express";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { storage } from "../storage.js";
import { oneSignalEmailService } from "../services/onesignal-email.js";
import crypto from "crypto";
import bcrypt from "bcrypt";

// Validation schema for forgot password request
const forgotPasswordSchema = z.object({
  email: z.string().email("Valid email address is required")
});

// Store password reset tokens in memory (in production, use Redis or database)
const resetTokens = new Map<string, { userId: number; expires: Date }>();

// Rate limiting for password reset requests
const resetRequestRates = new Map<string, { count: number; lastRequest: Date }>();
const RESET_RATE_LIMIT = 1; // Max 1 request per email
const RESET_RATE_WINDOW = 15 * 60 * 1000; // 15 minutes window

// Clean up expired tokens periodically
setInterval(() => {
  const now = new Date();
  for (const [token, data] of resetTokens.entries()) {
    if (data.expires < now) {
      resetTokens.delete(token);
    }
  }
}, 60000); // Clean up every minute

export async function handleForgotPassword(req: Request, res: Response) {
  try {
    // Validate request data
    const { email } = forgotPasswordSchema.parse(req.body);
    
    console.log(`🔐 Password reset requested for: ${email}`);
    
    // Rate limiting check
    const now = new Date();
    const rateData = resetRequestRates.get(email);
    
    if (rateData) {
      const timeSinceLastRequest = now.getTime() - rateData.lastRequest.getTime();
      
      if (timeSinceLastRequest < RESET_RATE_WINDOW && rateData.count >= RESET_RATE_LIMIT) {
        const remainingTime = Math.ceil((RESET_RATE_WINDOW - timeSinceLastRequest) / (60 * 1000));
        return res.status(429).json({
          message: `Too many password reset requests. Please wait ${remainingTime} minutes before requesting again.`,
          rateLimited: true
        });
      }
      
      // Reset count if window has passed
      if (timeSinceLastRequest >= RESET_RATE_WINDOW) {
        rateData.count = 1;
        rateData.lastRequest = now;
      } else {
        rateData.count++;
        rateData.lastRequest = now;
      }
    } else {
      // First request for this email
      resetRequestRates.set(email, { count: 1, lastRequest: now });
    }
    
    // Check if user exists (don't reveal if user exists or not for security)
    const user = await storage.getUserByEmail(email);
    
    if (user && user.status === "active") {
      // Generate secure reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
      
      // Store token with user ID and expiry
      resetTokens.set(resetToken, {
        userId: user.id,
        expires: tokenExpiry
      });
      
      // Create reset URL - use production domain for the real site
      const baseUrl = process.env.FRONTEND_URL || process.env.REPLIT_DOMAINS || `${req.get('x-forwarded-proto') || req.protocol || 'https'}://${req.get('host')}`;
      const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
      
      // Send password reset email via OneSignal (not Gmail SMTP)
      const emailResult = await oneSignalEmailService.sendPasswordResetEmail({
        email,
        resetUrl
      });
      
      if (emailResult.success) {
        console.log(`✅ Password reset email sent via OneSignal to: ${email}`);
      } else {
        console.error(`❌ Failed to send password reset email to: ${email}:`, emailResult.error);
      }
    } else {
      console.log(`⚠️ Password reset requested for non-existent or inactive user: ${email}`);
      // Don't reveal whether user exists - still log for security monitoring
    }
    
    // Always return success message (don't reveal if user exists)
    return res.status(200).json({
      message: "If an account with that email exists, we've sent you a password reset link.",
      success: true
    });
    
  } catch (error) {
    console.error("Error processing forgot password request:", error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid email address provided",
        error: error.errors[0]?.message
      });
    }
    
    return res.status(500).json({
      message: "Unable to process password reset request. Please try again later.",
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

// Helper function to verify reset token
export function verifyResetToken(token: string): { userId: number; isValid: boolean } {
  const tokenData = resetTokens.get(token);
  
  if (!tokenData) {
    return { userId: 0, isValid: false };
  }
  
  if (tokenData.expires < new Date()) {
    resetTokens.delete(token); // Clean up expired token
    return { userId: 0, isValid: false };
  }
  
  return { userId: tokenData.userId, isValid: true };
}

// Helper function to consume (delete) reset token after use
export function consumeResetToken(token: string): boolean {
  return resetTokens.delete(token);
}

// Schema for password reset submission with enhanced validation
const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter") 
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character")
});

export async function handleResetPassword(req: Request, res: Response) {
  try {
    // Validate request data
    const { token, password } = resetPasswordSchema.parse(req.body);
    
    console.log(`🔐 Processing password reset with token: ${token.substring(0, 8)}...`);
    
    // Check if token exists and is valid
    const tokenData = resetTokens.get(token);
    if (!tokenData) {
      return res.status(400).json({ 
        message: "Invalid or expired reset token" 
      });
    }
    
    // Check if token has expired
    if (tokenData.expires < new Date()) {
      resetTokens.delete(token);
      return res.status(400).json({ 
        message: "Reset token has expired" 
      });
    }
    
    // Get user by ID from token
    const user = await storage.getUserById(tokenData.userId);
    if (!user || user.status === "archived") {
      resetTokens.delete(token);
      return res.status(400).json({ 
        message: "User not found" 
      });
    }
    
    // Hash new password and update user
    const hashedPassword = bcrypt.hashSync(password, 10);
    await storage.updateUser(tokenData.userId, { password: hashedPassword });
    
    // Remove used token
    resetTokens.delete(token);
    
    // Audit logging
    console.log(`✅ Password successfully reset for user: ${user.email}`, {
      userId: user.id,
      email: user.email,
      timestamp: new Date().toISOString(),
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      action: 'password_reset_completed'
    });
    
    // Send confirmation email via OneSignal (not Gmail SMTP)
    const confirmationResult = await oneSignalEmailService.sendPasswordChangedEmail({
      email: user.email
    });
    
    if (confirmationResult.success) {
      console.log(`✅ Password change confirmation email sent via OneSignal to: ${user.email}`);
    } else {
      console.error(`❌ Failed to send password change confirmation to: ${user.email}:`, confirmationResult.error);
    }
    
    return res.status(200).json({ 
      message: "Password has been reset successfully. You can now sign in with your new password.",
      success: true 
    });
  } catch (error) {
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    console.error('Reset password error:', error);
    return res.status(500).json({ message: "Internal server error" });
  }
}