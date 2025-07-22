import { oneSignalService } from './onesignal-fixed';
import { db } from '../db';
import { users, projects, availabilityChecks, directorProfiles, photographerProfiles, editorProfiles, creatorProfiles } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import nodemailer from 'nodemailer';

// Email transporter configuration
const createEmailTransporter = () => {
  return nodemailer.createTransport({
    service: 'Gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export interface AvailabilityNotificationData {
  projectId: number;
  projectTitle: string;
  talentUserId: number;
  talentName: string;
  talentType: 'director' | 'photographer' | 'editor' | 'creator';
  clientName: string;
  shootDate: string;
  budget: string;
  location: string;
  urgency: 'low' | 'normal' | 'high' | 'urgent';
  deadline?: string;
}

export class AvailabilityNotificationService {
  private static instance: AvailabilityNotificationService;

  static getInstance(): AvailabilityNotificationService {
    if (!AvailabilityNotificationService.instance) {
      AvailabilityNotificationService.instance = new AvailabilityNotificationService();
    }
    return AvailabilityNotificationService.instance;
  }

  /**
   * Send availability check notification via multiple channels
   */
  async sendAvailabilityCheckNotification(data: AvailabilityNotificationData): Promise<{
    pushSent: boolean;
    emailSent: boolean;
    notificationId?: string;
    emailId?: string;
  }> {
    const result = {
      pushSent: false,
      emailSent: false,
      notificationId: undefined as string | undefined,
      emailId: undefined as string | undefined
    };

    try {
      // Get user details
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, data.talentUserId));

      if (!user) {
        throw new Error(`User not found: ${data.talentUserId}`);
      }

      // Send push notification
      const pushResult = await this.sendPushNotification(user, data);
      if (pushResult) {
        result.pushSent = true;
        result.notificationId = pushResult.id;
      }

      // Send email notification via OneSignal
      const oneSignalEmailResult = await this.sendOneSignalEmail(user, data);
      if (oneSignalEmailResult) {
        result.emailSent = true;
        result.emailId = oneSignalEmailResult.id;
      }

      // Send email notification
      const emailResult = await this.sendEmailNotification(user, data);
      if (emailResult) {
        result.emailSent = true;
        result.emailId = emailResult.messageId;
      }

      console.log(`Availability notification sent to ${user.email}:`, result);
      return result;

    } catch (error) {
      console.error('Failed to send availability notification:', error);
      return result;
    }
  }

  /**
   * Send push notification for availability check
   */
  private async sendPushNotification(
    user: any, 
    data: AvailabilityNotificationData
  ): Promise<{ id: string; recipients: number } | null> {
    const urgencyEmoji = {
      low: '📅',
      normal: '🎬',
      high: '⚡',
      urgent: '🚨'
    };

    const payload = {
      title: `${urgencyEmoji[data.urgency]} New Project Opportunity`,
      message: `${data.clientName} wants to check your availability for "${data.projectTitle}" in ${data.location}`,
      url: `/availability-check/${data.projectId}`,
      data: {
        projectId: data.projectId,
        talentType: data.talentType,
        urgency: data.urgency,
        notificationType: 'availability_check'
      }
    };

    return await oneSignalService.sendToUser(user.id, payload);
  }

  /**
   * Send email notification for availability check
   */
  private async sendEmailNotification(
    user: any, 
    data: AvailabilityNotificationData
  ): Promise<{ messageId: string } | null> {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('Email not configured, skipping email notification');
      return null;
    }

    try {
      const transporter = createEmailTransporter();

      const urgencyText = {
        low: 'New opportunity',
        normal: 'Project opportunity',
        high: 'Priority opportunity',
        urgent: 'URGENT opportunity'
      };

      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">${urgencyText[data.urgency].toUpperCase()}</h1>
            <p style="margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Availability Check Request</p>
          </div>
          
          <div style="background: white; padding: 30px; border-radius: 0 0 8px 8px; border: 1px solid #e5e5e5;">
            <h2 style="color: #333; margin-top: 0;">Hi ${user.name},</h2>
            
            <p style="color: #555; line-height: 1.6; font-size: 16px;">
              <strong>${data.clientName}</strong> would like to check your availability for a new ${data.talentType} project.
            </p>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0;">
              <h3 style="color: #333; margin-top: 0; font-size: 18px;">${data.projectTitle}</h3>
              
              <div style="display: flex; flex-wrap: wrap; gap: 15px; margin-top: 15px;">
                <div style="flex: 1; min-width: 200px;">
                  <p style="margin: 0; color: #666; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">📅 SHOOT DATE</p>
                  <p style="margin: 5px 0 0 0; color: #333; font-weight: 600;">${data.shootDate}</p>
                </div>
                
                <div style="flex: 1; min-width: 200px;">
                  <p style="margin: 0; color: #666; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">💰 BUDGET</p>
                  <p style="margin: 5px 0 0 0; color: #333; font-weight: 600;">${data.budget}</p>
                </div>
                
                <div style="flex: 1; min-width: 200px;">
                  <p style="margin: 0; color: #666; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">📍 LOCATION</p>
                  <p style="margin: 5px 0 0 0; color: #333; font-weight: 600;">${data.location}</p>
                </div>
              </div>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.BASE_URL || 'https://distinkt.co'}/availability-check/${data.projectId}" 
                 style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; padding: 12px 30px; 
                        text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px; 
                        display: inline-block; transition: transform 0.2s;">
                Check Availability
              </a>
            </div>
            
            ${data.deadline ? `
              <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 6px; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; color: #856404;"><strong>⏰ Response Deadline:</strong> ${data.deadline}</p>
              </div>
            ` : ''}
            
            <p style="color: #666; font-size: 14px; line-height: 1.5; margin-top: 30px;">
              Please respond as soon as possible to help us move forward with this opportunity. 
              If you have any questions, feel free to reply to this email.
            </p>
            
            <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              This is an automated message from Distinkt.co. 
              <a href="${process.env.BASE_URL || 'https://distinkt.co'}/unsubscribe" style="color: #6A8D8D;">Unsubscribe</a>
            </p>
          </div>
        </div>
      `;

      const mailOptions = {
        from: `"Distinkt.co" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `${urgencyText[data.urgency]} - ${data.projectTitle}`,
        html: emailHtml,
        text: `Hi ${user.name},

${data.clientName} would like to check your availability for a new ${data.talentType} project.

Project: ${data.projectTitle}
Shoot Date: ${data.shootDate}
Budget: ${data.budget}
Location: ${data.location}

Click here to respond: ${process.env.BASE_URL || 'https://distinkt.co'}/availability-check/${data.projectId}

${data.deadline ? `Response Deadline: ${data.deadline}` : ''}

Please respond as soon as possible to help us move forward with this opportunity.

Best regards,
The Distinkt.co Team`
      };

      const info = await transporter.sendMail(mailOptions);
      return { messageId: info.messageId };

    } catch (error) {
      console.error('Failed to send availability email:', error);
      return null;
    }
  }

  /**
   * Send bulk availability notifications to multiple talent
   */
  async sendBulkAvailabilityNotifications(
    notifications: AvailabilityNotificationData[]
  ): Promise<{
    success: number;
    failed: number;
    results: Array<{ userId: number; success: boolean; error?: string }>
  }> {
    const results = [];
    let success = 0;
    let failed = 0;

    for (const notification of notifications) {
      try {
        const result = await this.sendAvailabilityCheckNotification(notification);
        
        if (result.pushSent || result.emailSent) {
          success++;
          results.push({ userId: notification.talentUserId, success: true });
        } else {
          failed++;
          results.push({ userId: notification.talentUserId, success: false, error: 'No channels available' });
        }
        
        // Small delay between notifications to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        failed++;
        results.push({ 
          userId: notification.talentUserId, 
          success: false, 
          error: error.message 
        });
      }
    }

    console.log(`Bulk availability notifications: ${success} success, ${failed} failed`);
    
    return { success, failed, results };
  }

  /**
   * Send reminder notification for pending availability checks
   */
  async sendAvailabilityReminder(
    data: AvailabilityNotificationData & { daysOverdue: number }
  ): Promise<boolean> {
    try {
      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.id, data.talentUserId));

      if (!user) {
        return false;
      }

      const payload = {
        title: `⏰ Reminder: Availability Check`,
        message: `Still need your response for "${data.projectTitle}" (${data.daysOverdue} days overdue)`,
        url: `/availability-check/${data.projectId}`,
        data: {
          projectId: data.projectId,
          notificationType: 'availability_reminder',
          daysOverdue: data.daysOverdue
        }
      };

      const result = await oneSignalService.sendToUser(user.id, payload);
      return result !== null;

    } catch (error) {
      console.error('Failed to send availability reminder:', error);
      return false;
    }
  }

  /**
   * Send email via OneSignal (primary method)
   */
  private async sendOneSignalEmail(user: any, data: AvailabilityNotificationData): Promise<{ id: string } | null> {
    try {
      const emailHtml = this.generateEmailTemplate(data);
      const subject = `🎬 New Project Opportunity: ${data.projectTitle}`;
      
      const result = await oneSignalService.sendEmailNotification(
        user.email,
        {
          title: subject,
          message: `You've been matched with a new ${data.talentType} project that fits your expertise.`,
          url: `${process.env.APP_URL || 'http://localhost:5000'}/availability-check/${data.projectId}`,
          data: {
            emailHtml,
            projectId: data.projectId,
            talentType: data.talentType,
            urgency: data.urgency
          }
        },
        `talent_${user.id}`
      );

      if (result) {
        console.log(`OneSignal email sent successfully to ${user.email}:`, result.id);
        return { id: result.id };
      }

      return null;
    } catch (error) {
      console.error('OneSignal email sending failed:', error);
      return null;
    }
  }

  /**
   * Generate professional HTML email template
   */
  private generateEmailTemplate(data: AvailabilityNotificationData): string {
    const urgencyColor = {
      low: '#28a745',
      normal: '#6A8D8D', 
      high: '#fd7e14',
      urgent: '#dc3545'
    }[data.urgency];

    const urgencyText = {
      low: 'Standard Timeline',
      normal: 'Normal Priority',
      high: 'High Priority',
      urgent: 'URGENT'
    }[data.urgency];

    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #f8f9fa;">
        <div style="background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #6A8D8D; font-size: 28px; margin: 0;">🎬 Distinkt.co</h1>
            <p style="color: #666; margin: 10px 0 0 0; font-size: 14px;">Creative Talent Management Platform</p>
          </div>

          <!-- Priority Badge -->
          <div style="background: ${urgencyColor}; color: white; padding: 15px; border-radius: 8px; text-align: center; margin-bottom: 30px;">
            <h2 style="margin: 0 0 5px 0; font-size: 22px;">New ${data.talentType.charAt(0).toUpperCase() + data.talentType.slice(1)} Opportunity</h2>
            <p style="margin: 0; opacity: 0.9; font-size: 14px;">${urgencyText}</p>
          </div>

          <!-- Project Details -->
          <div style="background: #f0f8f8; padding: 25px; border-radius: 8px; border-left: 4px solid #6A8D8D; margin-bottom: 25px;">
            <h3 style="color: #6A8D8D; margin: 0 0 15px 0;">Project Details</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #666; width: 30%;"><strong>Project:</strong></td><td style="padding: 8px 0; color: #333;">${data.projectTitle}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;"><strong>Client:</strong></td><td style="padding: 8px 0; color: #333;">${data.clientName}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;"><strong>Location:</strong></td><td style="padding: 8px 0; color: #333;">${data.location}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;"><strong>Shoot Date:</strong></td><td style="padding: 8px 0; color: #333;">${data.shootDate}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;"><strong>Budget:</strong></td><td style="padding: 8px 0; color: #333;">${data.budget}</td></tr>
              ${data.deadline ? `<tr><td style="padding: 8px 0; color: #666;"><strong>Response Deadline:</strong></td><td style="padding: 8px 0; color: #dc3545; font-weight: bold;">${data.deadline}</td></tr>` : ''}
            </table>
          </div>

          <!-- Call to Action -->
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.APP_URL || 'http://localhost:5000'}/availability-check/${data.projectId}" 
               style="background: linear-gradient(135deg, #6A8D8D 0%, #5a7a7a 100%); color: white; padding: 18px 40px; 
                      text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; display: inline-block; 
                      box-shadow: 0 4px 15px rgba(106,141,141,0.3);">
              ✅ Confirm Availability
            </a>
          </div>

          <!-- Important Note -->
          <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
              <strong>⏰ Time Sensitive:</strong> This opportunity is being offered to select ${data.talentType}s. 
              Please respond as soon as possible to secure your consideration.
            </p>
          </div>

          <!-- Footer -->
          <div style="border-top: 2px solid #eee; padding-top: 25px; text-align: center; color: #888; font-size: 14px;">
            <p style="margin: 0 0 10px 0;">Questions? Contact our team at <a href="mailto:enquires@distinkt.co" style="color: #6A8D8D;">enquires@distinkt.co</a></p>
            <p style="margin: 5px 0;">🎬 Connecting exceptional talent with outstanding projects</p>
            <p style="margin: 15px 0 0 0; font-size: 12px; color: #aaa;">
              Powered by Distinkt.co • Creative Talent Management Platform
            </p>
          </div>

        </div>
      </div>
    `;
  }
}

// Export singleton instance
export const availabilityNotificationService = AvailabilityNotificationService.getInstance();