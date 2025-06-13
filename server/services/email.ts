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

  // Welcome email for new talent (directors, photographers, editors)
  static async sendTalentWelcomeEmail(
    talentEmail: string,
    talentName: string,
    profileUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>Welcome aboard!</h2>
      <p>Hi ${talentName},</p>
      <p>Welcome aboard! As standout creative <strong>Talent</strong>, you're now part of our network connecting with real gigs and creative projects.</p>
      
      <div class="info">
        <h3>Here's what to expect next:</h3>
        <ul>
          <li><strong>Tailored Gig Alerts</strong><br>
              You'll receive notifications when new opportunities closely match your creative expertise.</li>
          <li><strong>Quick Setup Tools</strong><br>
              Build your profile, showcase your skills, and start pitching in just a few minutes.</li>
          <li><strong>Dedicated Support</strong><br>
              Our team is here to help your onboarding go smoothly from start to finish.</li>
        </ul>
      </div>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      
      <div class="alert">
        <h3>Next Steps:</h3>
        <ol>
          <li>Fill out or update your profile</li>
          <li>Explore the latest gigs in your field</li>
          <li>Let us know if you need assistance or adjustments</li>
        </ol>
      </div>
      
      <a href="${profileUrl}" class="btn">Complete Your Profile</a>
      
      <p>Thank you for joining Distinkt.co. We're excited to see what you do next.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: directorEmail,
      subject: 'Welcome to Distinkt.co - Your Creative Journey Begins',
      html: getEmailTemplate(content, 'Welcome to Distinkt.co'),
    });
  }

  // Welcome email for new clients
  static async sendClientWelcomeEmail(
    clientEmail: string,
    clientName: string,
    dashboardUrl: string
  ): Promise<boolean> {
    const content = `
      <h2>Welcome aboard!</h2>
      <p>Hi ${clientName},</p>
      <p>Welcome aboard! As a standout <strong>Client</strong>, you're now part of a talent pool connecting with real gigs and creative projects.</p>
      
      <div class="info">
        <h3>Here's what to expect next:</h3>
        <ul>
          <li><strong>Tailored Creative Matching</strong><br>
              You'll receive notifications when talented directors match your project requirements.</li>
          <li><strong>Quick Setup Tools</strong><br>
              Upload your brief, set your preferences, and start matching in just a few minutes.</li>
          <li><strong>Dedicated Support</strong><br>
              Our team is here to help your onboarding go smoothly from start to finish.</li>
        </ul>
      </div>
      
      <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
      
      <div class="alert">
        <h3>Next Steps:</h3>
        <ol>
          <li>Upload your first project brief</li>
          <li>Explore talented directors in our network</li>
          <li>Let us know if you need assistance or adjustments</li>
        </ol>
      </div>
      
      <a href="${dashboardUrl}" class="btn">Access Your Dashboard</a>
      
      <p>Thank you for joining Distinkt.co. We're excited to see what you do next.</p>
      <p>Best regards,<br>The Distinkt.co Team</p>
    `;

    return await this.sendEmail({
      to: clientEmail,
      subject: 'Welcome to Distinkt.co - Let\'s Find Your Perfect Director',
      html: getEmailTemplate(content, 'Welcome to Distinkt.co'),
    });
  }


}