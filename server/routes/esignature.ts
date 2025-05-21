import express from 'express';
import {
  createClientAgreementSignature,
  createDirectorAgreementSignature,
  checkAgreementStatus,
  refreshSigningUrl,
  downloadAgreement,
  cancelAgreement
} from '../controllers/esignature';
import * as authController from '../controllers/auth';

const router = express.Router();

// Create client agreement signature request
router.post('/client', createClientAgreementSignature);

// Create director agreement signature request
router.post('/director', createDirectorAgreementSignature);

// Check agreement status
router.get('/status/:documentId', checkAgreementStatus);

// Refresh signing URL
router.post('/refresh/:documentId', refreshSigningUrl);

// Download signed agreement (admin only)
router.get('/download/:documentId', authController.requireAdmin, downloadAgreement);

// Cancel agreement signature request (admin only)
router.post('/cancel/:documentId', authController.requireAdmin, cancelAgreement);

export default router;