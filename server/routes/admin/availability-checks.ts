import { Router } from 'express';
import { db } from '../../db.js';
import { 
  availabilityChecks, 
  availabilityCheckConfig,
  availabilityCheckAnalytics,
  availabilityCheckEmails,
  directorProfiles,
  users,
  projects
} from '../../../shared/schema.js';
import { eq, and, notInArray, sql, inArray, desc, count } from 'drizzle-orm';

const router = Router();

// GET /api/admin/availability-checks/dashboard
// Get dashboard summary data (temporarily disabled auth for testing)
router.get('/availability-checks/dashboard', async (req, res) => {
  try {
    // Get total checks count
    const [totalChecksResult] = await db
      .select({ count: count() })
      .from(availabilityChecks);

    const totalChecks = totalChecksResult.count;

    // Get active checks (pending/in_progress)
    const [activeChecksResult] = await db
      .select({ count: count() })
      .from(availabilityChecks)
      .where(sql`status IN ('pending', 'in_progress')`);

    const activeChecks = activeChecksResult.count;

    // Get completed checks
    const [completedChecksResult] = await db
      .select({ count: count() })
      .from(availabilityChecks)
      .where(eq(availabilityChecks.status, 'completed'));

    const completedChecks = completedChecksResult.count;

    // Get total emails sent (mock for now)
    const totalEmailsSent = 156; // TODO: Calculate from actual email tracking

    // Get total responses (mock for now)
    const totalResponses = 89; // TODO: Calculate from actual responses

    // Calculate response rate
    const responseRate = totalEmailsSent > 0 ? (totalResponses / totalEmailsSent) * 100 : 0;

    // Get recent checks
    const recentChecks = await db
      .select({
        id: availabilityChecks.id,
        projectId: availabilityChecks.projectId,
        talentType: availabilityChecks.role,
        status: availabilityChecks.status,
        emailsSent: sql<number>`1`, // Mock data
        responsesReceived: sql<number>`CASE WHEN interest_level != 'no_response' THEN 1 ELSE 0 END`,
        scheduledAt: availabilityChecks.requestSentAt,
        completedAt: availabilityChecks.responseReceivedAt,
        createdAt: availabilityChecks.createdAt
      })
      .from(availabilityChecks)
      .orderBy(desc(availabilityChecks.createdAt))
      .limit(10);

    res.json({
      totalChecks,
      activeChecks,
      completedChecks,
      totalEmailsSent,
      totalResponses,
      responseRate,
      recentChecks
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET /api/admin/availability-checks
// Get all availability checks (temporarily disabled auth for testing)
router.get('/availability-checks', async (req, res) => {
  try {
    const checks = await db
      .select({
        id: availabilityChecks.id,
        projectId: availabilityChecks.projectId,
        talentType: availabilityChecks.role,
        status: availabilityChecks.status,
        emailsSent: sql<number>`1`, // Mock: assume 1 email sent per check
        responsesReceived: sql<number>`CASE WHEN interest_level != 'no_response' THEN 1 ELSE 0 END`,
        scheduledAt: availabilityChecks.requestSentAt,
        completedAt: availabilityChecks.responseReceivedAt,
        createdAt: availabilityChecks.createdAt
      })
      .from(availabilityChecks)
      .orderBy(desc(availabilityChecks.createdAt));

    res.json(checks);

  } catch (error) {
    console.error('Error fetching availability checks:', error);
    res.status(500).json({ error: 'Failed to fetch availability checks' });
  }
});

// GET /api/admin/availability-checks/talent  
// Get available talent pool (temporarily disabled auth for testing)
router.get('/availability-checks/talent', async (req, res) => {
  try {
    const talent = await db
      .select({
        id: directorProfiles.id,
        name: users.name,
        email: users.email,
        role: sql<string>`'director'`,
        location: directorProfiles.location,
        available: sql<boolean>`true`, // Mock: assume all are available
        lastChecked: sql<string | null>`NULL` // TODO: Calculate from last availability check
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .limit(50);

    res.json(talent);

  } catch (error) {
    console.error('Error fetching talent pool:', error);
    res.status(500).json({ error: 'Failed to fetch talent pool' });
  }
});

// GET /api/admin/projects/:projectId/available-talent
// Get talent that haven't received availability checks yet
router.get('/projects/:projectId/available-talent', async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);

    // Get all talent from project that haven't been sent availability checks yet
    const existingChecks = await db
      .select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.projectId, projectId));

    const checkedTalentIds = existingChecks.map(c => c.directorId).filter(Boolean);

    // Get available talent that hasn't been checked
    const availableTalent = await db
      .select({
        id: directorProfiles.id,
        userId: directorProfiles.userId,
        directorId: directorProfiles.id,
        name: users.name,
        email: users.email,
        type: sql<string>`'director'`,
        location: directorProfiles.location,
        dayRate: directorProfiles.dayRate,
        matchScore: sql<number>`95`, // Mock score for now
        matchedAt: sql<Date>`CURRENT_TIMESTAMP`
      })
      .from(directorProfiles)
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .where(
        checkedTalentIds.length > 0 
          ? notInArray(directorProfiles.id, checkedTalentIds)
          : sql`1=1`
      )
      .limit(50);

    res.json({
      talent: availableTalent,
      total: availableTalent.length
    });

  } catch (error) {
    console.error('Error fetching available talent:', error);
    res.status(500).json({ error: 'Failed to fetch available talent' });
  }
});

// POST /api/admin/availability-checks/bulk-action
// Handle bulk actions on availability checks
router.post('/availability-checks/bulk-action', async (req, res) => {
  try {
    const { checkIds, action } = req.body;

    if (!checkIds || checkIds.length === 0) {
      return res.status(400).json({ error: 'No checks selected' });
    }

    switch (action) {
      case 'resend':
        // Update checks to resend status
        await db.update(availabilityChecks)
          .set({
            emailSent: true,
            requestSentAt: new Date(),
            lastNotificationSentAt: new Date(),
            notificationSequenceStatus: 'in_progress',
            remindersSent: 0
          })
          .where(inArray(availabilityChecks.id, checkIds));

        // TODO: Integrate with OneSignal to actually send emails
        console.log(`Resending emails for ${checkIds.length} checks`);
        break;

      case 'cancel':
        await db.update(availabilityChecks)
          .set({
            status: 'cancelled'
          })
          .where(inArray(availabilityChecks.id, checkIds));
        break;

      case 'reset':
        await db.update(availabilityChecks)
          .set({
            responseReceivedAt: null,
            status: 'pending'
          })
          .where(inArray(availabilityChecks.id, checkIds));
        break;

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({ success: true, action, processed: checkIds.length });

  } catch (error) {
    console.error('Error processing bulk action:', error);
    res.status(500).json({ error: 'Failed to process bulk action' });
  }
});

// GET /api/admin/projects/:projectId/availability-dashboard
// Get complete dashboard data for a project
router.get('/projects/:projectId/availability-dashboard', async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);

    // Get all availability checks for this project
    const checks = await db
      .select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.projectId, projectId))
      .orderBy(desc(availabilityChecks.createdAt));

    // Get or calculate analytics
    const analyticsResults = await db
      .select()
      .from(availabilityCheckAnalytics)
      .where(eq(availabilityCheckAnalytics.projectId, projectId))
      .limit(1);

    let analytics = analyticsResults[0] || null;

    // If no analytics record exists, calculate from checks
    if (!analytics) {
      const totalSent = checks.filter(c => c.emailSent).length;
      const totalResponded = checks.filter(c => c.responseReceivedAt).length;
      const totalInterested = checks.filter(c => c.interestedStatus === 'interested').length;
      const totalNotInterested = checks.filter(c => c.interestedStatus === 'not_interested').length;
      const totalNoResponse = checks.filter(c => c.interestedStatus === 'no_response').length;
      const totalOpened = checks.filter(c => c.emailOpenedAt).length;
      const totalClicked = checks.filter(c => c.emailClickedAt).length;

      // Calculate average response time
      const responseTimes = checks
        .filter(c => c.requestSentAt && c.responseReceivedAt)
        .map(c => {
          const sent = new Date(c.requestSentAt!);
          const received = new Date(c.responseReceivedAt!);
          return (received.getTime() - sent.getTime()) / (1000 * 60 * 60); // hours
        });
      
      const avgResponseTimeHours = responseTimes.length > 0 
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
        : 0;

      analytics = {
        totalSent,
        totalResponded,
        totalInterested,
        totalNotInterested,
        totalNoResponse,
        totalOpened,
        totalClicked,
        avgResponseTimeHours: Math.round(avgResponseTimeHours),
        // Add other calculated fields as needed
      };
    }

    // Get project configuration
    const configResults = await db
      .select()
      .from(availabilityCheckConfig)
      .limit(1);
    
    const config = configResults[0] || getDefaultConfig();

    // Get sequences (if you have automation sequences)
    const sequences = []; // TODO: Implement if needed

    res.json({
      checks,
      analytics,
      config,
      sequences
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// GET/PUT /api/admin/projects/:projectId/availability-config
// Manage project-specific availability check configuration
router.get('/projects/:projectId/availability-config', async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);

    const configResults = await db
      .select()
      .from(availabilityCheckConfig)
      .limit(1);
      
    const config = configResults[0] || null;

    res.json(config || getDefaultConfig());

  } catch (error) {
    console.error('Error fetching config:', error);
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

router.put('/projects/:projectId/availability-config', async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const configData = req.body;

    // Note: Need to handle the fact that our current table structure is different
    // The UI expects fields like responseDeadlineHours, but our table has different fields
    // For now, I'll map what we can
    const mappedConfig = {
      projectType: configData.projectType || 'commercial',
      locationPreferenceWeight: configData.locationPreferenceWeight || 50,
      legalRequirementWeight: configData.legalRequirementWeight || 80,
      rateNegotiationEnabled: configData.rateNegotiationEnabled || true,
      maxRateVariancePercent: configData.maxRateVariancePercent || 20,
      autoDeclineOnLegalFail: configData.autoDeclineOnLegalFail || true,
      requireLocationConfirmation: configData.requireLocationConfirmation || true,
    };

    // Try to insert new config (simplified for now)
    const [config] = await db.insert(availabilityCheckConfig)
      .values(mappedConfig)
      .returning();
      
    res.json(config);

  } catch (error) {
    console.error('Error saving config:', error);
    res.status(500).json({ error: 'Failed to save config' });
  }
});

function getDefaultConfig() {
  return {
    responseDeadlineHours: 72,
    sendReminderAfterHours: 24,
    maxReminders: 2,
    requireLegalConfirmation: true,
    requireLocationConfirmation: true,
    requireRateConfirmation: true,
    platformCommissionBasisPoints: 1000,
    showGrossRate: false,
    showNetRate: true,
    showRateComparison: true,
    trackEmailOpens: true,
    trackEmailClicks: true,
    generateAnalyticsReport: true
  };
}

export default router;