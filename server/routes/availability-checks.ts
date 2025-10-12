import { Router } from 'express';
import { dbWrapper } from '../db-wrapper.js';
import { 
  availabilityChecks,
  availabilityCheckEmails,
  users,
  directorProfiles,
  projects
} from '../../shared/schema.js';
import { eq, and, sql } from 'drizzle-orm';
import { OneSignalAvailabilityService } from '../services/onesignal-availability.js';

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

    // Fetch project details to get shoot dates
    const projectData = await dbWrapper.db.select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (projectData.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const project = projectData[0];

    const createdChecks = [];

    for (const talent of talentList) {
      try {
        // Check if availability check already exists
        const existingCheck = await dbWrapper.db.select()
          .from(availabilityChecks)
          .where(and(
            eq(availabilityChecks.projectId, projectId),
            eq(availabilityChecks.directorId, talent.id)
          ))
          .limit(1);

        if (existingCheck.length > 0) {
          console.log(`Availability check already exists for talent ${talent.id}`);
          continue;
        }

        // Create new availability check
        const [newCheck] = await dbWrapper.db.insert(availabilityChecks)
          .values({
            projectId,
            directorId: talent.id,
            role: talent.type || 'director',
            status: 'pending',
            interestLevel: 'no_response',
            requestSentAt: new Date(),
            responseDeadline: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours from now
            emailSent: false,
            talentDayRate: talent.dayRate,
            notificationSequenceStatus: 'pending'
          })
          .returning();

        createdChecks.push(newCheck);

        // Send availability check email via OneSignal
        try {
          const oneSignalService = new OneSignalAvailabilityService();
          await oneSignalService.sendAvailabilityCheckEmail(newCheck.id);
          console.log(`✅ Availability check email sent to ${talent.name} (${talent.email})`);
        } catch (emailError) {
          console.error(`❌ Failed to send email for talent ${talent.id}:`, emailError);
          // Update the check to indicate email failed
          await dbWrapper.db.update(availabilityChecks)
            .set({ emailSent: false, notificationSequenceStatus: 'failed' })
            .where(eq(availabilityChecks.id, newCheck.id));
        }

      } catch (checkError) {
        console.error(`Failed to create check for talent ${talent.id}:`, checkError);
      }
    }

    // All emails are sent individually above with proper error handling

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

    const checkData = await dbWrapper.db.select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.id, checkId))
      .limit(1);

    if (checkData.length === 0) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    const check = checkData[0];

    // Get project details
    const projectData = await dbWrapper.db.select()
      .from(projects)
      .where(eq(projects.id, check.projectId))
      .limit(1);

    // Get talent details
    const talentData = await dbWrapper.db.select()
      .from(directorProfiles)
      .where(eq(directorProfiles.id, check.directorId))
      .limit(1);

    res.json({
      check,
      project: projectData[0] || null,
      talent: talentData[0] || null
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
    const [updatedCheck] = await dbWrapper.db.update(availabilityChecks)
      .set({
        interestLevel: response.interested ? 'interested' : 'not_interested',
        responseReceivedAt: new Date(),
        directorResponse: response.message,
        declineReason: response.declineReason,
        declineReasonDetails: response.declineReasonDetails,
        locationAccepted: response.locationAccepted,
        rateAccepted: response.rateAccepted,
        legalEligibilityConfirmed: response.legalEligibilityConfirmed,
        status: response.interested ? 'available' : 'unavailable',
        formSubmittedAt: new Date(),
        notificationSequenceStatus: 'completed'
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
        updateData.notificationOpens = sql`${availabilityChecks.notificationOpens} + 1`;
        break;
      case 'clicked':
        updateData.emailClickedAt = new Date(timestamp);
        updateData.notificationClicks = sql`${availabilityChecks.notificationClicks} + 1`;
        break;
    }

    if (Object.keys(updateData).length > 0) {
      await dbWrapper.db.update(availabilityChecks)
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