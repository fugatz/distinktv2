import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { oneSignalService } from '../services/onesignal-fixed';
import { availabilityNotificationService } from '../services/availability-notifications-fixed';
import { db } from '../db';
import { users, notificationPreferences } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

/**
 * Send a test notification to the current user
 */
router.post('/test', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;
    const { title, message, url } = req.body;

    const result = await oneSignalService.sendToUser(userId, {
      title: title || 'Test Notification',
      message: message || 'This is a test notification from Distinkt.co',
      url: url
    });

    if (!result) {
      return res.status(400).json({
        error: 'No OneSignal player IDs found for user',
        message: 'Please ensure you have subscribed to push notifications'
      });
    }

    res.json({
      success: true,
      notificationId: result.id,
      recipients: result.recipients,
      message: 'Test notification sent successfully'
    });

  } catch (error) {
    console.error('Test notification failed:', error);
    res.status(500).json({
      error: 'Failed to send test notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send notification to specific user(s)
 */
router.post('/send', requireAuth, async (req, res) => {
  try {
    const { userIds, title, message, url, data, buttons } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'userIds array is required' });
    }

    if (!title || !message) {
      return res.status(400).json({ error: 'title and message are required' });
    }

    let result;
    if (userIds.length === 1) {
      result = await oneSignalService.sendToUser(userIds[0], {
        title,
        message,
        url,
        data,
        buttons
      });
    } else {
      result = await oneSignalService.sendToUsers(userIds, {
        title,
        message,
        url,
        data,
        buttons
      });
    }

    if (!result) {
      return res.status(400).json({
        error: 'No valid OneSignal targets found',
        message: 'Users may not have subscribed to push notifications'
      });
    }

    res.json({
      success: true,
      notificationId: result.id,
      recipients: result.recipients,
      targetUsers: userIds.length
    });

  } catch (error) {
    console.error('Send notification failed:', error);
    res.status(500).json({
      error: 'Failed to send notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Add OneSignal player ID for current user
 */
router.post('/player', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;
    const { playerId } = req.body;

    if (!playerId) {
      return res.status(400).json({ error: 'playerId is required' });
    }

    await oneSignalService.addUserPlayerId(userId, playerId);

    res.json({
      success: true,
      message: 'Player ID added successfully'
    });

  } catch (error) {
    console.error('Add player ID failed:', error);
    res.status(500).json({
      error: 'Failed to add player ID',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Remove OneSignal player ID for current user
 */
router.delete('/player/:playerId', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;
    const { playerId } = req.params;

    await oneSignalService.removeUserPlayerId(userId, playerId);

    res.json({
      success: true,
      message: 'Player ID removed successfully'
    });

  } catch (error) {
    console.error('Remove player ID failed:', error);
    res.status(500).json({
      error: 'Failed to remove player ID',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Set external user ID for OneSignal
 */
router.post('/external-id', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;
    const { externalId } = req.body;

    if (!externalId) {
      return res.status(400).json({ error: 'externalId is required' });
    }

    await oneSignalService.setUserExternalId(userId, externalId);

    res.json({
      success: true,
      message: 'External ID set successfully'
    });

  } catch (error) {
    console.error('Set external ID failed:', error);
    res.status(500).json({
      error: 'Failed to set external ID',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get user's notification preferences
 */
router.get('/preferences', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;

    const [preferences] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));

    if (!preferences) {
      // Return default preferences if none exist
      return res.json({
        pushEnabled: true,
        emailEnabled: true,
        smsEnabled: false,
        inAppEnabled: true,
        projectInvitationsEnabled: true,
        availabilityRequestsEnabled: true,
        projectAwardsEnabled: true,
        agreementSignaturesEnabled: true,
        newMessagesEnabled: true,
        portfolioUpdatesEnabled: true,
        systemMaintenanceEnabled: true,
        welcomeMessagesEnabled: true,
        quietHoursEnabled: false,
        minPriorityLevel: 'low',
        digestEmailEnabled: false,
        digestFrequency: 'weekly'
      });
    }

    res.json(preferences);

  } catch (error) {
    console.error('Get preferences failed:', error);
    res.status(500).json({
      error: 'Failed to get notification preferences',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Update user's notification preferences
 */
router.put('/preferences', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;
    const preferences = req.body;

    // Check if preferences exist
    const [existing] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));

    if (existing) {
      // Update existing preferences
      await db
        .update(notificationPreferences)
        .set({
          ...preferences,
          updatedAt: new Date()
        })
        .where(eq(notificationPreferences.userId, userId));
    } else {
      // Create new preferences
      await db
        .insert(notificationPreferences)
        .values({
          userId,
          ...preferences
        });
    }

    res.json({
      success: true,
      message: 'Notification preferences updated successfully'
    });

  } catch (error) {
    console.error('Update preferences failed:', error);
    res.status(500).json({
      error: 'Failed to update notification preferences',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get user's OneSignal status
 */
router.get('/status', requireAuth, async (req, res) => {
  try {
    const userId = req.session.user!.id;

    const [user] = await db
      .select({
        onesignalPlayerIds: users.onesignal_player_ids,
        onesignalExternalId: users.onesignal_external_id,
        pushOptInStatus: users.push_opt_in_status,
        pushOptInDate: users.push_opt_in_date,
        lastNotificationSentAt: users.last_notification_sent_at
      })
      .from(users)
      .where(eq(users.id, userId));

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      hasPlayerIds: user.onesignalPlayerIds && user.onesignalPlayerIds.length > 0,
      playerIdsCount: user.onesignalPlayerIds?.length || 0,
      hasExternalId: !!user.onesignalExternalId,
      pushOptInStatus: user.pushOptInStatus,
      pushOptInDate: user.pushOptInDate,
      lastNotificationSentAt: user.lastNotificationSentAt,
      canReceiveNotifications: (user.onesignalPlayerIds && user.onesignalPlayerIds.length > 0) || !!user.onesignalExternalId
    });

  } catch (error) {
    console.error('Get OneSignal status failed:', error);
    res.status(500).json({
      error: 'Failed to get OneSignal status',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send availability check notification to talent
 */
router.post('/availability-check', requireAuth, async (req, res) => {
  try {
    const { 
      projectId, 
      projectTitle, 
      talentUserId, 
      talentName, 
      talentType, 
      clientName, 
      shootDate, 
      budget, 
      location, 
      urgency 
    } = req.body;

    if (!projectId || !talentUserId || !talentName || !talentType) {
      return res.status(400).json({ 
        error: 'Missing required fields: projectId, talentUserId, talentName, talentType' 
      });
    }

    const result = await availabilityNotificationService.sendAvailabilityCheck({
      projectId,
      projectTitle: projectTitle || 'Project Opportunity',
      talentUserId,
      talentName,
      talentType,
      clientName: clientName || 'Client',
      shootDate,
      budget,
      location,
      urgency: urgency || 'normal'
    });

    res.json({
      success: true,
      message: 'Availability check notification sent',
      pushSent: result.pushSent,
      emailSent: result.emailSent,
      smsEnabled: result.smsEnabled
    });

  } catch (error) {
    console.error('Availability check notification failed:', error);
    res.status(500).json({
      error: 'Failed to send availability check notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send bulk availability check notifications
 */
router.post('/availability-check/bulk', requireAuth, async (req, res) => {
  try {
    const { projectId, talentUserIds } = req.body;

    if (!projectId || !Array.isArray(talentUserIds) || talentUserIds.length === 0) {
      return res.status(400).json({ 
        error: 'projectId and talentUserIds array are required' 
      });
    }

    const result = await availabilityNotificationService.sendBulkAvailabilityChecks(
      projectId, 
      talentUserIds
    );

    res.json({
      success: true,
      message: 'Bulk availability check notifications processed',
      ...result
    });

  } catch (error) {
    console.error('Bulk availability check failed:', error);
    res.status(500).json({
      error: 'Failed to send bulk availability check notifications',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send availability reminder notification
 */
router.post('/availability-reminder/:availabilityCheckId', requireAuth, async (req, res) => {
  try {
    const availabilityCheckId = parseInt(req.params.availabilityCheckId);

    if (isNaN(availabilityCheckId)) {
      return res.status(400).json({ error: 'Invalid availability check ID' });
    }

    const success = await availabilityNotificationService.sendAvailabilityReminder(
      availabilityCheckId
    );

    if (success) {
      res.json({
        success: true,
        message: 'Availability reminder sent successfully'
      });
    } else {
      res.status(400).json({
        error: 'Failed to send reminder',
        message: 'Availability check may not exist or already responded'
      });
    }

  } catch (error) {
    console.error('Availability reminder failed:', error);
    res.status(500).json({
      error: 'Failed to send availability reminder',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;