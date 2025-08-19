import { Router } from 'express';
import { db } from '../db.js';
import { 
  availabilityChecks,
  availabilityCheckEmails,
  users,
  directorProfiles
} from '../../shared/schema.js';
import { eq, and } from 'drizzle-orm';

const router = Router();

// POST /api/projects/:projectId/availability-checks
// Create availability checks for selected talent
router.post('/projects/:projectId/availability-checks', async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const { talentList } = req.body;

    if (!talentList || talentList.length === 0) {
      return res.status(400).json({ error: 'No talent selected' });
    }

    const createdChecks = [];

    for (const talent of talentList) {
      try {
        // Check if availability check already exists
        const existingCheck = await db.query.availabilityChecks.findFirst({
          where: and(
            eq(availabilityChecks.projectId, projectId),
            eq(availabilityChecks.directorId, talent.id)
          )
        });

        if (existingCheck) {
          console.log(`Availability check already exists for talent ${talent.id}`);
          continue;
        }

        // Create new availability check
        const [newCheck] = await db.insert(availabilityChecks)
          .values({
            projectId,
            directorId: talent.id,
            role: talent.type || 'director',
            status: 'pending',
            interestedStatus: 'no_response',
            requestSentAt: new Date(),
            responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours from now
            emailSent: false,
            talentDayRate: talent.dayRate,
            // Add other fields as needed
          })
          .returning();

        createdChecks.push(newCheck);

        // TODO: Send actual email via OneSignal
        console.log(`Created availability check for ${talent.name} (${talent.email})`);

      } catch (checkError) {
        console.error(`Failed to create check for talent ${talent.id}:`, checkError);
      }
    }

    // TODO: Trigger OneSignal email sequence
    // await sendAvailabilityCheckEmails(createdChecks);

    res.json({
      success: true,
      created: createdChecks.length,
      checks: createdChecks
    });

  } catch (error) {
    console.error('Error creating availability checks:', error);
    res.status(500).json({ error: 'Failed to create availability checks' });
  }
});

// GET /api/availability-checks/:checkId/response-form
// Get availability check details for response form
router.get('/availability-checks/:checkId/response-form', async (req, res) => {
  try {
    const checkId = parseInt(req.params.checkId);

    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, checkId),
      with: {
        // Add relations as needed
      }
    });

    if (!check) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    // Get project details, talent details, etc.
    // This would be used by the response form UI

    res.json({
      check,
      // Add other form data as needed
    });

  } catch (error) {
    console.error('Error fetching response form data:', error);
    res.status(500).json({ error: 'Failed to fetch response form data' });
  }
});

// POST /api/availability-checks/:checkId/response
// Submit availability check response
router.post('/availability-checks/:checkId/response', async (req, res) => {
  try {
    const checkId = parseInt(req.params.checkId);
    const response = req.body;

    // Update availability check with response
    const [updatedCheck] = await db.update(availabilityChecks)
      .set({
        interestedStatus: response.interested ? 'interested' : 'not_interested',
        responseReceivedAt: new Date(),
        directorResponse: response.message,
        declineReason: response.declineReason,
        declineReasonDetails: response.declineReasonDetails,
        locationAccepted: response.locationAccepted,
        rateAccepted: response.rateAccepted,
        legalEligibilityConfirmed: response.legalEligibilityConfirmed,
        // Map other response fields as needed
        status: response.interested ? 'available' : 'unavailable',
        formSubmittedAt: new Date()
      })
      .where(eq(availabilityChecks.id, checkId))
      .returning();

    // TODO: Send confirmation email/notification
    // TODO: Update analytics

    res.json({
      success: true,
      check: updatedCheck
    });

  } catch (error) {
    console.error('Error submitting response:', error);
    res.status(500).json({ error: 'Failed to submit response' });
  }
});

// PUT /api/availability-checks/:checkId/track-email
// Track email open/click events (webhook endpoint for email providers)
router.put('/availability-checks/:checkId/track-email', async (req, res) => {
  try {
    const checkId = parseInt(req.params.checkId);
    const { event, timestamp } = req.body;

    const updateData: any = {};

    switch (event) {
      case 'opened':
        updateData.emailOpenedAt = new Date(timestamp);
        updateData.notificationOpens = db.sql`${availabilityChecks.notificationOpens} + 1`;
        break;
      case 'clicked':
        updateData.emailClickedAt = new Date(timestamp);
        updateData.notificationClicks = db.sql`${availabilityChecks.notificationClicks} + 1`;
        break;
    }

    if (Object.keys(updateData).length > 0) {
      await db.update(availabilityChecks)
        .set(updateData)
        .where(eq(availabilityChecks.id, checkId));
    }

    res.json({ success: true });

  } catch (error) {
    console.error('Error tracking email event:', error);
    res.status(500).json({ error: 'Failed to track email event' });
  }
});

export default router;