import express from 'express';
import { storage } from '../storage.js';
import { oneSignalUserManagement } from '../services/onesignal-user-management.js';

const router = express.Router();

/**
 * Handle availability check responses from email buttons
 */
router.get('/respond/:checkId', async (req, res) => {
  try {
    const { checkId } = req.params;
    const { response } = req.query;

    if (!checkId || !response) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing checkId or response parameter' 
      });
    }

    if (!['available', 'unavailable'].includes(response as string)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid response. Must be "available" or "unavailable"' 
      });
    }

    // Record the availability response
    const responseData = {
      checkId: checkId,
      response: response as string,
      respondedAt: new Date().toISOString(),
      source: 'email_button'
    };

    // Save response to database (implement based on your schema)
    // await storage.recordAvailabilityResponse(responseData);

    // Redirect to a thank you page or dashboard
    const redirectUrl = response === 'available' 
      ? `/availability/thank-you?status=available&checkId=${checkId}`
      : `/availability/thank-you?status=unavailable&checkId=${checkId}`;

    res.redirect(redirectUrl);

  } catch (error) {
    console.error('Availability response error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process availability response'
    });
  }
});

/**
 * API endpoint for programmatic availability responses
 */
router.post('/respond', async (req, res) => {
  try {
    const { checkId, response, talentId, notes } = req.body;

    if (!checkId || !response) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: checkId, response' 
      });
    }

    if (!['available', 'unavailable'].includes(response)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid response. Must be "available" or "unavailable"' 
      });
    }

    // Record the availability response
    const responseData = {
      checkId: checkId,
      talentId: talentId,
      response: response,
      notes: notes || null,
      respondedAt: new Date().toISOString(),
      source: 'api'
    };

    // Save response to database (implement based on your schema)
    // const saved = await storage.recordAvailabilityResponse(responseData);

    // Notify client of response
    // await notifyClientOfResponse(checkId, response);

    res.json({
      success: true,
      message: `Availability response recorded: ${response}`,
      data: responseData
    });

  } catch (error) {
    console.error('Availability response API error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record availability response'
    });
  }
});

/**
 * Get availability check status
 */
router.get('/status/:checkId', async (req, res) => {
  try {
    const { checkId } = req.params;

    if (!checkId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing checkId parameter' 
      });
    }

    // Get check status from database (implement based on your schema)
    // const checkStatus = await storage.getAvailabilityCheckStatus(checkId);

    // Mock response for now
    const checkStatus = {
      checkId: checkId,
      status: 'pending', // pending, responded, expired
      sentAt: new Date().toISOString(),
      respondedAt: null,
      response: null,
      talentId: null,
      projectId: null
    };

    res.json({
      success: true,
      data: checkStatus
    });

  } catch (error) {
    console.error('Availability status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get availability status'
    });
  }
});

export default router;