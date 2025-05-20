import { Router } from 'express';
import { getCurrentClientAgreement, downloadClientAgreement, acceptClientAgreement } from '../controllers/agreements';

const router = Router();

// Client agreement routes
router.get('/client/current', getCurrentClientAgreement);
router.get('/client/download/:version', downloadClientAgreement);
router.post('/client/accept', acceptClientAgreement);
// PandaDoc integration removed

export default router;