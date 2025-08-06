import express from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { availabilityChecks, projects, users } from '../../shared/schema';
import { eq, sql } from 'drizzle-orm';

const router = express.Router();

// GET /api/availability-response/:token - Fetch availability check data for response form
router.get('/:token', async (req, res) => {
  try {
    const { token } = req.params;
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as {
      availabilityCheckId: number;
    };
    
    // Fetch availability check data
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, decoded.availabilityCheckId),
      with: {
        project: true,
        // Include related user data based on talentType or directorId
      }
    });
    
    if (!check) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    // Get the talent user data - for now we'll use the directorId field
    // This will be updated to support all talent types
    let talentUser = null;
    if (check.directorId) {
      // Get user from the availability check relationship
      talentUser = await db.query.users.findFirst({
        where: eq(users.id, check.directorId) // This assumes directorId is actually the user ID
      });
    }
    
    // Return data for the form
    return res.json({
      project: {
        title: check.project.title,
        description: check.project.description,
        clientName: check.project.clientName,
        location: check.workLocation,
        country: check.workCountry,
        city: check.workCity,
        shootDate: check.project.shootDate,
      },
      talent: talentUser,
      rates: {
        gross: check.grossRate ? Number(check.grossRate) / 100 : null,
        net: check.netRate ? Number(check.netRate) / 100 : null,
        commission: check.platformCommission ? Number(check.platformCommission) / 100 : 1000, // 10%
      },
      deadline: check.responseDeadline,
      workLocation: check.workLocation,
      requiresWorkAuth: check.requiresWorkAuthorization,
      message: check.message,
    });
    
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(400).json({ error: 'Invalid or expired token' });
  }
});

// POST /api/availability-response/:token - Handle form submission
router.post('/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const {
      interestedStatus,
      availabilityNotes,
      hasCalendarConflict,
      conflictDates,
      locationAccepted,
      workLocationPreference,
      workLocationCountry,
      workLocationCity,
      workLocationLat,
      workLocationLng,
      locationNotes,
      legalEligibilityConfirmed,
      legalCountry,
      workPermitStatus,
      taxStatus,
      legalNotes,
      rateAccepted,
      proposedDayRate,
      proposedTotalFee,
      rateNotes,
      declineReason,
      declineReasonDetails
    } = req.body;
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as {
      availabilityCheckId: number;
    };
    
    // Update availability check with response
    await db.update(availabilityChecks)
      .set({
        interestedStatus,
        availabilityNotes,
        hasCalendarConflict,
        conflictDates: conflictDates ? JSON.stringify(conflictDates) : null,
        locationAccepted,
        workLocationPreference,
        workLocationCountry,
        workLocationCity,
        workLocationLat,
        workLocationLng,
        locationNotes,
        legalEligibilityConfirmed,
        legalCountry,
        workPermitStatus,
        taxStatus,
        legalNotes,
        rateAccepted,
        proposedDayRate,
        proposedTotalFee,
        rateNotes,
        declineReason,
        declineReasonDetails,
        responseReceivedAt: new Date(),
        formSubmittedAt: new Date(),
        responseTime: sql`EXTRACT(EPOCH FROM (NOW() - ${availabilityChecks.requestSentAt})) * 1000`,
        status: interestedStatus === 'interested' ? 'available' : 'unavailable'
      })
      .where(eq(availabilityChecks.id, decoded.availabilityCheckId));
    
    return res.json({
      success: true,
      message: 'Response submitted successfully'
    });
    
  } catch (error) {
    console.error('Response submission error:', error);
    return res.status(500).json({ 
      error: 'Failed to submit response',
      details: error.message 
    });
  }
});

export default router;