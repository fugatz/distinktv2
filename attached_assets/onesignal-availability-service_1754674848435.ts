// lib/services/onesignal-availability.service.ts
import OneSignal from '@onesignal/node-onesignal';
import { db } from '@/lib/db';
import { 
  availabilityChecks, 
  availabilityCheckSequences,
  availabilityCheckSequenceSteps,
  availabilityNotificationLogs,
  users,
  projects,
  directorProfiles
} from '@/lib/db/schema';
import { eq, and, isNull } from 'drizzle-orm';
import jwt from 'jsonwebtoken';

export class OneSignalAvailabilityService {
  private client: OneSignal.DefaultApi;
  private appId: string;
  private emailFromName: string;
  private emailFromAddress: string;

  constructor() {
    const configuration = OneSignal.createConfiguration({
      appKey: process.env.ONESIGNAL_APP_KEY!,
      restApiKey: process.env.ONESIGNAL_REST_API_KEY!,
    });
    
    this.client = new OneSignal.DefaultApi(configuration);
    this.appId = process.env.ONESIGNAL_APP_ID!;
    this.emailFromName = process.env.EMAIL_FROM_NAME || 'Distinkt.co';
    this.emailFromAddress = process.env.EMAIL_FROM_ADDRESS || 'opportunities@distinkt.co';
  }

  // Send initial availability check email via OneSignal
  async sendAvailabilityCheckEmail(availabilityCheckId: number) {
    try {
      // Get availability check with all related data
      const check = await this.getAvailabilityCheckData(availabilityCheckId);
      if (!check) throw new Error('Availability check not found');

      // Get the initial sequence step
      const sequence = await this.getDefaultSequence();
      const initialStep = sequence.steps.find(s => s.stepOrder === 1);
      if (!initialStep) throw new Error('No initial step found in sequence');

      // Generate secure response token
      const responseToken = this.generateResponseToken(availabilityCheckId);
      const responseUrl = `${process.env.NEXT_PUBLIC_APP_URL}/availability-response/${responseToken}`;

      // Prepare email data
      const emailData = this.prepareEmailData(check, responseUrl);

      // Create OneSignal email notification
      const notification = new OneSignal.Notification();
      notification.app_id = this.appId;
      
      // Email channel configuration
      notification.email_subject = this.mergeTemplate(initialStep.subject || '', emailData);
      notification.email_body = this.getEmailHtml(check, emailData, responseUrl);
      notification.email_from_name = this.emailFromName;
      notification.email_from_address = this.emailFromAddress;
      
      // Target specific user by email
      notification.include_email_tokens = [check.talent.email];
      
      // Add tracking parameters
      notification.data = {
        type: 'availability_check',
        availability_check_id: availabilityCheckId,
        project_id: check.project.id,
        sequence_step_id: initialStep.id
      };
      
      // Web push notification (if user has opted in)
      if (check.talent.onesignalPlayerIds?.length) {
        notification.include_player_ids = check.talent.onesignalPlayerIds;
        notification.headings = { en: 'New Project Opportunity!' };
        notification.contents = { 
          en: `You've been selected for "${check.project.title}". Click to view details and respond.` 
        };
        notification.url = responseUrl;
        notification.chrome_web_image = check.project.thumbnailUrl;
        notification.buttons = [
          {
            id: 'view_details',
            text: 'View Details',
            url: responseUrl
          }
        ];
      }

      // Send via OneSignal
      const response = await this.client.createNotification(notification);
      
      // Update availability check with OneSignal ID
      await db.update(availabilityChecks)
        .set({
          onesignalNotificationId: response.id,
          onesignalEmailId: response.id,
          emailSent: true,
          requestSentAt: new Date(),
          lastNotificationSentAt: new Date(),
          notificationSequenceStatus: 'in_progress'
        })
        .where(eq(availabilityChecks.id, availabilityCheckId));

      // Log the notification
      await this.logNotification(availabilityCheckId, initialStep.id, response.id, 'email', 'sent');

      // Schedule follow-up notifications
      await this.scheduleFollowUps(availabilityCheckId, sequence.id);

      return response;

    } catch (error) {
      console.error('Error sending availability check email:', error);
      throw error;
    }
  }

  // Process automated follow-ups
  async processFollowUps() {
    try {
      // Get all active availability checks that need follow-ups
      const activeChecks = await db.query.availabilityChecks.findMany({
        where: and(
          eq(availabilityChecks.notificationSequenceStatus, 'in_progress'),
          eq(availabilityChecks.interestedStatus, 'no_response')
        ),
        with: {
          project: true,
          directorProfile: {
            with: {
              user: true
            }
          }
        }
      });

      for (const check of activeChecks) {
        await this.processCheckFollowUp(check);
      }

    } catch (error) {
      console.error('Error processing follow-ups:', error);
    }
  }

  // Process individual check follow-up
  private async processCheckFollowUp(check: any) {
    const sequence = await this.getDefaultSequence();
    
    // Get the last sent notification
    const lastNotification = await db.query.availabilityNotificationLogs.findFirst({
      where: eq(availabilityNotificationLogs.availabilityCheckId, check.id),
      orderBy: (logs, { desc }) => [desc(logs.sentAt)]
    });

    if (!lastNotification) return;

    // Find the next step
    const lastStep = sequence.steps.find(s => s.id === lastNotification.sequenceStepId);
    if (!lastStep) return;

    const nextStep = sequence.steps.find(s => s.stepOrder === lastStep.stepOrder + 1);
    if (!nextStep) {
      // No more steps, mark sequence as complete
      await db.update(availabilityChecks)
        .set({ notificationSequenceStatus: 'completed' })
        .where(eq(availabilityChecks.id, check.id));
      return;
    }

    // Check if enough time has passed
    const hoursSinceLastSent = (Date.now() - lastNotification.sentAt!.getTime()) / (1000 * 60 * 60);
    if (hoursSinceLastSent < nextStep.delayHours) return;

    // Check condition
    if (!this.checkStepCondition(nextStep, check, lastNotification)) return;

    // Send the follow-up
    await this.sendFollowUpNotification(check, nextStep);
  }

  // Send follow-up notification
  private async sendFollowUpNotification(check: any, step: any) {
    const responseToken = this.generateResponseToken(check.id);
    const responseUrl = `${process.env.NEXT_PUBLIC_APP_URL}/availability-response/${responseToken}`;
    const emailData = this.prepareEmailData(check, responseUrl);

    const notification = new OneSignal.Notification();
    notification.app_id = this.appId;
    
    // Determine notification channels
    const channels = step.notificationType === 'both' ? ['email', 'push'] : [step.notificationType];
    
    if (channels.includes('email')) {
      notification.email_subject = this.mergeTemplate(step.subject, emailData);
      notification.email_body = this.getFollowUpEmailHtml(check, emailData, responseUrl, step);
      notification.email_from_name = this.emailFromName;
      notification.email_from_address = this.emailFromAddress;
      notification.include_email_tokens = [check.directorProfile.user.email];
    }
    
    if (channels.includes('push') && check.directorProfile.user.onesignalPlayerIds?.length) {
      notification.include_player_ids = check.directorProfile.user.onesignalPlayerIds;
      notification.headings = { en: this.mergeTemplate(step.subject, emailData) };
      notification.contents = { 
        en: step.pushTemplate || `Reminder: Please respond to the ${check.project.title} opportunity` 
      };
      notification.url = responseUrl;
      notification.ttl = 86400; // 24 hour TTL
    }

    notification.data = {
      type: 'availability_check_followup',
      availability_check_id: check.id,
      project_id: check.project.id,
      sequence_step_id: step.id
    };

    const response = await this.client.createNotification(notification);
    
    // Update last notification sent
    await db.update(availabilityChecks)
      .set({
        lastNotificationSentAt: new Date(),
        remindersSent: check.remindersSent + 1
      })
      .where(eq(availabilityChecks.id, check.id));

    // Log the notification
    await this.logNotification(check.id, step.id, response.id, step.notificationType, 'sent');
  }

  // Handle OneSignal webhooks for tracking
  async handleWebhook(event: string, data: any) {
    switch (event) {
      case 'notification.opened':
        await this.handleNotificationOpened(data);
        break;
      case 'notification.clicked':
        await this.handleNotificationClicked(data);
        break;
      case 'email.delivered':
        await this.handleEmailDelivered(data);
        break;
      case 'email.bounced':
        await this.handleEmailBounced(data);
        break;
    }
  }

  // Track notification opens
  private async handleNotificationOpened(data: any) {
    const { notification_id, custom_data } = data;
    
    if (custom_data?.availability_check_id) {
      // Update notification log
      await db.update(availabilityNotificationLogs)
        .set({ 
          openedAt: new Date(),
          status: 'opened'
        })
        .where(eq(availabilityNotificationLogs.onesignalId, notification_id));

      // Update availability check
      await db.update(availabilityChecks)
        .set({ 
          emailOpenedAt: new Date(),
          notificationOpens: db.sql`notification_opens + 1`
        })
        .where(eq(availabilityChecks.id, custom_data.availability_check_id));
    }
  }

  // Track notification clicks
  private async handleNotificationClicked(data: any) {
    const { notification_id, custom_data } = data;
    
    if (custom_data?.availability_check_id) {
      // Update notification log
      await db.update(availabilityNotificationLogs)
        .set({ 
          clickedAt: new Date(),
          status: 'clicked'
        })
        .where(eq(availabilityNotificationLogs.onesignalId, notification_id));

      // Update availability check
      await db.update(availabilityChecks)
        .set({ 
          emailClickedAt: new Date(),
          notificationClicks: db.sql`notification_clicks + 1`
        })
        .where(eq(availabilityChecks.id, custom_data.availability_check_id));
    }
  }

  // Helper methods
  private async getAvailabilityCheckData(id: number) {
    return await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, id),
      with: {
        project: true,
        directorProfile: {
          with: {
            user: true
          }
        }
      }
    });
  }

  private async getDefaultSequence() {
    const sequence = await db.query.availabilityCheckSequences.findFirst({
      where: and(
        eq(availabilityCheckSequences.name, 'default_availability_sequence'),
        eq(availabilityCheckSequences.isActive, true)
      ),
      with: {
        steps: {
          orderBy: (steps, { asc }) => [asc(steps.stepOrder)]
        }
      }
    });

    if (!sequence) throw new Error('Default sequence not found');
    return sequence;
  }

  private generateResponseToken(availabilityCheckId: number): string {
    return jwt.sign(
      { 
        availabilityCheckId,
        exp: Math.floor(Date.now() / 1000) + (72 * 60 * 60) // 72 hour expiry
      },
      process.env.JWT_SECRET!
    );
  }

  private prepareEmailData(check: any, responseUrl: string) {
    return {
      projectTitle: check.project.title,
      projectDescription: check.project.description,
      shootDates: check.project.shootDates,
      workLocation: check.project.location,
      clientName: check.project.clientName,
      talentName: check.directorProfile.user.name,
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
    switch (step.conditionType) {
      case 'no_response':
        return check.interestedStatus === 'no_response';
      case 'not_opened':
        return !lastNotification.openedAt;
      case 'not_clicked':
        return !lastNotification.clickedAt;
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
    await db.insert(availabilityNotificationLogs).values({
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

  // Email HTML templates
  private getEmailHtml(check: any, data: any, responseUrl: string): string {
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

  private getFollowUpEmailHtml(check: any, data: any, responseUrl: string, step: any): string {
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
}