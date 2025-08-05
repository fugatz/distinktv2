import { Request, Response } from "express";
import { z } from "zod";
import { storage } from "../storage.js";
import { emailService } from "../services/email-services.js";
import crypto from "crypto";

// Validation schema for forgot password request
const forgotPasswordSchema = z.object({
  email: z.string().email("Valid email address is required")
});

// Store password reset tokens in memory (in production, use Redis or database)
const resetTokens = new Map<string, { userId: number; expires: Date }>();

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
      
      // Send password reset email from support@distinkt.co
      const emailSent = await emailService.sendEmail({
        to: email,
        subject: "Reset your Distinkt.co password",
        replyTo: "support@distinkt.co",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background-color: #1a1a1a; color: white; padding: 20px; text-align: center;">
              <h1 style="margin: 0; font-size: 24px;">DISTINKT.CO</h1>
            </div>
            
            <div style="padding: 40px 20px; background-color: #f9f9f9;">
              <h2 style="color: #333; margin-bottom: 20px;">Reset Your Password</h2>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
                We received a request to reset the password for your Distinkt.co account associated with <strong>${email}</strong>.
              </p>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 30px;">
                Click the button below to create a new password. This link will expire in 1 hour for security purposes.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}" 
                   style="background-color: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">
                  Reset Your Password
                </a>
              </div>
              
              <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
                If the button doesn't work, you can copy and paste this link into your browser:
              </p>
              
              <p style="background-color: #e9ecef; padding: 10px; border-radius: 5px; word-break: break-all; font-family: monospace; font-size: 14px;">
                ${resetUrl}
              </p>
              
              <p style="color: #999; font-size: 14px; margin-top: 30px;">
                If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.
              </p>
              
              <p style="color: #999; font-size: 14px; margin-top: 20px;">
                Questions? Contact us at <a href="mailto:support@distinkt.co" style="color: #007bff;">support@distinkt.co</a>
              </p>
            </div>
            
            <div style="background-color: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
              <p style="margin: 0;">© 2025 Distinkt.co. All rights reserved.</p>
              <p style="margin: 5px 0 0 0;">Connecting Creative Talent with clients through intelligent project matching.</p>
            </div>
          </div>
        `,
        text: `
Reset Your Distinkt.co Password

We received a request to reset the password for your account associated with ${email}.

To reset your password, visit this link: ${resetUrl}

This link will expire in 1 hour for security purposes.

If you didn't request this password reset, you can safely ignore this email.

Questions? Contact us at support@distinkt.co

© 2025 Distinkt.co. All rights reserved.
        `,
        metadata: {
          type: 'password_reset',
          userId: user.id,
          resetToken: resetToken
        }
      });
      
      if (emailSent) {
        console.log(`✅ Password reset email sent to: ${email}`);
      } else {
        console.error(`❌ Failed to send password reset email to: ${email}`);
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

// Schema for password reset submission
const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters")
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
    
    console.log(`✅ Password successfully reset for user: ${user.email}`);
    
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