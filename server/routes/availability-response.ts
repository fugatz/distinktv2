import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { availabilityChecks, projects, users, directorProfiles } from '../../shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

// GET /api/availability-response/:token - Get availability check data for response form
router.get('/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    // Verify and decode JWT token
    let decoded: any;
    try {
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET environment variable is not configured');
      }
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ 
        error: 'Invalid or expired response link',
        expired: true 
      });
    }

    const availabilityCheckId = decoded.availabilityCheckId;

    // Get availability check with related data
    const checkData = await db.select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.id, availabilityCheckId))
      .limit(1);

    if (!checkData.length) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    const check = checkData[0];

    // Check if already responded
    if (check.interestLevel && check.interestLevel !== 'no_response') {
      return res.status(400).json({ 
        error: 'You have already responded to this opportunity',
        alreadyResponded: true,
        status: check.interestLevel
      });
    }

    // Check if expired
    if (check.responseDeadline && new Date() > check.responseDeadline) {
      return res.status(400).json({ 
        error: 'This opportunity has expired',
        expired: true 
      });
    }

    // Get project data
    const projectData = await db.select()
      .from(projects)
      .where(eq(projects.id, check.projectId))
      .limit(1);

    // Get talent data
    const talentData = await db.select()
      .from(directorProfiles)
      .leftJoin(users, eq(directorProfiles.userId, users.id))
      .where(eq(directorProfiles.id, check.directorId))
      .limit(1);

    if (!projectData.length || !talentData.length) {
      return res.status(404).json({ error: 'Project or talent data not found' });
    }

    const project = projectData[0];
    const talent = {
      ...talentData[0].director_profiles,
      user: talentData[0].users
    };

    // Format response data
    const responseData = {
      availabilityCheck: {
        id: check.id,
        status: check.status,
        responseDeadline: check.responseDeadline
      },
      project: {
        title: project.title,
        description: project.description,
        location: check.workLocation || project.location,
        country: check.workCountry || 'TBD',
        city: check.workCity || 'TBD',
        shootDates: 'Dates TBD',
        clientName: 'Client'
      },
      rates: {
        gross: check.grossRate || 0,
        net: check.netRate || 0,
        platformCommission: check.platformCommission || 1000 // 10% in basis points
      },
      requirements: {
        requiresWorkAuthorization: check.requiresWorkAuthorization || false,
        workCountry: check.workCountry || 'US',
        travelRequired: check.travelRequired || false
      },
      talent: {
        name: talent.user?.name || 'Talent',
        email: talent.user?.email
      }
    };

    res.json(responseData);

  } catch (error) {
    console.error('Error fetching availability check data:', error);
    res.status(500).json({ error: 'Failed to fetch availability check data' });
  }
});

// POST /api/availability-response/:token - Submit availability response
router.post('/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const {
      interestedStatus,
      locationAccepted,
      legalEligibilityConfirmed,
      rateAccepted,
      availableFrom,
      availableTo,
      partialAvailability,
      declineReason,
      declineReasonDetails,
      availabilityNotes
    } = req.body;

    // Verify and decode JWT token
    let decoded: any;
    try {
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET environment variable is not configured');
      }
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ 
        error: 'Invalid or expired response link' 
      });
    }

    const availabilityCheckId = decoded.availabilityCheckId;

    // Get availability check
    const checkData = await db.select()
      .from(availabilityChecks)
      .where(eq(availabilityChecks.id, availabilityCheckId))
      .limit(1);

    if (!checkData.length) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    const check = checkData[0];

    // Check if already responded
    if (check.interestLevel && check.interestLevel !== 'no_response') {
      return res.status(400).json({ 
        error: 'You have already responded to this opportunity' 
      });
    }

    // Check if expired
    if (check.responseDeadline && new Date() > check.responseDeadline) {
      return res.status(400).json({ 
        error: 'This opportunity has expired' 
      });
    }

    // Validate required fields based on interest status
    if (!interestedStatus || !['interested', 'not_interested'].includes(interestedStatus)) {
      return res.status(400).json({ error: 'Valid interest status required' });
    }

    // Calculate response time
    const responseTime = check.requestSentAt ? 
      Math.round((Date.now() - check.requestSentAt.getTime()) / (1000 * 60 * 60)) : null;

    // Update availability check
    const updates: any = {
      interestLevel: interestedStatus,
      responseReceivedAt: new Date(),
      responseTime,
      status: interestedStatus === 'interested' ? 'available' : 'unavailable',
      notificationSequenceStatus: 'completed',
      formSubmittedAt: new Date()
    };

    if (interestedStatus === 'interested') {
      updates.locationAccepted = locationAccepted || false;
      updates.legalEligibilityConfirmed = legalEligibilityConfirmed || false;
      updates.rateAccepted = rateAccepted || false;
      updates.availableFrom = availableFrom ? new Date(availableFrom) : null;
      updates.availableTo = availableTo ? new Date(availableTo) : null;
      updates.partialAvailability = partialAvailability || false;
      updates.availabilityNotes = availabilityNotes || null;
      updates.interestConfirmedAt = new Date();
    } else {
      updates.declineReason = declineReason || null;
      updates.declineReasonDetails = declineReasonDetails || null;
    }

    await db.update(availabilityChecks)
      .set(updates)
      .where(eq(availabilityChecks.id, availabilityCheckId));

    res.json({
      success: true,
      message: interestedStatus === 'interested' ? 
        'Thank you for your interest! The client will review all responses.' :
        'Thank you for your response. We\'ll keep you in mind for future opportunities.',
      interestedStatus
    });

  } catch (error) {
    console.error('Error submitting availability response:', error);
    res.status(500).json({ error: 'Failed to submit response' });
  }
});

export default router;