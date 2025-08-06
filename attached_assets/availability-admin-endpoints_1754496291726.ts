// app/api/admin/projects/[projectId]/available-talent/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { 
  availabilityChecks, 
  projectMatches,
  directorProfiles,
  users 
} from '@/lib/db/schema';
import { eq, and, notInArray, sql } from 'drizzle-orm';

export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role?.includes('admin')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const projectId = parseInt(params.projectId);

    // Get all talent from project matches that haven't been sent availability checks yet
    const existingChecks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, projectId),
      columns: {
        directorId: true
      }
    });

    const checkedTalentIds = existingChecks.map(c => c.directorId);

    // Get matched talent that hasn't been checked
    const availableTalent = await db
      .select({
        id: projectMatches.id,
        userId: directorProfiles.userId,
        directorId: directorProfiles.id,
        name: users.name,
        email: users.email,
        type: sql<string>`'director'`,
        location: directorProfiles.location,
        dayRate: directorProfiles.dayRate,
        matchScore: projectMatches.score,
        matchedAt: projectMatches.createdAt
      })
      .from(projectMatches)
      .innerJoin(directorProfiles, eq(projectMatches.directorId, directorProfiles.id))
      .innerJoin(users, eq(directorProfiles.userId, users.id))
      .where(
        and(
          eq(projectMatches.projectId, projectId),
          checkedTalentIds.length > 0 
            ? notInArray(projectMatches.directorId, checkedTalentIds)
            : undefined
        )
      )
      .orderBy(sql`${projectMatches.score} DESC`);

    return NextResponse.json({
      talent: availableTalent,
      total: availableTalent.length
    });

  } catch (error) {
    console.error('Error fetching available talent:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to fetch available talent' }), 
      { status: 500 }
    );
  }
}

// app/api/admin/availability-checks/bulk-action/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { availabilityChecks } from '@/lib/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { OneSignalAvailabilityExtension } from '@/lib/services/onesignal-availability-extension';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role?.includes('admin')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { checkIds, action } = await req.json();

    if (!checkIds || checkIds.length === 0) {
      return new NextResponse('No checks selected', { status: 400 });
    }

    const oneSignal = new OneSignalAvailabilityExtension();

    switch (action) {
      case 'resend':
        // Resend emails for selected checks
        for (const checkId of checkIds) {
          try {
            await oneSignal.sendAvailabilityCheckEmail(checkId);
            
            // Update the check record
            await db.update(availabilityChecks)
              .set({
                emailSent: true,
                requestSentAt: new Date(),
                lastNotificationSentAt: new Date(),
                notificationSequenceStatus: 'in_progress'
              })
              .where(eq(availabilityChecks.id, checkId));
          } catch (error) {
            console.error(`Failed to resend email for check ${checkId}:`, error);
          }
        }
        break;

      case 'cancel':
        // Cancel selected checks
        await db.update(availabilityChecks)
          .set({
            status: 'cancelled',
            notificationSequenceStatus: 'cancelled'
          })
          .where(inArray(availabilityChecks.id, checkIds));
        break;

      case 'reset':
        // Reset selected checks to pending
        await db.update(availabilityChecks)
          .set({
            interestedStatus: 'no_response',
            responseReceivedAt: null,
            emailOpenedAt: null,
            emailClickedAt: null,
            notificationOpens: 0,
            notificationClicks: 0,
            notificationSequenceStatus: 'pending'
          })
          .where(inArray(availabilityChecks.id, checkIds));
        break;

      default:
        return new NextResponse('Invalid action', { status: 400 });
    }

    return NextResponse.json({ success: true, action, processed: checkIds.length });

  } catch (error) {
    console.error('Error processing bulk action:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to process bulk action' }), 
      { status: 500 }
    );
  }
}

// app/api/admin/projects/[projectId]/availability-config/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { availabilityCheckConfig } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role?.includes('admin')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const projectId = parseInt(params.projectId);

    const config = await db.query.availabilityCheckConfig.findFirst({
      where: eq(availabilityCheckConfig.projectId, projectId)
    });

    return NextResponse.json(config || getDefaultConfig());

  } catch (error) {
    console.error('Error fetching config:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to fetch config' }), 
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.role?.includes('admin')) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const projectId = parseInt(params.projectId);
    const configData = await req.json();

    // Upsert configuration
    const [config] = await db.insert(availabilityCheckConfig)
      .values({
        projectId,
        ...configData,
        createdBy: session.user.id,
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: availabilityCheckConfig.projectId,
        set: {
          ...configData,
          updatedAt: new Date()
        }
      })
      .returning();

    return NextResponse.json(config);

  } catch (error) {
    console.error('Error saving config:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to save config' }), 
      { status: 500 }
    );
  }
}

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