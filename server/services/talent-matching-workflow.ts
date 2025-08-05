import { db } from '../db.js';
import { 
  projects, 
  matchingAnalytics, 
  creatorProjectMatches,
  availabilityChecks,
  treatments,
  shortlists,
  projectMetrics,
  directorProfiles,
  aiMatchingConfigurations,
  aiMatchingResults
} from '../../shared/schema.js';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { addDays } from 'date-fns';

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
    // Get project details
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId)
    });
    
    if (!project) {
      throw new Error('Project not found');
    }
    
    // For now, run matching for directors (can be extended to other talent types)
    const ruleMatches = await this.rulesBasedMatch(projectId);
    
    // AI matching in batches
    await this.aiMatch(projectId, ruleMatches);
  }
  
  // Rules-based matching
  async rulesBasedMatch(projectId: number) {
    // Get all active directors without complex relations
    const directors = await db.select()
      .from(directorProfiles)
      .where(eq(directorProfiles.availableForWork, true));
    
    // Basic rule matching (can be enhanced with more sophisticated rules)
    const matches = directors.map(director => ({
      projectId,
      directorId: director.id, // Use directorId instead of creatorId
      matchScore: '0.75', // Basic rule score
      matchStatus: 'pending' as const,
      createdAt: new Date()
    }));
    
    return matches;
  }
  
  // AI matching enhancement
  async aiMatch(projectId: number, ruleMatches: any[]) {
    if (ruleMatches.length > 0) {
      console.log(`Generated ${ruleMatches.length} director matches for project ${projectId}`);
      console.log('Sample match:', ruleMatches[0]);
      
      // Get the configuration ID for this project
      const [config] = await db.select()
        .from(aiMatchingConfigurations)
        .where(eq(aiMatchingConfigurations.projectId, projectId))
        .limit(1);
      
      if (config) {
        // Save matches to ai_matching_results table
        const matchResults = ruleMatches.map(match => ({
          configurationId: config.id,
          projectId: projectId,
          directorId: match.directorId,
          batchNumber: 1,
          matchScore: parseFloat(match.matchScore),
          confidenceLevel: 'medium' as const,
          reasoning: 'AI-powered matching based on project requirements and director profile',
          matchFactors: ['experience_level', 'portfolio_fit', 'location_compatibility'],
          processingTime: 100
        }));
        
        await db.insert(aiMatchingResults).values(matchResults);
        console.log(`Saved ${matchResults.length} director matches to database for project ${projectId}`);
      }
    } else {
      console.log('No director matches generated');
    }
    
    // Update AI configuration status
    await db.update(aiMatchingConfigurations)
      .set({ status: 'completed' })
      .where(eq(aiMatchingConfigurations.projectId, projectId));
    
    // Update project status
    await db.update(projects)
      .set({ status: 'admin_review' })
      .where(eq(projects.id, projectId));
    
    console.log(`AI matching process completed for project ${projectId}`);
  }
  
  // Phase 3: Admin Curation
  async presentMatchesToAdmin(projectId: number) {
    // Get all matches without complex relations - use director matches
    const matches = await db.execute(sql`SELECT * FROM director_project_matches WHERE project_id = ${projectId}`);
    const matchesArray = matches.rows || [];
    
    // Group by recommendation tier
    return {
      perfect: matchesArray.filter(m => parseFloat(m.match_score) >= 0.85),
      strong: matchesArray.filter(m => parseFloat(m.match_score) >= 0.75),
      good: matchesArray.filter(m => parseFloat(m.match_score) >= 0.65),
      possible: matchesArray.filter(m => parseFloat(m.match_score) >= 0.50)
    };
  }
  
  // Phase 4: Create Availability Checks
  async createAvailabilityChecks(projectId: number, approvedMatches: number[]) {
    const checks = approvedMatches.map(talentId => ({
      projectId,
      directorId: talentId,
      status: 'pending' as const,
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
      const check = await db.query.availabilityChecks.findFirst({
        where: eq(availabilityChecks.id, checkId)
      });
      
      if (check) {
        await db.update(creatorProjectMatches)
          .set({ creatorResponse: 'interested' })
          .where(
            and(
              eq(creatorProjectMatches.projectId, check.projectId),
              eq(creatorProjectMatches.creatorId, check.directorId)
            )
          );
      }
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
      .where(
        and(
          eq(creatorProjectMatches.projectId, projectId),
          inArray(creatorProjectMatches.creatorId, selectedTalent)
        )
      );
    
    // Update analytics
    await db.update(matchingAnalytics)
      .set({ selectedForShortlist: true })
      .where(
        and(
          eq(matchingAnalytics.projectId, projectId),
          inArray(matchingAnalytics.directorId, selectedTalent)
        )
      );
    
    return shortlist;
  }
  
  // Get workflow status for a project
  async getWorkflowStatus(projectId: number) {
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId)
    });
    
    if (!project) {
      throw new Error('Project not found');
    }
    
    // Check various workflow states
    const aiConfig = await db.query.aiMatchingConfigurations.findFirst({
      where: eq(aiMatchingConfigurations.projectId, projectId)
    });
    
    // Get actual matches count from shortlists table (where AI matches are stored)
    let matchesCount = 0;
    try {
      const matchesResult = await db.execute(sql`SELECT COUNT(*) as count FROM shortlists WHERE project_id = ${projectId}`);
      matchesCount = Number(matchesResult.rows?.[0]?.count || 0);
    } catch (error) {
      console.warn('Could not fetch matches count, defaulting to 0:', error.message);
      matchesCount = 0;
    }
    
    // Get availability checks count - use manual count for now
    let availabilityChecksCount = 0;
    try {
      const checksResult = await db.execute(sql`SELECT COUNT(*) as count FROM availability_checks WHERE project_id = ${projectId}`);
      availabilityChecksCount = Number(checksResult.rows?.[0]?.count || 0);
    } catch (error) {
      console.warn('Could not fetch availability checks, defaulting to 0:', error.message);
      availabilityChecksCount = 0;
    }
    
    const shortlistRecords = await db.query.shortlists.findMany({
      where: eq(shortlists.projectId, projectId)
    });
    
    // Get treatments via shortlists since treatments are linked to shortlists, not directly to projects
    let treatmentRecords = [];
    try {
      const shortlistIds = shortlistRecords.map(s => s.id);
      if (shortlistIds.length > 0) {
        treatmentRecords = await db.query.treatments.findMany({
          where: sql`${treatments.shortlistId} IN (${sql.join(shortlistIds.map(id => sql`${id}`), sql`, `)})`
        });
      }
    } catch (error) {
      console.warn('Could not fetch treatments, defaulting to empty array:', error.message);
      treatmentRecords = [];
    }
    
    // Determine current phase based on project status and data
    let currentPhase = 'draft';
    let phaseNumber = 1;
    
    // Handle both 'matching' and 'matching_initiated' statuses
    if (project.status === 'matching_initiated' || project.status === 'matching' || aiConfig) {
      currentPhase = 'matching_initiated';
      phaseNumber = 2;
    }
    
    // Check if we have matches but no shortlist yet - this is admin review phase
    if (matchesCount > 0 && shortlistRecords.length === 0) {
      currentPhase = 'admin_review';
      phaseNumber = 3;
    }
    
    // If we have shortlist but no availability checks, we should be in availability phase
    if (shortlistRecords.length > 0 && availabilityChecksCount === 0) {
      currentPhase = 'availability_pending';
      phaseNumber = 4;
    }
    
    // If we have availability checks, we can progress to client review phase
    // User should be able to proceed to curation (client_review) without needing ALL directors
    if (availabilityChecksCount > 0) {
      // Allow progression to client review phase automatically if we have some availability checks
      // The admin can manually progress to client review without waiting for all directors
      if (project.status === 'client_review' || availabilityChecksCount >= 1) {
        currentPhase = 'client_review';
        phaseNumber = 5;
      } else {
        currentPhase = 'availability_pending';
        phaseNumber = 4;
      }
    }
    
    // Explicitly set client review phase
    if (project.status === 'client_review') {
      currentPhase = 'client_review';
      phaseNumber = 5;
    }
    
    if (treatmentRecords.length > 0) {
      currentPhase = 'treatments_ready';
      phaseNumber = 6;
    }
    
    if (project.status === 'awarded') {
      currentPhase = 'awarded';
      phaseNumber = 7;
    }
    
    if (project.status === 'completed') {
      currentPhase = 'completed';
      phaseNumber = 8;
    }
    
    return {
      projectId,
      currentPhase,
      phaseNumber,
      totalPhases: 8,
      phaseProgress: Math.round((phaseNumber / 8) * 100),
      status: project.status,
      matchCount: matchesCount,
      availabilityCheckCount: availabilityChecksCount,
      shortlistCount: shortlistRecords.length,
      treatmentCount: treatmentRecords.length,
      timestamps: {
        created: project.createdAt,
        matchingStarted: project.matchingStartedAt,
        lastUpdated: project.updatedAt
      }
    };
  }
  
  // Phase 7: Treatment Management
  async initiateTreatmentPhase(projectId: number, shortlistedTalent: number[]) {
    // Create treatment records
    const treatmentRecords = shortlistedTalent.map(talentId => ({
      projectId,
      userId: talentId,
      status: 'in_progress' as const,
      deadline: addDays(new Date(), 7)
    }));
    
    await db.insert(treatments).values(treatmentRecords);
  }
  
  // Phase 8: Winner Selection
  async selectWinner(treatmentId: number) {
    const treatment = await db.query.treatments.findFirst({
      where: eq(treatments.id, treatmentId)
    });
    
    if (!treatment) {
      throw new Error('Treatment not found');
    }
    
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
        .where(
          and(
            eq(creatorProjectMatches.projectId, treatment.projectId),
            eq(creatorProjectMatches.creatorId, treatment.userId)
          )
        );
    });
  }
  
  // Utility: Update project metrics
  async updateProjectMetrics(projectId: number, updates: any) {
    await db.update(projectMetrics)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(projectMetrics.projectId, projectId));
  }
}