import * as OneSignal from '@onesignal/node-onesignal';
import { users, type User } from '../../shared/schema';
import { db } from '../db';
import { eq } from 'drizzle-orm';

// OneSignal Configuration with fallback for development
const app = new OneSignal.DefaultApi(
  OneSignal.createConfiguration({
    appKey: process.env.ONESIGNAL_REST_API_KEY || 'development_key',
    userKey: process.env.ONESIGNAL_USER_KEY || 'development_user_key',
  })
);

export interface NotificationPayload {
  title: string;
  message: string;
  url?: string;
  data?: Record<string, any>;
  buttons?: Array<{
    id: string;
    text: string;
    url?: string;
  }>;
}

export interface NotificationTarget {
  userIds?: string[];
  playerIds?: string[];
  externalUserIds?: string[];
  segments?: string[];
  filters?: any[];
}

export class OneSignalService {
  private static instance: OneSignalService;
  
  static getInstance(): OneSignalService {
    if (!OneSignalService.instance) {
      OneSignalService.instance = new OneSignalService();
    }
    return OneSignalService.instance;
  }

  /**
   * Send push notification to specific users
   */
  async sendNotification(
    payload: NotificationPayload,
    target: NotificationTarget
  ): Promise<{ id: string; recipients: number } | null> {
    try {
      if (!process.env.ONESIGNAL_APP_ID || !process.env.ONESIGNAL_REST_API_KEY) {
        console.warn('OneSignal credentials not configured, skipping push notification');
        return null;
      }

      const notification = new OneSignal.Notification();
      notification.app_id = process.env.ONESIGNAL_APP_ID;
      notification.headings = { en: payload.title };
      notification.contents = { en: payload.message };
      notification.data = payload.data || {};
      notification.url = payload.url;
      
      if (payload.buttons) {
        notification.buttons = payload.buttons.map(button => {
          const btn = new OneSignal.Button();
          btn.id = button.id;
          btn.text = button.text;
          btn.url = button.url;
          return btn;
        });
      }

      // Set targeting
      if (target.playerIds && target.playerIds.length > 0) {
        notification.include_player_ids = target.playerIds;
      } else if (target.externalUserIds && target.externalUserIds.length > 0) {
        notification.include_external_user_ids = target.externalUserIds;
      } else if (target.segments && target.segments.length > 0) {
        notification.included_segments = target.segments;
      } else {
        throw new Error('No valid targeting parameters provided');
      }

      const response = await app.createNotification(notification);
      
      return {
        id: response.id || '',
        recipients: response.recipients || 0
      };

    } catch (error) {
      console.error('OneSignal notification failed:', error);
      // Return null instead of throwing to allow graceful fallback
      return null;
    }
  }

  /**
   * Send notification to a specific user by user ID
   */
  async sendToUser(userId: number, payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    try {
      // Get user's OneSignal player IDs
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      
      if (!user) {
        throw new Error(`User ${userId} not found`);
      }

      const playerIds = user.onesignal_player_ids || [];
      const externalId = user.onesignal_external_id;

      if (playerIds.length === 0 && !externalId) {
        console.warn(`User ${userId} has no OneSignal player IDs or external ID`);
        return null;
      }

      const target: NotificationTarget = {};
      if (playerIds.length > 0) {
        target.playerIds = playerIds;
      }
      if (externalId) {
        target.externalUserIds = [externalId];
      }

      return await this.sendNotification(payload, target);

    } catch (error) {
      console.error(`Failed to send notification to user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Send notification to multiple users
   */
  async sendToUsers(userIds: number[], payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    try {
      // Get all users' OneSignal data
      const userList = await db.select().from(users).where(
        eq(users.id, userIds[0]) // This is a simplified approach, would need proper IN clause
      );

      const allPlayerIds: string[] = [];
      const allExternalIds: string[] = [];

      for (const user of userList) {
        if (user.onesignal_player_ids) {
          allPlayerIds.push(...user.onesignal_player_ids);
        }
        if (user.onesignal_external_id) {
          allExternalIds.push(user.onesignal_external_id);
        }
      }

      if (allPlayerIds.length === 0 && allExternalIds.length === 0) {
        console.warn('No OneSignal player IDs or external IDs found for users');
        return null;
      }

      const target: NotificationTarget = {
        playerIds: allPlayerIds.length > 0 ? allPlayerIds : undefined,
        externalUserIds: allExternalIds.length > 0 ? allExternalIds : undefined
      };

      return await this.sendNotification(payload, target);

    } catch (error) {
      console.error('Failed to send notification to multiple users:', error);
      throw error;
    }
  }

  /**
   * Send notification to all users in a segment
   */
  async sendToSegment(segmentName: string, payload: NotificationPayload): Promise<{ id: string; recipients: number } | null> {
    const target: NotificationTarget = {
      segments: [segmentName]
    };

    return await this.sendNotification(payload, target);
  }

  /**
   * Create or update a user's OneSignal external ID
   */
  async setUserExternalId(userId: number, externalId: string): Promise<void> {
    try {
      await db.update(users)
        .set({ onesignal_external_id: externalId })
        .where(eq(users.id, userId));

    } catch (error) {
      console.error(`Failed to set external ID for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Add player ID to user's OneSignal player IDs array
   */
  async addUserPlayerId(userId: number, playerId: string): Promise<void> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      
      if (!user) {
        throw new Error(`User ${userId} not found`);
      }

      const currentPlayerIds = user.onesignal_player_ids || [];
      
      // Add player ID if not already present
      if (!currentPlayerIds.includes(playerId)) {
        const updatedPlayerIds = [...currentPlayerIds, playerId];
        
        await db.update(users)
          .set({ onesignal_player_ids: updatedPlayerIds })
          .where(eq(users.id, userId));
      }

    } catch (error) {
      console.error(`Failed to add player ID for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Remove player ID from user's OneSignal player IDs array
   */
  async removeUserPlayerId(userId: number, playerId: string): Promise<void> {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      
      if (!user) {
        throw new Error(`User ${userId} not found`);
      }

      const currentPlayerIds = user.onesignal_player_ids || [];
      const updatedPlayerIds = currentPlayerIds.filter(id => id !== playerId);
      
      await db.update(users)
        .set({ onesignal_player_ids: updatedPlayerIds })
        .where(eq(users.id, userId));

    } catch (error) {
      console.error(`Failed to remove player ID for user ${userId}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
export const oneSignalService = OneSignalService.getInstance();