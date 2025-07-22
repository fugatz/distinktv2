import { db } from '../db';
import { users, oneSignalPlayers } from '../../shared/schema';
import { eq } from 'drizzle-orm';

// Simple OneSignal implementation without complex SDK
export interface NotificationPayload {
  title: string;
  message: string;
  url?: string;
  data?: Record<string, any>;
}

export class OneSignalService {
  private static instance: OneSignalService;
  private appId: string;
  private restApiKey: string;
  
  constructor() {
    this.appId = process.env.ONESIGNAL_APP_ID || '';
    this.restApiKey = process.env.ONESIGNAL_REST_API_KEY || '';
  }

  static getInstance(): OneSignalService {
    if (!OneSignalService.instance) {
      OneSignalService.instance = new OneSignalService();
    }
    return OneSignalService.instance;
  }

  /**
   * Send notification to specific user by database user ID
   */
  async sendToUser(userId: number, payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping notification');
        return null;
      }

      // Get user's OneSignal player IDs from database
      const playerData = await db
        .select()
        .from(oneSignalPlayers)
        .where(eq(oneSignalPlayers.userId, userId));

      if (!playerData || playerData.length === 0) {
        console.warn(`No OneSignal player IDs found for user ${userId}`);
        return null;
      }

      const playerIds = playerData.map(p => p.playerId);

      return await this.sendToPlayerIds(playerIds, payload);

    } catch (error) {
      console.error('OneSignal sendToUser failed:', error);
      return null;
    }
  }

  /**
   * Send notification to specific player IDs
   */
  async sendToPlayerIds(playerIds: string[], payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping notification');
        return null;
      }

      const notificationData = {
        app_id: this.appId,
        headings: { en: payload.title },
        contents: { en: payload.message },
        include_player_ids: playerIds,
        data: payload.data || {},
        url: payload.url,
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        throw new Error(`OneSignal API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      
      return {
        id: result.id,
        recipients: result.recipients || 0
      };

    } catch (error) {
      console.error('OneSignal sendToPlayerIds failed:', error);
      return null;
    }
  }

  /**
   * Register a player ID for a user
   */
  async registerPlayer(userId: number, playerId: string, deviceType: string = 'web'): Promise<boolean> {
    try {
      // Check if player already exists
      const existing = await db
        .select()
        .from(oneSignalPlayers)
        .where(eq(oneSignalPlayers.playerId, playerId));

      if (existing.length > 0) {
        // Update existing player
        await db
          .update(oneSignalPlayers)
          .set({
            userId: userId,
            isActive: true,
            lastSeen: new Date(),
            updatedAt: new Date()
          })
          .where(eq(oneSignalPlayers.playerId, playerId));
      } else {
        // Insert new player
        await db
          .insert(oneSignalPlayers)
          .values({
            userId: userId,
            playerId: playerId,
            deviceType: deviceType,
            isActive: true,
            lastSeen: new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
          });
      }

      return true;

    } catch (error) {
      console.error('Failed to register OneSignal player:', error);
      return false;
    }
  }

  /**
   * Get notification status for a user
   */
  async getUserNotificationStatus(userId: number): Promise<{
    canReceiveNotifications: boolean;
    playerIdsCount: number;
    hasExternalId: boolean;
    pushOptInStatus: string;
  }> {
    try {
      const playerData = await db
        .select()
        .from(oneSignalPlayers)
        .where(eq(oneSignalPlayers.userId, userId));

      const activePlayerIds = playerData.filter(p => p.isActive);

      return {
        canReceiveNotifications: activePlayerIds.length > 0,
        playerIdsCount: activePlayerIds.length,
        hasExternalId: false, // We'll implement this later
        pushOptInStatus: activePlayerIds.length > 0 ? 'opted_in' : 'not_opted_in'
      };

    } catch (error) {
      console.error('Failed to get notification status:', error);
      return {
        canReceiveNotifications: false,
        playerIdsCount: 0,
        hasExternalId: false,
        pushOptInStatus: 'unknown'
      };
    }
  }

  /**
   * Test notification sending
   */
  async sendTestNotification(payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    try {
      if (!this.appId || !this.restApiKey) {
        console.warn('OneSignal not configured, skipping test notification');
        return null;
      }

      const notificationData = {
        app_id: this.appId,
        headings: { en: payload.title },
        contents: { en: payload.message },
        included_segments: ['All'], // Send to all users for testing
        data: payload.data || {},
        url: payload.url,
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${this.restApiKey}`,
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        throw new Error(`OneSignal API error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      
      return {
        id: result.id,
        recipients: result.recipients || 0
      };

    } catch (error) {
      console.error('OneSignal test notification failed:', error);
      return null;
    }
  }
}

// Export singleton instance
export const oneSignalService = OneSignalService.getInstance();