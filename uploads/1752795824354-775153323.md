# AI Talent Matching - Implementation Guide

## Quick Start: Using Your Existing Schema

This guide shows how to implement the AI talent matching workflow using your existing database tables with minimal changes.

## 1. Workflow State Machine

```typescript
// services/talent-matching-workflow.ts
import { db } from '@db';
import { 
  projects, 
  matchingAnalytics, 
  creatorProjectMatches,
  availabilityChecks,
  aiMatchingConfigurations,
  treatments,
  shortlists,
  projectMetrics
} from '@db/schema';

export class TalentMatchingWorkflow {
  // Phase 1: Initiate Matching
  async initiateMatching(projectId: number, adminId: number) {
    // Start transaction
    await db.transaction(async (tx) => {
      // Update project status
      await tx.update(projects)
        .set({ 
          status: 'matching_initiated',
          matchingStartedAt: new Date() 
        })
        .where(eq(projects.id, projectId));
      
      // Create AI configuration
      await tx.insert(aiMatchingConfigurations).values({
        projectId,
        batchSize: 20,
        minMatchScore: '0.85',
        dayRateVariance: '0.15',
        createdBy: adminId,
        status: 'running'
      });
    });
    
    // Trigger async matching process
    await this.runMatchingProcess(projectId);
  }
  
  // Phase 2: Run Matching (Rules + AI)
  async runMatchingProcess(projectId: number) {
    // Get project requirements
    const requirements = await db.query.projectRoleRequirements.findMany({
      where: eq(projectRoleRequirements.projectId, projectId)
    });
    
    for (const requirement of requirements) {
      // Rules-based matching per role
      const ruleMatches = await this.rulesBasedMatch(projectId, requirement);
      
      // AI matching in batches
      await this.aiMatch(projectId, requirement, ruleMatches);
    }
  }
  
  // Phase 3: Admin Curation
  async presentMatchesToAdmin(projectId: number) {
    // Get all matches with their analysis
    const matches = await db.query.creatorProjectMatches.findMany({
      where: eq(creatorProjectMatches.projectId, projectId),
      with: {
        creator: true // Works with any talent profile table
      }
    });
    
    // Group by recommendation tier
    return {
      perfect: matches.filter(m => parseFloat(m.matchScore) >= 85),
      strong: matches.filter(m => parseFloat(m.matchScore) >= 75),
      good: matches.filter(m => parseFloat(m.matchScore) >= 65),
      possible: matches.filter(m => parseFloat(m.matchScore) >= 50)
    };
  }
  
  // Phase 4: Create Availability Checks
  async createAvailabilityChecks(projectId: number, approvedMatches: number[]) {
    const checks = approvedMatches.map(talentId => ({
      projectId,
      directorId: talentId, // Works for any talent type
      status: 'pending',
      message: 'We have an exciting project opportunity for you',
      responseDeadline: addDays(new Date(), 3),
      emailSentAt: new Date()
    }));
    
    await db.insert(availabilityChecks).values(checks);
    
    // Update match status
    await db.update(creatorProjectMatches)
      .set({ matchStatus: 'presented' })
      .where(
        and(
          eq(creatorProjectMatches.projectId, projectId),
          inArray(creatorProjectMatches.creatorId, approvedMatches)
        )
      );
  }
  
  // Phase 5: Process Availability Responses
  async processAvailabilityResponse(checkId: number, response: {
    interestLevel: number; // 1-5 scale
    quotedRate?: number;
    availabilityNotes?: string;
  }) {
    await db.update(availabilityChecks)
      .set({
        status: 'responded',
        responseReceivedAt: new Date(),
        interestLevel: response.interestLevel,
        quotedRate: response.quotedRate,
        availabilityNotes: response.availabilityNotes
      })
      .where(eq(availabilityChecks.id, checkId));
    
    // Update match status based on interest
    if (response.interestLevel >= 3) {
      await db.update(creatorProjectMatches)
        .set({ creatorResponse: 'interested' })
        .where(/* matching conditions */);
    }
  }
  
  // Phase 6: Client Shortlisting
  async createShortlist(projectId: number, clientId: number, selectedTalent: number[]) {
    // Create shortlist record
    const [shortlist] = await db.insert(shortlists)
      .values({
        projectId,
        createdBy: clientId,
        status: 'active',
        metadata: { selectedTalent }
      })
      .returning();
    
    // Update matches
    await db.update(creatorProjectMatches)
      .set({ 
        clientResponse: 'shortlisted',
        matchStatus: 'shortlisted' 
      })
      .where(/* conditions */);
    
    // Update analytics
    await db.update(matchingAnalytics)
      .set({ selectedForShortlist: true })
      .where(/* conditions */);
    
    return shortlist;
  }
  
  // Phase 7: Treatment Management
  async initiateTreatmentPhase(projectId: number, shortlistedTalent: number[]) {
    // Create treatment records
    const treatmentRecords = shortlistedTalent.map(talentId => ({
      projectId,
      userId: talentId,
      status: 'in_progress',
      deadline: addDays(new Date(), 7)
    }));
    
    await db.insert(treatments).values(treatmentRecords);
    
    // Grant access to project documents
    // (Using your existing document access system)
  }
  
  // Phase 8: Winner Selection
  async selectWinner(treatmentId: number) {
    const treatment = await db.query.treatments.findFirst({
      where: eq(treatments.id, treatmentId)
    });
    
    await db.transaction(async (tx) => {
      // Mark treatment as selected
      await tx.update(treatments)
        .set({ selected: true })
        .where(eq(treatments.id, treatmentId));
      
      // Update project
      await tx.update(projects)
        .set({
          status: 'awarded',
          awardedTo: treatment.userId,
          awardDate: new Date()
        })
        .where(eq(projects.id, treatment.projectId));
      
      // Update matching analytics
      await tx.update(matchingAnalytics)
        .set({ 
          finalOutcome: 'hired',
          clientFeedback: 'Selected after treatment review'
        })
        .where(
          and(
            eq(matchingAnalytics.projectId, treatment.projectId),
            eq(matchingAnalytics.directorId, treatment.userId)
          )
        );
      
      // Update match status
      await tx.update(creatorProjectMatches)
        .set({ matchStatus: 'selected' })
        .where(/* conditions */);
    });
  }
}
```

## 2. API Implementation

```typescript
// api/talent-matching.ts
import { Router } from 'express';
import { TalentMatchingWorkflow } from '../services/talent-matching-workflow';

const router = Router();
const workflow = new TalentMatchingWorkflow();

// Initiate matching
router.post('/projects/:id/matching/initiate', async (req, res) => {
  const { id } = req.params;
  await workflow.initiateMatching(parseInt(id), req.user.id);
  res.json({ message: 'Matching initiated' });
});

// Get matches for curation
router.get('/projects/:id/matches', async (req, res) => {
  const matches = await workflow.presentMatchesToAdmin(parseInt(req.params.id));
  res.json(matches);
});

// Approve curated matches
router.post('/projects/:id/matches/approve', async (req, res) => {
  const { approvedTalentIds } = req.body;
  await workflow.createAvailabilityChecks(
    parseInt(req.params.id), 
    approvedTalentIds
  );
  res.json({ message: 'Availability checks sent' });
});

// Talent responds to availability
router.put('/availability-checks/:id/respond', async (req, res) => {
  await workflow.processAvailabilityResponse(
    parseInt(req.params.id),
    req.body
  );
  res.json({ message: 'Response recorded' });
});

// Client creates shortlist
router.post('/projects/:id/shortlist', async (req, res) => {
  const shortlist = await workflow.createShortlist(
    parseInt(req.params.id),
    req.user.id,
    req.body.selectedTalent
  );
  res.json(shortlist);
});

// Submit treatment
router.put('/treatments/:id/submit', async (req, res) => {
  await db.update(treatments)
    .set({
      status: 'submitted',
      submittedAt: new Date(),
      content: req.body.content
    })
    .where(eq(treatments.id, parseInt(req.params.id)));
    
  // Also update availability check
  const treatment = await db.query.treatments.findFirst({
    where: eq(treatments.id, parseInt(req.params.id))
  });
  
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
    
  res.json({ message: 'Treatment submitted' });
});

// Select winner
router.post('/treatments/:id/select', async (req, res) => {
  await workflow.selectWinner(parseInt(req.params.id));
  res.json({ message: 'Winner selected' });
});

export default router;
```

## 3. Frontend Integration Points

```typescript
// Example React component for availability response
const AvailabilityResponse = ({ checkId, projectDetails }) => {
  const [interestLevel, setInterestLevel] = useState(3);
  const [quotedRate, setQuotedRate] = useState('');
  const [notes, setNotes] = useState('');
  
  const handleSubmit = async () => {
    await fetch(`/api/availability-checks/${checkId}/respond`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        interestLevel,
        quotedRate: quotedRate ? parseInt(quotedRate) * 100 : undefined, // Convert to cents
        availabilityNotes: notes
      })
    });
  };
  
  return (
    <div>
      <h3>Project Opportunity</h3>
      <p>{projectDetails.title}</p>
      
      <label>Interest Level (1-5)</label>
      <input 
        type="range" 
        min="1" 
        max="5" 
        value={interestLevel}
        onChange={(e) => setInterestLevel(parseInt(e.target.value))}
      />
      
      <label>Your Rate (optional)</label>
      <input 
        type="number"
        value={quotedRate}
        onChange={(e) => setQuotedRate(e.target.value)}
        placeholder="Day rate in dollars"
      />
      
      <label>Availability Notes</label>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Any scheduling considerations?"
      />
      
      <button onClick={handleSubmit}>Submit Response</button>
    </div>
  );
};
```

## 4. Status Value Extensions

```typescript
// Add these to your existing enums

// Project status additions
export const PROJECT_STATUS_ADDITIONS = [
  'matching_initiated',
  'admin_review', 
  'admin_curation',
  'availability_pending',
  'availability_check_sent',
  'availability_complete',
  'client_review',
  'shortlist_notified', 
  'treatments_ready',
  'selection_in_progress',
  'winner_selected'
] as const;

// These already exist in your schema
// Just documenting usage:

// creatorProjectMatches.matchStatus
type MatchStatus = "pending" | "presented" | "interested" | "declined" | "shortlisted" | "selected" | "contracted";

// availabilityChecks.status  
type AvailabilityStatus = "pending" | "responded" | "expired";

// treatments.status
type TreatmentStatus = "in_progress" | "submitted" | "late";
```

## 5. Metrics & Analytics

```typescript
// Track process metrics using existing projectMetrics table
async function updateProjectMetrics(projectId: number, updates: Partial<ProjectMetrics>) {
  await db.update(projectMetrics)
    .set({
      ...updates,
      updatedAt: new Date()
    })
    .where(eq(projectMetrics.projectId, projectId));
}

// Example usage throughout workflow:
// After matching
await updateProjectMetrics(projectId, {
  aiMatchingDate: new Date(),
  totalDirectorsMatched: matchCount
});

// After availability responses
await updateProjectMetrics(projectId, {
  totalDirectorsInterested: interestedCount
});

// After shortlisting
await updateProjectMetrics(projectId, {
  clientShortlistDate: new Date(),
  totalDirectorsShortlisted: shortlistCount
});
```

## 6. No Breaking Changes Checklist

✅ All existing API endpoints continue to work  
✅ No changes to existing table structures  
✅ New status values are additive only  
✅ Existing relationships maintained  
✅ Current authentication/permissions unchanged  
✅ Backward compatible with current UI  
✅ No migration scripts required  

## 7. Deployment Steps

1. **Add new enum values** to your application constants
2. **Deploy API changes** (all backward compatible)
3. **Update UI components** to show new statuses
4. **Enable for test project** to validate flow
5. **Roll out to all projects** after validation

No database migrations needed!