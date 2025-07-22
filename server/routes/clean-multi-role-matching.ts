import { Router } from 'express';
import * as authController from '../controllers/auth.js';
import * as multiRoleController from '../controllers/multi-role-ai-matching.js';

const router = Router();

// Multi-role AI matching endpoints with clean implementation
router.post('/projects/:projectId/generate-multi-role-matches', 
  authController.requireAuth, 
  multiRoleController.generateMultiRoleMatches
);

router.get('/projects/:projectId/multi-role-matches', 
  authController.requireAuth, 
  multiRoleController.getMultiRoleMatches
);

// Health check for multi-role matching
router.get('/multi-role-matching/health', (req, res) => {
  res.json({ 
    status: 'operational', 
    service: 'multi-role-ai-matching',
    timestamp: new Date().toISOString()
  });
});

export default router;