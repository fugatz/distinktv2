import { Router } from 'express';
import { OneSignalAvailabilityService } from '../services/onesignal-availability';
import { db } from '../db';
import { availabilityChecks } from '../../shared/schema';
import { and, eq, lt } from 'drizzle-orm';

const router = Router();

// GET /api/cron/availability-followups - Process follow-up reminders
// This endpoint should be called by a cron job every hour
router.get('/availability-followups', async (req, res) => {
  try {
    // Verify cron secret to prevent unauthorized calls
    const authHeader = req.headers.authorization;
    const expectedAuth = `Bearer ${process.env.CRON_SECRET || 'development-secret'}`;
    
    if (authHeader !== expectedAuth) {
      console.log('Unauthorized cron request:', authHeader);
      return res.status(401).json({ error: 'Unauthorized' });
    }

    console.log('Starting availability check follow-up processing...');

    // Initialize OneSignal service
    const oneSignalService = new OneSignalAvailabilityService();
    
    // Process follow-ups
    await oneSignalService.processFollowUps();

    // Also check for expired availability checks
    await markExpiredChecks();

    // Clean up old completed sequences (optional)
    await cleanupCompletedSequences();

    console.log('Follow-up processing completed successfully');

    res.json({
      success: true,
      message: 'Follow-ups processed successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error processing follow-ups:', error);
    res.status(500).json({ 
      error: 'Failed to process follow-ups',
      details: error.message 
    });
  }
});

// POST /api/cron/availability-followups - Manual trigger for testing
router.post('/availability-followups', async (req, res) => {
  try {
    // Allow admin users to manually trigger follow-ups for testing
    if (!req.user?.role || !['admin', 'manager'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    console.log('Manual follow-up processing triggered by:', req.user.email);

    const oneSignalService = new OneSignalAvailabilityService();
    await oneSignalService.processFollowUps();
    await markExpiredChecks();

    res.json({
      success: true,
      message: 'Follow-ups processed manually',
      triggeredBy: req.user.email,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in manual follow-up processing:', error);
    res.status(500).json({ 
      error: 'Failed to process follow-ups',
      details: error.message 
    });
  }
});

// Mark checks as expired if past deadline with no response
async function markExpiredChecks() {
  try {
    const now = new Date();
    
    const result = await db.update(availabilityChecks)
      .set({
        status: 'expired',
        notificationSequenceStatus: 'expired'
      })
      .where(
        and(
          eq(availabilityChecks.interestLevel, 'no_response'),
          lt(availabilityChecks.responseDeadline, now),
          eq(availabilityChecks.status, 'pending')
        )
      );

    console.log('Marked expired checks:', result);
  } catch (error) {
    console.error('Error marking expired checks:', error);
  }
}

// Clean up completed sequences older than 30 days (optional)
async function cleanupCompletedSequences() {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    // For now, just log the cleanup - in production you might want to 
    // archive old data or clean up notification logs
    console.log('Cleanup check for sequences older than:', thirtyDaysAgo.toISOString());
    
    // Optional: Remove old notification logs
    // await db.delete(availabilityNotificationLogs)
    //   .where(lt(availabilityNotificationLogs.createdAt, thirtyDaysAgo));
    
  } catch (error) {
    console.error('Error in cleanup:', error);
  }
}

export default router;

/* 
DEPLOYMENT NOTES:

1. Vercel Cron Configuration (vercel.json):
{
  "crons": [{
    "path": "/api/cron/availability-followups",
    "schedule": "0 * * * *"
  }]
}

2. External Cron Setup:
# Using cURL in a cron job (every hour)
0 * * * * curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://yourdomain.com/api/cron/availability-followups

3. Environment Variables:
CRON_SECRET=your-secure-random-secret

4. Monitoring:
- Use services like UptimeRobot or Cronitor to monitor the endpoint
- Set up alerts if the endpoint returns errors
- Check logs regularly for any issues

5. Testing:
- Use the POST endpoint with admin credentials to test manually
- Monitor the response and check database updates
- Verify emails are being sent correctly
*/