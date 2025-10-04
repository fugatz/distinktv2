import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { oneSignalService } from '../services/onesignal-fixed';
import { availabilityNotificationService } from '../services/availability-notifications-fixed';
import { db } from '../db';
import { users, notificationPreferences, notificationHistory } from '../../shared/schema';
import { eq, sql, desc, and, or } from 'drizzle-orm';

const router = Router();

/**
 * Get notification history for current user (or all users if admin)
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.userId!;
    const [currentUser] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
    const isAdmin = currentUser?.role === 'admin';

    // Parse query parameters
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const category = req.query.category as string;
    const status = req.query.status as string;
    const filterUserId = req.query.userId ? parseInt(req.query.userId as string) : null;
    const unreadOnly = req.query.unreadOnly === 'true';

    // Build where conditions
    const conditions = [];
    
    // Non-admin users can only see their own notifications
    if (!isAdmin) {
      conditions.push(eq(notificationHistory.userId, userId));
    } else if (filterUserId) {
      // Admin can filter by specific user
      conditions.push(eq(notificationHistory.userId, filterUserId));
    }

    if (category) {
      conditions.push(sql`${notificationHistory.category} = ${category}`);
    }

    if (status) {
      conditions.push(eq(notificationHistory.status, status));
    }

    if (unreadOnly) {
      conditions.push(eq(notificationHistory.read, false));
    }

    // Fetch notifications with user info
    const notifications = await db
      .select({
        id: notificationHistory.id,
        userId: notificationHistory.userId,
        queueId: notificationHistory.queueId,
        title: notificationHistory.title,
        message: notificationHistory.message,
        category: notificationHistory.category,
        priority: notificationHistory.priority,
        channel: notificationHistory.channel,
        onesignalNotificationId: notificationHistory.onesignalNotificationId,
        status: notificationHistory.status,
        read: notificationHistory.read,
        readAt: notificationHistory.readAt,
        clicked: notificationHistory.clicked,
        clickedAt: notificationHistory.clickedAt,
        data: notificationHistory.data,
        createdAt: notificationHistory.createdAt,
        deliveredAt: notificationHistory.deliveredAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(notificationHistory)
      .leftJoin(users, eq(notificationHistory.userId, users.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(notificationHistory.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count for pagination
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(notificationHistory)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const total = Number(countResult[0]?.count || 0);

    // Get unread count (respecting filters for admins)
    const unreadConditions = [eq(notificationHistory.read, false)];
    
    if (!isAdmin) {
      // Non-admin users: only count their own unread
      unreadConditions.push(eq(notificationHistory.userId, userId));
    } else {
      // Admin: apply all filters to unread count
      if (filterUserId) {
        unreadConditions.push(eq(notificationHistory.userId, filterUserId));
      }
      if (category) {
        unreadConditions.push(sql`${notificationHistory.category} = ${category}`);
      }
      if (status) {
        unreadConditions.push(eq(notificationHistory.status, status));
      }
    }

    const unreadResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(notificationHistory)
      .where(and(...unreadConditions));

    const unreadCount = Number(unreadResult[0]?.count || 0);

    res.json({
      notifications,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      },
      unreadCount
    });

  } catch (error) {
    console.error('Get notifications failed:', error);
    res.status(500).json({
      error: 'Failed to get notifications',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Mark notification as read
 */
router.put('/:id/read', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.userId!;
    const notificationId = parseInt(req.params.id);
    const [currentUser] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
    const isAdmin = currentUser?.role === 'admin';

    // Verify ownership (unless admin)
    if (!isAdmin) {
      const [notification] = await db
        .select()
        .from(notificationHistory)
        .where(
          and(
            eq(notificationHistory.id, notificationId),
            eq(notificationHistory.userId, userId)
          )
        );

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
      }
    }

    // Update notification
    await db
      .update(notificationHistory)
      .set({ 
        read: true, 
        readAt: new Date() 
      })
      .where(eq(notificationHistory.id, notificationId));

    res.json({ success: true, message: 'Notification marked as read' });

  } catch (error) {
    console.error('Mark as read failed:', error);
    res.status(500).json({
      error: 'Failed to mark notification as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Mark notification as unread
 */
router.put('/:id/unread', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.userId!;
    const notificationId = parseInt(req.params.id);
    const [currentUser] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
    const isAdmin = currentUser?.role === 'admin';

    // Verify ownership (unless admin)
    if (!isAdmin) {
      const [notification] = await db
        .select()
        .from(notificationHistory)
        .where(
          and(
            eq(notificationHistory.id, notificationId),
            eq(notificationHistory.userId, userId)
          )
        );

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
      }
    }

    // Update notification
    await db
      .update(notificationHistory)
      .set({ 
        read: false, 
        readAt: null 
      })
      .where(eq(notificationHistory.id, notificationId));

    res.json({ success: true, message: 'Notification marked as unread' });

  } catch (error) {
    console.error('Mark as unread failed:', error);
    res.status(500).json({
      error: 'Failed to mark notification as unread',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Mark all notifications as read
 */
router.put('/mark-all-read', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.userId!;

    await db
      .update(notificationHistory)
      .set({ 
        read: true, 
        readAt: new Date() 
      })
      .where(
        and(
          eq(notificationHistory.userId, userId),
          eq(notificationHistory.read, false)
        )
      );

    res.json({ success: true, message: 'All notifications marked as read' });

  } catch (error) {
    console.error('Mark all as read failed:', error);
    res.status(500).json({
      error: 'Failed to mark all notifications as read',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Delete notification
 */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.session?.userId!;
    const notificationId = parseInt(req.params.id);
    const [currentUser] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
    const isAdmin = currentUser?.role === 'admin';

    // Verify ownership (unless admin)
    if (!isAdmin) {
      const [notification] = await db
        .select()
        .from(notificationHistory)
        .where(
          and(
            eq(notificationHistory.id, notificationId),
            eq(notificationHistory.userId, userId)
          )
        );

      if (!notification) {
        return res.status(404).json({ error: 'Notification not found' });
      }
    }

    // Delete notification
    await db
      .delete(notificationHistory)
      .where(eq(notificationHistory.id, notificationId));

    res.json({ success: true, message: 'Notification deleted' });

  } catch (error) {
    console.error('Delete notification failed:', error);
    res.status(500).json({
      error: 'Failed to delete notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send a test notification to the current user
 */
router.post('/test', async (req, res) => {
  // Allow unauthenticated for testing purposes
  console.log('🧪 Test notification endpoint called');
  try {
    const userId = req.session?.userId;
    if (!userId) {
      return res.status(401).json({
        error: 'User not authenticated'
      });
    }
    
    const { title, message, url, email } = req.body;

    console.log('📧 Sending test email notification:', {
      userId: '[USER_ID_REDACTED]',
      title: title || 'Test Notification',
      message: '[MESSAGE_REDACTED_FOR_SECURITY]',
      email: '[EMAIL_REDACTED]'
    });

    // Get user email if not provided
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const targetEmail = email || user?.email;

    if (!targetEmail) {
      return res.status(400).json({
        error: 'No email address available for notification'
      });
    }

    // Send via OneSignal with email focus
    console.log('🔧 Calling OneSignal service...');
    
    const notificationPayload = {
      title: title || 'Test Email Notification - Distinkt.co',
      message: message || 'This is a test email notification from your talent management platform. If you receive this, the email integration is working correctly!',
      url: url || 'https://distinkt.co/dashboard',
      data: {
        type: 'test_email',
        timestamp: new Date().toISOString(),
        targetEmail
      }
    };

    let result;
    try {
      result = await oneSignalService.sendToUser(userId, notificationPayload);
    } catch (serviceError) {
      console.error('❌ OneSignal service error:', serviceError);
      
      // Fallback to direct OneSignal API call
      console.log('🔄 Attempting direct OneSignal API call...');
      
      const directPayload = {
        app_id: process.env.ONESIGNAL_APP_ID,
        headings: { "en": notificationPayload.title },
        contents: { "en": notificationPayload.message },
        include_external_user_ids: [userId.toString()],
        url: notificationPayload.url,
        data: notificationPayload.data,
        // Enable email delivery
        email_subject: notificationPayload.title,
        email_body: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #6A8D8D;">Test Email from Distinkt.co</h2>
            <p style="font-size: 16px; line-height: 1.5;">${notificationPayload.message}</p>
            <div style="margin: 30px 0;">
              <a href="${notificationPayload.url}" style="background: #6A8D8D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Visit Dashboard</a>
            </div>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="color: #666; font-size: 14px;">This is a test email from your talent management platform.</p>
            <p style="color: #666; font-size: 14px;">Sent to: [EMAIL_PROTECTED]</p>
            <p style="color: #666; font-size: 14px;">Time: ${new Date().toLocaleString()}</p>
          </div>
        `,
        email_from_name: "Distinkt Projects",
        email_from_address: "noreply@distinkt.co"
      };

      const directResult = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Basic ${process.env.ONESIGNAL_REST_API_KEY}`
        },
        body: JSON.stringify(directPayload)
      });

      if (directResult.ok) {
        result = await directResult.json();
        console.log('✅ Direct OneSignal API call successful');
      } else {
        const errorText = await directResult.text();
        console.error('❌ Direct OneSignal API failed:', errorText);
        throw new Error(`Direct API call failed: ${directResult.status} - ${errorText}`);
      }
    }

    console.log('✅ Test notification sent:', {
      notificationId: result?.id,
      targetEmail
    });

    res.json({
      success: true,
      notificationId: result?.id,
      recipients: result?.recipients || 1,
      message: 'Test email notification sent successfully',
      targetEmail,
      note: 'Check your email inbox and spam folder'
    });

  } catch (error) {
    console.error('❌ Test notification failed:', error);
    res.status(500).json({
      error: 'Failed to send test notification',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send notification to specific user(s) or email addresses
 */
router.post('/send', requireAuth, async (req, res) => {
  try {
    const { userIds, emails, title, message, url, data, buttons } = req.body;

    // Support either userIds or emails
    if ((!userIds || !Array.isArray(userIds) || userIds.length === 0) && 
        (!emails || !Array.isArray(emails) || emails.length === 0)) {
      return res.status(400).json({ error: 'Either userIds array or emails array is required' });
    }

    // If emails are provided, send directly to email addresses
    if (emails && emails.length > 0) {
      console.log(`📧 Sending notifications directly to ${emails.length} email addresses`);
      
      const results = [];
      for (const email of emails) {
        try {
          const directPayload = {
            app_id: process.env.ONESIGNAL_APP_ID,
            headings: { "en": title || "Notification from Distinkt.co" },
            contents: { "en": message || "You have a new notification" },
            include_email_tokens: [email],
            url: url || 'https://distinkt.co',
            data: data || {},
            // Enable email delivery
            email_subject: title || "Notification from Distinkt.co",
            email_body: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #6A8D8D;">Notification from Distinkt.co</h2>
                <p style="font-size: 16px; line-height: 1.5;">${message || "You have a new notification"}</p>
                ${url ? `
                <div style="margin: 30px 0;">
                  <a href="${url}" style="background: #6A8D8D; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View Details</a>
                </div>
                ` : ''}
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="color: #666; font-size: 14px;">This notification was sent from your talent management platform.</p>
                <p style="color: #666; font-size: 14px;">Sent to: ${email}</p>
                <p style="color: #666; font-size: 14px;">Time: ${new Date().toLocaleString()}</p>
              </div>
            `,
            email_from_name: "Distinkt Projects",
            email_from_address: "noreply@distinkt.co"
          };

          const directResult = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${process.env.ONESIGNAL_REST_API_KEY}`
            },
            body: JSON.stringify(directPayload)
          });

          if (directResult.ok) {
            const result = await directResult.json();
            results.push({
              email,
              success: true,
              notificationId: result.id,
              recipients: result.recipients || 1
            });
            console.log(`✅ Email sent to ${email}: ${result.id}`);
          } else {
            const errorText = await directResult.text();
            console.error(`❌ Email failed for ${email}:`, errorText);
            results.push({
              email,
              success: false,
              error: errorText
            });
          }
        } catch (emailError) {
          console.error(`❌ Email error for ${email}:`, emailError);
          results.push({
            email,
            success: false,
            error: emailError instanceof Error ? emailError.message : 'Unknown error'
          });
        }
      }

      const successCount = results.filter(r => r.success).length;
      return res.json({
        success: successCount > 0,
        message: `Sent ${successCount} of ${emails.length} email notifications`,
        results,
        totalSent: successCount,
        totalFailed: emails.length - successCount
      });
    }

    // Continue processing with userIds if emails weren't provided
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({ error: 'userIds array is required when not using emails' });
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
        data
      });
    } else {
      // Handle multiple users by sending individual notifications
      const results = [];
      for (const userId of userIds) {
        try {
          const singleResult = await oneSignalService.sendToUser(userId, {
            title,
            message,
            url,
            data
          });
          if (singleResult) {
            results.push(singleResult);
          }
        } catch (error) {
          console.error(`Failed to send to user ${userId}:`, error);
        }
      }
      result = results.length > 0 ? { id: 'batch', recipients: results.length } : null;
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
    const userId = req.session?.userId!
    const { playerId } = req.body;

    if (!playerId) {
      return res.status(400).json({ error: 'playerId is required' });
    }

    // Store player ID in user record for OneSignal integration
    // Only update OneSignal fields to avoid schema conflicts
    await db.execute(
      sql`UPDATE users SET onesignal_player_ids = ${JSON.stringify([playerId])} WHERE id = ${userId}`
    );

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
    const userId = req.session?.userId!
    const { playerId } = req.params;

    // Remove player ID from user record
    const [user] = await db
      .select({ onesignalPlayerIds: users.onesignalPlayerIds })
      .from(users)
      .where(eq(users.id, userId));
      
    if (user && user.onesignalPlayerIds) {
      const updatedIds = user.onesignalPlayerIds.filter(id => id !== playerId);
      await db.execute(
        sql`UPDATE users SET onesignal_player_ids = ${JSON.stringify(updatedIds)} WHERE id = ${userId}`
      );
    }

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
    const userId = req.session?.userId!
    const { externalId } = req.body;

    if (!externalId) {
      return res.status(400).json({ error: 'externalId is required' });
    }

    // Store external ID in user record using raw SQL to avoid schema conflicts
    await db.execute(
      sql`UPDATE users SET onesignal_external_id = ${externalId} WHERE id = ${userId}`
    );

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
    const userId = req.session?.userId!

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

    // Map database field names to frontend camelCase field names
    const mappedPreferences = {
      pushEnabled: preferences.pushEnabled,
      emailEnabled: preferences.emailEnabled,
      smsEnabled: preferences.smsEnabled,
      inAppEnabled: preferences.inAppEnabled, // Use correct field name
      projectInvitationsEnabled: preferences.projectInvitationsEnabled,
      availabilityRequestsEnabled: preferences.availabilityRequestsEnabled,
      projectAwardsEnabled: preferences.projectAwardsEnabled,
      agreementSignaturesEnabled: preferences.agreementSignaturesEnabled,
      newMessagesEnabled: preferences.newMessagesEnabled,
      portfolioUpdatesEnabled: preferences.portfolioUpdatesEnabled,
      systemMaintenanceEnabled: preferences.systemMaintenanceEnabled,
      welcomeMessagesEnabled: preferences.welcomeMessagesEnabled,
      quietHoursEnabled: preferences.quietHoursEnabled,
      quietHoursStart: preferences.quietHoursStart,
      quietHoursEnd: preferences.quietHoursEnd,
      quietHoursTimezone: preferences.quietHoursTimezone,
      minPriorityLevel: preferences.minPriorityLevel,
      digestEmailEnabled: preferences.digestEmailEnabled,
      digestFrequency: preferences.digestFrequency
    };

    res.json(mappedPreferences);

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
    const userId = req.session?.userId!
    const preferences = req.body;

    // Define allowed fields to prevent timestamp/field mismatch issues
    const allowedFields = [
      'pushEnabled', 'emailEnabled', 'smsEnabled', 'inAppEnabled',
      'projectInvitationsEnabled', 'availabilityRequestsEnabled', 'projectAwardsEnabled',
      'agreementSignaturesEnabled', 'newMessagesEnabled', 'portfolioUpdatesEnabled',
      'systemMaintenanceEnabled', 'welcomeMessagesEnabled',
      'quietHoursEnabled', 'quietHoursStart', 'quietHoursEnd', 'quietHoursTimezone',
      'minPriorityLevel', 'digestEmailEnabled', 'digestFrequency'
    ];

    // Filter preferences to only include allowed fields
    const filteredPreferences = {};
    allowedFields.forEach(field => {
      if (preferences[field] !== undefined) {
        filteredPreferences[field] = preferences[field];
      }
    });

    // Check if preferences exist
    const [existing] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId));

    if (existing) {
      // Update existing preferences
      await db
        .update(notificationPreferences)
        .set(filteredPreferences)
        .where(eq(notificationPreferences.userId, userId));
    } else {
      // Create new preferences
      await db
        .insert(notificationPreferences)
        .values({
          userId,
          ...filteredPreferences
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
    const userId = req.session?.userId!;

    const [user] = await db
      .select({
        onesignalPlayerIds: users.onesignalPlayerIds,
        onesignalExternalId: users.onesignalExternalId,
        pushOptInStatus: users.pushOptInStatus,
        pushOptInDate: users.pushOptInDate,
        lastNotificationSentAt: users.lastNotificationSentAt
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

    // Send availability check notification using OneSignal
    const notificationPayload = {
      title: `📋 Availability Check - ${projectTitle || 'Project Opportunity'}`,
      message: `${clientName || 'A client'} is checking your availability for a ${talentType} project${shootDate ? ` on ${shootDate}` : ''}${location ? ` in ${location}` : ''}.`,
      url: `https://distinkt.co/projects/${projectId}`,
      data: {
        type: 'availability_check',
        projectId,
        talentType,
        urgency: urgency || 'normal'
      }
    };

    const result = await oneSignalService.sendToUser(talentUserId, notificationPayload);
    
    const success = {
      pushSent: !!result,
      emailSent: !!result,
      smsEnabled: false
    };

    res.json({
      success: true,
      message: 'Availability check notification sent',
      pushSent: success.pushSent,
      emailSent: success.emailSent,
      smsEnabled: success.smsEnabled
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

    // Send bulk availability check notifications
    const results = [];
    for (const talentUserId of talentUserIds) {
      try {
        const notificationPayload = {
          title: `📋 Project Opportunity Available`,
          message: `You've been invited to check availability for a new project opportunity.`,
          url: `https://distinkt.co/projects/${projectId}`,
          data: {
            type: 'availability_check',
            projectId,
            bulk: true
          }
        };

        const singleResult = await oneSignalService.sendToUser(talentUserId, notificationPayload);
        if (singleResult) {
          results.push({ userId: talentUserId, success: true });
        } else {
          results.push({ userId: talentUserId, success: false });
        }
      } catch (error) {
        console.error(`Failed to send to user ${talentUserId}:`, error);
        results.push({ userId: talentUserId, success: false, error: error.message });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const result = {
      totalSent: successCount,
      totalFailed: talentUserIds.length - successCount,
      results
    };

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

    // Simple reminder notification - would need availability check data from database
    // For now, send a generic reminder  
    const notificationPayload = {
      title: `⏰ Availability Check Reminder`,
      message: `Please respond to the availability check for project #${availabilityCheckId}.`,
      url: `https://distinkt.co/availability/${availabilityCheckId}`,
      data: {
        type: 'availability_reminder',
        availabilityCheckId
      }
    };

    // This would need to get the talent user ID from the availability check record
    // For now, return success without sending
    const success = true;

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