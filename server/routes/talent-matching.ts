import { Router } from 'express';
import { TalentMatchingWorkflow } from '../services/talent-matching-workflow.js';
import { requireAuth } from '../middleware/auth.js';
import { db } from '../db.js';
import { treatments, availabilityChecks, projects, creatorProjectMatches } from '../../shared/schema.js';
import { eq, and } from 'drizzle-orm';

const router = Router();
const workflow = new TalentMatchingWorkflow();

// Initiate matching
router.post('/projects/:id/matching/initiate', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await workflow.initiateMatching(parseInt(id), req.user.id);
    res.json({ message: 'Matching initiated' });
  } catch (error) {
    console.error('Error initiating matching:', error);
    res.status(500).json({ error: 'Failed to initiate matching' });
  }
});

// Get matches for curation
router.get('/projects/:id/matches', requireAuth, async (req, res) => {
  try {
    const matches = await workflow.presentMatchesToAdmin(parseInt(req.params.id));
    res.json(matches);
  } catch (error) {
    console.error('Error getting matches:', error);
    res.status(500).json({ error: 'Failed to get matches' });
  }
});

// Approve curated matches
router.post('/projects/:id/matches/approve', requireAuth, async (req, res) => {
  try {
    const { approvedTalentIds } = req.body;
    await workflow.createAvailabilityChecks(
      parseInt(req.params.id), 
      approvedTalentIds
    );
    res.json({ message: 'Availability checks sent' });
  } catch (error) {
    console.error('Error approving matches:', error);
    res.status(500).json({ error: 'Failed to approve matches' });
  }
});

// Talent responds to availability
router.put('/availability-checks/:id/respond', requireAuth, async (req, res) => {
  try {
    const { interestLevel, quotedRate, availabilityNotes } = req.body;
    
    await workflow.processAvailabilityResponse(
      parseInt(req.params.id),
      {
        interestLevel,
        quotedRate: quotedRate ? parseInt(quotedRate) * 100 : undefined, // Convert to cents
        availabilityNotes
      }
    );
    res.json({ message: 'Response recorded' });
  } catch (error) {
    console.error('Error processing availability response:', error);
    res.status(500).json({ error: 'Failed to process response' });
  }
});

// Get availability check details
router.get('/availability-checks/:id', requireAuth, async (req, res) => {
  try {
    const check = await db.query.availabilityChecks.findFirst({
      where: eq(availabilityChecks.id, parseInt(req.params.id)),
      with: {
        project: true
      }
    });
    
    if (!check) {
      return res.status(404).json({ error: 'Availability check not found' });
    }
    
    res.json(check);
  } catch (error) {
    console.error('Error getting availability check:', error);
    res.status(500).json({ error: 'Failed to get availability check' });
  }
});

// Client creates shortlist
router.post('/projects/:id/shortlist', requireAuth, async (req, res) => {
  try {
    const { selectedTalent } = req.body;
    const shortlist = await workflow.createShortlist(
      parseInt(req.params.id),
      req.user.id,
      selectedTalent
    );
    res.json(shortlist);
  } catch (error) {
    console.error('Error creating shortlist:', error);
    res.status(500).json({ error: 'Failed to create shortlist' });
  }
});

// Initiate treatment phase
router.post('/projects/:id/treatments/initiate', requireAuth, async (req, res) => {
  try {
    const { shortlistedTalent } = req.body;
    await workflow.initiateTreatmentPhase(
      parseInt(req.params.id),
      shortlistedTalent
    );
    res.json({ message: 'Treatment phase initiated' });
  } catch (error) {
    console.error('Error initiating treatment phase:', error);
    res.status(500).json({ error: 'Failed to initiate treatment phase' });
  }
});

// Submit treatment
router.put('/treatments/:id/submit', requireAuth, async (req, res) => {
  try {
    const { content } = req.body;
    
    await db.update(treatments)
      .set({
        status: 'submitted',
        submittedAt: new Date(),
        content: content
      })
      .where(eq(treatments.id, parseInt(req.params.id)));
    
    // Also update availability check
    const treatment = await db.query.treatments.findFirst({
      where: eq(treatments.id, parseInt(req.params.id))
    });
    
    if (treatment) {
      await db.update(availabilityChecks)
        .set({
          treatmentSubmitted: true,
          treatmentUrl: `/treatments/${req.params.id}`
        })
        .where(
          and(
            eq(availabilityChecks.projectId, treatment.projectId),
            eq(availabilityChecks.directorId, treatment.userId)
          )
        );
    }
    
    res.json({ message: 'Treatment submitted' });
  } catch (error) {
    console.error('Error submitting treatment:', error);
    res.status(500).json({ error: 'Failed to submit treatment' });
  }
});

// Select winner
router.post('/treatments/:id/select', requireAuth, async (req, res) => {
  try {
    await workflow.selectWinner(parseInt(req.params.id));
    res.json({ message: 'Winner selected' });
  } catch (error) {
    console.error('Error selecting winner:', error);
    res.status(500).json({ error: 'Failed to select winner' });
  }
});

// Get project workflow status
router.get('/projects/:id/workflow/status', requireAuth, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    
    // Get project details
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId)
    });
    
    // Get matches count
    const matchesCount = await db.query.creatorProjectMatches.findMany({
      where: eq(creatorProjectMatches.projectId, projectId)
    });
    
    // Get availability checks
    const availabilityChecks = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, projectId)
    });
    
    // Get treatments
    const treatments = await db.query.treatments.findMany({
      where: eq(treatments.projectId, projectId)
    });
    
    res.json({
      project,
      matchesCount: matchesCount.length,
      availabilityChecks: availabilityChecks.length,
      treatments: treatments.length,
      status: project?.status || 'unknown'
    });
  } catch (error) {
    console.error('Error getting workflow status:', error);
    res.status(500).json({ error: 'Failed to get workflow status' });
  }
});

// Get workflow status
router.get('/projects/:id/workflow/status', requireAuth, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    
    // Get project details
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId)
    });
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Get availability checks count
    const availabilityChecksCount = await db.query.availabilityChecks.findMany({
      where: eq(availabilityChecks.projectId, projectId)
    });
    
    // Get matches count
    const matchesCount = await db.query.creatorProjectMatches.findMany({
      where: eq(creatorProjectMatches.projectId, projectId)
    });
    
    // Calculate workflow status
    const workflowStatus = {
      phase: project.status || 'draft',
      progress: calculateWorkflowProgress(project.status || 'draft'),
      totalMatches: matchesCount.length,
      availabilityChecks: availabilityChecksCount.length,
      shortlistItems: 0, // TODO: implement shortlist count
      treatments: 0, // TODO: implement treatments count
      analytics: {
        avgResponseTime: 0,
        matchQuality: 0.89,
        clientSatisfaction: 0
      }
    };
    
    res.json(workflowStatus);
  } catch (error) {
    console.error('Error getting workflow status:', error);
    res.status(500).json({ error: 'Failed to get workflow status' });
  }
});

// Helper function to calculate workflow progress
function calculateWorkflowProgress(status: string): number {
  const stages = [
    'draft',
    'matching_initiated',
    'admin_review',
    'availability_pending',
    'client_review',
    'treatments_ready',
    'awarded'
  ];
  
  const currentIndex = stages.indexOf(status);
  return currentIndex >= 0 ? ((currentIndex + 1) / stages.length) * 100 : 10;
}

export default router;