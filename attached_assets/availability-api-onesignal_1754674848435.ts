// app/api/projects/[projectId]/availability-checks/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { availabilityChecks, projects, users, directorProfiles } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { OneSignalAvailabilityService } from '@/lib/services/onesignal-availability.service';

interface TalentInput {
  id: number;
  type: 'director' | 'photographer' | 'editor' | 'creator';
  email: string;
  name: string;
  dayRate?: number;
}

// POST /api/projects/[projectId]/availability-checks
export async function POST(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const projectId = parseInt(params.projectId);
    const { talentList }: { talentList: TalentInput[] } = await req.json();

    // Verify user has access to this project
    const project = await db.query.projects.findFirst({
      where: and(
        eq(projects.id, projectId),
        eq(projects.userId, session.user.id)
      )
    });

    if (!project) {
      return new NextResponse('Project not found or access denied', { status: 404 });
    }

    // Initialize OneSignal service
    const oneSignalService = new OneSignalAvailabilityService();
    
    // Create availability checks for each talent
    const createdChecks = [];
    const emailResults = [];

    for (const talent of talentList) {
      try {
        // Get talent profile based on type
        const talentProfile = await getTalentProfile(talent.id, talent.type);
        if (!talentProfile) continue;

        // Calculate rates
        const grossRate = talent.dayRate || project.budgetPerDay || 0;
        const platformCommission = 1000; // 10% in basis points
        const netRate = Math.round(grossRate * (1 - platformCommission / 10000));

        // Check if work authorization is required
        const requiresWorkAuth = ['US', 'GB', 'CA', 'AU'].includes(project.country || 'US');

        // Create availability check record
        const [check] = await db.insert(availabilityChecks).values({
          projectId,
          directorId: talentProfile.id, // This will be genericized to talentId
          role: talent.type,
          status: 'pending',
          workLocation: project.location,
          workCountry: project.country,
          workCity: project.city,
          requiresWorkAuthorization: requiresWorkAuth,
          grossRate,
          platformCommission,
          netRate,
          talentDayRate: talent.dayRate,
          responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
          message: project.additionalNotes
        }).returning();

        createdChecks.push(check);

        // Send email via OneSignal
        const emailResult = await oneSignalService.sendAvailabilityCheckEmail(check.id);
        emailResults.push({
          checkId: check.id,
          talentId: talent.id,
          success: true,
          onesignalId: emailResult.id
        });

      } catch (error) {
        console.error(`Error processing talent ${talent.id}:`, error);
        emailResults.push({
          talentId: talent.id,
          success: false,
          error: error.message
        });
      }
    }

    return NextResponse.json({
      success: true,
      checksCreated: createdChecks.length,
      emailResults,
      message: `Successfully sent ${emailResults.filter(r => r.success).length} availability checks`
    });

  } catch (error) {
    console.error('Error creating availability checks:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to create availability checks' }), 
      { status: 500 }
    );
  }
}

// GET /api/projects/[projectId]/availability-checks
export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const projectId = parseInt(params.projectId);

    // Get all availability checks for the project with analytics
    const checks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, projectId),
      with: {
        directorProfile: {
          with: {
            user: true
          }
        }
      }
    });

    // Calculate analytics
    const analytics = {
      totalSent: checks.length,
      responded: checks.filter(c => c.interestedStatus !== 'no_response').length,
      interested: checks.filter(c => c.interestedStatus === 'interested').length,
      notInterested: checks.filter(c => c.interestedStatus === 'not_interested').length,
      noResponse: checks.filter(c => c.interestedStatus === 'no_response').length,
      emailsOpened: checks.filter(c => c.emailOpenedAt).length,
      emailsClicked: checks.filter(c => c.emailClickedAt).length,
      avgResponseTime: calculateAvgResponseTime(checks),
      declineReasons: aggregateDeclineReasons(checks),
      rateAcceptance: checks.filter(c => c.rateAccepted).length / checks.length * 100
    };

    return NextResponse.json({
      checks,
      analytics
    });

  } catch (error) {
    console.error('Error fetching availability checks:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to fetch availability checks' }), 
      { status: 500 }
    );
  }
}

// Helper functions
async function getTalentProfile(userId: number, type: string) {
  // This will be expanded to support all talent types
  // For now, using directorProfiles as example
  if (type === 'director') {
    return await db.query.directorProfiles.findFirst({
      where: eq(directorProfiles.userId, userId)
    });
  }
  // Add other talent types here
  return null;
}

function calculateAvgResponseTime(checks: any[]): number {
  const respondedChecks = checks.filter(c => c.responseReceivedAt);
  if (respondedChecks.length === 0) return 0;
  
  const totalHours = respondedChecks.reduce((sum, check) => {
    const hours = (check.responseReceivedAt.getTime() - check.requestSentAt.getTime()) / (1000 * 60 * 60);
    return sum + hours;
  }, 0);
  
  return Math.round(totalHours / respondedChecks.length);
}

function aggregateDeclineReasons(checks: any[]): Record<string, number> {
  const reasons: Record<string, number> = {
    location: 0,
    rate: 0,
    timing: 0,
    legal: 0,
    availability: 0,
    project_fit: 0,
    other: 0
  };
  
  checks.forEach(check => {
    if (check.declineReason) {
      reasons[check.declineReason]++;
    }
  });
  
  return reasons;
}