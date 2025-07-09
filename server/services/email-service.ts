import nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initializeTransporter();
  }

  private async initializeTransporter() {
    try {
      // Check for required environment variables
      const gmailUser = process.env.GMAIL_USER || process.env.CONTACT_EMAIL || "enquiries@distinkt.co";
      const gmailPassword = process.env.GMAIL_APP_PASSWORD || process.env.GOOGLE_APP_PASSWORD;

      if (!gmailUser || !gmailPassword) {
        console.error('Gmail credentials not configured. Please set GMAIL_USER/CONTACT_EMAIL and GMAIL_APP_PASSWORD/GOOGLE_APP_PASSWORD environment variables.');
        return;
      }

      // Create transporter using Gmail SMTP
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPassword,
        },
        secure: true, // Use TLS
        port: 465,
      });

      // Verify connection
      await this.transporter.verify();
      console.log('Gmail SMTP connection verified successfully');
    } catch (error) {
      console.error('Gmail SMTP connection failed:', error);
      this.transporter = null;
    }
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      console.error('Email transporter not initialized');
      return false;
    }

    try {
      const mailOptions = {
        from: `"Distinkt.co" <${process.env.GMAIL_USER || process.env.CONTACT_EMAIL || "enquiries@distinkt.co"}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html),
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
    const resetUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/reset-password?token=${resetToken}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Password - Distinkt.co</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
          .header { background-color: #000000; padding: 40px 30px; text-align: center; }
          .logo { color: #ffffff; font-size: 24px; font-weight: bold; margin: 0; }
          .content { padding: 40px 30px; }
          .button { display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 6px; font-weight: 600; margin: 24px 0; }
          .button:hover { background-color: #333333; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; font-size: 14px; color: #666; border-top: 1px solid #e9ecef; }
          .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 6px; padding: 16px; margin: 24px 0; color: #856404; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">Distinkt.co</h1>
          </div>
          
          <div class="content">
            <h2>Reset Your Password</h2>
            
            <p>You recently requested to reset your password for your Distinkt.co account. Click the button below to reset it.</p>
            
            <p style="text-align: center;">
              <a href="${resetUrl}" class="button">Reset Your Password</a>
            </p>
            
            <p>If the button doesn't work, you can also copy and paste the following link into your browser:</p>
            <p style="word-break: break-all; color: #666; font-size: 14px;">${resetUrl}</p>
            
            <div class="warning">
              <strong>Security Notice:</strong> This link will expire in 1 hour for your security. If you didn't request this password reset, please ignore this email or contact our support team.
            </div>
            
            <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
            
            <p>Best regards,<br>The Distinkt.co Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
            <p>You're receiving this email because you requested a password reset for your account.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
Reset Your Password - Distinkt.co

You recently requested to reset your password for your Distinkt.co account. 

To reset your password, visit: ${resetUrl}

This link will expire in 1 hour for your security.

If you didn't request this password reset, please ignore this email or contact our support team.

Best regards,
The Distinkt.co Team

© ${new Date().getFullYear()} Distinkt.co. All rights reserved.
    `;

    return this.sendEmail({
      to: email,
      subject: 'Reset Your Password - Distinkt.co',
      html,
      text,
    });
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
}

export const emailService = new EmailService();