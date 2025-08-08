// app/api/availability-response/[token]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { availabilityChecks } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import jwt from 'jsonwebtoken';

interface ResponseFormData {
  interestedStatus: 'interested' | 'not_interested';
  locationAccepted?: boolean;
  legalEligibilityConfirmed?: boolean;
  rateAccepted?: boolean;
  availableFrom?: string;
  availableTo?: string;
  partialAvailability?: boolean;
  declineReason?: string;
  declineReasonDetails?: string;
  availabilityNotes?: string;
}

// GET /api/availability-response/[token]
// Returns the availability check data for the response form
export async function GET(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    // Verify and decode token
    const decoded = jwt.verify(params.token, process.env.JWT_SECRET!) as {
      availabilityCheckId: number;
    };

    // Get availability check with project details
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, decoded.availabilityCheckId),
      with: {
        project: true,
        directorProfile: {
          with: {
            user: true
          }
        }
      }
    });

    if (!check) {
      return new NextResponse('Availability check not found', { status: 404 });
    }

    // Don't allow responses after deadline
    if (check.responseDeadline && new Date() > check.responseDeadline) {
      return NextResponse.json({
        error: 'Response deadline has passed',
        expired: true
      }, { status: 410 });
    }

    // Don't allow duplicate responses
    if (check.interestedStatus !== 'no_response') {
      return NextResponse.json({
        error: 'You have already responded to this opportunity',
        alreadyResponded: true,
        status: check.interestedStatus
      }, { status: 409 });
    }

    // Return sanitized data for the form
    return NextResponse.json({
      id: check.id,
      project: {
        title: check.project.title,
        description: check.project.description,
        clientName: check.project.clientName,
        shootDates: check.project.shootDates,
        location: check.workLocation,
        country: check.workCountry,
        city: check.workCity,
        duration: check.project.duration,
        thumbnailUrl: check.project.thumbnailUrl
      },
      talent: {
        name: check.directorProfile.user.name,
        email: check.directorProfile.user.email
      },
      rates: {
        gross: check.grossRate,
        net: check.netRate,
        platformCommission: check.platformCommission,
        currency: 'USD'
      },
      requirements: {
        requiresWorkAuthorization: check.requiresWorkAuthorization,
        workCountry: check.workCountry
      },
      responseDeadline: check.responseDeadline
    });

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return new NextResponse('Link has expired', { status: 410 });
    }
    console.error('Error fetching availability check:', error);
    return new NextResponse('Invalid or expired link', { status: 400 });
  }
}

// POST /api/availability-response/[token]
// Process the talent's response
export async function POST(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    // Verify and decode token
    const decoded = jwt.verify(params.token, process.env.JWT_SECRET!) as {
      availabilityCheckId: number;
    };

    const formData: ResponseFormData = await req.json();

    // Get current check status
    const currentCheck = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, decoded.availabilityCheckId)
    });

    if (!currentCheck) {
      return new NextResponse('Availability check not found', { status: 404 });
    }

    if (currentCheck.interestedStatus !== 'no_response') {
      return new NextResponse('Already responded', { status: 409 });
    }

    // Update availability check with response
    const updateData: any = {
      interestedStatus: formData.interestedStatus,
      responseReceivedAt: new Date(),
      formSubmittedAt: new Date(),
      notificationSequenceStatus: 'completed', // Stop follow-ups
      status: formData.interestedStatus === 'interested' ? 'available' : 'unavailable'
    };

    // Add conditional fields based on response
    if (formData.interestedStatus === 'interested') {
      updateData.locationAccepted = formData.locationAccepted || false;
      updateData.legalEligibilityConfirmed = formData.legalEligibilityConfirmed || false;
      updateData.rateAccepted = formData.rateAccepted || false;
      updateData.availableFrom = formData.availableFrom ? new Date(formData.availableFrom) : null;
      updateData.availableTo = formData.availableTo ? new Date(formData.availableTo) : null;
      updateData.partialAvailability = formData.partialAvailability || false;
      updateData.availabilityNotes = formData.availabilityNotes;
    } else {
      updateData.declineReason = formData.declineReason;
      updateData.declineReasonDetails = formData.declineReasonDetails;
      updateData.availabilityNotes = formData.availabilityNotes;
    }

    const [updatedCheck] = await db.update(availabilityChecks)
      .set(updateData)
      .where(eq(availabilityChecks.id, decoded.availabilityCheckId))
      .returning();

    // Send confirmation notification via OneSignal
    await sendResponseConfirmation(updatedCheck);

    // Update project analytics
    await updateProjectAnalytics(currentCheck.projectId);

    return NextResponse.json({
      success: true,
      message: formData.interestedStatus === 'interested' 
        ? 'Thank you for your interest! The client will review all responses and get back to you soon.'
        : 'Thank you for letting us know. We\'ll keep you in mind for future opportunities.',
      status: updatedCheck.interestedStatus
    });

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return new NextResponse('Link has expired', { status: 410 });
    }
    console.error('Error processing response:', error);
    return new NextResponse('Failed to process response', { status: 500 });
  }
}

// Send confirmation notification
async function sendResponseConfirmation(check: any) {
  // This would send a confirmation email/notification via OneSignal
  // Implementation depends on your notification preferences
  console.log('Sending response confirmation for check:', check.id);
}

// Update project-level analytics
async function updateProjectAnalytics(projectId: number) {
  // Aggregate all availability check data for the project
  const checks = await db.query.availabilityChecks.findMany({
    where: eq(availabilityChecks.projectId, projectId)
  });

  // Calculate and store analytics
  // This could be stored in a separate analytics table or cache
  console.log('Updating analytics for project:', projectId);
}