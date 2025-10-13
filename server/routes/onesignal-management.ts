import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { oneSignalUserManagement } from '../services/onesignal-user-management.js';
import { storage } from '../storage.js';
import { v4 as uuidv4 } from 'uuid';
import { triggerWelcomeJourneyViaEmail } from '../services/journeyWelcomeEmailBased.js';

const router = express.Router();

/**
 * Send availability check email to talent
 * POST /api/onesignal/send-availability-check
 */
router.post('/send-availability-check', requireAuth, async (req, res) => {
  try {
    const { 
      talentEmail, 
      talentName, 
      projectTitle, 
      clientName, 
      deadline, 
      projectId,
      talentId 
    } = req.body;

    if (!talentEmail || !talentName || !projectTitle || !clientName) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: talentEmail, talentName, projectTitle, clientName' 
      });
    }

    // Generate unique check ID for tracking responses
    const checkId = uuidv4();

    // Send availability check email
    const success = await oneSignalUserManagement.sendAvailabilityCheck(talentEmail, {
      talentName,
      projectTitle,
      clientName,
      deadline: deadline || 'ASAP',
      projectId: projectId || 'TBD',
      talentId: talentId || 'TBD',
      checkId
    });

    if (success) {
      // TODO: Save availability check to database
      // await storage.createAvailabilityCheck({
      //   checkId,
      //   projectId,
      //   talentId,
      //   talentEmail,
      //   status: 'sent',
      //   sentAt: new Date().toISOString()
      // });

      res.json({
        success: true,
        message: `Availability check sent to ${talentName} (${talentEmail})`,
        checkId: checkId,
        data: {
          talentEmail,
          talentName,
          projectTitle,
          checkId
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to send availability check email'
      });
    }

  } catch (error) {
    console.error('Send availability check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send availability check',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Send welcome email to new user (manual trigger for testing)
 * POST /api/onesignal/send-welcome-email
 */
router.post('/send-welcome-email', requireAuth, async (req, res) => {
  try {
    const { userEmail, userName, userRole } = req.body;

    if (!userEmail || !userName || !userRole) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: userEmail, userName, userRole' 
      });
    }

    const dashboardUrl = `${process.env.FRONTEND_URL}/${userRole === 'client' ? 'dashboard' : userRole}/dashboard`;

    const success = await oneSignalUserManagement.sendWelcomeEmail(userEmail, {
      userName,
      userRole,
      dashboardUrl,
      supportEmail: 'support@distinkt.co'
    });

    if (success) {
      res.json({
        success: true,
        message: `Welcome email sent to ${userName} (${userEmail})`,
        data: {
          userEmail,
          userName,
          userRole,
          dashboardUrl
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to send welcome email'
      });
    }

  } catch (error) {
    console.error('Send welcome email error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send welcome email',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Trigger enhanced welcome journey with full personalization
 * POST /api/onesignal/trigger-welcome-journey
 */
router.post('/trigger-welcome-journey', requireAuth, async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: userId' 
      });
    }

    // Trigger the enhanced welcome journey with full profile personalization
    await triggerWelcomeJourneyViaEmail(userId);

    res.json({
      success: true,
      message: `Enhanced welcome journey triggered for user ${userId}`,
      data: {
        userId,
        note: 'Check server logs for personalization details'
      }
    });

  } catch (error) {
    console.error('Trigger welcome journey error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to trigger welcome journey',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Add user to OneSignal lists (manual trigger for existing users)
 * POST /api/onesignal/add-to-lists
 */
router.post('/add-to-lists', requireAuth, async (req, res) => {
  try {
    const { userId, userEmail, userRole } = req.body;

    if (!userId || !userEmail || !userRole) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: userId, userEmail, userRole' 
      });
    }

    const success = await oneSignalUserManagement.addUserToLists(userId, userEmail, userRole);

    if (success) {
      res.json({
        success: true,
        message: `User added to OneSignal lists: ${userEmail} (${userRole})`,
        data: {
          userId,
          userEmail,
          userRole
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to add user to OneSignal lists'
      });
    }

  } catch (error) {
    console.error('Add to lists error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add user to lists',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Update user OneSignal tags
 * POST /api/onesignal/update-tags
 */
router.post('/update-tags', requireAuth, async (req, res) => {
  try {
    const { userEmail, tags } = req.body;

    if (!userEmail || !tags) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: userEmail, tags' 
      });
    }

    const success = await oneSignalUserManagement.updateUserTags(userEmail, tags);

    if (success) {
      res.json({
        success: true,
        message: `Tags updated for user: ${userEmail}`,
        data: {
          userEmail,
          tags
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to update user tags'
      });
    }

  } catch (error) {
    console.error('Update tags error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update tags',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Graduate user from new_user_list (for users older than 30 days)
 * POST /api/onesignal/graduate-new-user
 */
router.post('/graduate-new-user', requireAuth, async (req, res) => {
  try {
    const { userEmail } = req.body;

    if (!userEmail) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required field: userEmail' 
      });
    }

    const success = await oneSignalUserManagement.graduateFromNewUserList(userEmail);

    if (success) {
      res.json({
        success: true,
        message: `User graduated from new user list: ${userEmail}`,
        data: {
          userEmail,
          status: 'graduated'
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to graduate user from new user list'
      });
    }

  } catch (error) {
    console.error('Graduate new user error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to graduate user',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;