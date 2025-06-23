import { Request, Response } from "express";
import { contactFormSchema } from "@shared/schema";
import nodemailer from "nodemailer";
import fetch from "node-fetch";

const CONTACT_EMAIL = process.env.CONTACT_EMAIL || "enquiries@distinkt.co";

// Verify reCAPTCHA token with Google
async function verifyRecaptcha(token: string): Promise<boolean> {
  const secretKey = process.env.RECAPTCHA_SECRET_KEY;
  if (!secretKey) {
    console.warn("RECAPTCHA_SECRET_KEY not configured");
    return true; // Allow in development if not configured
  }

  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${secretKey}&response=${token}`
    });

    const data = await response.json() as { success: boolean; score?: number; 'error-codes'?: string[] };
    console.log("reCAPTCHA verification response:", data);
    
    // For v3, check both success and score (>= 0.5)
    if (!data.success || (data.score !== undefined && data.score < 0.5)) {
      console.warn("reCAPTCHA verification failed:", data);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error("reCAPTCHA verification error:", error);
    return false;
  }
}

// Create transporter for email sending
// Enhanced email service configuration
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || "enquiries@distinkt.co";

export async function handleContactForm(req: Request, res: Response) {
  try {
    // Validate the form data
    const validatedData = contactFormSchema.parse(req.body);
    
    // Verify reCAPTCHA token (allow development bypass)
    if (!validatedData.recaptchaToken) {
      return res.status(400).json({ 
        message: "reCAPTCHA verification required" 
      });
    }

    // Skip reCAPTCHA verification for development bypass token
    if (validatedData.recaptchaToken !== "development-bypass") {
      const recaptchaValid = await verifyRecaptcha(validatedData.recaptchaToken);
      if (!recaptchaValid) {
        return res.status(400).json({ 
          message: "Security verification failed. Please try again." 
        });
      }
    } else {
      console.log("Using development bypass for reCAPTCHA verification");
    }
    
    // Send email using enhanced email service
    try {
      console.log("Sending contact form email via enhanced service:", {
        name: validatedData.name,
        email: validatedData.email,
        inquiryType: validatedData.inquiryType,
        subject: validatedData.subject
      });

      const emailSent = await emailService.sendContactFormEmail({
        name: validatedData.name,
        email: validatedData.email,
        inquiryType: validatedData.inquiryType,
        subject: validatedData.subject,
        message: validatedData.message,
        company: validatedData.company,
        phoneNumber: validatedData.phoneNumber,
        preferredContactMethod: validatedData.preferredContactMethod,
        projectType: validatedData.projectType,
        budget: validatedData.budget,
        timeline: validatedData.timeline
      });

      if (emailSent) {
        const contactEmail = process.env.CONTACT_EMAIL || "enquiries@distinkt.co";
        console.log("✅ Contact form email sent successfully to:", contactEmail);
        return res.status(200).json({ 
          message: "Message sent successfully",
          recipient: contactEmail
        });
      } else {
        console.error("❌ Enhanced email service failed to send contact form");
        return res.status(500).json({ 
          message: "Failed to send message - email service error"
        });
      }
    } catch (emailError) {
      console.error("❌ Error sending contact email via enhanced service:", emailError);
      return res.status(500).json({ 
        message: "Failed to send message",
        error: emailError instanceof Error ? emailError.message : 'Unknown error'
      });
    }
  } catch (error) {
    console.error("Error processing contact form:", error);
    return res.status(400).json({ 
      message: error instanceof Error ? error.message : "Failed to process contact form"
    });
  }
}