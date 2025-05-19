import { Router } from 'express';
import { getCurrentClientAgreement, downloadClientAgreement, acceptClientAgreement, openPandaDocClientAgreement } from '../controllers/agreements';

const router = Router();

// Client agreement routes
router.get('/client/current', getCurrentClientAgreement);
router.get('/client/download/:version', downloadClientAgreement);
router.post('/client/accept', acceptClientAgreement);
router.get('/client/pandadoc', openPandaDocClientAgreement);

export default router;