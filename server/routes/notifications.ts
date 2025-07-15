import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { storage } from '../storage';
import { getNotificationService } from '../services/notification-service';
import { 
  insertNotificationPreferencesSchema,
  insertNotificationTemplateSchema,
  insertOneSignalPlayerSchema,
  NotificationCategory,
  NotificationPriority,
  NotificationChannel
} from '../../shared/schema';

const router = Router();

// Get notification service instance
const getNotificationServiceInstance = () => {
  return getNotificationService(storage);
};

// === NOTIFICATION PREFERENCES ===

// Get user notification preferences
router.get('/preferences', requireAuth, async (req, res) => {
  try {
    const notificationService = getNotificationServiceInstance(req);
    const preferences = await notificationService.getUserPreferences(req.user.id);
    res.json(preferences);
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
});

// Update user notification preferences
router.put('/preferences', requireAuth, async (req, res) => {
  try {
    const notificationService = getNotificationServiceInstance(req);
    const preferences = await notificationService.updateUserPreferences(req.user.id, req.body);
    res.json(preferences);
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
});

// === NOTIFICATION HISTORY ===

// Get notification history for user
router.get('/history', requireAuth, async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const notificationService = getNotificationServiceInstance(req);
    const history = await notificationService.getNotificationHistory(
      req.user.id,
      parseInt(limit as string),
      parseInt(offset as string)
    );
    res.json(history);
  } catch (error) {
    console.error('Error fetching notification history:', error);
    res.status(500).json({ error: 'Failed to fetch notification history' });
  }
});

// Get unread notifications
router.get('/unread', requireAuth, async (req, res) => {
  try {
    const unreadNotifications = await storage.getUnreadNotifications(req.user.id);
    res.json(unreadNotifications);
  } catch (error) {
    console.error('Error fetching unread notifications:', error);
    res.status(500).json({ error: 'Failed to fetch unread notifications' });
  }
});

// Mark notification as read
router.put('/history/:id/read', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const notificationService = getNotificationServiceInstance(req);
    await notificationService.markAsRead(parseInt(id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Mark notification as clicked
router.put('/history/:id/clicked', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const notificationService = getNotificationServiceInstance(req);
    await notificationService.markAsClicked(parseInt(id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notification as clicked:', error);
    res.status(500).json({ error: 'Failed to mark notification as clicked' });
  }
});

// === ONESIGNAL INTEGRATION ===

// Register OneSignal player
router.post('/onesignal/players', requireAuth, async (req, res) => {
  try {
    const playerData = {
      ...req.body,
      userId: req.user.id
    };
    
    const validatedData = insertOneSignalPlayerSchema.parse(playerData);
    const player = await storage.createOneSignalPlayer(validatedData);
    
    // Update user's OneSignal info
    const existingPlayers = await storage.getOneSignalPlayersByUser(req.user.id);
    const playerIds = existingPlayers.map(p => p.playerId);
    
    await storage.updateUserOneSignalInfo(req.user.id, {
      onesignalPlayerIds: playerIds,
      onesignalExternalId: req.user.id.toString()
    });
    
    res.json(player);
  } catch (error) {
    console.error('Error registering OneSignal player:', error);
    res.status(500).json({ error: 'Failed to register OneSignal player' });
  }
});

// Update OneSignal player
router.put('/onesignal/players/:playerId', requireAuth, async (req, res) => {
  try {
    const { playerId } = req.params;
    
    // Verify player belongs to user
    const existingPlayer = await storage.getOneSignalPlayer(playerId);
    if (!existingPlayer || existingPlayer.userId !== req.user.id) {
      return res.status(403).json({ error: 'Player not found or access denied' });
    }
    
    const updatedPlayer = await storage.updateOneSignalPlayer(playerId, req.body);
    res.json(updatedPlayer);
  } catch (error) {
    console.error('Error updating OneSignal player:', error);
    res.status(500).json({ error: 'Failed to update OneSignal player' });
  }
});

// Update player last seen
router.put('/onesignal/players/:playerId/ping', requireAuth, async (req, res) => {
  try {
    const { playerId } = req.params;
    
    // Verify player belongs to user
    const existingPlayer = await storage.getOneSignalPlayer(playerId);
    if (!existingPlayer || existingPlayer.userId !== req.user.id) {
      return res.status(403).json({ error: 'Player not found or access denied' });
    }
    
    await storage.updateOneSignalPlayerLastSeen(playerId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating player last seen:', error);
    res.status(500).json({ error: 'Failed to update player last seen' });
  }
});

// Get user's OneSignal players
router.get('/onesignal/players', requireAuth, async (req, res) => {
  try {
    const players = await storage.getOneSignalPlayersByUser(req.user.id);
    res.json(players);
  } catch (error) {
    console.error('Error fetching OneSignal players:', error);
    res.status(500).json({ error: 'Failed to fetch OneSignal players' });
  }
});

// === SEND NOTIFICATIONS ===

// Send notification to user (admin only)
router.post('/send', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const {
      userId,
      title,
      message,
      category,
      priority,
      url,
      webUrl,
      appUrl,
      data,
      channels,
      icon,
      image
    } = req.body;
    
    const notificationService = getNotificationServiceInstance(req);
    const result = await notificationService.sendNotification({
      userId,
      title,
      message,
      category: category as NotificationCategory,
      priority: priority as NotificationPriority,
      url,
      webUrl,
      appUrl,
      data,
      channels: channels as NotificationChannel[],
      icon,
      image
    });
    
    res.json(result);
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({ error: 'Failed to send notification' });
  }
});

// Send notification using template (admin only)
router.post('/send-template', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const {
      templateId,
      userId,
      variables,
      scheduledFor,
      channels
    } = req.body;
    
    const notificationService = getNotificationServiceInstance(req);
    const result = await notificationService.sendWithTemplate(
      templateId,
      userId,
      variables,
      {
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        channels: channels as NotificationChannel[]
      }
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error sending notification with template:', error);
    res.status(500).json({ error: 'Failed to send notification with template' });
  }
});

// === NOTIFICATION TEMPLATES (Admin only) ===

// Get all notification templates
router.get('/templates', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const templates = await storage.getActiveNotificationTemplates();
    res.json(templates);
  } catch (error) {
    console.error('Error fetching notification templates:', error);
    res.status(500).json({ error: 'Failed to fetch notification templates' });
  }
});

// Create notification template
router.post('/templates', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const validatedData = insertNotificationTemplateSchema.parse(req.body);
    const notificationService = getNotificationServiceInstance(req);
    const template = await notificationService.createTemplate(validatedData);
    res.json(template);
  } catch (error) {
    console.error('Error creating notification template:', error);
    res.status(500).json({ error: 'Failed to create notification template' });
  }
});

// Get notification template by ID
router.get('/templates/:id', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { id } = req.params;
    const notificationService = getNotificationServiceInstance(req);
    const template = await notificationService.getTemplate(parseInt(id));
    
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    
    res.json(template);
  } catch (error) {
    console.error('Error fetching notification template:', error);
    res.status(500).json({ error: 'Failed to fetch notification template' });
  }
});

// Update notification template
router.put('/templates/:id', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { id } = req.params;
    const template = await storage.updateNotificationTemplate(parseInt(id), req.body);
    res.json(template);
  } catch (error) {
    console.error('Error updating notification template:', error);
    res.status(500).json({ error: 'Failed to update notification template' });
  }
});

// === ANALYTICS ===

// Get notification analytics
router.get('/analytics', requireAuth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const notificationService = getNotificationServiceInstance(req);
    
    const analytics = await notificationService.getAnalytics(
      req.user.id,
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching notification analytics:', error);
    res.status(500).json({ error: 'Failed to fetch notification analytics' });
  }
});

// Get global notification analytics (admin only)
router.get('/analytics/global', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { startDate, endDate } = req.query;
    const notificationService = getNotificationServiceInstance(req);
    
    const analytics = await notificationService.getAnalytics(
      undefined, // No user filter for global analytics
      startDate ? new Date(startDate as string) : undefined,
      endDate ? new Date(endDate as string) : undefined
    );
    
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching global notification analytics:', error);
    res.status(500).json({ error: 'Failed to fetch global notification analytics' });
  }
});

// === TESTING ===

// Test notification endpoint (admin only)
router.post('/test', requireAuth, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const notificationService = getNotificationServiceInstance(req);
    const result = await notificationService.sendNotification({
      userId: req.user.id,
      title: 'Test Notification',
      message: 'This is a test notification from the Distinkt platform.',
      category: 'system',
      priority: 'medium',
      channels: ['push', 'in_app']
    });
    
    res.json(result);
  } catch (error) {
    console.error('Error sending test notification:', error);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

export default router;