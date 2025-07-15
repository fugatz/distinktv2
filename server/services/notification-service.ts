import { DatabaseWrapper } from '../storage';
import { getOneSignalService } from './onesignal-service';
import { EmailService } from './email-services';
import { 
  NotificationCategory, 
  NotificationPriority, 
  NotificationChannel,
  InsertNotificationQueue,
  InsertNotificationHistory,
  InsertNotificationPreferences,
  InsertOneSignalPlayer,
  InsertNotificationTemplate,
  NotificationPreferences,
  NotificationTemplate,
  NotificationQueue,
  NotificationHistory,
  OneSignalPlayer,
  User
} from '../../shared/schema';

interface NotificationData {
  userId: number;
  title: string;
  message: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  url?: string;
  webUrl?: string;
  appUrl?: string;
  data?: Record<string, any>;
  channels?: NotificationChannel[];
  templateId?: number;
  scheduledFor?: Date;
  icon?: string;
  image?: string;
}

interface SendResult {
  success: boolean;
  channels: {
    channel: NotificationChannel;
    success: boolean;
    error?: string;
    notificationId?: string;
    externalId?: string;
  }[];
  overallError?: string;
}

export class NotificationService {
  private db: DatabaseWrapper;
  private emailService: EmailService;

  constructor(db: DatabaseWrapper) {
    this.db = db;
    this.emailService = new EmailService();
  }

  /**
   * Send notification to user
   */
  async sendNotification(notificationData: NotificationData): Promise<SendResult> {
    try {
      // Get user preferences
      const preferences = await this.getUserPreferences(notificationData.userId);
      
      // Check if notifications are enabled globally
      if (!preferences.globalEnabled) {
        return {
          success: false,
          channels: [],
          overallError: 'Notifications disabled for user'
        };
      }

      // Check if category is enabled
      if (!this.isCategoryEnabled(preferences, notificationData.category)) {
        return {
          success: false,
          channels: [],
          overallError: `Category '${notificationData.category}' disabled for user`
        };
      }

      // Check quiet hours
      if (this.isQuietHours(preferences)) {
        // Only send urgent notifications during quiet hours
        if (notificationData.priority !== 'urgent') {
          // Schedule for later
          await this.scheduleNotification(notificationData, this.getNextActiveTime(preferences));
          return {
            success: true,
            channels: [],
            overallError: 'Scheduled for after quiet hours'
          };
        }
      }

      // Determine which channels to use
      const channels = this.getEnabledChannels(preferences, notificationData.priority, notificationData.channels);

      if (channels.length === 0) {
        return {
          success: false,
          channels: [],
          overallError: 'No enabled channels for this priority level'
        };
      }

      // Add to queue
      const queueItem = await this.addToQueue(notificationData);

      // Send on each channel
      const results = await Promise.allSettled(
        channels.map(channel => this.sendOnChannel(channel, notificationData, queueItem.id))
      );

      const channelResults = results.map((result, index) => {
        const channel = channels[index];
        if (result.status === 'fulfilled') {
          return result.value;
        } else {
          return {
            channel,
            success: false,
            error: result.reason?.message || 'Unknown error'
          };
        }
      });

      // Update queue status
      const overallSuccess = channelResults.some(r => r.success);
      await this.updateQueueStatus(queueItem.id, overallSuccess ? 'sent' : 'failed');

      return {
        success: overallSuccess,
        channels: channelResults,
        overallError: overallSuccess ? undefined : 'All channels failed'
      };
    } catch (error) {
      console.error('Notification service error:', error);
      return {
        success: false,
        channels: [],
        overallError: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send notification on specific channel
   */
  private async sendOnChannel(
    channel: NotificationChannel,
    data: NotificationData,
    queueId: number
  ): Promise<{
    channel: NotificationChannel;
    success: boolean;
    error?: string;
    notificationId?: string;
    externalId?: string;
  }> {
    try {
      let result: any;

      switch (channel) {
        case 'push':
          result = await this.sendPushNotification(data);
          break;
        case 'email':
          result = await this.sendEmailNotification(data);
          break;
        case 'sms':
          result = await this.sendSMSNotification(data);
          break;
        case 'in_app':
          result = await this.sendInAppNotification(data);
          break;
        default:
          throw new Error(`Unsupported channel: ${channel}`);
      }

      // Record in history
      await this.addToHistory({
        userId: data.userId,
        queueId,
        title: data.title,
        message: data.message,
        category: data.category,
        priority: data.priority,
        channel,
        onesignalNotificationId: result.notificationId,
        onesignalExternalId: result.externalId,
        status: result.success ? 'sent' : 'failed',
        data: data.data || {},
        deliveredAt: result.success ? new Date() : undefined
      });

      return {
        channel,
        success: result.success,
        error: result.error,
        notificationId: result.notificationId,
        externalId: result.externalId
      };
    } catch (error) {
      console.error(`Error sending on channel ${channel}:`, error);
      return {
        channel,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send push notification via OneSignal
   */
  private async sendPushNotification(data: NotificationData): Promise<any> {
    const oneSignal = getOneSignalService();
    const user = await this.db.getUserById(data.userId);

    if (!user) {
      throw new Error('User not found');
    }

    // Try external ID first
    if (user.onesignalExternalId) {
      return await oneSignal.sendToExternalId(
        user.onesignalExternalId,
        data.title,
        data.message,
        data.data,
        {
          url: data.url,
          webUrl: data.webUrl,
          appUrl: data.appUrl,
          icon: data.icon,
          image: data.image,
          priority: data.priority
        }
      );
    }

    // Fallback to player IDs
    if (user.onesignalPlayerIds && user.onesignalPlayerIds.length > 0) {
      return await oneSignal.sendPushNotification(
        user.onesignalPlayerIds,
        data.title,
        data.message,
        data.data,
        {
          url: data.url,
          webUrl: data.webUrl,
          appUrl: data.appUrl,
          icon: data.icon,
          image: data.image,
          priority: data.priority
        }
      );
    }

    throw new Error('No OneSignal player IDs or external ID found for user');
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(data: NotificationData): Promise<any> {
    const user = await this.db.getUserById(data.userId);

    if (!user) {
      throw new Error('User not found');
    }

    const emailData = {
      to: user.email,
      subject: data.title,
      html: `
        <h2>${data.title}</h2>
        <p>${data.message}</p>
        ${data.url ? `<p><a href="${data.url}">View Details</a></p>` : ''}
      `,
      text: `${data.title}\n\n${data.message}${data.url ? `\n\nView Details: ${data.url}` : ''}`
    };

    try {
      const result = await this.emailService.sendEmail(emailData);
      return {
        success: result.success,
        error: result.error
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Email sending failed'
      };
    }
  }

  /**
   * Send SMS notification (placeholder - would integrate with SMS service)
   */
  private async sendSMSNotification(data: NotificationData): Promise<any> {
    // TODO: Implement SMS sending via Twilio or similar service
    return {
      success: false,
      error: 'SMS notifications not yet implemented'
    };
  }

  /**
   * Send in-app notification
   */
  private async sendInAppNotification(data: NotificationData): Promise<any> {
    // For in-app notifications, we just store in history
    // The frontend will poll for these or use websockets
    return {
      success: true
    };
  }

  /**
   * Get user notification preferences
   */
  async getUserPreferences(userId: number): Promise<NotificationPreferences> {
    const preferences = await this.db.getNotificationPreferences(userId);
    
    if (!preferences) {
      // Create default preferences
      const defaultPreferences: InsertNotificationPreferences = {
        userId,
        globalEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        timezone: 'UTC',
        projectUpdatesEnabled: true,
        messagesEnabled: true,
        systemEnabled: true,
        availabilityEnabled: true,
        agreementsEnabled: true,
        portfolioEnabled: true,
        analyticsEnabled: false,
        pushEnabled: true,
        emailEnabled: true,
        smsEnabled: false,
        inAppEnabled: true,
        minPriorityPush: 'medium',
        minPriorityEmail: 'high',
        minPrioritySms: 'urgent'
      };

      return await this.db.createNotificationPreferences(defaultPreferences);
    }

    return preferences;
  }

  /**
   * Update user notification preferences
   */
  async updateUserPreferences(userId: number, updates: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    return await this.db.updateNotificationPreferences(userId, updates);
  }

  /**
   * Check if category is enabled for user
   */
  private isCategoryEnabled(preferences: NotificationPreferences, category: NotificationCategory): boolean {
    switch (category) {
      case 'project_updates':
        return preferences.projectUpdatesEnabled;
      case 'messages':
        return preferences.messagesEnabled;
      case 'system':
        return preferences.systemEnabled;
      case 'availability':
        return preferences.availabilityEnabled;
      case 'agreements':
        return preferences.agreementsEnabled;
      case 'portfolio':
        return preferences.portfolioEnabled;
      case 'analytics':
        return preferences.analyticsEnabled;
      default:
        return true;
    }
  }

  /**
   * Check if it's quiet hours for user
   */
  private isQuietHours(preferences: NotificationPreferences): boolean {
    const now = new Date();
    const userTime = new Date(now.toLocaleString('en-US', { timeZone: preferences.timezone }));
    const currentTime = userTime.getHours() * 100 + userTime.getMinutes();

    const startTime = this.parseTime(preferences.quietHoursStart);
    const endTime = this.parseTime(preferences.quietHoursEnd);

    if (startTime < endTime) {
      return currentTime >= startTime && currentTime < endTime;
    } else {
      // Crosses midnight
      return currentTime >= startTime || currentTime < endTime;
    }
  }

  /**
   * Parse time string to minutes
   */
  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 100 + minutes;
  }

  /**
   * Get next active time (after quiet hours)
   */
  private getNextActiveTime(preferences: NotificationPreferences): Date {
    const now = new Date();
    const userTime = new Date(now.toLocaleString('en-US', { timeZone: preferences.timezone }));
    
    const endTime = this.parseTime(preferences.quietHoursEnd);
    const endHours = Math.floor(endTime / 100);
    const endMinutes = endTime % 100;

    const nextActive = new Date(userTime);
    nextActive.setHours(endHours, endMinutes, 0, 0);

    // If end time is tomorrow
    if (nextActive <= userTime) {
      nextActive.setDate(nextActive.getDate() + 1);
    }

    return nextActive;
  }

  /**
   * Get enabled channels for user and priority
   */
  private getEnabledChannels(
    preferences: NotificationPreferences,
    priority: NotificationPriority,
    requestedChannels?: NotificationChannel[]
  ): NotificationChannel[] {
    const priorityLevel = this.getPriorityLevel(priority);
    const channels: NotificationChannel[] = [];

    // Check each channel
    if (preferences.pushEnabled && priorityLevel >= this.getPriorityLevel(preferences.minPriorityPush)) {
      channels.push('push');
    }

    if (preferences.emailEnabled && priorityLevel >= this.getPriorityLevel(preferences.minPriorityEmail)) {
      channels.push('email');
    }

    if (preferences.smsEnabled && priorityLevel >= this.getPriorityLevel(preferences.minPrioritySms)) {
      channels.push('sms');
    }

    if (preferences.inAppEnabled) {
      channels.push('in_app');
    }

    // Filter by requested channels if provided
    if (requestedChannels && requestedChannels.length > 0) {
      return channels.filter(channel => requestedChannels.includes(channel));
    }

    return channels;
  }

  /**
   * Get priority level as number
   */
  private getPriorityLevel(priority: NotificationPriority): number {
    switch (priority) {
      case 'low':
        return 1;
      case 'medium':
        return 2;
      case 'high':
        return 3;
      case 'urgent':
        return 4;
      default:
        return 1;
    }
  }

  /**
   * Add notification to queue
   */
  private async addToQueue(data: NotificationData): Promise<NotificationQueue> {
    const queueItem: InsertNotificationQueue = {
      userId: data.userId,
      templateId: data.templateId,
      title: data.title,
      message: data.message,
      category: data.category,
      priority: data.priority,
      channels: data.channels || ['push', 'email', 'in_app'],
      data: data.data || {},
      scheduledFor: data.scheduledFor || new Date(),
      maxAttempts: 3
    };

    return await this.db.createNotificationQueue(queueItem);
  }

  /**
   * Schedule notification for later
   */
  private async scheduleNotification(data: NotificationData, scheduledFor: Date): Promise<NotificationQueue> {
    return await this.addToQueue({ ...data, scheduledFor });
  }

  /**
   * Update queue status
   */
  private async updateQueueStatus(queueId: number, status: string): Promise<void> {
    await this.db.updateNotificationQueueStatus(queueId, status);
  }

  /**
   * Add to notification history
   */
  private async addToHistory(historyData: InsertNotificationHistory): Promise<NotificationHistory> {
    return await this.db.createNotificationHistory(historyData);
  }

  /**
   * Get notification history for user
   */
  async getNotificationHistory(userId: number, limit: number = 50, offset: number = 0): Promise<NotificationHistory[]> {
    return await this.db.getNotificationHistory(userId, limit, offset);
  }

  /**
   * Mark notification as read
   */
  async markAsRead(historyId: number): Promise<void> {
    await this.db.updateNotificationHistory(historyId, { 
      read: true, 
      readAt: new Date() 
    });
  }

  /**
   * Mark notification as clicked
   */
  async markAsClicked(historyId: number): Promise<void> {
    await this.db.updateNotificationHistory(historyId, { 
      clicked: true, 
      clickedAt: new Date() 
    });
  }

  /**
   * Process notification queue (run periodically)
   */
  async processQueue(): Promise<void> {
    const pendingNotifications = await this.db.getPendingNotifications();
    
    for (const notification of pendingNotifications) {
      try {
        await this.db.updateNotificationQueueStatus(notification.id, 'processing');
        
        const result = await this.sendNotification({
          userId: notification.userId,
          title: notification.title,
          message: notification.message,
          category: notification.category,
          priority: notification.priority,
          channels: notification.channels,
          data: notification.data
        });

        if (result.success) {
          await this.db.updateNotificationQueueStatus(notification.id, 'sent');
        } else {
          await this.db.updateNotificationQueueStatus(notification.id, 'failed');
        }
      } catch (error) {
        console.error('Error processing notification:', error);
        await this.db.updateNotificationQueueStatus(notification.id, 'failed');
      }
    }
  }

  /**
   * Create notification template
   */
  async createTemplate(template: InsertNotificationTemplate): Promise<NotificationTemplate> {
    return await this.db.createNotificationTemplate(template);
  }

  /**
   * Get notification template
   */
  async getTemplate(templateId: number): Promise<NotificationTemplate | null> {
    return await this.db.getNotificationTemplate(templateId);
  }

  /**
   * Send notification using template
   */
  async sendWithTemplate(
    templateId: number,
    userId: number,
    variables: Record<string, any> = {},
    options: {
      scheduledFor?: Date;
      channels?: NotificationChannel[];
    } = {}
  ): Promise<SendResult> {
    const template = await this.getTemplate(templateId);
    
    if (!template) {
      throw new Error('Template not found');
    }

    // Replace variables in template
    const title = this.replaceVariables(template.title, variables);
    const message = this.replaceVariables(template.message, variables);

    return await this.sendNotification({
      userId,
      title,
      message,
      category: template.category,
      priority: template.priority,
      url: template.url,
      webUrl: template.webUrl,
      appUrl: template.appUrl,
      icon: template.icon,
      image: template.image,
      templateId,
      scheduledFor: options.scheduledFor,
      channels: options.channels,
      data: variables
    });
  }

  /**
   * Replace variables in template string
   */
  private replaceVariables(template: string, variables: Record<string, any>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key] !== undefined ? String(variables[key]) : match;
    });
  }

  /**
   * Register OneSignal player
   */
  async registerPlayer(playerData: InsertOneSignalPlayer): Promise<OneSignalPlayer> {
    return await this.db.createOneSignalPlayer(playerData);
  }

  /**
   * Update player last seen
   */
  async updatePlayerLastSeen(playerId: string): Promise<void> {
    await this.db.updateOneSignalPlayerLastSeen(playerId);
  }

  /**
   * Get analytics for notifications
   */
  async getAnalytics(userId?: number, startDate?: Date, endDate?: Date): Promise<any> {
    return await this.db.getNotificationAnalytics(userId, startDate, endDate);
  }
}

// Export singleton instance
let notificationService: NotificationService | null = null;

export function getNotificationService(db: DatabaseWrapper): NotificationService {
  if (!notificationService) {
    notificationService = new NotificationService(db);
  }
  return notificationService;
}