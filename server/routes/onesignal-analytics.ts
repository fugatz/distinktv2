import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { oneSignalAnalytics } from '../services/onesignal-analytics.js';
import { db } from '../db.js';
import { sql } from 'drizzle-orm';

const router = express.Router();

/**
 * Track OneSignal events from frontend
 * POST /api/onesignal/track-events
 */
router.post('/track-events', async (req, res) => {
  try {
    const { events } = req.body;

    if (!Array.isArray(events)) {
      return res.status(400).json({
        success: false,
        error: 'Events must be an array'
      });
    }

    // Process each event
    for (const event of events) {
      try {
        // Convert to notification event format if applicable
        if (event.type.includes('notification')) {
          await oneSignalAnalytics.trackNotificationEvent({
            eventType: event.type.includes('click') ? 'clicked' : 
                      event.type.includes('display') ? 'delivered' : 'sent',
            notificationId: event.data.notificationId || `web_${Date.now()}`,
            userId: event.userId,
            playerId: event.data.playerId,
            externalUserId: event.data.externalUserId,
            timestamp: new Date(event.timestamp),
            metadata: event.data
          });
        }

        // Track user engagement
        if (event.userId) {
          await oneSignalAnalytics.trackUserEngagement(
            event.userId,
            event.type,
            event.data
          );
        }

      } catch (eventError) {
        console.error(`Failed to process event ${event.type}:`, eventError);
      }
    }

    res.json({
      success: true,
      processed: events.length
    });

  } catch (error) {
    console.error('Failed to track events:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to track events'
    });
  }
});

/**
 * Get delivery analytics
 * GET /api/onesignal/analytics/delivery?timeRange=7d
 */
router.get('/analytics/delivery', requireAuth, async (req, res) => {
  try {
    const timeRange = req.query.timeRange as string || '7d';
    const analytics = await oneSignalAnalytics.getDeliveryAnalytics(timeRange);

    res.json({
      success: true,
      data: analytics
    });

  } catch (error) {
    console.error('Failed to get delivery analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get delivery analytics'
    });
  }
});

/**
 * Get notification status
 * GET /api/onesignal/analytics/notification/:notificationId/status
 */
router.get('/analytics/notification/:notificationId/status', requireAuth, async (req, res) => {
  try {
    const { notificationId } = req.params;
    const status = await oneSignalAnalytics.getNotificationStatus(notificationId);

    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    console.error('Failed to get notification status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get notification status'
    });
  }
});

/**
 * Create A/B test
 * POST /api/onesignal/analytics/ab-tests
 */
router.post('/analytics/ab-tests', requireAuth, async (req, res) => {
  try {
    const testConfig = req.body;
    const testId = await oneSignalAnalytics.createABTest(testConfig);

    res.json({
      success: true,
      testId,
      message: `A/B test "${testConfig.name}" created successfully`
    });

  } catch (error) {
    console.error('Failed to create A/B test:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create A/B test'
    });
  }
});

/**
 * Get A/B test results
 * GET /api/onesignal/analytics/ab-tests/:testId/results
 */
router.get('/analytics/ab-tests/:testId/results', requireAuth, async (req, res) => {
  try {
    const { testId } = req.params;
    const results = await oneSignalAnalytics.getABTestResults(testId);

    res.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error('Failed to get A/B test results:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get A/B test results'
    });
  }
});

/**
 * Get user engagement analytics
 * GET /api/onesignal/analytics/engagement?userId=123&timeRange=30d
 */
router.get('/analytics/engagement', requireAuth, async (req, res) => {
  try {
    const { userId, timeRange = '30d' } = req.query;

    let engagementData;

    if (userId) {
      // Get specific user engagement
      engagementData = await db.execute(sql`
        SELECT 
          user_id,
          action,
          COUNT(*) as action_count,
          MAX(timestamp) as last_action,
          DATE(timestamp) as date
        FROM user_engagement_events 
        WHERE user_id = ${Number(userId)}
          AND timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY user_id, action, DATE(timestamp)
        ORDER BY last_action DESC
      `);
    } else {
      // Get overall engagement metrics
      engagementData = await db.execute(sql`
        SELECT 
          action,
          COUNT(*) as total_count,
          COUNT(DISTINCT user_id) as unique_users,
          DATE(timestamp) as date
        FROM user_engagement_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY action, DATE(timestamp)
        ORDER BY date DESC, total_count DESC
      `);
    }

    res.json({
      success: true,
      data: engagementData.rows
    });

  } catch (error) {
    console.error('Failed to get engagement analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get engagement analytics'
    });
  }
});

/**
 * Get real-time analytics dashboard data
 * GET /api/onesignal/analytics/dashboard
 */
router.get('/analytics/dashboard', requireAuth, async (req, res) => {
  try {
    const timeRange = req.query.timeRange as string || '24h';

    // Get multiple analytics in parallel
    const [
      deliveryMetrics,
      engagementSummary,
      recentNotifications,
      topPerformers
    ] = await Promise.all([
      // Delivery metrics
      db.execute(sql`
        SELECT 
          event_type,
          COUNT(*) as count,
          DATE_TRUNC('hour', timestamp) as hour
        FROM notification_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY event_type, DATE_TRUNC('hour', timestamp)
        ORDER BY hour DESC
      `),

      // Engagement summary
      db.execute(sql`
        SELECT 
          COUNT(DISTINCT user_id) as active_users,
          COUNT(*) as total_events,
          AVG(EXTRACT(EPOCH FROM (MAX(timestamp) - MIN(timestamp)))) as avg_session_duration
        FROM user_engagement_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
      `),

      // Recent notifications
      db.execute(sql`
        SELECT 
          notification_id,
          COUNT(CASE WHEN event_type = 'sent' THEN 1 END) as sent,
          COUNT(CASE WHEN event_type = 'delivered' THEN 1 END) as delivered,
          COUNT(CASE WHEN event_type = 'clicked' THEN 1 END) as clicked,
          MAX(timestamp) as last_event
        FROM notification_events 
        WHERE timestamp >= NOW() - INTERVAL ${timeRange}
        GROUP BY notification_id
        ORDER BY last_event DESC
        LIMIT 10
      `),

      // Top performing users
      db.execute(sql`
        SELECT 
          u.id,
          u.email,
          u.role,
          u.onesignal_engagement_score,
          COUNT(uee.id) as recent_actions
        FROM users u
        LEFT JOIN user_engagement_events uee ON u.id = uee.user_id 
          AND uee.timestamp >= NOW() - INTERVAL ${timeRange}
        WHERE u.onesignal_engagement_score > 0
        GROUP BY u.id, u.email, u.role, u.onesignal_engagement_score
        ORDER BY u.onesignal_engagement_score DESC, recent_actions DESC
        LIMIT 10
      `)
    ]);

    // Calculate summary statistics
    const totalSent = deliveryMetrics.rows
      .filter(r => r.event_type === 'sent')
      .reduce((sum, r) => sum + Number(r.count), 0);

    const totalDelivered = deliveryMetrics.rows
      .filter(r => r.event_type === 'delivered')
      .reduce((sum, r) => sum + Number(r.count), 0);

    const totalClicked = deliveryMetrics.rows
      .filter(r => r.event_type === 'clicked')
      .reduce((sum, r) => sum + Number(r.count), 0);

    res.json({
      success: true,
      data: {
        summary: {
          totalSent,
          totalDelivered,
          totalClicked,
          deliveryRate: totalSent > 0 ? Math.round((totalDelivered / totalSent) * 100) : 0,
          clickThroughRate: totalDelivered > 0 ? Math.round((totalClicked / totalDelivered) * 100) : 0,
          activeUsers: Number(engagementSummary.rows[0]?.active_users) || 0,
          totalEvents: Number(engagementSummary.rows[0]?.total_events) || 0
        },
        charts: {
          deliveryTrends: deliveryMetrics.rows,
          recentNotifications: recentNotifications.rows,
          topPerformers: topPerformers.rows
        },
        timeRange
      }
    });

  } catch (error) {
    console.error('Failed to get dashboard analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get dashboard analytics'
    });
  }
});

export default router;