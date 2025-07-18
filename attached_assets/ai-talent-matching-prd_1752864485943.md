# AI Talent Matching System - Product Requirements Document (PRD)
## Schema-Aligned Version

## 1. Executive Summary

This PRD describes enhancements to the existing talent matching system to create a comprehensive AI-powered workflow. The implementation leverages existing database tables and infrastructure to minimize code changes and dependency breakage.

**Version:** 2.0 (Schema-Aligned)  
**Date:** July 2025  
**Status:** Ready for Implementation

## 2. Existing Infrastructure Leverage

### Current Tables Being Enhanced:
- **matchingAnalytics** - Stores compatibility scores and matching factors
- **creatorProjectMatches** - AI matching results with detailed analysis
- **availabilityChecks** - Talent availability and interest tracking
- **aiMatchingConfigurations** - Batch processing configuration
- **treatments** - Pitch/treatment submissions
- **shortlists** - Client selections
- **projectMetrics** - Process tracking and analytics

### Multi-Role Support:
- directorProfiles
- photographerProfiles  
- editorProfiles
- creatorProfiles
- projectRoleRequirements (defines needs per role)

## 3. Implementation Approach

### 3.1 Minimal Changes Philosophy
- Use existing field names and types
- Add new status values to existing enums only where needed
- Leverage existing relationships and indexes
- Build on current API patterns

### 3.2 No New Tables Required
All functionality implemented using existing schema with only:
- New status values for workflow states
- Additional JSON fields in existing JSONB columns
- New API endpoints following current patterns

## 4. Enhanced Process Flow

### 4.1 Phase 1: AI Matching (Using Existing Tables)

#### Initiation
```sql
-- Admin triggers matching for a project
UPDATE projects 
SET status = 'matching_initiated',
    matching_started_at = NOW()
WHERE id = :projectId;

-- Create AI configuration record
INSERT INTO ai_matching_configurations (
  project_id, batch_size, min_match_score, 
  day_rate_variance, created_by, status
) VALUES (
  :projectId, 20, 0.85, 0.15, :adminId, 'running'
);
```

#### Rules-Based Matching (Instant)
```sql
-- Use existing profile tables for each role
-- Query based on projectRoleRequirements
SELECT * FROM director_profiles dp
JOIN project_role_requirements prr 
  ON prr.role = 'director'
WHERE dp.budget_min <= prr.budget_max
  AND dp.location IN (project.location)
  AND dp.available = true;
```

#### AI Matching Process
```typescript
// Leverage creatorProjectMatches table
interface CreatorProjectMatch {
  creatorId: number;
  projectId: number;
  matchScore: string; // Numeric as string (your schema)
  matchReason: string;
  aiAnalysis: {
    audienceAlignment: number;
    contentStyleMatch: number;
    brandSafety: number;
    performancePrediction: number;
    budgetCompatibility: number;
    availabilityMatch: number;
    strengths: string[];
    concerns: string[];
    recommendations: string[];
  };
  matchStatus: 'pending' | 'presented' | 'interested' | 'declined' | 'shortlisted' | 'selected' | 'contracted';
}
```

### 4.2 Phase 2: Admin Curation

#### Using Existing matchingAnalytics
```typescript
// Record matching results
await db.insert(matchingAnalytics).values({
  projectId,
  directorId, // or other talent ID
  compatibilityScore: 0.85,
  matchingFactors: {
    budget: 0.9,
    location: 0.8,
    style: 0.85,
    experience: 0.9,
    availability: 1.0
  }
});
```

#### Status Updates
```sql
-- Update match status after admin review
UPDATE creator_project_matches 
SET match_status = 'presented'
WHERE project_id = :projectId 
  AND admin_approved = true;
```

### 4.3 Phase 3: Availability Checks

#### Create Availability Check Records
```typescript
// Use existing availabilityChecks table
const availabilityCheck = {
  projectId,
  directorId, // or other talent ID based on role
  status: 'pending',
  message: 'Availability check for project X',
  responseDeadline: addDays(new Date(), 3),
  emailSentAt: new Date()
};

await db.insert(availabilityChecks).values(availabilityCheck);
```

#### Talent Response Tracking
```sql
-- Talent responds with interest level (1-5 scale)
UPDATE availability_checks 
SET status = 'responded',
    interest_level = 4,
    response_received_at = NOW(),
    availability_notes = 'Available with schedule adjustment',
    quoted_rate = 5000
WHERE id = :checkId;
```

### 4.4 Phase 4: Client Shortlisting

#### Present Available Talent
```sql
-- Query talent with positive responses
SELECT ac.*, cpm.ai_analysis, dp.*
FROM availability_checks ac
JOIN creator_project_matches cpm 
  ON ac.project_id = cpm.project_id 
  AND ac.director_id = cpm.creator_id
JOIN director_profiles dp 
  ON ac.director_id = dp.id
WHERE ac.project_id = :projectId
  AND ac.interest_level >= 3
  AND ac.status = 'responded';
```

#### Create Shortlist
```typescript
// Use existing shortlists table
await db.insert(shortlists).values({
  projectId,
  createdBy: clientUserId,
  status: 'active',
  metadata: { talentIds: selectedTalentIds }
});

// Update match status
await db.update(creatorProjectMatches)
  .set({ clientResponse: 'shortlisted' })
  .where(/* conditions */);
```

### 4.5 Phase 5: Treatment/Pitch Submission

#### Using Existing treatments Table
```typescript
// Create treatment records for shortlisted talent
await db.insert(treatments).values({
  projectId,
  userId: talentId,
  status: 'in_progress',
  deadline: treatmentDeadline
});
```

#### Track Submission
```sql
-- When talent submits
UPDATE treatments 
SET status = 'submitted',
    submitted_at = NOW(),
    content = :treatmentContent
WHERE id = :treatmentId;

-- Also update availability check
UPDATE availability_checks
SET treatment_submitted = true,
    treatment_url = :treatmentUrl
WHERE project_id = :projectId 
  AND director_id = :directorId;
```

### 4.6 Phase 6: Selection & Award

#### Winner Selection
```sql
-- Mark winning treatment
UPDATE treatments 
SET selected = true 
WHERE id = :winningTreatmentId;

-- Update project
UPDATE projects 
SET status = 'awarded',
    awarded_to = :winnerId,
    award_date = NOW()
WHERE id = :projectId;

-- Update analytics
UPDATE matching_analytics
SET final_outcome = 'hired',
    client_feedback = 'Excellent match'
WHERE project_id = :projectId 
  AND director_id = :winnerId;
```

## 5. API Endpoints (Following Existing Patterns)

### 5.1 Matching APIs
```typescript
// Follows your existing API structure
POST   /api/projects/:id/matching/initiate
GET    /api/projects/:id/matching/status  
GET    /api/projects/:id/matches
PUT    /api/projects/:id/matches/curate
POST   /api/projects/:id/matches/approve

// Uses existing creatorProjectMatches table
GET    /api/creator-project-matches?projectId=:id&tier=:tier
```

### 5.2 Availability APIs
```typescript
// Leverages availabilityChecks table
POST   /api/availability-checks/batch-create
GET    /api/availability-checks?projectId=:id
PUT    /api/availability-checks/:id/respond
GET    /api/projects/:id/available-talent
```

### 5.3 Treatment APIs
```typescript
// Uses existing treatments table
GET    /api/treatments?projectId=:id
PUT    /api/treatments/:id/submit
PUT    /api/treatments/:id/select
```

## 6. Status Enumerations (Using Existing + New Values)

### 6.1 Project Status (Existing enum extended)
```typescript
// Add to existing project status enum
'matching_initiated' 
'admin_review'
'admin_curation'
'availability_pending'
'availability_check_sent'
'availability_complete'
'client_review'
'shortlist_notified'
'treatments_ready'
'selection_in_progress'
'winner_selected'
```

### 6.2 Match Status (Using existing creatorProjectMatches)
```typescript
// Already defined in your schema
type MatchStatus = 
  | "pending" 
  | "presented" 
  | "interested" 
  | "declined" 
  | "shortlisted" 
  | "selected" 
  | "contracted";
```

### 6.3 Availability Status (Using existing fields)
- `status`: 'pending' | 'responded' | 'expired'
- `interestLevel`: 1-5 scale (already in schema)
- `treatmentSubmitted`: boolean flag

## 7. Implementation Phases

### Phase 1: Core Workflow (2 weeks)
- Implement new status values
- Create workflow state machine
- Add API endpoints for phase transitions

### Phase 2: AI Integration (3 weeks)
- Enhance AI matching using aiAnalysis field
- Implement batch processing via aiMatchingConfigurations
- Add recommendation tiers to creatorProjectMatches

### Phase 3: UI Updates (3 weeks)
- Admin curation interface
- Talent availability response forms
- Client review and selection screens

### Phase 4: Analytics & Reporting (2 weeks)
- Leverage projectMetrics table
- Build dashboards using matchingAnalytics
- SLA tracking and reporting

## 8. Key Advantages of This Approach

### 8.1 Minimal Code Changes
- No new tables required
- Uses existing field names and types
- Leverages current relationships
- Maintains backward compatibility

### 8.2 Multi-Role Support Built-In
- Works with all existing talent profile tables
- projectRoleRequirements defines needs per role
- Unified availability checking via role field

### 8.3 Existing Infrastructure Leverage
- Current messaging system handles notifications
- File upload system supports treatments
- Authentication and permissions unchanged
- Payment processing remains separate

## 9. Migration Strategy

### 9.1 No Database Migrations Required
Only need to:
1. Add new enum values to existing status fields
2. Ensure JSONB fields accept new structure
3. Create new API endpoints
4. Update UI components

### 9.2 Rollout Plan
1. Deploy API changes (backward compatible)
2. Enable for pilot projects
3. Gradually migrate active projects
4. Full rollout after validation

## 10. Success Metrics (Using projectMetrics table)

Track via existing projectMetrics fields:
- `totalDirectorsMatched` → Track AI accuracy
- `totalDirectorsInterested` → Availability response rate
- `totalDirectorsShortlisted` → Client selection rate
- `totalTreatmentsSubmitted` → Completion rate
- `clientSatisfactionScore` → Quality metric
- `directorSatisfactionScore` → Talent experience

## 11. Technical Considerations

### 11.1 Performance
- Batch processing via aiMatchingConfigurations.batchSize
- Existing indexes support new queries
- JSONB fields handle complex AI analysis data

### 11.2 Scalability
- Current infrastructure supports increased load
- Queue-based processing already implemented
- Horizontal scaling unchanged

### 11.3 Data Integrity
- Foreign key constraints maintained
- Existing validation rules apply
- Audit trail via timestamps

---

**Document Status:** Implementation Ready  
**Dependencies:** None - uses existing schema  
**Breaking Changes:** None - backward compatible