import * as OneSignal from '@onesignal/node-onesignal';
import { 
  NotificationCategory, 
  NotificationPriority, 
  NotificationChannel,
  InsertNotificationQueue,
  InsertNotificationHistory,
  InsertNotificationPreferences,
  InsertOneSignalPlayer,
  InsertNotificationTemplate
} from '../../shared/schema';

interface OneSignalConfig {
  appId: string;
  restApiKey: string;
  userAuthKey?: string;
}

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
}

interface SendNotificationResult {
  success: boolean;
  notificationId?: string;
  externalId?: string;
  error?: string;
  details?: any;
}

export class OneSignalService {
  private client: OneSignal.DefaultApi;
  private config: OneSignalConfig;

  constructor(config: OneSignalConfig) {
    this.config = config;
    
    // Initialize OneSignal client
    const configuration = OneSignal.createConfiguration({
      userKey: config.userAuthKey,
      appKey: config.restApiKey,
    });
    
    this.client = new OneSignal.DefaultApi(configuration);
  }

  /**
   * Send push notification via OneSignal
   */
  async sendPushNotification(
    playerIds: string[],
    title: string,
    message: string,
    data?: Record<string, any>,
    options?: {
      url?: string;
      webUrl?: string;
      appUrl?: string;
      icon?: string;
      image?: string;
      priority?: NotificationPriority;
    }
  ): Promise<SendNotificationResult> {
    try {
      if (!playerIds || playerIds.length === 0) {
        return {
          success: false,
          error: 'No player IDs provided'
        };
      }

      const notification = new OneSignal.Notification();
      notification.app_id = this.config.appId;
      notification.include_player_ids = playerIds;
      notification.headings = { en: title };
      notification.contents = { en: message };

      // Add optional fields
      if (data) {
        notification.data = data;
      }

      if (options?.url) {
        notification.url = options.url;
      }

      if (options?.webUrl) {
        notification.web_url = options.webUrl;
      }

      if (options?.appUrl) {
        notification.app_url = options.appUrl;
      }

      if (options?.icon) {
        notification.chrome_web_icon = options.icon;
        notification.firefox_icon = options.icon;
      }

      if (options?.image) {
        notification.chrome_web_image = options.image;
        notification.ios_attachments = { image: options.image };
      }

      // Set priority
      if (options?.priority) {
        switch (options.priority) {
          case 'urgent':
            notification.priority = 10;
            break;
          case 'high':
            notification.priority = 8;
            break;
          case 'medium':
            notification.priority = 5;
            break;
          case 'low':
            notification.priority = 3;
            break;
        }
      }

      const response = await this.client.createNotification(notification);
      
      return {
        success: true,
        notificationId: response.id,
        externalId: response.external_id,
        details: response
      };
    } catch (error) {
      console.error('OneSignal push notification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Send notification to external user ID
   */
  async sendToExternalId(
    externalId: string,
    title: string,
    message: string,
    data?: Record<string, any>,
    options?: {
      url?: string;
      webUrl?: string;
      appUrl?: string;
      icon?: string;
      image?: string;
      priority?: NotificationPriority;
    }
  ): Promise<SendNotificationResult> {
    try {
      const notification = new OneSignal.Notification();
      notification.app_id = this.config.appId;
      notification.include_external_user_ids = [externalId];
      notification.headings = { en: title };
      notification.contents = { en: message };

      // Add optional fields (same as sendPushNotification)
      if (data) {
        notification.data = data;
      }

      if (options?.url) {
        notification.url = options.url;
      }

      if (options?.webUrl) {
        notification.web_url = options.webUrl;
      }

      if (options?.appUrl) {
        notification.app_url = options.appUrl;
      }

      if (options?.icon) {
        notification.chrome_web_icon = options.icon;
        notification.firefox_icon = options.icon;
      }

      if (options?.image) {
        notification.chrome_web_image = options.image;
        notification.ios_attachments = { image: options.image };
      }

      // Set priority
      if (options?.priority) {
        switch (options.priority) {
          case 'urgent':
            notification.priority = 10;
            break;
          case 'high':
            notification.priority = 8;
            break;
          case 'medium':
            notification.priority = 5;
            break;
          case 'low':
            notification.priority = 3;
            break;
        }
      }

      const response = await this.client.createNotification(notification);
      
      return {
        success: true,
        notificationId: response.id,
        externalId: response.external_id,
        details: response
      };
    } catch (error) {
      console.error('OneSignal external ID notification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Get notification delivery status
   */
  async getNotificationStatus(notificationId: string): Promise<any> {
    try {
      const response = await this.client.getNotification(this.config.appId, notificationId);
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal get notification status error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Get app info and statistics
   */
  async getAppInfo(): Promise<any> {
    try {
      const response = await this.client.getApp(this.config.appId);
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal get app info error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Create or update a player (device)
   */
  async createPlayer(
    playerId: string,
    deviceType: string,
    externalUserId?: string,
    deviceData?: {
      deviceModel?: string;
      deviceOs?: string;
      appVersion?: string;
      timezone?: string;
      language?: string;
      country?: string;
    }
  ): Promise<any> {
    try {
      const player = new OneSignal.Player();
      player.app_id = this.config.appId;
      player.device_type = this.getDeviceTypeNumber(deviceType);
      
      if (externalUserId) {
        player.external_user_id = externalUserId;
      }

      if (deviceData) {
        if (deviceData.deviceModel) player.device_model = deviceData.deviceModel;
        if (deviceData.deviceOs) player.device_os = deviceData.deviceOs;
        if (deviceData.appVersion) player.app_version = deviceData.appVersion;
        if (deviceData.timezone) player.timezone = deviceData.timezone;
        if (deviceData.language) player.language = deviceData.language;
        if (deviceData.country) player.country = deviceData.country;
      }

      const response = await this.client.createPlayer(player);
      
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal create player error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Update player information
   */
  async updatePlayer(
    playerId: string,
    updates: {
      externalUserId?: string;
      deviceData?: {
        deviceModel?: string;
        deviceOs?: string;
        appVersion?: string;
        timezone?: string;
        language?: string;
        country?: string;
      };
    }
  ): Promise<any> {
    try {
      const player = new OneSignal.Player();
      
      if (updates.externalUserId) {
        player.external_user_id = updates.externalUserId;
      }

      if (updates.deviceData) {
        const { deviceData } = updates;
        if (deviceData.deviceModel) player.device_model = deviceData.deviceModel;
        if (deviceData.deviceOs) player.device_os = deviceData.deviceOs;
        if (deviceData.appVersion) player.app_version = deviceData.appVersion;
        if (deviceData.timezone) player.timezone = deviceData.timezone;
        if (deviceData.language) player.language = deviceData.language;
        if (deviceData.country) player.country = deviceData.country;
      }

      const response = await this.client.updatePlayer(this.config.appId, playerId, player);
      
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal update player error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Convert device type string to OneSignal device type number
   */
  private getDeviceTypeNumber(deviceType: string): number {
    switch (deviceType.toLowerCase()) {
      case 'ios':
        return 0;
      case 'android':
        return 1;
      case 'amazon':
        return 2;
      case 'windowsphone':
        return 3;
      case 'chrome':
      case 'web':
        return 5;
      case 'firefox':
        return 6;
      case 'safari':
        return 7;
      case 'macos':
        return 8;
      case 'alexa':
        return 9;
      case 'email':
        return 11;
      case 'sms':
        return 14;
      default:
        return 5; // Default to web
    }
  }

  /**
   * Cancel a scheduled notification
   */
  async cancelNotification(notificationId: string): Promise<any> {
    try {
      const response = await this.client.cancelNotification(this.config.appId, notificationId);
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal cancel notification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Get players for an app
   */
  async getPlayers(limit?: number, offset?: number): Promise<any> {
    try {
      const response = await this.client.getPlayers(this.config.appId, limit, offset);
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal get players error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }

  /**
   * Get player by ID
   */
  async getPlayer(playerId: string): Promise<any> {
    try {
      const response = await this.client.getPlayer(this.config.appId, playerId);
      return {
        success: true,
        data: response
      };
    } catch (error) {
      console.error('OneSignal get player error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        details: error
      };
    }
  }
}

// Export singleton instance
let oneSignalService: OneSignalService | null = null;

export function getOneSignalService(): OneSignalService {
  if (!oneSignalService) {
    const config: OneSignalConfig = {
      appId: process.env.ONESIGNAL_APP_ID || '',
      restApiKey: process.env.ONESIGNAL_REST_API_KEY || '',
      userAuthKey: process.env.ONESIGNAL_USER_AUTH_KEY || ''
    };

    if (!config.appId || !config.restApiKey) {
      throw new Error('OneSignal configuration missing: ONESIGNAL_APP_ID and ONESIGNAL_REST_API_KEY are required');
    }

    oneSignalService = new OneSignalService(config);
  }

  return oneSignalService;
}