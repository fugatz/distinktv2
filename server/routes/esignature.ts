import express from 'express';
import {
  createClientAgreementSignature,
  createDirectorAgreementSignature,
  checkAgreementStatus,
  refreshSigningUrl,
  downloadAgreement,
  cancelAgreement
} from '../controllers/esignature';
import { isAuthenticated, isAdmin } from '../middleware/auth';

const router = express.Router();

// Create client agreement signature request
router.post('/client', isAuthenticated, createClientAgreementSignature);

// Create director agreement signature request
router.post('/director', isAuthenticated, createDirectorAgreementSignature);

// Check agreement status
router.get('/status/:documentId', isAuthenticated, checkAgreementStatus);

// Refresh signing URL
router.post('/refresh/:documentId', isAuthenticated, refreshSigningUrl);

// Download signed agreement (admin only)
router.get('/download/:documentId', isAuthenticated, isAdmin, downloadAgreement);

// Cancel agreement signature request (admin only)
router.post('/cancel/:documentId', isAuthenticated, isAdmin, cancelAgreement);

export default router;