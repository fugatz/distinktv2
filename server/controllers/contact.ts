import { Request, Response } from "express";
import { contactFormSchema } from "@shared/schema";
import sgMail from "@sendgrid/mail";

// We'll check for the SENDGRID_API_KEY environment variable before sending emails
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || "contact@distinkt.co"; // Default fallback

// Initialize SendGrid if API key is available
if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
}

export async function handleContactForm(req: Request, res: Response) {
  try {
    // Validate the form data
    const validatedData = contactFormSchema.parse(req.body);
    
    // Verify reCAPTCHA token here (if needed)
    // This would typically involve making a request to Google's reCAPTCHA verification API
    // For now, we're just checking that a token exists
    
    if (!validatedData.recaptchaToken) {
      return res.status(400).json({ 
        message: "reCAPTCHA verification failed" 
      });
    }
    
    // Prepare the email content
    const emailContent = {
      to: CONTACT_EMAIL,
      from: CONTACT_EMAIL, // Use your verified sender in SendGrid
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
    
    // If SendGrid API key is available, send the email
    if (SENDGRID_API_KEY) {
      await sgMail.send(emailContent);
      return res.status(200).json({ message: "Message sent successfully" });
    } else {
      // Log the message instead if no API key is available
      console.log("Contact form submission received:");
      console.log(`From: ${validatedData.name} (${validatedData.email})`);
      console.log(`Subject: ${validatedData.subject}`);
      console.log(`Message: ${validatedData.message}`);
      
      return res.status(200).json({ 
        message: "Message received successfully",
        note: "Currently in development mode - email will be sent when configured"
      });
    }
  } catch (error) {
    console.error("Error processing contact form:", error);
    return res.status(400).json({ 
      message: error instanceof Error ? error.message : "Failed to process contact form"
    });
  }
}