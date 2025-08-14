import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { storage } from '../storage.js';

const router = express.Router();

// GET /api/onesignal/analytics/dashboard - Main analytics dashboard data
router.get('/analytics/dashboard', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const timeRange = req.query.timeRange as string || '24h';
    
    // Calculate time boundaries
    const now = new Date();
    let startTime: Date;
    
    switch (timeRange) {
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default: // 24h
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Generate mock analytics data for demonstration
    const eventsSummary = [
      { event_type: 'sent', count: '150', unique_users: '45' },
      { event_type: 'delivered', count: '142', unique_users: '43' },
      { event_type: 'clicked', count: '34', unique_users: '28' }
    ];

    // Calculate summary metrics
    const totalSent = parseInt(eventsSummary.find((e: any) => e.event_type === 'sent')?.count || '0');
    const totalDelivered = parseInt(eventsSummary.find((e: any) => e.event_type === 'delivered')?.count || '0');
    const totalClicked = parseInt(eventsSummary.find((e: any) => e.event_type === 'clicked')?.count || '0');
    
    const deliveryRate = totalSent > 0 ? ((totalDelivered / totalSent) * 100).toFixed(1) : 0;
    const clickThroughRate = totalDelivered > 0 ? ((totalClicked / totalDelivered) * 100).toFixed(1) : 0;
    
    const totalEvents = eventsSummary.reduce((sum: number, e: any) => sum + parseInt(e.count), 0);
    const activeUsers = Math.max(...eventsSummary.map((e: any) => parseInt(e.unique_users) || 0));

    // Generate mock data for now since tables are new
    const deliveryTrends = [
      { hour: new Date().toISOString(), event_type: 'sent', count: 50 },
      { hour: new Date().toISOString(), event_type: 'delivered', count: 45 },
      { hour: new Date().toISOString(), event_type: 'clicked', count: 12 }
    ];

    const recentNotifications = [
      {
        notification_id: 'notif_001',
        sent: 100,
        delivered: 95,
        clicked: 23,
        last_event: new Date().toISOString()
      }
    ];

    const topPerformers = [
      {
        id: 1,
        email: 'admin@distinkt.co',
        role: 'admin',
        onesignal_engagement_score: 100,
        recent_actions: 5
      }
    ];

    const analyticsData = {
      summary: {
        totalSent,
        totalDelivered,
        totalClicked,
        deliveryRate: parseFloat(deliveryRate as string),
        clickThroughRate: parseFloat(clickThroughRate as string),
        activeUsers,
        totalEvents
      },
      charts: {
        deliveryTrends,
        recentNotifications,
        topPerformers
      },
      timeRange
    };

    res.json({ success: true, data: analyticsData });
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics data' });
  }
});

// GET /api/onesignal/analytics/ab-tests - A/B testing results
router.get('/analytics/ab-tests', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get A/B tests (mock data for now since no tests are running)
    const abTests: any[] = [];

    // For each test, calculate variant performance (would be real data in production)
    const testsWithResults = abTests.map((test: any) => ({
      testId: test.test_id,
      name: test.name,
      status: test.status,
      variants: [
        {
          variantId: 'A',
          sent: 100,
          clicked: 12,
          clickRate: 12.0
        },
        {
          variantId: 'B', 
          sent: 100,
          clicked: 18,
          clickRate: 18.0
        }
      ],
      winner: {
        variantId: 'B',
        clickRate: 18.0
      }
    }));

    res.json({ success: true, data: testsWithResults });
  } catch (error) {
    console.error('A/B tests error:', error);
    res.status(500).json({ error: 'Failed to fetch A/B test data' });
  }
});

// GET /api/onesignal/analytics/notification/:id/status - Individual notification performance
router.get('/analytics/notification/:notificationId/status', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { notificationId } = req.params;

    // Mock data for individual notification
    const sent = 100;
    const delivered = 95;
    const clicked = 23;
    const dismissed = 5;

    const deliveryRate = sent > 0 ? ((delivered / sent) * 100) : 0;
    const clickRate = delivered > 0 ? ((clicked / delivered) * 100) : 0;

    const status = {
      status: sent > 0 ? 'sent' : 'pending',
      sent,
      delivered,
      clicked,
      dismissed,
      deliveryRate,
      clickRate
    };

    res.json({ success: true, data: status });
  } catch (error) {
    console.error('Notification status error:', error);
    res.status(500).json({ error: 'Failed to fetch notification status' });
  }
});

export default router;