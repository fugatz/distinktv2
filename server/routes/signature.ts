import express from 'express';
import { logger } from '../utils/logger';

const router = express.Router();

// Simple mock endpoints for testing the UI
router.post('/client', (req, res) => {
  try {
    const { name, email } = req.body;
    
    logger.info(`Creating mock client agreement for ${name} (${email})`);
    
    // Return mock data for testing
    return res.json({
      documentId: 'mock-document-id-123',
      embeddedSigningUrl: 'https://example.com/sign-document?mockClientAgreement=true',
      success: true
    });
  } catch (error) {
    logger.error('Error creating mock client agreement:', error);
    return res.status(500).json({ 
      error: 'Failed to create signature request',
      success: false
    });
  }
});

router.post('/director', (req, res) => {
  try {
    const { name, email } = req.body;
    
    logger.info(`Creating mock director agreement for ${name} (${email})`);
    
    // Return mock data for testing
    return res.json({
      documentId: 'mock-document-id-456',
      embeddedSigningUrl: 'https://example.com/sign-document?mockDirectorAgreement=true',
      success: true
    });
  } catch (error) {
    logger.error('Error creating mock director agreement:', error);
    return res.status(500).json({ 
      error: 'Failed to create signature request',
      success: false
    });
  }
});

router.post('/status', (req, res) => {
  const { documentId } = req.body;
  
  return res.json({
    documentId,
    status: 'completed',
    success: true
  });
});

export default router;