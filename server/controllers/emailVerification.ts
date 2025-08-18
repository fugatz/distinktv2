// server/controllers/emailVerification.ts
import { Request, Response } from "express";
import { verifyEmailAndTriggerJourney } from "../services/emailVerification";
import { z } from "zod";

const verifyEmailSchema = z.object({
  token: z.string().min(1, "Token is required")
});

export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token } = verifyEmailSchema.parse(req.query);
    
    const user = await verifyEmailAndTriggerJourney(token);
    
    // Set user session after verification
    req.login(user as any, (loginErr) => {
      if (loginErr) {
        console.error("❌ Login error after email verification:", loginErr);
        return res.status(500).json({ message: "Authentication failed after verification" });
      }
      
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("❌ Session save error after verification:", saveErr);
          return res.status(500).json({ message: "Session save failed" });
        }
        
        console.log("✅ User logged in after email verification");
        
        // Send back user without password
        const { password, ...userWithoutPassword } = user;
        return res.status(200).json({
          message: "Email verified successfully",
          user: userWithoutPassword,
          verified: true
        });
      });
    });
    
  } catch (error) {
    console.error("Email verification error:", error);
    return res.status(400).json({ 
      message: error instanceof Error ? error.message : "Email verification failed" 
    });
  }
}

export async function resendVerification(req: Request, res: Response) {
  try {
    const userId = req.session.userId;
    
    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    
    const { sendEmailVerification } = await import("../services/emailVerification");
    await sendEmailVerification(userId);
    
    return res.status(200).json({ message: "Verification email sent" });
    
  } catch (error) {
    console.error("Resend verification error:", error);
    return res.status(500).json({ message: "Failed to resend verification email" });
  }
}