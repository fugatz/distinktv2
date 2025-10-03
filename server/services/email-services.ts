import nodemailer from 'nodemailer';
import { z } from 'zod';
import DOMPurify from 'isomorphic-dompurify';

// Email validation schema
const emailSchema = z.string().email();

// Configuration types
export interface EmailConfig {
  provider: 'gmail' | 'sendgrid' | 'ses' | 'smtp';
  from: {
    name: string;
    email: string;
  };
  replyTo?: string;
  rateLimit?: {
    maxPerMinute: number;
    maxPerHour: number;
  };
}

export interface EmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  cc?: string | string[];
  bcc?: string | string[];
  replyTo?: string;
  attachments?: EmailAttachment[];
  headers?: Record<string, string>;
  priority?: 'high' | 'normal' | 'low';
  tags?: string[];
  metadata?: Record<string, any>;
}

export interface EmailAttachment {
  filename: string;
  content?: Buffer | string;
  path?: string;
  contentType?: string;
  encoding?: string;
}

export interface EmailTemplate {
  name: string;
  subject: string;
  html: string;
  text?: string;
  variables?: Record<string, any>;
}

// Email tracking
interface EmailLog {
  id: string;
  to: string[];
  subject: string;
  status: 'sent' | 'failed' | 'queued';
  sentAt?: Date;
  error?: string;
  messageId?: string;
  metadata?: Record<string, any>;
}

// Rate limiting
class RateLimiter {
  private minuteCount = 0;
  private hourCount = 0;
  private minuteReset = Date.now() + 60000;
  private hourReset = Date.now() + 3600000;

  constructor(
    private maxPerMinute: number,
    private maxPerHour: number
  ) {}

  canSend(): boolean {
    const now = Date.now();
    
    // Reset counters if time has passed
    if (now > this.minuteReset) {
      this.minuteCount = 0;
      this.minuteReset = now + 60000;
    }
    
    if (now > this.hourReset) {
      this.hourCount = 0;
      this.hourReset = now + 3600000;
    }
    
    return this.minuteCount < this.maxPerMinute && this.hourCount < this.maxPerHour;
  }
  
  increment() {
    this.minuteCount++;
    this.hourCount++;
  }
}

// Email queue for handling bulk sends
interface QueuedEmail {
  id: string;
  options: EmailOptions;
  retries: number;
  maxRetries: number;
  nextRetry: Date;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private config: EmailConfig;
  private rateLimiter?: RateLimiter;
  private queue: QueuedEmail[] = [];
  private processing = false;
  private templates: Map<string, EmailTemplate> = new Map();
  private emailLogs: EmailLog[] = [];
  private isTestMode = process.env.NODE_ENV === 'test' || process.env.EMAIL_TEST_MODE === 'true';

  constructor(config?: Partial<EmailConfig>) {
    this.config = {
      provider: (process.env.EMAIL_PROVIDER as any) || 'gmail',
      from: {
        name: process.env.EMAIL_FROM_NAME || 'Distinkt.co',
        email: process.env.EMAIL_FROM_ADDRESS || process.env.GOOGLE_EMAIL_ADDRESS || process.env.GMAIL_USER || 'admin@distinkt.co'
      },
      ...config
    };

    if (this.config.rateLimit) {
      this.rateLimiter = new RateLimiter(
        this.config.rateLimit.maxPerMinute,
        this.config.rateLimit.maxPerHour
      );
    }

    this.initializeTransporter();
    this.initializeTemplates();
    this.startQueueProcessor();
  }

  private async initializeTransporter() {
    try {
      switch (this.config.provider) {
        case 'gmail':
          this.transporter = await this.createGmailTransporter();
          break;
        case 'sendgrid':
          this.transporter = await this.createSendGridTransporter();
          break;
        case 'ses':
          this.transporter = await this.createSESTransporter();
          break;
        case 'smtp':
          this.transporter = await this.createSMTPTransporter();
          break;
        default:
          throw new Error(`Unsupported email provider: ${this.config.provider}`);
      }

      if (this.transporter && !this.isTestMode) {
        await this.transporter.verify();
        console.log(`✅ ${this.config.provider} email service initialized successfully`);
      }
    } catch (error) {
      console.error(`❌ Failed to initialize ${this.config.provider} email service:`, error);
      this.transporter = null;
    }
  }

  private async createGmailTransporter() {
    const user = process.env.GMAIL_USER || process.env.GOOGLE_EMAIL_ADDRESS;
    const pass = process.env.GMAIL_APP_PASSWORD || process.env.GOOGLE_APP_PASSWORD;

    if (!user || !pass) {
      throw new Error('Gmail credentials not configured');
    }

    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
      secure: true,
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
    });
  }

  private async createSendGridTransporter() {
    const apiKey = process.env.SENDGRID_API_KEY;
    
    if (!apiKey) {
      throw new Error('SendGrid API key not configured');
    }

    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: apiKey,
      },
    });
  }

  private async createSESTransporter() {
    // AWS SES configuration
    return nodemailer.createTransport({
      host: process.env.AWS_SES_ENDPOINT || 'email-smtp.us-east-1.amazonaws.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.AWS_SES_USERNAME,
        pass: process.env.AWS_SES_PASSWORD,
      },
    });
  }

  private async createSMTPTransporter() {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  private initializeTemplates() {
    // Base template wrapper
    const baseTemplate = (content: string, footer?: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Distinkt.co</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
          .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; box-shadow: 0 0 10px rgba(0,0,0,0.1); }
          .header { background-color: #000000; padding: 40px 30px; text-align: center; }
          .logo { color: #ffffff; font-size: 24px; font-weight: bold; margin: 0; letter-spacing: 1px; }
          .content { padding: 40px 30px; }
          .button { display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 16px 32px; border-radius: 6px; font-weight: 600; margin: 24px 0; transition: background-color 0.3s; }
          .button:hover { background-color: #333333; }
          .button-secondary { background-color: #6c757d; }
          .button-secondary:hover { background-color: #5a6268; }
          .footer { background-color: #f8f9fa; padding: 30px; text-align: center; font-size: 14px; color: #666; border-top: 1px solid #e9ecef; }
          .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; border-radius: 6px; padding: 16px; margin: 24px 0; color: #856404; }
          .success { background-color: #d4edda; border: 1px solid #c3e6cb; border-radius: 6px; padding: 16px; margin: 24px 0; color: #155724; }
          .info { background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 6px; padding: 16px; margin: 24px 0; color: #0c5460; }
          .divider { border-top: 1px solid #e9ecef; margin: 30px 0; }
          h2 { color: #000; margin-bottom: 16px; }
          h3 { color: #333; margin-bottom: 12px; }
          ul { padding-left: 20px; }
          li { margin-bottom: 8px; }
          .text-muted { color: #6c757d; }
          .text-center { text-align: center; }
          @media (max-width: 600px) {
            .container { box-shadow: none; }
            .content { padding: 30px 20px; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">DISTINKT.CO</h1>
          </div>
          <div class="content">
            ${content}
          </div>
          <div class="footer">
            ${footer || `
              <p>&copy; ${new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
              <p class="text-muted">Connecting visionary directors with forward-thinking brands.</p>
            `}
          </div>
        </div>
      </body>
      </html>
    `;

    // Register templates
    this.registerTemplate('welcome', {
      name: 'welcome',
      subject: 'Welcome to Distinkt.co - {{name}}',
      html: baseTemplate(`
        <h2>Welcome to Distinkt.co, {{name}}!</h2>
        <p>We're thrilled to have you join our community of creative professionals.</p>
        
        <div class="success">
          <strong>Your account has been created successfully!</strong>
        </div>
        
        <p>Here's what you can do next:</p>
        <ul>
          <li>Complete your profile to increase visibility</li>
          <li>Upload your portfolio pieces</li>
          <li>Browse available projects</li>
          <li>Connect with other creatives</li>
        </ul>
        
        <p class="text-center">
          <a href="{{dashboardUrl}}" class="button">Go to Dashboard</a>
        </p>
        
        <p>If you have any questions, our support team is here to help!</p>
        
        <p>Best regards,<br>The Distinkt.co Team</p>
      `)
    });

    this.registerTemplate('verification', {
      name: 'verification',
      subject: 'Verify Your Email - Distinkt.co',
      html: baseTemplate(`
        <h2>Verify Your Email Address</h2>
        
        <p>Hi {{name}},</p>
        
        <p>Thanks for signing up! Please verify your email address by clicking the button below:</p>
        
        <p class="text-center">
          <a href="{{verificationUrl}}" class="button">Verify Email Address</a>
        </p>
        
        <p>Or copy and paste this link into your browser:</p>
        <p style="word-break: break-all; color: #666; font-size: 14px;">{{verificationUrl}}</p>
        
        <div class="warning">
          This link will expire in 24 hours for security reasons.
        </div>
        
        <p>If you didn't create an account on Distinkt.co, please ignore this email.</p>
        
        <p>Best regards,<br>The Distinkt.co Team</p>
      `)
    });

    this.registerTemplate('project-invitation', {
      name: 'project-invitation',
      subject: 'New Project Match: {{projectTitle}}',
      html: baseTemplate(`
        <h2>You've Been Matched to a New Project!</h2>
        
        <p>Hi {{name}},</p>
        
        <p>Great news! You've been matched to a project that aligns with your expertise:</p>
        
        <div class="info">
          <h3>{{projectTitle}}</h3>
          <p><strong>Client:</strong> {{clientName}}</p>
          <p><strong>Budget:</strong> {{budget}}</p>
          <p><strong>Timeline:</strong> {{timeline}}</p>
        </div>
        
        <p>{{projectDescription}}</p>
        
        <p class="text-center">
          <a href="{{projectUrl}}" class="button">View Project Details</a>
          <a href="{{declineUrl}}" class="button button-secondary">Not Interested</a>
        </p>
        
        <p>Please respond within 48 hours to maintain your priority status.</p>
        
        <p>Good luck!<br>The Distinkt.co Team</p>
      `)
    });

    this.registerTemplate('project-update', {
      name: 'project-update',
      subject: 'Project Update: {{projectTitle}}',
      html: baseTemplate(`
        <h2>Project Update</h2>
        
        <p>Hi {{name}},</p>
        
        <p>There's been an update to the project "{{projectTitle}}":</p>
        
        <div class="info">
          {{updateContent}}
        </div>
        
        <p class="text-center">
          <a href="{{projectUrl}}" class="button">View Project</a>
        </p>
        
        <p>Best regards,<br>The Distinkt.co Team</p>
      `)
    });

    this.registerTemplate('contact-form', {
      name: 'contact-form',
      subject: 'Contact Form Submission: {{inquiryType}} - {{subject}}',
      html: baseTemplate(`
        <h2>New Contact Form Submission</h2>
        
        <div class="info">
          <h3>Contact Details</h3>
          <p><strong>Name:</strong> {{name}}</p>
          <p><strong>Email:</strong> {{email}}</p>
          <p><strong>Company:</strong> {{company}}</p>
          <p><strong>Phone:</strong> {{phoneNumber}}</p>
          <p><strong>Inquiry Type:</strong> {{inquiryType}}</p>
          <p><strong>Preferred Contact:</strong> {{preferredContactMethod}}</p>
        </div>
        
        {{#if projectDetails}}
        <div class="info">
          <h3>Project Information</h3>
          <p><strong>Project Type:</strong> {{projectType}}</p>
          <p><strong>Budget:</strong> {{budget}}</p>
          <p><strong>Timeline:</strong> {{timeline}}</p>
        </div>
        {{/if}}
        
        <div class="success">
          <h3>Message</h3>
          <p style="white-space: pre-line; background: #f8f9fa; padding: 16px; border-radius: 6px; border-left: 4px solid #000;">{{message}}</p>
        </div>
        
        <div class="divider"></div>
        
        <p class="text-muted text-center">
          <small>Submitted via Distinkt.co contact form at {{submissionTime}}</small>
        </p>
      `, `
        <p>&copy; ${new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
        <p class="text-muted">This message was sent to: enquiries@distinkt.co</p>
      `)
    });
  }

  // Template management
  registerTemplate(name: string, template: EmailTemplate) {
    this.templates.set(name, template);
  }

  private processTemplate(template: EmailTemplate, variables: Record<string, any>): EmailTemplate {
    let html = template.html;
    let subject = template.subject;
    let text = template.text || '';

    console.log('🔧 Template processing variables:', variables);

    // Handle conditional blocks first (simple implementation)
    const conditionalRegex = /{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g;
    html = html.replace(conditionalRegex, (match, condition, content) => {
      const conditionValue = variables[condition];
      console.log(`🔧 Conditional check: ${condition} = "${conditionValue}" (type: ${typeof conditionValue})`);
      
      // Show content if condition is truthy and not empty string
      if (conditionValue && conditionValue !== '') {
        console.log(`✅ Showing conditional content for ${condition}`);
        return content;
      } else {
        console.log(`❌ Hiding conditional content for ${condition}`);
        return '';
      }
    });

    // Replace variables in template
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      const sanitizedValue = typeof value === 'string' ? DOMPurify.sanitize(value) : String(value);
      html = html.replace(regex, sanitizedValue);
      subject = subject.replace(regex, sanitizedValue);
      text = text.replace(regex, sanitizedValue);
    });

    console.log('🔧 Template processing complete');
    return { ...template, html, subject, text };
  }

  // Email validation
  private validateEmails(emails: string | string[]): string[] {
    const emailArray = Array.isArray(emails) ? emails : [emails];
    const validEmails: string[] = [];

    for (const email of emailArray) {
      try {
        emailSchema.parse(email);
        validEmails.push(email);
      } catch (error) {
        console.warn(`Invalid email address: ${email}`);
      }
    }

    return validEmails;
  }

  // Main send method with retry logic
  async sendEmail(options: EmailOptions): Promise<boolean> {
    // Validate emails
    const toEmails = this.validateEmails(options.to);
    if (toEmails.length === 0) {
      console.error('No valid email addresses provided');
      return false;
    }

    // Check rate limiting
    if (this.rateLimiter && !this.rateLimiter.canSend()) {
      console.warn('Rate limit exceeded, queueing email');
      return this.queueEmail(options);
    }

    // Test mode - don't actually send
    if (this.isTestMode) {
      console.log('📧 [TEST MODE] Would send email:', {
        to: toEmails,
        subject: options.subject,
        preview: options.text?.substring(0, 100) + '...'
      });
      this.logEmail({
        id: `test-${Date.now()}`,
        to: toEmails,
        subject: options.subject,
        status: 'sent',
        sentAt: new Date(),
        metadata: options.metadata
      });
      return true;
    }

    if (!this.transporter) {
      console.error('Email transporter not initialized');
      return this.queueEmail(options);
    }

    try {
      const mailOptions: nodemailer.SendMailOptions = {
        from: `"${this.config.from.name}" <${this.config.from.email}>`,
        to: toEmails.join(', '),
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html || ''),
        cc: options.cc ? this.validateEmails(options.cc).join(', ') : undefined,
        bcc: options.bcc ? this.validateEmails(options.bcc).join(', ') : undefined,
        replyTo: options.replyTo || this.config.replyTo,
        attachments: options.attachments,
        headers: options.headers,
        priority: options.priority,
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      if (this.rateLimiter) {
        this.rateLimiter.increment();
      }

      this.logEmail({
        id: result.messageId,
        to: toEmails,
        subject: options.subject,
        status: 'sent',
        sentAt: new Date(),
        messageId: result.messageId,
        metadata: options.metadata
      });

      console.log('✅ Email sent successfully:', result.messageId);
      return true;
    } catch (error) {
      console.error('❌ Failed to send email:', error);
      
      this.logEmail({
        id: `error-${Date.now()}`,
        to: toEmails,
        subject: options.subject,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: options.metadata
      });

      // Queue for retry
      return this.queueEmail(options, 3);
    }
  }

  // Queue management
  private async queueEmail(options: EmailOptions, maxRetries = 3): Promise<boolean> {
    const queuedEmail: QueuedEmail = {
      id: `queue-${Date.now()}-${Math.random()}`,
      options,
      retries: 0,
      maxRetries,
      nextRetry: new Date(Date.now() + 60000) // 1 minute delay
    };

    this.queue.push(queuedEmail);
    console.log(`📨 Email queued for delivery (${this.queue.length} in queue)`);
    
    // Start processor if not running
    if (!this.processing) {
      this.startQueueProcessor();
    }

    return true;
  }

  private async startQueueProcessor() {
    if (this.processing) return;
    
    this.processing = true;
    
    while (this.queue.length > 0) {
      const now = new Date();
      const readyEmails = this.queue.filter(email => email.nextRetry <= now);
      
      for (const queuedEmail of readyEmails) {
        // Remove from queue
        this.queue = this.queue.filter(e => e.id !== queuedEmail.id);
        
        // Try to send
        const sent = await this.sendEmail(queuedEmail.options);
        
        if (!sent && queuedEmail.retries < queuedEmail.maxRetries) {
          // Re-queue with exponential backoff
          queuedEmail.retries++;
          queuedEmail.nextRetry = new Date(now.getTime() + Math.pow(2, queuedEmail.retries) * 60000);
          this.queue.push(queuedEmail);
          console.log(`🔄 Retry ${queuedEmail.retries}/${queuedEmail.maxRetries} scheduled for email`);
        }
      }
      
      // Wait before next check
      await new Promise(resolve => setTimeout(resolve, 10000)); // 10 seconds
    }
    
    this.processing = false;
  }

  // Logging
  private logEmail(log: EmailLog) {
    this.emailLogs.push(log);
    
    // Keep only last 1000 logs in memory
    if (this.emailLogs.length > 1000) {
      this.emailLogs = this.emailLogs.slice(-1000);
    }
  }

  getEmailLogs(filter?: { status?: string; to?: string; from?: Date; until?: Date }): EmailLog[] {
    let logs = [...this.emailLogs];
    
    if (filter) {
      if (filter.status) {
        logs = logs.filter(log => log.status === filter.status);
      }
      if (filter.to) {
        logs = logs.filter(log => log.to.includes(filter.to));
      }
      if (filter.from) {
        logs = logs.filter(log => log.sentAt && log.sentAt >= filter.from!);
      }
      if (filter.until) {
        logs = logs.filter(log => log.sentAt && log.sentAt <= filter.until!);
      }
    }
    
    return logs;
  }

  // Template-based email methods
  async sendTemplateEmail(
    templateName: string,
    to: string | string[],
    variables: Record<string, any>,
    options?: Partial<EmailOptions>
  ): Promise<boolean> {
    const template = this.templates.get(templateName);
    if (!template) {
      console.error(`Email template "${templateName}" not found`);
      return false;
    }

    console.log(`🔧 Processing template "${templateName}" with variables:`, variables);
    const processedTemplate = this.processTemplate(template, variables);
    console.log(`🔧 Template "${templateName}" processed successfully`);
    
    return this.sendEmail({
      to,
      subject: processedTemplate.subject,
      html: processedTemplate.html,
      text: processedTemplate.text,
      ...options,
      metadata: {
        template: templateName,
        variables,
        ...options?.metadata
      }
    });
  }

  // Specific email methods
  async sendWelcomeEmail(user: { email: string; name: string }): Promise<boolean> {
    return this.sendTemplateEmail('welcome', user.email, {
      name: user.name,
      dashboardUrl: `${process.env.FRONTEND_URL}/dashboard`
    });
  }

  async sendVerificationEmail(user: { email: string; name: string; verificationToken: string }): Promise<boolean> {
    return this.sendTemplateEmail('verification', user.email, {
      name: user.name,
      verificationUrl: `${process.env.FRONTEND_URL}/verify-email?token=${user.verificationToken}`
    });
  }

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
    const resetUrl = `${process.env.FRONTEND_URL || 'https://distinkt.co'}/reset-password?token=${resetToken}`;
    
    const template = this.templates.get('password-reset') || {
      name: 'password-reset',
      subject: 'Reset Your Password - Distinkt.co',
      html: ``, // Use existing template from original code
      text: ''
    };

    return this.sendTemplateEmail('password-reset', email, {
      resetUrl,
      expiryTime: '1 hour'
    });
  }

  async sendContactFormEmail(formData: {
    name: string;
    email: string;
    inquiryType: string;
    subject?: string;
    message: string;
    company?: string;
    phoneNumber?: string;
    preferredContactMethod?: string;
    projectType?: string;
    budget?: string;
    timeline?: string;
  }): Promise<boolean> {
    const contactEmail = process.env.CONTACT_EMAIL || 'enquiries@distinkt.co';
    
    return this.sendTemplateEmail('contact-form', contactEmail, {
      ...formData,
      subject: formData.subject || formData.inquiryType,
      projectDetails: formData.projectType || formData.budget || formData.timeline,
      submissionTime: new Date().toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
      })
    });
  }

  async sendProjectInvitation(
    creative: { email: string; name: string },
    project: {
      id: number;
      title: string;
      description: string;
      budget: string;
      timeline: string;
      clientName: string;
    }
  ): Promise<boolean> {
    return this.sendTemplateEmail('project-invitation', creative.email, {
      name: creative.name,
      projectTitle: project.title,
      projectDescription: project.description,
      budget: project.budget,
      timeline: project.timeline,
      clientName: project.clientName,
      projectUrl: `${process.env.FRONTEND_URL}/projects/${project.id}`,
      declineUrl: `${process.env.FRONTEND_URL}/projects/${project.id}/decline`
    });
  }

  async sendBulkEmails(
    recipients: Array<{ email: string; variables?: Record<string, any> }>,
    templateName: string,
    commonVariables?: Record<string, any>
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    // Process in batches to avoid overwhelming the server
    const batchSize = 10;
    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);
      
      const promises = batch.map(async recipient => {
        const variables = {
          ...commonVariables,
          ...recipient.variables
        };
        
        const success = await this.sendTemplateEmail(
          templateName,
          recipient.email,
          variables
        );
        
        if (success) sent++;
        else failed++;
      });
      
      await Promise.all(promises);
      
      // Small delay between batches
      if (i + batchSize < recipients.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return { sent, failed };
  }

  // Preview email template
  previewTemplate(templateName: string, variables: Record<string, any>): { subject: string; html: string; text: string } | null {
    const template = this.templates.get(templateName);
    if (!template) return null;
    
    const processed = this.processTemplate(template, variables);
    return {
      subject: processed.subject,
      html: processed.html,
      text: processed.text || this.stripHtml(processed.html)
    };
  }

  // Utility methods
  private stripHtml(html: string): string {
    return html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Health check
  async checkHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    provider: string;
    queueSize: number;
    recentErrors: number;
  }> {
    const recentErrors = this.emailLogs
      .filter(log => log.status === 'failed' && log.sentAt && log.sentAt > new Date(Date.now() - 3600000))
      .length;

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    
    if (!this.transporter) {
      status = 'unhealthy';
    } else if (recentErrors > 10 || this.queue.length > 50) {
      status = 'degraded';
    }

    return {
      status,
      provider: this.config.provider,
      queueSize: this.queue.length,
      recentErrors
    };
  }
}

// Export singleton instance - use GOOGLE_EMAIL_ADDRESS so FROM matches authenticated account
export const emailService = new EmailService({
  provider: 'gmail',
  from: {
    name: process.env.EMAIL_FROM_NAME || 'Distinkt.co',
    email: process.env.EMAIL_FROM_ADDRESS || process.env.GOOGLE_EMAIL_ADDRESS || process.env.GMAIL_USER || 'admin@distinkt.co'
  },
  replyTo: 'support@distinkt.co',
  rateLimit: {
    maxPerMinute: 30,
    maxPerHour: 500
  }
});