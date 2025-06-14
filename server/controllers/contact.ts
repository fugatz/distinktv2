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
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GOOGLE_EMAIL_ADDRESS,
      pass: process.env.GOOGLE_APP_PASSWORD
    }
  });
};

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
    
    // Check if email credentials are available
    if (!process.env.GOOGLE_EMAIL_ADDRESS || !process.env.GOOGLE_APP_PASSWORD) {
      // Log the message if no email credentials are available
      console.log("Contact form submission received:");
      console.log(`From: ${validatedData.name} (${validatedData.email})`);
      console.log(`Subject: ${validatedData.subject}`);
      console.log(`Message: ${validatedData.message}`);
      
      return res.status(200).json({ 
        message: "Message received successfully",
        note: "Email will be sent when configured"
      });
    }

    // Send email using nodemailer
    try {
      const transporter = createTransporter();
      
      const mailOptions = {
        from: `"Distinkt.co Contact" <${process.env.GOOGLE_EMAIL_ADDRESS}>`,
        to: CONTACT_EMAIL,
        subject: `Contact Form: ${validatedData.subject}`,
        text: `
Name: ${validatedData.name}
Email: ${validatedData.email}

Message:
${validatedData.message}
        `,
        html: `
          <strong>New contact form submission from Distinkt.co</strong>
          <p><strong>Name:</strong> ${validatedData.name}</p>
          <p><strong>Email:</strong> ${validatedData.email}</p>
          <p><strong>Subject:</strong> ${validatedData.subject}</p>
          <p><strong>Message:</strong><br>${validatedData.message.replace(/\n/g, '<br>')}</p>
        `,
      };

      await transporter.sendMail(mailOptions);
      return res.status(200).json({ message: "Message sent successfully" });
    } catch (emailError) {
      console.error("Error sending contact email:", emailError);
      return res.status(500).json({ 
        message: "Failed to send message" 
      });
    }
  } catch (error) {
    console.error("Error processing contact form:", error);
    return res.status(400).json({ 
      message: error instanceof Error ? error.message : "Failed to process contact form"
    });
  }
}