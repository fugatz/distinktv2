import { oneSignalService } from './onesignal-fixed';
import { db } from '../db';
import { users, projects, availabilityChecks, directorProfiles, photographerProfiles, editorProfiles, creatorProfiles } from '../../shared/schema';
import { eq, and, sql } from 'drizzle-orm';
import nodemailer from 'nodemailer';

// Email configuration
const emailTransporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export interface AvailabilityNotificationData {
  projectId: number;
  projectTitle: string;
  talentUserId: number;
  talentName: string;
  talentType: 'director' | 'photographer' | 'editor' | 'creator';
  clientName: string;
  shootDate?: string;
  budget?: string;
  location?: string;
  urgency: 'normal' | 'urgent' | 'asap';
}

export class AvailabilityNotificationService {
  
  /**
   * Send availability check notification to talent via multiple channels
   */
  async sendAvailabilityCheck(data: AvailabilityNotificationData): Promise<{
    pushSent: boolean;
    emailSent: boolean;
    smsEnabled: boolean;
  }> {
    const results = {
      pushSent: false,
      emailSent: false,
      smsEnabled: false
    };

    try {
      // Get talent user details
      const [talentUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, data.talentUserId));

      if (!talentUser) {
        throw new Error(`Talent user ${data.talentUserId} not found`);
      }

      // Send push notification via OneSignal
      try {
        const pushResult = await oneSignalService.sendToUser(data.talentUserId, {
          title: 'New Project Availability Check',
          message: `Are you available for "${data.projectTitle}"? Response needed within 48 hours.`,
          url: `/availability-check/${data.projectId}`,
          data: {
            projectId: data.projectId,
            urgency: data.urgency,
            type: 'availability_check'
          }
        });
        
        if (pushResult) {
          results.pushSent = true;
          console.log(`Push notification sent to ${data.talentName} for project ${data.projectTitle}`);
        }
      } catch (pushError) {
        console.error('Push notification failed:', pushError);
      }

      // Send email notification
      try {
        const emailResult = await this.sendAvailabilityEmail(data, talentUser.email);
        results.emailSent = emailResult;
      } catch (emailError) {
        console.error('Email notification failed:', emailError);
      }

      // Update last notification sent timestamp
      await db
        .update(users)
        .set({ last_notification_sent_at: new Date() })
        .where(eq(users.id, data.talentUserId));

      return results;

    } catch (error) {
      console.error('Availability notification failed:', error);
      throw error;
    }
  }

  /**
   * Send availability check email
   */
  private async sendAvailabilityEmail(data: AvailabilityNotificationData, email: string): Promise<boolean> {
    try {
      const subject = `Availability Check - ${data.projectTitle}`;
      
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h1 style="color: #2563eb; margin: 0;">New Project Availability Check</h1>
          </div>
          
          <div style="padding: 20px; background: white; border-radius: 8px; border: 1px solid #e5e7eb;">
            <h2 style="color: #374151; margin-top: 0;">Hi ${data.talentName},</h2>
            
            <p style="color: #6b7280; line-height: 1.6;">
              You've been selected for a potential project opportunity. We need to confirm your availability:
            </p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 6px; margin: 20px 0;">
              <h3 style="color: #374151; margin: 0 0 15px 0;">Project Details</h3>
              <p style="margin: 5px 0;"><strong>Project:</strong> ${data.projectTitle}</p>
              <p style="margin: 5px 0;"><strong>Client:</strong> ${data.clientName}</p>
              ${data.shootDate ? `<p style="margin: 5px 0;"><strong>Shoot Date:</strong> ${data.shootDate}</p>` : ''}
              ${data.budget ? `<p style="margin: 5px 0;"><strong>Budget Range:</strong> ${data.budget}</p>` : ''}
              ${data.location ? `<p style="margin: 5px 0;"><strong>Location:</strong> ${data.location}</p>` : ''}
              <p style="margin: 5px 0;"><strong>Role:</strong> ${data.talentType.charAt(0).toUpperCase() + data.talentType.slice(1)}</p>
            </div>
            
            ${data.urgency === 'urgent' || data.urgency === 'asap' ? 
              `<div style="background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 6px; margin: 20px 0;">
                <p style="color: #92400e; margin: 0; font-weight: bold;">
                  ⚡ ${data.urgency === 'asap' ? 'URGENT RESPONSE NEEDED' : 'High Priority Project'}
                </p>
              </div>` : ''
            }
            
            <div style="margin: 30px 0; text-align: center;">
              <a href="${process.env.CLIENT_URL || 'https://distinkt.co'}/availability-check/${data.projectId}" 
                 style="background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
                Respond to Availability Check
              </a>
            </div>
            
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px;">
              <p style="color: #6b7280; font-size: 14px; margin: 0;">
                Please respond within 48 hours to confirm your availability. If you have any questions, 
                feel free to contact us at <a href="mailto:support@distinkt.co">support@distinkt.co</a>.
              </p>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px;">
            <p>© 2025 Distinkt.co - Creative Talent Matching Platform</p>
          </div>
        </div>
      `;

      const textContent = `
        New Project Availability Check
        
        Hi ${data.talentName},
        
        You've been selected for a potential project opportunity:
        
        Project: ${data.projectTitle}
        Client: ${data.clientName}
        ${data.shootDate ? `Shoot Date: ${data.shootDate}` : ''}
        ${data.budget ? `Budget Range: ${data.budget}` : ''}
        ${data.location ? `Location: ${data.location}` : ''}
        Role: ${data.talentType.charAt(0).toUpperCase() + data.talentType.slice(1)}
        
        Please respond within 48 hours to confirm your availability.
        
        Respond here: ${process.env.CLIENT_URL || 'https://distinkt.co'}/availability-check/${data.projectId}
        
        Questions? Contact us at support@distinkt.co
        
        Best regards,
        The Distinkt.co Team
      `;

      await emailTransporter.sendMail({
        from: '"Distinkt.co" <notifications@distinkt.co>',
        to: email,
        subject: subject,
        html: htmlContent,
        text: textContent,
      });

      return true;

    } catch (error) {
      console.error('Email sending failed:', error);
      return false;
    }
  }

  /**
   * Send bulk availability checks to multiple talent
   */
  async sendBulkAvailabilityChecks(projectId: number, talentUserIds: number[]): Promise<{
    totalSent: number;
    successful: number;
    failed: number;
    results: Array<{ userId: number; success: boolean; error?: string }>
  }> {
    const results = {
      totalSent: talentUserIds.length,
      successful: 0,
      failed: 0,
      results: [] as Array<{ userId: number; success: boolean; error?: string }>
    };

    // Get project details
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    // Process each talent user
    for (const talentUserId of talentUserIds) {
      try {
        // Get talent profile for name and type
        const talentInfo = await this.getTalentInfo(talentUserId);
        
        if (!talentInfo) {
          results.results.push({
            userId: talentUserId,
            success: false,
            error: 'Talent profile not found'
          });
          results.failed++;
          continue;
        }

        const notificationData: AvailabilityNotificationData = {
          projectId: project.id,
          projectTitle: project.title,
          talentUserId: talentUserId,
          talentName: talentInfo.name,
          talentType: talentInfo.type,
          clientName: project.companyName || 'Client',
          shootDate: project.timeline || undefined,
          budget: project.budget || undefined,
          location: project.location || undefined,
          urgency: project.isUrgent ? 'urgent' : 'normal'
        };

        await this.sendAvailabilityCheck(notificationData);
        
        results.results.push({
          userId: talentUserId,
          success: true
        });
        results.successful++;

      } catch (error) {
        results.results.push({
          userId: talentUserId,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        results.failed++;
      }
    }

    return results;
  }

  /**
   * Get talent information by user ID
   */
  private async getTalentInfo(userId: number): Promise<{ name: string; type: 'director' | 'photographer' | 'editor' | 'creator' } | null> {
    // Check director profiles
    const [director] = await db
      .select({ name: users.name, type: sql<string>`'director'` })
      .from(directorProfiles)
      .innerJoin(users, eq(users.id, directorProfiles.userId))
      .where(eq(directorProfiles.userId, userId))
      .limit(1);

    if (director) {
      return { name: director.name, type: 'director' };
    }

    // Check photographer profiles
    const [photographer] = await db
      .select({ name: users.name, type: sql<string>`'photographer'` })
      .from(photographerProfiles)
      .innerJoin(users, eq(users.id, photographerProfiles.userId))
      .where(eq(photographerProfiles.userId, userId))
      .limit(1);

    if (photographer) {
      return { name: photographer.name, type: 'photographer' };
    }

    // Check editor profiles
    const [editor] = await db
      .select({ name: users.name, type: sql<string>`'editor'` })
      .from(editorProfiles)
      .innerJoin(users, eq(users.id, editorProfiles.userId))
      .where(eq(editorProfiles.userId, userId))
      .limit(1);

    if (editor) {
      return { name: editor.name, type: 'editor' };
    }

    // Check creator profiles
    const [creator] = await db
      .select({ name: users.name, type: sql<string>`'creator'` })
      .from(creatorProfiles)
      .innerJoin(users, eq(users.id, creatorProfiles.userId))
      .where(eq(creatorProfiles.userId, userId))
      .limit(1);

    if (creator) {
      return { name: creator.name, type: 'creator' };
    }

    return null;
  }

  /**
   * Send reminder notification for unresponded availability checks
   */
  async sendAvailabilityReminder(availabilityCheckId: number): Promise<boolean> {
    try {
      const [availabilityCheck] = await db
        .select()
        .from(availabilityChecks)
        .where(eq(availabilityChecks.id, availabilityCheckId));

      if (!availabilityCheck || availabilityCheck.responseReceivedAt) {
        return false; // Already responded or not found
      }

      // Get project and talent details
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, availabilityCheck.projectId));

      if (!project) {
        return false;
      }

      const talentInfo = await this.getTalentInfo(availabilityCheck.talentId);
      if (!talentInfo) {
        return false;
      }

      const reminderData: AvailabilityNotificationData = {
        projectId: project.id,
        projectTitle: project.title + ' (REMINDER)',
        talentUserId: availabilityCheck.talentId,
        talentName: talentInfo.name,
        talentType: talentInfo.type,
        clientName: project.companyName || 'Client',
        urgency: 'urgent'
      };

      await this.sendAvailabilityCheck(reminderData);

      // Update reminder sent timestamp
      await db
        .update(availabilityChecks)
        .set({ reminderSentAt: new Date() })
        .where(eq(availabilityChecks.id, availabilityCheckId));

      return true;

    } catch (error) {
      console.error('Reminder notification failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const availabilityNotificationService = new AvailabilityNotificationService();