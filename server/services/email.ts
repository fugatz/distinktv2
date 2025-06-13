import nodemailer from 'nodemailer';
import { formatDate } from '../utils/date';

// Email configuration using Google Workspace
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GOOGLE_EMAIL_ADDRESS,
    pass: process.env.GOOGLE_APP_PASSWORD,
  },
});

interface EmailParams {
  to: string;
  subject: string;
  html: string;
  cc?: string[];
  attachments?: Array<{
    filename: string;
    path: string;
  }>;
}

// Base email template
const getEmailTemplate = (content: string, title: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      color: #333;
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 30px;
    }
    .footer {
      background: #f8f9fa;
      padding: 20px;
      text-align: center;
      color: #666;
      font-size: 14px;
    }
    .btn {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 24px;
      text-decoration: none;
      border-radius: 5px;
      margin: 10px 0;
    }
    .alert {
      background: #fff3cd;
      border: 1px solid #ffeaa7;
      color: #856404;
      padding: 15px;
      border-radius: 5px;
      margin: 15px 0;
    }
    .success {
      background: #d4edda;
      border: 1px solid #c3e6cb;
      color: #155724;
      padding: 15px;
      border-radius: 5px;
      margin: 15px 0;
    }
    .info {
      background: #d1ecf1;
      border: 1px solid #bee5eb;
      color: #0c5460;
      padding: 15px;
      border-radius: 5px;
      margin: 15px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Distinkt.co</h1>
      <p>Creative Talent Matching Platform</p>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>© 2025 Distinkt.co - Connecting Creative Talent Worldwide</p>
      <p>Visit us at <a href="https://distinkt.co">distinkt.co</a></p>
    </div>
  </div>
</body>
</html>
`;

export class EmailService {
  static async sendEmail(params: EmailParams): Promise<boolean> {
    try {
      if (!process.env.GOOGLE_EMAIL_ADDRESS || !process.env.GOOGLE_APP_PASSWORD) {
        console.error('Google email credentials not configured');
        return false;
      }

      const mailOptions = {
        from: `"Distinkt.co" <${process.env.GOOGLE_EMAIL_ADDRESS}>`,
        to: params.to,
        cc: params.cc,
        subject: params.subject,
        html: params.html,
        attachments: params.attachments,
      };

      const result = await transporter.sendMail(mailOptions);
      console.log('📧 Email sent successfully:', {
        to: params.to,
        subject: params.subject,
        messageId: result.messageId
      });
      return true;
    } catch (error) {
      console.error('📧 Email sending failed:', error);
      return false;
    }
  }

  // Director notification for new project match
  static async notifyDirectorOfMatch(
    directorEmail: string,
    directorName: string,
    projectTitle: string,
    clientName: string,
    matchScore: number,
    projectUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>New Project Match Available!</h2>
      <p>Hi ${directorName},</p>
      <p>Great news! You've been matched with a new project that aligns perfectly with your creative style and expertise.</p>
      
      <div class="info">
        <h3>Project Details:</h3>
        <p><strong>Project:</strong> ${projectTitle}</p>
        <p><strong>Client:</strong> ${clientName}</p>
        <p><strong>Match Score:</strong> ${matchScore}% compatibility</p>
      </div>
      
      <p>This project has been selected for you based on your portfolio, experience, and creative preferences. Review the full brief and submit your interest if you'd like to be considered.</p>
      
      <a href="${projectUrl}" class="btn">View Project Details</a>
      
      <p>Don't miss this opportunity to work on an exciting new project!</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: directorEmail,
      subject: `New Project Match: ${projectTitle} (${matchScore}% Match)`,
      html: getEmailTemplate(content, 'New Project Match'),
    });
  }

  // Client notification for shortlist updates
  static async notifyClientOfShortlist(
    clientEmail: string,
    clientName: string,
    projectTitle: string,
    directorsCount: number,
    shortlistUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>Your Project Shortlist is Ready!</h2>
      <p>Hi ${clientName},</p>
      <p>Excellent news! We've curated a shortlist of ${directorsCount} talented directors for your project.</p>
      
      <div class="success">
        <h3>Project: ${projectTitle}</h3>
        <p><strong>${directorsCount} directors</strong> have been carefully selected based on their creative style, experience, and compatibility with your project requirements.</p>
      </div>
      
      <p>Each director has been matched using our AI-powered system that analyzes creative style, technical expertise, and project fit. You can now review their portfolios and select your preferred candidates.</p>
      
      <a href="${shortlistUrl}" class="btn">Review Shortlist</a>
      
      <p>Take your time to review each director's work and select the ones you'd like to invite for treatments.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: `Shortlist Ready: ${directorsCount} Directors Selected for ${projectTitle}`,
      html: getEmailTemplate(content, 'Shortlist Ready'),
    });
  }

  // Director availability check
  static async requestDirectorAvailability(
    directorEmail: string,
    directorName: string,
    projectTitle: string,
    clientName: string,
    shootDates: string,
    responseUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>Availability Check Required</h2>
      <p>Hi ${directorName},</p>
      <p>You've been shortlisted for an exciting project! We need to confirm your availability for the proposed shoot dates.</p>
      
      <div class="info">
        <h3>Project Details:</h3>
        <p><strong>Project:</strong> ${projectTitle}</p>
        <p><strong>Client:</strong> ${clientName}</p>
        <p><strong>Proposed Shoot Dates:</strong> ${shootDates}</p>
      </div>
      
      <div class="alert">
        <p><strong>Action Required:</strong> Please confirm your availability as soon as possible. The client is waiting for responses to move forward with the selection process.</p>
      </div>
      
      <a href="${responseUrl}" class="btn">Confirm Availability</a>
      
      <p>If you're available and interested, you'll be invited to submit a treatment for this project.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: directorEmail,
      subject: `Availability Check: ${projectTitle}`,
      html: getEmailTemplate(content, 'Availability Check Required'),
    });
  }

  // Document signing notifications
  static async notifyDocumentSigning(
    recipientEmail: string,
    recipientName: string,
    documentType: string,
    documentTitle: string,
    signingUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>Document Ready for Signature</h2>
      <p>Hi ${recipientName},</p>
      <p>Your ${documentType} is ready for your signature.</p>
      
      <div class="info">
        <h3>Document Details:</h3>
        <p><strong>Document:</strong> ${documentTitle}</p>
        <p><strong>Type:</strong> ${documentType}</p>
      </div>
      
      <div class="alert">
        <p><strong>Action Required:</strong> Please sign the document using the secure link provided in your Distinkt.co dashboard.</p>
      </div>
      
      <p>Once signed, you'll have full access to all platform features.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: `Document Ready for Signature: ${documentTitle}`,
      html: getEmailTemplate(content, 'Document Signing Required'),
    });
  }

  static async notifyDocumentCompleted(
    recipientEmail: string,
    recipientName: string,
    documentType: string,
    documentTitle: string
  ): Promise<boolean> {
    const content = `
      <h2>Document Signed Successfully</h2>
      <p>Hi ${recipientName},</p>
      <p>Great news! Your ${documentType} has been successfully signed and processed.</p>
      
      <div class="success">
        <h3>Document Status:</h3>
        <p><strong>Document:</strong> ${documentTitle}</p>
        <p><strong>Status:</strong> ✅ Completed</p>
      </div>
      
      <p>You now have full access to all platform features. Welcome to Distinkt.co!</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: `Document Signed Successfully: ${documentTitle}`,
      html: getEmailTemplate(content, 'Document Completed'),
    });
  }

  // Availability check for directors
  static async sendAvailabilityCheck(
    recipientEmail: string,
    recipientName: string,
    projectTitle: string,
    deadline: string
  ): Promise<boolean> {
    const content = `
      <h2>Availability Check</h2>
      <p>Hi ${recipientName},</p>
      <p>We have a project that might be a great fit for you: <strong>"${projectTitle}"</strong></p>
      
      <div class="alert">
        <p><strong>Response Required by:</strong> ${deadline}</p>
      </div>
      
      <p>Could you please confirm your availability? This is an exciting opportunity to work on a creative project that matches your style and expertise.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: `Availability Check: ${projectTitle}`,
      html: getEmailTemplate(content, 'Availability Check'),
    });
  }

  // Document signing notification
  static async notifyDocumentSigning(
    recipientEmail: string,
    recipientName: string,
    documentType: string,
    projectTitle: string,
    signingUrl: string,
    deadline?: string
  ): Promise<boolean> {
    const content = `
      <h2>Document Ready for Signature</h2>
      <p>Hi ${recipientName},</p>
      <p>Your ${documentType} is ready for digital signature. Please review and sign the document to proceed with the project.</p>
      
      <div class="info">
        <h3>Document Details:</h3>
        <p><strong>Document Type:</strong> ${documentType}</p>
        <p><strong>Project:</strong> ${projectTitle}</p>
        ${deadline ? `<p><strong>Deadline:</strong> ${deadline}</p>` : ''}
      </div>
      
      <div class="alert">
        <p><strong>Action Required:</strong> Please review and sign the document as soon as possible to avoid any delays in the project timeline.</p>
      </div>
      
      <a href="${signingUrl}" class="btn">Review & Sign Document</a>
      
      <p>The document signing process is secure and legally binding. Once signed, all parties will receive a copy for their records.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: `Document Signature Required: ${documentType} - ${projectTitle}`,
      html: getEmailTemplate(content, 'Document Signature Required'),
    });
  }

  // Treatment submission notification
  static async notifyTreatmentSubmission(
    clientEmail: string,
    clientName: string,
    directorName: string,
    projectTitle: string,
    treatmentUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>New Treatment Submitted</h2>
      <p>Hi ${clientName},</p>
      <p>${directorName} has submitted their creative treatment for your project. You can now review their approach and creative vision.</p>
      
      <div class="success">
        <h3>Treatment Details:</h3>
        <p><strong>Director:</strong> ${directorName}</p>
        <p><strong>Project:</strong> ${projectTitle}</p>
        <p><strong>Status:</strong> Ready for Review</p>
      </div>
      
      <p>The treatment includes their creative approach, visual references, and detailed execution plan. Take your time to review and provide feedback.</p>
      
      <a href="${treatmentUrl}" class="btn">Review Treatment</a>
      
      <p>Once you've reviewed all treatments, you can select your preferred director and move forward with the project.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: `New Treatment: ${directorName} - ${projectTitle}`,
      html: getEmailTemplate(content, 'Treatment Submitted'),
    });
  }

  // Project award notification
  static async notifyProjectAward(
    directorEmail: string,
    directorName: string,
    projectTitle: string,
    clientName: string,
    projectUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>🎉 Congratulations! You've Won the Project!</h2>
      <p>Hi ${directorName},</p>
      <p>Fantastic news! You've been selected as the director for this exciting project. The client was impressed with your treatment and creative vision.</p>
      
      <div class="success">
        <h3>Project Award:</h3>
        <p><strong>Project:</strong> ${projectTitle}</p>
        <p><strong>Client:</strong> ${clientName}</p>
        <p><strong>Status:</strong> Awarded to You!</p>
      </div>
      
      <p>The client chose your treatment based on your creative approach and professional expertise. You can now access the full project details and begin the pre-production phase.</p>
      
      <a href="${projectUrl}" class="btn">Access Project Dashboard</a>
      
      <p>Next steps include signing the director agreement and coordinating with the client on production details.</p>
      <p>Congratulations again on this achievement!</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: directorEmail,
      subject: `🎉 Project Awarded: ${projectTitle} - ${clientName}`,
      html: getEmailTemplate(content, 'Project Awarded'),
    });
  }

  // General messaging between users
  static async sendUserMessage(
    recipientEmail: string,
    recipientName: string,
    senderName: string,
    subject: string,
    message: string,
    projectTitle?: string,
    replyUrl?: string
  ): Promise<boolean> {
    const content = `
      <h2>New Message from ${senderName}</h2>
      <p>Hi ${recipientName},</p>
      <p>You have received a new message${projectTitle ? ` regarding your project "${projectTitle}"` : ''}.</p>
      
      <div class="info">
        <h3>Message:</h3>
        <p style="font-style: italic; background: #f8f9fa; padding: 15px; border-left: 4px solid #667eea; margin: 15px 0;">
          ${message.replace(/\n/g, '<br>')}
        </p>
        <p><strong>From:</strong> ${senderName}</p>
        ${projectTitle ? `<p><strong>Project:</strong> ${projectTitle}</p>` : ''}
      </div>
      
      ${replyUrl ? `<a href="${replyUrl}" class="btn">Reply to Message</a>` : ''}
      
      <p>You can reply to this message through the platform to continue the conversation.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: `Message from ${senderName}${projectTitle ? ` - ${projectTitle}` : ''}: ${subject}`,
      html: getEmailTemplate(content, 'New Message'),
    });
  }

  // Test email function
  static async sendTestEmail(recipientEmail: string): Promise<boolean> {
    const content = `
      <h2>Email Configuration Test</h2>
      <p>This is a test email to verify that your Google Workspace email integration is working correctly.</p>
      
      <div class="success">
        <p><strong>Configuration Status:</strong> ✅ Working</p>
        <p><strong>SMTP Server:</strong> Gmail (Google Workspace)</p>
        <p><strong>Sender:</strong> ${process.env.GOOGLE_EMAIL_ADDRESS}</p>
        <p><strong>Time:</strong> ${formatDate(new Date())}</p>
      </div>
      
      <p>Your email system is now ready to send notifications for:</p>
      <ul>
        <li>Director project matches</li>
        <li>Availability checks</li>
        <li>Document signing notifications</li>
        <li>Treatment submissions</li>
        <li>Project awards</li>
        <li>General messaging</li>
      </ul>
      
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: recipientEmail,
      subject: 'Distinkt.co Email Configuration Test',
      html: getEmailTemplate(content, 'Email Test'),
    });
  }

  // Welcome email for new directors
  static async sendDirectorWelcomeEmail(
    directorEmail: string,
    directorName: string,
    profileUrl: string
  ): Promise<boolean> {
    const welcomeEmailHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Distinkt.co</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafa;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); padding: 40px 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 300; letter-spacing: 2px;">
              DISTINKT.CO
            </h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px; font-weight: 300;">
              Creative Talent Matching Platform
            </p>
          </div>

          <!-- Welcome Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #333; font-size: 28px; margin: 0 0 20px 0; font-weight: 400;">
              Welcome to the Creative Community!
            </h2>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Hi ${directorName},<br><br>
              We're thrilled to have you join Distinkt.co as a <strong>Director</strong>. You're now part of an exclusive network of world-class creative talent that's reshaping how commercial projects come to life.
            </p>

            <div style="background-color: #f8fafa; border-left: 4px solid #6a8d8d; padding: 20px; margin: 25px 0;">
              <h3 style="color: #6a8d8d; margin: 0 0 15px 0; font-size: 18px;">What happens next?</h3>
              <ul style="color: #555; margin: 0; padding-left: 20px; line-height: 1.8;">
                <li><strong>Complete Your Profile:</strong> Add your portfolio, reel, and creative preferences</li>
                <li><strong>AI Matching:</strong> Our intelligent system will match you with perfect projects</li>
                <li><strong>Direct Opportunities:</strong> Receive curated project briefs that fit your style</li>
                <li><strong>Seamless Workflow:</strong> From brief to agreement, everything happens on platform</li>
              </ul>
            </div>

            <h3 style="color: #333; font-size: 20px; margin: 30px 0 15px 0;">Your Creative Journey Starts Here</h3>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Distinkt.co uses cutting-edge AI to analyze project briefs and match them with directors based on creative style, technical expertise, geographic preferences, and personal compatibility. No more generic casting calls – just projects that truly align with your vision.
            </p>

            <div style="text-align: center; margin: 35px 0;">
              <a href="${profileUrl}" style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block; letter-spacing: 1px;">
                COMPLETE YOUR PROFILE
              </a>
            </div>

            <div style="background-color: #fff8e7; border: 1px solid #f0d000; border-radius: 6px; padding: 20px; margin: 25px 0;">
              <h4 style="color: #b8860b; margin: 0 0 10px 0; font-size: 16px;">Pro Tip</h4>
              <p style="color: #8b6914; margin: 0; font-size: 14px; line-height: 1.5;">
                The more detailed your profile, the better our AI matching becomes. Include your creative influences, preferred project types, and unique directorial approach to receive the most relevant opportunities.
              </p>
            </div>

            <h3 style="color: #333; font-size: 18px; margin: 30px 0 15px 0;">Need Support?</h3>
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 10px 0;">
              Our team is here to help you succeed. Reach out anytime:
            </p>
            <p style="color: #6a8d8d; font-size: 16px; margin: 0;">
              <a href="mailto:support@distinkt.co" style="color: #6a8d8d; text-decoration: none;">support@distinkt.co</a>
            </p>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafa; padding: 30px; text-align: center; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 14px; margin: 0 0 10px 0;">
              Welcome to the future of creative collaboration
            </p>
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              Distinkt.co | Creative Talent Matching Platform<br>
              This email was sent to a new director joining our platform
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: directorEmail,
      subject: 'Welcome to Distinkt.co - Your Creative Journey Begins',
      html: welcomeEmailHtml,
    });
  }

  // Welcome email for new clients
  static async sendClientWelcomeEmail(
    clientEmail: string,
    clientName: string,
    dashboardUrl: string
  ): Promise<boolean> {
    const welcomeEmailHtml = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to Distinkt.co</title>
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafa;">
        <div style="max-width: 600px; margin: 0 auto; background-color: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); padding: 40px 20px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 300; letter-spacing: 2px;">
              DISTINKT.CO
            </h1>
            <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px; font-weight: 300;">
              Creative Talent Matching Platform
            </p>
          </div>

          <!-- Welcome Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #333; font-size: 28px; margin: 0 0 20px 0; font-weight: 400;">
              Welcome to Intelligent Creative Matching!
            </h2>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Hi ${clientName},<br><br>
              Welcome to Distinkt.co! You now have access to the world's most advanced platform for finding and hiring commercial directors, photographers, and editors. Say goodbye to endless casting searches and hello to intelligent, AI-powered talent matching.
            </p>

            <div style="background-color: #f8fafa; border-left: 4px solid #6a8d8d; padding: 20px; margin: 25px 0;">
              <h3 style="color: #6a8d8d; margin: 0 0 15px 0; font-size: 18px;">How it works:</h3>
              <ul style="color: #555; margin: 0; padding-left: 20px; line-height: 1.8;">
                <li><strong>Upload Your Brief:</strong> Share your project vision and requirements</li>
                <li><strong>AI Analysis:</strong> Our system intelligently matches your brief with perfect talent</li>
                <li><strong>Curated Shortlists:</strong> Receive handpicked directors based on compatibility</li>
                <li><strong>Streamlined Process:</strong> From brief to signed agreements, all in one platform</li>
              </ul>
            </div>

            <h3 style="color: #333; font-size: 20px; margin: 30px 0 15px 0;">Find Your Perfect Creative Match</h3>
            
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
              Our AI doesn't just match keywords – it understands creative styles, analyzes portfolio compatibility, considers geographic preferences, and evaluates personal working styles. The result? Directors who truly understand your vision and can bring it to life.
            </p>

            <div style="text-align: center; margin: 35px 0;">
              <a href="${dashboardUrl}" style="background: linear-gradient(135deg, #6a8d8d 0%, #5a7a7a 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 500; display: inline-block; letter-spacing: 1px;">
                CREATE YOUR FIRST PROJECT
              </a>
            </div>

            <div style="background-color: #e8f5e8; border: 1px solid #4caf50; border-radius: 6px; padding: 20px; margin: 25px 0;">
              <h4 style="color: #2e7d32; margin: 0 0 10px 0; font-size: 16px;">Smart Matching</h4>
              <p style="color: #388e3c; margin: 0; font-size: 14px; line-height: 1.5;">
                Our platform has successfully matched over 1,000 projects with the perfect creative talent. Upload your brief and experience the difference intelligent matching makes.
              </p>
            </div>

            <h3 style="color: #333; font-size: 18px; margin: 30px 0 15px 0;">Ready to Get Started?</h3>
            <p style="color: #555; font-size: 16px; line-height: 1.6; margin: 0 0 10px 0;">
              Questions about the platform? Our team is standing by to help:
            </p>
            <p style="color: #6a8d8d; font-size: 16px; margin: 0;">
              <a href="mailto:support@distinkt.co" style="color: #6a8d8d; text-decoration: none;">support@distinkt.co</a>
            </p>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafa; padding: 30px; text-align: center; border-top: 1px solid #eee;">
            <p style="color: #888; font-size: 14px; margin: 0 0 10px 0;">
              The future of creative talent discovery starts here
            </p>
            <p style="color: #aaa; font-size: 12px; margin: 0;">
              Distinkt.co | Creative Talent Matching Platform<br>
              This email was sent to a new client joining our platform
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: 'Welcome to Distinkt.co - Intelligent Creative Matching',
      html: welcomeEmailHtml,
    });
  }
}