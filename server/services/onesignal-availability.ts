import * as OneSignal from '@onesignal/node-onesignal';
import jwt from 'jsonwebtoken';
import { dbWrapper } from '../db-wrapper.js';
import { 
  availabilityChecks, 
  availabilityCheckSequences, 
  availabilityCheckSequenceSteps,
  availabilityNotificationLogs,
  projects,
  users,
  directorProfiles
} from '../../shared/schema.js';
import { eq, and, lt, isNull, desc } from 'drizzle-orm';

interface TemplateData {
  projectTitle: string;
  workLocation: string;
  shootDates: string;
  projectDescription: string;
  clientName: string;
  talentName: string;
  grossRate: string;
  netRate: string;
  responseUrl: string;
  responseDeadline: string;
}

export class OneSignalAvailabilityService {
  private client: OneSignal.DefaultApi;
  private appId: string;

  constructor() {
    const appId = process.env.ONESIGNAL_APP_ID;
    const restApiKey = process.env.ONESIGNAL_REST_API_KEY;

    if (!appId || !restApiKey) {
      throw new Error('OneSignal credentials not configured');
    }

    this.appId = appId;
    
    const configuration = OneSignal.createConfiguration({
      authMethods: {
        rest_api_key: {
          tokenProvider: {
            getToken(): string {
              return restApiKey;
            }
          }
        }
      }
    });

    this.client = new OneSignal.DefaultApi(configuration);
  }

  async sendAvailabilityCheckEmail(availabilityCheckId: number): Promise<{ id: string }> {
    try {
      // Fetch availability check with related data
      const check = await this.getAvailabilityCheckData(availabilityCheckId);
      if (!check) {
        throw new Error('Availability check not found');
      }

      // Generate response token
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET environment variable is not configured');
      }
      const responseToken = jwt.sign(
        { availabilityCheckId: check.id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      // Generate template data
      const templateData = this.generateTemplateData(check, responseToken);

      // Send email via OneSignal
      const notification = new OneSignal.Notification();
      notification.app_id = this.appId;
      notification.target_channel = 'email';
      
      notification.email_subject = `New Project Opportunity - ${templateData.projectTitle}`;
      notification.email_body = this.getEmailHtml(check, templateData, templateData.responseUrl);
      notification.email_from_name = 'Distinkt.co';
      notification.email_from_address = 'opportunities@distinkt.co';
      
      // Target the specific user by email
      notification.include_email_tokens = [check.user.email];

      const result = await this.client.createNotification(notification);

      // Update availability check with OneSignal ID
      await dbWrapper.db.update(availabilityChecks)
        .set({
          onesignalNotificationId: result.id,
          emailSent: true,
          requestSentAt: new Date(),
          lastNotificationSentAt: new Date(),
          notificationSequenceStatus: 'active'
        })
        .where(eq(availabilityChecks.id, availabilityCheckId));

      // Log the notification
      await this.logNotification(
        availabilityCheckId,
        1, // Initial step
        result.id!,
        'email',
        'sent'
      );

      // Schedule follow-ups
      await this.scheduleFollowUps(availabilityCheckId, 1);

      return { id: result.id! };
    } catch (error) {
      console.error('OneSignal email error:', error);
      
      // Log failed notification
      await this.logNotification(
        availabilityCheckId,
        1,
        '',
        'email',
        'failed'
      );
      
      throw error;
    }
  }

  async processFollowUps(): Promise<void> {
    try {
      // Find checks that need follow-up reminders
      const checksNeedingFollowUp = await dbWrapper.db.select()
        .from(availabilityChecks)
        .where(and(
          eq(availabilityChecks.notificationSequenceStatus, 'active'),
          eq(availabilityChecks.interestLevel, 'no_response'),
          lt(availabilityChecks.lastNotificationSentAt, new Date(Date.now() - 24 * 60 * 60 * 1000))
        ));

      for (const check of checksNeedingFollowUp) {
        await this.sendFollowUpReminder(check.id);
      }
    } catch (error) {
      console.error('Error processing follow-ups:', error);
    }
  }

  private async sendFollowUpReminder(availabilityCheckId: number): Promise<void> {
    try {
      const check = await this.getAvailabilityCheckData(availabilityCheckId);
      if (!check) return;

      // Determine which step we're on
      const lastLogData = await dbWrapper.db.select()
        .from(availabilityNotificationLogs)
        .where(eq(availabilityNotificationLogs.availabilityCheckId, availabilityCheckId))
        .orderBy(desc(availabilityNotificationLogs.createdAt))
        .limit(1);
      
      const lastLog = lastLogData.length > 0 ? lastLogData[0] : null;

      const nextStepOrder = (lastLog?.sequenceStepId || 0) + 1;
      
      // Get the sequence step
      const stepData = await dbWrapper.db.select()
        .from(availabilityCheckSequenceSteps)
        .where(and(
          eq(availabilityCheckSequenceSteps.sequenceId, 1),
          eq(availabilityCheckSequenceSteps.stepOrder, nextStepOrder)
        ))
        .limit(1);
        
      const step = stepData.length > 0 ? stepData[0] : null;

      if (!step || nextStepOrder > 3) {
        // End of sequence
        await dbWrapper.db.update(availabilityChecks)
          .set({ notificationSequenceStatus: 'completed' })
          .where(eq(availabilityChecks.id, availabilityCheckId));
        return;
      }

      // Check step condition
      if (!this.checkStepCondition(step, check, lastLog)) {
        return;
      }

      // Generate response token
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET environment variable is not configured');
      }
      const responseToken = jwt.sign(
        { availabilityCheckId: check.id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      const templateData = this.generateTemplateData(check, responseToken);

      // Send follow-up email
      const notification = new OneSignal.Notification();
      notification.app_id = this.appId;
      notification.target_channel = 'email';
      
      notification.email_subject = step?.subject?.replace(/\{\{(\w+)\}\}/g, (match, key) => templateData[key as keyof TemplateData] || '') || 'Follow-up: Project Opportunity';
      notification.email_body = this.getFollowUpEmailHtml(check, templateData, templateData.responseUrl, step);
      notification.email_from_name = 'Distinkt.co';
      notification.email_from_address = 'opportunities@distinkt.co';
      
      notification.include_email_tokens = [check.user.email];

      const result = await this.client.createNotification(notification);

      // Update check
      await dbWrapper.db.update(availabilityChecks)
        .set({ lastNotificationSentAt: new Date() })
        .where(eq(availabilityChecks.id, availabilityCheckId));

      // Log notification
      await this.logNotification(
        availabilityCheckId,
        step?.id || 0,
        result.id!,
        'email',
        'sent'
      );

    } catch (error) {
      console.error('Follow-up reminder error:', error);
    }
  }

  private async getAvailabilityCheckData(availabilityCheckId: number) {
    const checkData = await dbWrapper.db.select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.id, availabilityCheckId))
      .limit(1);
    
    if (!checkData.length) return null;
    
    const check = checkData[0];
    
    // Get related project and user data
    const projectData = await dbWrapper.db.select()
      .from(projects)
      .where(eq(projects.id, check.projectId))
      .limit(1);
      
    // Get director profile data
    const directorData = await dbWrapper.db.select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, check.directorId))
      .limit(1);
      
    // Get user data via director profile
    let userData = null;
    if (directorData.length > 0) {
      const userDataResult = await dbWrapper.db.select()
        .from(users)
        .where(eq(users.id, directorData[0].userId))
        .limit(1);
      userData = userDataResult[0] || null;
    }
    
    return {
      ...check,
      project: projectData[0] || null,
      director: directorData[0] || null,
      user: userData
    };
  }

  private generateTemplateData(check: any, responseToken: string): TemplateData {
    const responseUrl = `${process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'https://distinkt.co'}/availability-response/${responseToken}`;

    // Format shoot dates from project timing field and/or deadline
    let shootDates = 'Dates TBD';
    if (check.project.timing) {
      shootDates = check.project.timing;
    } else if (check.project.deadline) {
      shootDates = `Deadline: ${new Date(check.project.deadline).toLocaleDateString()}`;
    }

    // Priority: check-specific location > project location > project location fields > fallback
    const workLocation = check.workLocation || 
      check.project.location || 
      (check.project.shootCity && check.project.shootCountry ? 
        `${check.project.shootCity}, ${check.project.shootCountry}` : 
        'Location TBD');

    return {
      projectTitle: check.project.title || 'Untitled Project',
      workLocation,
      shootDates,
      projectDescription: check.project.description || 'Project details will be shared upon confirmation.',
      clientName: check.project.clientName || 'Client',
      talentName: check.user.firstName || 'Talent',
      grossRate: check.grossRate ? `$${check.grossRate / 100}` : 'TBD',
      netRate: check.netRate ? `$${check.netRate / 100}` : 'TBD',
      responseUrl,
      responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000).toLocaleDateString()
    };
  }

  private mergeTemplate(template: string, data: Record<string, any>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => data[key] || '');
  }

  private checkStepCondition(step: any, check: any, lastNotification: any): boolean {
    switch (step?.conditionType) {
      case 'no_response':
        return check.interestLevel === 'no_response';
      case 'not_opened':
        return !lastNotification?.openedAt;
      case 'not_clicked':
        return !lastNotification?.clickedAt;
      default:
        return true;
    }
  }

  private async logNotification(
    availabilityCheckId: number, 
    stepId: number, 
    onesignalId: string,
    type: string,
    status: string
  ) {
    await dbWrapper.db.insert(availabilityNotificationLogs).values({
      availabilityCheckId,
      sequenceStepId: stepId,
      onesignalId,
      notificationType: type,
      status,
      sentAt: status === 'sent' ? new Date() : undefined
    });
  }

  private async scheduleFollowUps(availabilityCheckId: number, sequenceId: number) {
    // In production, this would schedule jobs with a queue system
    // For now, the processFollowUps method should be called periodically via cron
    console.log(`Follow-ups scheduled for availability check ${availabilityCheckId}`);
  }

  // Handle OneSignal webhook events
  async handleWebhook(eventType: string, eventData: any): Promise<void> {
    try {
      const notificationId = eventData.notification_id;
      
      // Find the availability check associated with this notification
      const checkData = await dbWrapper.db.select()
        .from(availabilityChecks)
        .where(eq(availabilityChecks.onesignalNotificationId, notificationId))
        .limit(1);

      if (!checkData.length) {
        console.log(`No availability check found for notification ID: ${notificationId}`);
        return;
      }

      const check = checkData[0];

      // Update availability check based on event type
      const updates: any = {};
      
      switch (eventType) {
        case 'email.delivered':
          updates.emailSent = true;
          break;
          
        case 'email.opened':
          updates.emailOpenedAt = new Date();
          updates.notificationOpens = (check.notificationOpens || 0) + 1;
          break;
          
        case 'email.clicked':
          updates.emailClickedAt = new Date();
          updates.notificationClicks = (check.notificationClicks || 0) + 1;
          break;
          
        case 'email.bounced':
          updates.status = 'email_bounced';
          updates.notificationSequenceStatus = 'failed';
          break;
          
        case 'notification.opened':
          updates.notificationOpens = (check.notificationOpens || 0) + 1;
          break;
          
        case 'notification.clicked':
          updates.notificationClicks = (check.notificationClicks || 0) + 1;
          break;
      }

      // Update the availability check if we have updates
      if (Object.keys(updates).length > 0) {
        await dbWrapper.db.update(availabilityChecks)
          .set(updates)
          .where(eq(availabilityChecks.id, check.id));
      }

      // Log the webhook event
      await dbWrapper.db.insert(availabilityNotificationLogs).values({
        availabilityCheckId: check.id,
        onesignalId: notificationId,
        notificationType: eventType.includes('email') ? 'email' : 'push',
        status: 'received',
        metadata: eventData,
        sentAt: new Date()
      });

      console.log(`Processed ${eventType} for availability check ${check.id}`);

    } catch (error) {
      console.error(`Error handling OneSignal webhook ${eventType}:`, error);
      throw error;
    }
  }

  // Email HTML templates
  private getEmailHtml(check: any, data: TemplateData, responseUrl: string): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Project Opportunity - ${data.projectTitle}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: white; padding: 30px; border: 1px solid #e5e5e5; border-radius: 0 0 10px 10px; }
          .project-details { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .detail-row { display: flex; justify-content: space-between; margin: 10px 0; }
          .cta-button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 14px; margin-top: 30px; }
          .deadline-notice { background: #fff3cd; border: 1px solid #ffeeba; color: #856404; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>You've Been Selected! 🎬</h1>
            <p>New Project Opportunity</p>
          </div>
          
          <div class="content">
            <p>Hi ${data.talentName},</p>
            
            <p>Great news! You've been selected for a new project opportunity based on your exceptional portfolio and experience.</p>
            
            <div class="project-details">
              <h2>${data.projectTitle}</h2>
              <div class="detail-row">
                <strong>Client:</strong>
                <span>${data.clientName}</span>
              </div>
              <div class="detail-row">
                <strong>Location:</strong>
                <span>${data.workLocation}</span>
              </div>
              <div class="detail-row">
                <strong>Shoot Dates:</strong>
                <span>${data.shootDates}</span>
              </div>
              <div class="detail-row">
                <strong>Your Rate:</strong>
                <span>${data.netRate}/day (after 10% platform fee)</span>
              </div>
            </div>
            
            <p>${data.projectDescription}</p>
            
            <div class="deadline-notice">
              <strong>⏰ Response Deadline:</strong> ${data.responseDeadline}
              <br>Please respond by this date to be considered for the project.
            </div>
            
            <div style="text-align: center;">
              <a href="${responseUrl}" class="cta-button">View Details & Respond</a>
            </div>
            
            <p><strong>What happens next?</strong></p>
            <ul>
              <li>Click the button above to review full project details</li>
              <li>Confirm your availability and interest</li>
              <li>Accept the proposed rate or suggest adjustments</li>
              <li>The client will make final selections based on responses</li>
            </ul>
            
            <div class="footer">
              <p>This opportunity was sent to you because your profile matches the project requirements.</p>
              <p>© ${new Date().getFullYear()} Distinkt.co - Connecting Talent with Opportunity</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  private getFollowUpEmailHtml(check: any, data: TemplateData, responseUrl: string, step: any): string {
    const isLastReminder = step.stepOrder === 3;
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: ${isLastReminder ? '#dc3545' : '#ffc107'}; color: ${isLastReminder ? 'white' : '#333'}; padding: 20px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: white; padding: 30px; border: 1px solid #e5e5e5; border-radius: 0 0 10px 10px; }
          .cta-button { display: inline-block; background: ${isLastReminder ? '#dc3545' : '#28a745'}; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; }
          .urgency-box { background: ${isLastReminder ? '#f8d7da' : '#fff3cd'}; border: 1px solid ${isLastReminder ? '#f5c6cb' : '#ffeeba'}; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${isLastReminder ? 'Final Notice ⏰' : 'Reminder: Response Needed'}</h1>
          </div>
          
          <div class="content">
            <p>Hi ${data.talentName},</p>
            
            <div class="urgency-box">
              <strong>${isLastReminder ? '🚨 This is your final reminder!' : '⏰ Time is running out!'}</strong>
              <p>The opportunity for "${data.projectTitle}" closes soon. Don't miss out!</p>
            </div>
            
            <p>Quick reminder about the project:</p>
            <ul>
              <li><strong>Project:</strong> ${data.projectTitle}</li>
              <li><strong>Location:</strong> ${data.workLocation}</li>
              <li><strong>Your Rate:</strong> ${data.netRate}/day</li>
              <li><strong>Deadline:</strong> ${data.responseDeadline}</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${responseUrl}" class="cta-button">
                ${isLastReminder ? 'Respond Now - Last Chance!' : 'Review & Respond'}
              </a>
            </div>
            
            ${isLastReminder ? 
              '<p><strong>This is your last chance to respond.</strong> After the deadline, we\'ll assume you\'re not available and move forward with other talent.</p>' :
              '<p>If you\'re not interested or unavailable, please let us know so we can offer this opportunity to other talent.</p>'
            }
          </div>
        </div>
      </body>
      </html>
    `;
  }

  // Create email template for availability checks
  public createEmailTemplate(data: {
    talentName: string;
    projectTitle: string;
    clientName: string;
    shootDate: string;
    location: string;
    dayRate?: number;
    message?: string;
    responseToken: string;
    deadline: string;
  }) {
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? `https://${process.env.REPLIT_DOMAINS?.split(',')[0] || 'distinkt.co'}` 
      : 'http://localhost:5000';
    
    const responseUrl = `${baseUrl}/availability-response/${data.responseToken}`;
    const formattedShootDate = new Date(data.shootDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const formattedDeadline = new Date(data.deadline).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const subject = `Availability Check: ${data.projectTitle}`;
    
    const htmlBody = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1a1a1a; color: white; padding: 20px; text-align: center; }
        .content { padding: 30px 20px; background: #f9f9f9; }
        .project-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .detail-row { display: flex; justify-content: space-between; margin: 10px 0; }
        .detail-label { font-weight: bold; color: #666; }
        .cta-button { 
            display: inline-block; 
            background: #007bff; 
            color: white; 
            padding: 15px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
            font-weight: bold;
        }
        .footer { padding: 20px; text-align: center; color: #666; font-size: 12px; }
        .deadline { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>New Project Opportunity</h1>
            <p>Availability Check Request</p>
        </div>
        
        <div class="content">
            <p>Hi ${data.talentName},</p>
            
            <p>You've been selected for a new project opportunity. Please review the details below and respond to this availability check.</p>
            
            <div class="project-details">
                <h2>${data.projectTitle}</h2>
                <div class="detail-row">
                    <span class="detail-label">Client:</span>
                    <span>${data.clientName}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Shoot Date:</span>
                    <span>${formattedShootDate}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Location:</span>
                    <span>${data.location}</span>
                </div>
                ${data.dayRate ? `
                <div class="detail-row">
                    <span class="detail-label">Day Rate:</span>
                    <span>$${data.dayRate.toLocaleString()}</span>
                </div>
                ` : ''}
            </div>
            
            ${data.message ? `
            <div style="background: #e8f4f8; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h4>Message from ${data.clientName}:</h4>
                <p>${data.message}</p>
            </div>
            ` : ''}
            
            <div class="deadline">
                <strong>⏰ Response Deadline: ${formattedDeadline}</strong>
                <p>Please respond by this date to be considered for the project.</p>
            </div>
            
            <div style="text-align: center;">
                <a href="${responseUrl}" class="cta-button">Respond to Availability Check</a>
            </div>
            
            <p><small>This link will expire after the deadline. If you have any questions, please contact the client directly.</small></p>
        </div>
        
        <div class="footer">
            <p>This email was sent by Distinkt.co on behalf of ${data.clientName}</p>
            <p>© 2025 Distinkt.co - All rights reserved</p>
        </div>
    </div>
</body>
</html>`;

    const textBody = `
Hi ${data.talentName},

You've been selected for a new project opportunity: ${data.projectTitle}

Project Details:
- Client: ${data.clientName}
- Shoot Date: ${formattedShootDate}
- Location: ${data.location}
${data.dayRate ? `- Day Rate: $${data.dayRate.toLocaleString()}` : ''}

${data.message ? `Message from ${data.clientName}: ${data.message}` : ''}

RESPONSE DEADLINE: ${formattedDeadline}

Please respond to this availability check by visiting: ${responseUrl}

This link will expire after the deadline. If you have any questions, please contact the client directly.

---
This email was sent by Distinkt.co on behalf of ${data.clientName}
© 2025 Distinkt.co - All rights reserved
`;

    return {
      subject,
      htmlBody,
      textBody
    };
  }
}