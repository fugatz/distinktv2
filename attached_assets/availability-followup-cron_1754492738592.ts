// app/api/cron/availability-followups/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { OneSignalAvailabilityService } from '@/lib/services/onesignal-availability.service';
import { db } from '@/lib/db';
import { availabilityChecks } from '@/lib/db/schema';
import { and, eq, lt, gte } from 'drizzle-orm';

// This endpoint should be called by a cron job every hour
// Can use Vercel Cron, AWS EventBridge, or any external cron service

export async function GET(req: NextRequest) {
  try {
    // Verify cron secret to prevent unauthorized calls
    const authHeader = req.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    console.log('Starting availability check follow-up processing...');

    // Initialize OneSignal service
    const oneSignalService = new OneSignalAvailabilityService();
    
    // Process follow-ups
    await oneSignalService.processFollowUps();

    // Also check for expired availability checks
    await markExpiredChecks();

    // Clean up old completed sequences
    await cleanupCompletedSequences();

    return NextResponse.json({
      success: true,
      message: 'Follow-ups processed successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error processing follow-ups:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to process follow-ups' }), 
      { status: 500 }
    );
  }
}

// Mark checks as expired if past deadline with no response
async function markExpiredChecks() {
  const now = new Date();
  
  await db.update(availabilityChecks)
    .set({
      status: 'expired',
      notificationSequenceStatus: 'expired'
    })
    .where(
      and(
        eq(availabilityChecks.interestedStatus, 'no_response'),
        lt(availabilityChecks.responseDeadline, now)
      )
    );
}

// Clean up completed sequences older than 30 days
async function cleanupCompletedSequences() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  // This is optional - you may want to keep all data for analytics
  console.log('Cleaning up old completed sequences...');
}

// Example Vercel cron configuration (vercel.json):
/*
{
  "crons": [{
    "path": "/api/cron/availability-followups",
    "schedule": "0 * * * *"  // Every hour
  }]
}
*/

// Example external cron setup:
/*
# Using cURL in a cron job
0 * * * * curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://yourdomain.com/api/cron/availability-followups

# Using a monitoring service like UptimeRobot or Cronitor
Configure a monitor to hit the endpoint every hour with the proper authorization header
*/