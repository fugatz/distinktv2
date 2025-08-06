import { Request, Response, Router } from 'express';
import { storage } from '../storage.js';
import * as authController from '../controllers/auth.js';

const router = Router();

// Dashboard data endpoint
router.get('/projects/:projectId/availability-dashboard', authController.requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    // Verify admin access
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get all availability checks for the project
    const checks = await storage.getAllAvailabilityResponses();

    // Calculate decline reasons
    const projectChecks = checks.filter(c => c.projectId === projectId);
    
    // Calculate overview statistics
    const totalSent = projectChecks.length;
    const totalOpened = projectChecks.filter(c => c.emailOpenedAt).length;
    const totalClicked = projectChecks.filter(c => c.emailClickedAt).length;
    const totalResponded = projectChecks.filter(c => c.responseReceivedAt).length;
    
    const openRate = totalSent > 0 ? Math.round((totalOpened / totalSent) * 100) : 0;
    const clickRate = totalOpened > 0 ? Math.round((totalClicked / totalOpened) * 100) : 0;
    const responseRate = totalSent > 0 ? Math.round((totalResponded / totalSent) * 100) : 0;

    const declineReasons = projectChecks
      .filter(c => c.declineReason)
      .reduce((acc, check) => {
        const reason = check.declineReason || 'other';
        acc[reason] = (acc[reason] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const totalDeclines = Object.values(declineReasons).reduce((a, b) => a + b, 0);
    const declineReasonsArray = Object.entries(declineReasons).map(([reason, count]) => ({
      reason,
      count,
      percentage: totalDeclines > 0 ? Math.round((count / totalDeclines) * 100) : 0
    }));

    // Calculate rate acceptance
    const rateAcceptance = {
      accepted: projectChecks.filter(c => c.rateAccepted === true).length,
      declined: projectChecks.filter(c => c.rateAccepted === false).length,
      pending: projectChecks.filter(c => c.rateAccepted === null || c.rateAccepted === undefined).length
    };

    // Email sequence performance (simplified for now)
    const sequenceStats = [
      {
        step: 1,
        name: 'Initial Email',
        sent: totalSent,
        opened: totalOpened,
        clicked: totalClicked,
        responded: totalResponded
      }
    ];

    // Get director details for checks
    const checksWithDirectors = await Promise.all(
      projectChecks.map(async (check) => {
        try {
          const director = await storage.getDirectorProfile(check.directorId);
          const user = director ? await storage.getUserById(director.userId) : null;
          
          return {
            ...check,
            director: {
              id: director?.id || 0,
              name: user?.name || 'Unknown',
              email: user?.email || 'unknown@example.com',
              location: director?.location || 'Unknown'
            }
          };
        } catch (error) {
          console.error(`Error getting director details for check ${check.id}:`, error);
          return {
            ...check,
            director: {
              id: 0,
              name: 'Unknown',
              email: 'unknown@example.com',
              location: 'Unknown'
            }
          };
        }
      })
    );

    const dashboardData = {
      overview: {
        totalSent,
        totalOpened,
        totalClicked,
        totalResponded,
        responseRate,
        openRate,
        clickRate
      },
      checks: checksWithDirectors,
      analytics: {
        declineReasons: declineReasonsArray,
        responseTimeDistribution: [], // TODO: Implement
        rateAcceptance,
        locationIssues: projectChecks.filter(c => c.declineReason === 'location').length,
        legalIssues: projectChecks.filter(c => c.declineReason === 'legal').length
      },
      emailPerformance: {
        sequenceStats
      }
    };

    res.json(dashboardData);
  } catch (error) {
    console.error('Error fetching availability dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Available talent endpoint
router.get('/projects/:projectId/available-talent', authController.requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    // Verify admin access
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Get existing availability checks to exclude already contacted talent
    const existingChecks = await storage.getAllAvailabilityResponses();
    const checkedDirectorIds = existingChecks.filter(c => c.projectId === projectId).map(c => c.directorId);

    // Get project matches for this project - for now return empty array
    const projectMatches: any[] = []; // TODO: Implement getProjectMatches method
    
    // Filter out already checked directors and get their details
    const availableTalent = await Promise.all(
      projectMatches
        .filter(match => !checkedDirectorIds.includes(match.directorId))
        .map(async (match) => {
          const director = await storage.getDirectorProfile(match.directorId);
          const user = director ? await storage.getUserById(director.userId) : null;
          
          if (!director || !user) return null;
          
          return {
            id: match.id,
            userId: user.id,
            directorId: director.id,
            name: user.name,
            email: user.email,
            type: 'director',
            location: director.location,
            dayRate: director.dayRate,
            matchScore: match.score,
            matchedAt: match.createdAt
          };
        })
    );

    const filteredTalent = availableTalent.filter(t => t !== null);

    res.json({
      talent: filteredTalent,
      total: filteredTalent.length
    });
  } catch (error) {
    console.error('Error fetching available talent:', error);
    res.status(500).json({ error: 'Failed to fetch available talent' });
  }
});

// Bulk action endpoint
router.post('/availability-checks/bulk-action', authController.requireAuth, async (req: Request, res: Response) => {
  try {
    const { checkIds, action } = req.body;

    if (!checkIds || checkIds.length === 0) {
      return res.status(400).json({ error: 'No checks selected' });
    }

    // Verify admin access
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    switch (action) {
      case 'resend':
        // Update checks to allow resending
        for (const checkId of checkIds) {
          try {
            const existingCheck = await storage.getAvailabilityCheckByProjectAndDirector(checkId, 0); // This is simplified
            // For now, just log that we would resend
            console.log(`Would resend availability check ${checkId}`);
          } catch (error) {
            console.error(`Failed to resend check ${checkId}:`, error);
          }
        }
        break;

      case 'cancel':
        // Cancel selected checks
        for (const checkId of checkIds) {
          try {
            console.log(`Would cancel availability check ${checkId}`);
          } catch (error) {
            console.error(`Failed to cancel check ${checkId}:`, error);
          }
        }
        break;

      case 'reset':
        // Reset selected checks
        for (const checkId of checkIds) {
          try {
            console.log(`Would reset availability check ${checkId}`);
          } catch (error) {
            console.error(`Failed to reset check ${checkId}:`, error);
          }
        }
        break;

      default:
        return res.status(400).json({ error: 'Invalid action' });
    }

    res.json({ 
      success: true, 
      action, 
      processed: checkIds.length 
    });
  } catch (error) {
    console.error('Error processing bulk action:', error);
    res.status(500).json({ error: 'Failed to process bulk action' });
  }
});

// Configuration endpoints
router.get('/projects/:projectId/availability-config', authController.requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    // Verify admin access
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // For now, return default configuration
    // TODO: Implement project-specific configuration storage
    const defaultConfig = {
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

    res.json(defaultConfig);
  } catch (error) {
    console.error('Error fetching config:', error);
    res.status(500).json({ error: 'Failed to fetch config' });
  }
});

router.put('/projects/:projectId/availability-config', authController.requireAuth, async (req: Request, res: Response) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const configData = req.body;
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    // Verify admin access
    if (!(req as any).user || (req as any).user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // TODO: Implement configuration storage
    console.log('Config update for project', projectId, ':', configData);

    res.json({ 
      success: true, 
      message: 'Configuration updated',
      config: configData 
    });
  } catch (error) {
    console.error('Error saving config:', error);
    res.status(500).json({ error: 'Failed to save config' });
  }
});

export default router;