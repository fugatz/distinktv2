import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { availabilityNotificationService } from '../services/availability-notifications-fixed';
import { oneSignalService } from '../services/onesignal-fixed';
import { db } from '../db';
import { projects, users, availabilityChecks, directorProfiles, photographerProfiles, editorProfiles, creatorProfiles } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

// Test endpoint for OneSignal integration
router.post('/test-notification', requireAuth, async (req, res) => {
  try {
    const { title, message, url } = req.body;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const payload = {
      title: title || 'Test Notification',
      message: message || 'This is a test notification from Distinkt.co',
      url: url || '/dashboard',
      data: {
        notificationType: 'test',
        userId: userId,
        timestamp: new Date().toISOString()
      }
    };

    const result = await oneSignalService.sendToUser(userId, payload);

    if (result) {
      res.json({
        success: true,
        notificationId: result.id,
        recipients: result.recipients,
        message: 'Test notification sent successfully'
      });
    } else {
      res.json({
        success: false,
        message: 'OneSignal not configured or no player IDs found for user'
      });
    }

  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to send test notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get OneSignal status for current user
router.get('/onesignal-status', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const status = await oneSignalService.getUserNotificationStatus(userId);

    res.json({
      success: true,
      status: status,
      configured: !!(process.env.ONESIGNAL_APP_ID && process.env.ONESIGNAL_REST_API_KEY),
      userId: userId
    });

  } catch (error) {
    console.error('OneSignal status error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get OneSignal status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Register OneSignal player ID for current user
router.post('/register-player', requireAuth, async (req, res) => {
  try {
    const { playerId, deviceType = 'web' } = req.body;
    const userId = req.session.userId;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!playerId) {
      return res.status(400).json({ success: false, error: 'Player ID is required' });
    }

    const success = await oneSignalService.registerPlayer(userId, playerId, deviceType);

    if (success) {
      res.json({
        success: true,
        message: 'Player ID registered successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to register player ID'
      });
    }

  } catch (error) {
    console.error('Register player error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to register player',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;