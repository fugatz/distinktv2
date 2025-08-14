import * as OneSignal from '@onesignal/node-onesignal';
import { db } from '../db';
import { sql } from 'drizzle-orm';

export interface NotificationEvent {
  eventType: 'sent' | 'delivered' | 'clicked' | 'dismissed' | 'conversion';
  notificationId: string;
  userId?: number;
  playerId?: string;
  externalUserId?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface AnalyticsReport {
  totalSent: number;
  totalDelivered: number;
  totalClicked: number;
  deliveryRate: number;
  clickThroughRate: number;
  conversionRate: number;
  topPerformingNotifications: Array<{
    notificationId: string;
    title: string;
    clickRate: number;
    sentCount: number;
  }>;
  userEngagement: {
    activeUsers: number;
    averageEngagementTime: number;
    topEngagedUsers: Array<{
      userId: number;
      engagementScore: number;
    }>;
  };
  timeSeriesData: Array<{
    date: string;
    sent: number;
    delivered: number;
    clicked: number;
  }>;
}

export interface ABTestConfig {
  name: string;
  testType: 'title' | 'message' | 'image' | 'timing';
  variants: Array<{
    id: string;
    content: Record<string, any>;
    percentage: number;
  }>;
  targetSegment?: string;
  duration: number; // days
  successMetric: 'clicks' | 'conversions' | 'engagement';
}

export class OneSignalAnalyticsService {
  private static instance: OneSignalAnalyticsService;
  private configuration: OneSignal.Configuration;
  private client: OneSignal.DefaultApi;

  constructor() {
    this.configuration = OneSignal.createConfiguration({
      authMethods: {
        app_key: {
          tokenProvider: {
            getToken: () => process.env.ONESIGNAL_REST_API_KEY || 'development_key'
          }
        }
      }
    });
    this.client = new OneSignal.DefaultApi(this.configuration);
  }

  static getInstance(): OneSignalAnalyticsService {
    if (!OneSignalAnalyticsService.instance) {
      OneSignalAnalyticsService.instance = new OneSignalAnalyticsService();
    }
    return OneSignalAnalyticsService.instance;
  }

  /**
   * Track notification event for analytics
   */
  async trackNotificationEvent(event: NotificationEvent): Promise<void> {
    try {
      // Store event in database for analytics
      await db.execute(sql`
        INSERT INTO notification_events (
          event_type, notification_id, user_id, player_id, 
          external_user_id, timestamp, metadata
        ) VALUES (
          ${event.eventType}, ${event.notificationId}, ${event.userId}, 
          ${event.playerId}, ${event.externalUserId}, ${event.timestamp}, 
          ${JSON.stringify(event.metadata)}
        )
        ON CONFLICT (notification_id, event_type, user_id) 
        DO UPDATE SET timestamp = EXCLUDED.timestamp
      `);

      console.log(`📊 Tracked OneSignal event: ${event.eventType} for notification ${event.notificationId}`);
    } catch (error) {
      console.error('Failed to track notification event:', error);
    }
  }

  /**
   * Get comprehensive delivery analytics
   */
  async getDeliveryAnalytics(timeRange: string = '7d'): Promise<AnalyticsReport> {
    try {
      const appId = process.env.ONESIGNAL_APP_ID;
      if (!appId) {
        throw new Error('OneSignal App ID not configured');
      }

      // Get analytics from OneSignal API
      const analyticsResponse = await this.client.getNotificationHistory(
        appId,
        undefined, // limit
        undefined, // offset
        undefined  // kind
      );

      // Get local event data from database
      const localEvents = await db.execute(sql`
        SELECT 
          event_type,
          COUNT(*) as count,
          DATE(timestamp) as date
        FROM notification_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY event_type, DATE(timestamp)
        ORDER BY date DESC
      `);

      // Calculate metrics
      const totalSent = localEvents.rows
        .filter(row => row.event_type === 'sent')
        .reduce((sum, row) => sum + Number(row.count), 0);

      const totalDelivered = localEvents.rows
        .filter(row => row.event_type === 'delivered')
        .reduce((sum, row) => sum + Number(row.count), 0);

      const totalClicked = localEvents.rows
        .filter(row => row.event_type === 'clicked')
        .reduce((sum, row) => sum + Number(row.count), 0);

      const deliveryRate = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0;
      const clickThroughRate = totalDelivered > 0 ? (totalClicked / totalDelivered) * 100 : 0;

      // Get top performing notifications
      const topPerforming = await db.execute(sql`
        SELECT 
          notification_id,
          COUNT(CASE WHEN event_type = 'sent' THEN 1 END) as sent_count,
          COUNT(CASE WHEN event_type = 'clicked' THEN 1 END) as click_count,
          (COUNT(CASE WHEN event_type = 'clicked' THEN 1 END) * 100.0 / 
           NULLIF(COUNT(CASE WHEN event_type = 'sent' THEN 1 END), 0)) as click_rate
        FROM notification_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY notification_id
        HAVING COUNT(CASE WHEN event_type = 'sent' THEN 1 END) > 0
        ORDER BY click_rate DESC
        LIMIT 10
      `);

      return {
        totalSent,
        totalDelivered,
        totalClicked,
        deliveryRate: Math.round(deliveryRate * 100) / 100,
        clickThroughRate: Math.round(clickThroughRate * 100) / 100,
        conversionRate: 0, // Would need conversion tracking implementation
        topPerformingNotifications: topPerforming.rows.map(row => ({
          notificationId: row.notification_id as string,
          title: 'Unknown', // Would need to store titles
          clickRate: Number(row.click_rate) || 0,
          sentCount: Number(row.sent_count) || 0
        })),
        userEngagement: {
          activeUsers: 0, // Would calculate from user activity
          averageEngagementTime: 0,
          topEngagedUsers: []
        },
        timeSeriesData: [] // Would generate from local events
      };

    } catch (error) {
      console.error('Failed to get delivery analytics:', error);
      throw error;
    }
  }

  /**
   * Track user engagement for segmentation
   */
  async trackUserEngagement(userId: number, action: string, metadata?: Record<string, any>): Promise<void> {
    try {
      await db.execute(sql`
        INSERT INTO user_engagement_events (
          user_id, action, metadata, timestamp
        ) VALUES (
          ${userId}, ${action}, ${JSON.stringify(metadata)}, NOW()
        )
      `);

      // Update user engagement score
      await this.updateUserEngagementScore(userId);
    } catch (error) {
      console.error('Failed to track user engagement:', error);
    }
  }

  /**
   * Create A/B test configuration
   */
  async createABTest(testConfig: ABTestConfig): Promise<string> {
    try {
      const testId = `ab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      await db.execute(sql`
        INSERT INTO ab_tests (
          test_id, name, test_type, variants, target_segment, 
          duration, success_metric, created_at, status
        ) VALUES (
          ${testId}, ${testConfig.name}, ${testConfig.testType},
          ${JSON.stringify(testConfig.variants)}, ${testConfig.targetSegment},
          ${testConfig.duration}, ${testConfig.successMetric}, NOW(), 'active'
        )
      `);

      console.log(`🧪 Created A/B test: ${testConfig.name} (ID: ${testId})`);
      return testId;
    } catch (error) {
      console.error('Failed to create A/B test:', error);
      throw error;
    }
  }

  /**
   * Get A/B test results
   */
  async getABTestResults(testId: string): Promise<any> {
    try {
      const results = await db.execute(sql`
        SELECT 
          test_id, name, test_type, variants, success_metric,
          created_at, status
        FROM ab_tests 
        WHERE test_id = ${testId}
      `);

      if (results.rows.length === 0) {
        throw new Error(`A/B test ${testId} not found`);
      }

      const test = results.rows[0];
      const variants = JSON.parse(test.variants as string);

      // Calculate results for each variant
      const variantResults = await Promise.all(
        variants.map(async (variant: any) => {
          const events = await db.execute(sql`
            SELECT 
              event_type,
              COUNT(*) as count
            FROM notification_events 
            WHERE metadata->>'ab_test_id' = ${testId}
              AND metadata->>'variant_id' = ${variant.id}
            GROUP BY event_type
          `);

          const sent = events.rows.find(e => e.event_type === 'sent')?.count || 0;
          const clicked = events.rows.find(e => e.event_type === 'clicked')?.count || 0;

          return {
            variantId: variant.id,
            sent: Number(sent),
            clicked: Number(clicked),
            clickRate: sent > 0 ? (Number(clicked) / Number(sent)) * 100 : 0
          };
        })
      );

      return {
        testId,
        name: test.name,
        status: test.status,
        variants: variantResults,
        winner: variantResults.reduce((best, current) => 
          current.clickRate > best.clickRate ? current : best
        )
      };
    } catch (error) {
      console.error('Failed to get A/B test results:', error);
      throw error;
    }
  }

  /**
   * Get real-time notification delivery status
   */
  async getNotificationStatus(notificationId: string): Promise<any> {
    try {
      const appId = process.env.ONESIGNAL_APP_ID;
      if (!appId) {
        throw new Error('OneSignal App ID not configured');
      }

      // Get notification details from OneSignal
      const notification = await this.client.getNotification(appId, notificationId);
      
      // Get local event tracking data
      const events = await db.execute(sql`
        SELECT 
          event_type,
          COUNT(*) as count,
          MAX(timestamp) as last_event
        FROM notification_events 
        WHERE notification_id = ${notificationId}
        GROUP BY event_type
      `);

      const eventCounts = events.rows.reduce((acc, row) => {
        acc[row.event_type as string] = Number(row.count);
        return acc;
      }, {} as Record<string, number>);

      return {
        notificationId,
        status: notification.completed_at ? 'completed' : 'sending',
        sent: eventCounts.sent || 0,
        delivered: eventCounts.delivered || 0,
        clicked: eventCounts.clicked || 0,
        dismissed: eventCounts.dismissed || 0,
        deliveryRate: eventCounts.sent > 0 ? (eventCounts.delivered / eventCounts.sent) * 100 : 0,
        clickThroughRate: eventCounts.delivered > 0 ? (eventCounts.clicked / eventCounts.delivered) * 100 : 0,
        oneSignalData: notification
      };
    } catch (error) {
      console.error('Failed to get notification status:', error);
      throw error;
    }
  }

  /**
   * Update user engagement score based on recent activity
   */
  private async updateUserEngagementScore(userId: number): Promise<void> {
    try {
      const engagementData = await db.execute(sql`
        SELECT 
          COUNT(*) as total_events,
          COUNT(DISTINCT DATE(timestamp)) as active_days,
          MAX(timestamp) as last_activity
        FROM user_engagement_events 
        WHERE user_id = ${userId}
          AND timestamp >= NOW() - INTERVAL '30d'
      `);

      const data = engagementData.rows[0];
      const totalEvents = Number(data.total_events) || 0;
      const activeDays = Number(data.active_days) || 0;
      
      // Calculate engagement score (0-100)
      const engagementScore = Math.min(100, (totalEvents * 2) + (activeDays * 5));

      await db.execute(sql`
        UPDATE users 
        SET onesignal_engagement_score = ${engagementScore}
        WHERE id = ${userId}
      `);
    } catch (error) {
      console.error('Failed to update user engagement score:', error);
    }
  }
}

export const oneSignalAnalytics = OneSignalAnalyticsService.getInstance();