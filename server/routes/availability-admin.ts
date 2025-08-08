import { Router } from 'express';
import { db } from '../db';
import { 
  availabilityChecks, 
  availabilityCheckSequences, 
  availabilityCheckSequenceSteps,
  availabilityNotificationLogs,
  projects,
  users,
  directorProfiles
} from '../../shared/schema';
import { eq, and, desc, lt, count } from 'drizzle-orm';
import { OneSignalAvailabilityService } from '../services/onesignal-availability';

const router = Router();

// GET /api/admin/availability-checks - Admin dashboard data
router.get('/availability-checks', async (req, res) => {
  try {
    // Verify admin access
    if (!req.user?.role || !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;
    const projectId = parseInt(req.query.projectId as string);

    let whereConditions = [];
    if (status) whereConditions.push(eq(availabilityChecks.status, status));
    if (projectId) whereConditions.push(eq(availabilityChecks.projectId, projectId));

    // Get availability checks with pagination
    const checks = await db.select({
      id: availabilityChecks.id,
      projectId: availabilityChecks.projectId,
      directorId: availabilityChecks.directorId,
      status: availabilityChecks.status,
      interestLevel: availabilityChecks.interestLevel,
      emailSent: availabilityChecks.emailSent,
      emailOpenedAt: availabilityChecks.emailOpenedAt,
      emailClickedAt: availabilityChecks.emailClickedAt,
      responseReceivedAt: availabilityChecks.responseReceivedAt,
      createdAt: availabilityChecks.createdAt,
      notificationSequenceStatus: availabilityChecks.notificationSequenceStatus,
      lastNotificationSentAt: availabilityChecks.lastNotificationSentAt,
      responseDeadline: availabilityChecks.responseDeadline,
      // Project info
      projectTitle: projects.title,
      projectStatus: projects.status,
      // Director info  
      directorName: users.name,
      directorEmail: users.email
    })
    .from(availabilityChecks)
    .leftJoin(projects, eq(availabilityChecks.projectId, projects.id))
    .leftJoin(directorProfiles, eq(availabilityChecks.directorId, directorProfiles.id))
    .leftJoin(users, eq(directorProfiles.userId, users.id))
    .where(whereConditions.length ? and(...whereConditions) : undefined)
    .orderBy(desc(availabilityChecks.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

    // Get total count for pagination
    const [{ total }] = await db.select({ total: count() })
      .from(availabilityChecks)
      .where(whereConditions.length ? and(...whereConditions) : undefined);

    // Calculate dashboard analytics
    const analytics = await getDashboardAnalytics();

    res.json({
      checks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      analytics
    });

  } catch (error) {
    console.error('Error fetching availability checks:', error);
    res.status(500).json({ error: 'Failed to fetch availability checks' });
  }
});

// POST /api/admin/availability-checks/bulk-action - Bulk operations
router.post('/availability-checks/bulk-action', async (req, res) => {
  try {
    if (!req.user?.role || !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { action, checkIds } = req.body;
    
    if (!action || !Array.isArray(checkIds) || checkIds.length === 0) {
      return res.status(400).json({ error: 'Invalid action or check IDs' });
    }

    const oneSignalService = new OneSignalAvailabilityService();
    let results = [];

    switch (action) {
      case 'resend':
        for (const checkId of checkIds) {
          try {
            const result = await oneSignalService.sendAvailabilityCheckEmail(checkId);
            results.push({ checkId, success: true, onesignalId: result.id });
          } catch (error) {
            results.push({ checkId, success: false, error: error.message });
          }
        }
        break;

      case 'cancel':
        await db.update(availabilityChecks)
          .set({ 
            status: 'cancelled',
            notificationSequenceStatus: 'cancelled'
          })
          .where(eq(availabilityChecks.id, checkIds[0]));
        
        results = checkIds.map(id => ({ checkId: id, success: true, action: 'cancelled' }));
        break;

      case 'mark_expired':
        await db.update(availabilityChecks)
          .set({ 
            status: 'expired',
            notificationSequenceStatus: 'expired'
          })
          .where(eq(availabilityChecks.id, checkIds[0]));
        
        results = checkIds.map(id => ({ checkId: id, success: true, action: 'expired' }));
        break;

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({
      success: true,
      action,
      results,
      processed: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    });

  } catch (error) {
    console.error('Error performing bulk action:', error);
    res.status(500).json({ error: 'Failed to perform bulk action' });
  }
});

// GET /api/admin/available-talent - Get available talent for a project
router.get('/available-talent', async (req, res) => {
  try {
    if (!req.user?.role || !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const projectId = parseInt(req.query.projectId as string);
    const talentType = req.query.talentType as string || 'director';

    if (!projectId) {
      return res.status(400).json({ error: 'Project ID required' });
    }

    // Get project details
    const project = await db.select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (!project.length) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get existing availability checks for this project
    const existingChecks = await db.select({ directorId: availabilityChecks.directorId })
      .from(availabilityChecks)
      .where(eq(availabilityChecks.projectId, projectId));

    const excludeIds = existingChecks.map(c => c.directorId);

    // Get available talent (directors for now - expand for other talent types)
    let availableTalent = [];
    
    if (talentType === 'director') {
      availableTalent = await db.select({
        id: directorProfiles.id,
        userId: directorProfiles.userId,
        name: users.name,
        email: users.email,
        location: directorProfiles.location,
        dayRate: directorProfiles.dayRate,
        experience: directorProfiles.experienceLevel,
        profileImageUrl: users.profileImageUrl
      })
      .from(directorProfiles)
      .leftJoin(users, eq(directorProfiles.userId, users.id))
      .where(excludeIds.length ? 
        and(
          eq(directorProfiles.verified, true)
        ) : 
        and(
          eq(directorProfiles.verified, true)
        )
      )
      .limit(50);
    }

    res.json({
      project: project[0],
      availableTalent,
      talentType,
      existingChecksCount: existingChecks.length
    });

  } catch (error) {
    console.error('Error fetching available talent:', error);
    res.status(500).json({ error: 'Failed to fetch available talent' });
  }
});

// Helper function to calculate dashboard analytics
async function getDashboardAnalytics() {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Get counts for different statuses
  const [totalChecks] = await db.select({ count: count() }).from(availabilityChecks);
  
  const [pendingChecks] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(eq(availabilityChecks.status, 'pending'));

  const [interestedCount] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(eq(availabilityChecks.interestLevel, 'interested'));

  const [notInterestedCount] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(eq(availabilityChecks.interestLevel, 'not_interested'));

  const [noResponseCount] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(eq(availabilityChecks.interestLevel, 'no_response'));

  const [emailsOpenedCount] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(eq(availabilityChecks.emailOpenedAt, null));

  const [recentChecks] = await db.select({ count: count() })
    .from(availabilityChecks)
    .where(lt(availabilityChecks.createdAt, thirtyDaysAgo));

  return {
    total: totalChecks.count,
    pending: pendingChecks.count,
    interested: interestedCount.count,
    notInterested: notInterestedCount.count,
    noResponse: noResponseCount.count,
    emailOpenRate: totalChecks.count > 0 ? 
      ((totalChecks.count - emailsOpenedCount.count) / totalChecks.count * 100).toFixed(1) : '0',
    recentActivity: recentChecks.count,
    responseRate: totalChecks.count > 0 ? 
      (((interestedCount.count + notInterestedCount.count) / totalChecks.count) * 100).toFixed(1) : '0'
  };
}

export default router;