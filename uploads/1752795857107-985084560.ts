import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, jest } from '@jest/globals';
import request from 'supertest';
import { Express } from 'express';
import { db } from './db';
import { 
  projects, 
  users, 
  clientProfiles,
  creatorProfiles,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  creatorProjectMatches,
  creativeAvailabilityChecks,
  treatments,
  projectMetrics,
  matchingAnalytics
} from './schema';
import { eq, and, sql } from 'drizzle-orm';
import { WorkflowHelpers } from './workflow-state-machine';
import { createTestApp } from './test-helpers';
import { generateTestData, cleanupTestData } from './test-data-generator';

// Test data interfaces
interface TestUser {
  id: number;
  email: string;
  role: string;
  authToken: string;
}

interface TestProject {
  id: number;
  title: string;
  clientId: number;
  status: string;
  createdAt: Date;
}

interface TestTalent {
  id: number;
  userId: number;
  role: string;
  dayRate: number;
  tier?: string;
}

interface WorkflowTestContext {
  app: Express;
  client: TestUser;
  admin: TestUser;
  talent: TestTalent[];
  project: TestProject;
  matches: any[];
  shortlist: number[];
  treatments: any[];
  selectedWinner: any;
}

describe('End-to-End Workflow Integration Tests', () => {
  let context: WorkflowTestContext;
  let testDataIds: number[] = [];

  beforeAll(async () => {
    // Create test application
    const app = await createTestApp();
    
    // Generate test data
    const testData = await generateTestData();
    testDataIds = testData.ids;
    
    context = {
      app,
      client: testData.client,
      admin: testData.admin,
      talent: testData.talent,
      project: testData.project,
      matches: [],
      shortlist: [],
      treatments: [],
      selectedWinner: null
    };
  });

  afterAll(async () => {
    // Cleanup test data
    await cleanupTestData(testDataIds);
  });

  beforeEach(async () => {
    // Reset workflow state before each test
    await WorkflowHelpers.resetWorkflowState(context.project.id);
  });

  describe('Complete Workflow - Happy Path', () => {
    it('should complete the full talent matching workflow successfully', async () => {
      // Step 1: Initiate AI Matching
      console.log('🚀 Step 1: Initiating AI Matching...');
      const matchingResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          batchSize: 10,
          minMatchScore: "0.70",
          dayRateVariance: "0.20"
        })
        .expect(200);

      expect(matchingResponse.body).toMatchObject({
        message: 'AI matching initiated successfully',
        projectId: context.project.id,
        batchSize: 10,
        status: 'matching_initiated'
      });

      // Verify project status updated
      const [updatedProject] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, context.project.id));
      
      expect(updatedProject.status).toBe('matching_initiated');

      // Step 2: Execute AI Matching
      console.log('🤖 Step 2: Executing AI Matching...');
      const executionResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/execute`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          enableParallelProcessing: true,
          maxConcurrentWorkers: 2
        })
        .expect(200);

      expect(executionResponse.body.message).toContain('AI matching executed');
      
      // Verify matches were created
      const matches = await db
        .select()
        .from(creatorProjectMatches)
        .where(eq(creatorProjectMatches.projectId, context.project.id));
      
      expect(matches.length).toBeGreaterThan(0);
      context.matches = matches;

      // Step 3: Admin Curation
      console.log('👨‍💼 Step 3: Admin Curation...');
      const curationData = {
        matches: context.matches.slice(0, 3).map(match => ({
          matchId: match.id,
          tier: match.matchScore > 0.8 ? 'gold' : match.matchScore > 0.6 ? 'silver' : 'bronze',
          adminNotes: `Curated match for ${match.role}`,
          status: 'approved'
        })),
        reason: 'Initial curation based on match scores'
      };

      const curationResponse = await request(context.app)
        .put(`/api/projects/${context.project.id}/matches/curate`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send(curationData)
        .expect(200);

      expect(curationResponse.body.message).toContain('Matches curated successfully');
      expect(curationResponse.body.updatedCount).toBe(3);

      // Step 4: Approve Matches
      console.log('✅ Step 4: Approving Matches...');
      const approvalResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/matches/approve`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          matchIds: context.matches.slice(0, 3).map(m => m.id),
          notifyTalent: true
        })
        .expect(200);

      expect(approvalResponse.body.message).toContain('Matches approved');

      // Step 5: Create Availability Checks
      console.log('📅 Step 5: Creating Availability Checks...');
      const availabilityResponse = await request(context.app)
        .post('/api/availability-checks/batch-create')
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          projectId: context.project.id,
          talentIds: context.talent.slice(0, 3).map(t => t.userId),
          message: 'Are you available for this exciting project?',
          responseDeadlineHours: 72,
          roles: ['director', 'photographer', 'editor']
        })
        .expect(201);

      expect(availabilityResponse.body.message).toContain('Availability checks created');
      expect(availabilityResponse.body.checksCreated).toBe(3);

      // Step 6: Talent Availability Responses
      console.log('🎭 Step 6: Talent Availability Responses...');
      const availabilityChecks = await db
        .select()
        .from(creativeAvailabilityChecks)
        .where(eq(creativeAvailabilityChecks.projectId, context.project.id));

      // Simulate talent responses
      for (let i = 0; i < Math.min(3, availabilityChecks.length); i++) {
        const check = availabilityChecks[i];
        const talent = context.talent[i];
        
        const responseData = {
          interestLevel: 4 + (i * 0.3), // 4.0 to 4.6
          availabilityNotes: `I'm very interested in this project!`,
          quotedRate: talent.dayRate * 100, // Convert to cents
          hasCalendarConflict: false,
          workLocationPreference: 'flexible'
        };

        const responseResult = await request(context.app)
          .put(`/api/availability-checks/${check.id}/respond`)
          .set('Authorization', `Bearer ${context.admin.authToken}`) // Simulating talent auth
          .send(responseData)
          .expect(200);

        expect(responseResult.body.message).toContain('Availability response updated');
      }

      // Step 7: Client Shortlisting
      console.log('🎯 Step 7: Client Shortlisting...');
      const availableTalent = await request(context.app)
        .get(`/api/projects/${context.project.id}/available-talent`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .query({ minInterestLevel: 4 })
        .expect(200);

      expect(availableTalent.body.availableTalent.length).toBeGreaterThan(0);
      
      const shortlistIds = availableTalent.body.availableTalent.slice(0, 2).map((t: any) => t.userId);
      context.shortlist = shortlistIds;

      const shortlistResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/shortlist`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .send({
          talentIds: shortlistIds,
          notes: 'These are our top picks based on availability and interest',
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          notifyTalent: true
        })
        .expect(201);

      expect(shortlistResponse.body.message).toContain('Shortlist created successfully');
      expect(shortlistResponse.body.shortlistedCount).toBe(2);

      // Step 8: Create Treatment Requests
      console.log('📝 Step 8: Creating Treatment Requests...');
      const treatmentRequestResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/treatments`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .send({
          deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
          message: 'Please submit your creative treatment for this project',
          roles: ['director', 'photographer']
        })
        .expect(201);

      expect(treatmentRequestResponse.body.message).toContain('Treatment requests created');

      // Step 9: Treatment Submissions
      console.log('🎨 Step 9: Treatment Submissions...');
      const treatmentsList = await request(context.app)
        .get('/api/treatments')
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .query({ projectId: context.project.id })
        .expect(200);

      expect(treatmentsList.body.treatments.length).toBeGreaterThan(0);
      context.treatments = treatmentsList.body.treatments;

      // Simulate treatment submissions
      for (let i = 0; i < Math.min(2, context.treatments.length); i++) {
        const treatment = context.treatments[i];
        
        const submissionData = {
          content: `This is my creative treatment for ${context.project.title}. I envision a compelling narrative that captures the essence of the brand while engaging the target audience through innovative visual storytelling and strategic creative direction.`,
          title: `Creative Treatment - ${treatment.user.name}`,
          budget: 75000 + (i * 10000),
          timeline: '3 weeks production + 1 week post-production',
          notes: 'Looking forward to bringing this vision to life!'
        };

        const submissionResponse = await request(context.app)
          .put(`/api/treatments/${treatment.id}/submit`)
          .set('Authorization', `Bearer ${context.admin.authToken}`) // Simulating talent auth
          .send(submissionData)
          .expect(200);

        expect(submissionResponse.body.message).toContain('Treatment submitted successfully');
      }

      // Step 10: Treatment Reviews
      console.log('📋 Step 10: Treatment Reviews...');
      const submittedTreatments = await request(context.app)
        .get('/api/treatments')
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .query({ projectId: context.project.id, status: 'submitted' })
        .expect(200);

      expect(submittedTreatments.body.treatments.length).toBeGreaterThan(0);

      // Review treatments
      for (let i = 0; i < submittedTreatments.body.treatments.length; i++) {
        const treatment = submittedTreatments.body.treatments[i];
        
        const reviewData = {
          status: i === 0 ? 'approved' : 'approved', // Approve all for testing
          feedback: `Great creative approach! ${i === 0 ? 'This is our preferred direction.' : 'Strong alternative concept.'}`,
          clientNotes: `Review notes for treatment ${i + 1}`
        };

        const reviewResponse = await request(context.app)
          .put(`/api/treatments/${treatment.id}/review`)
          .set('Authorization', `Bearer ${context.client.authToken}`)
          .send(reviewData)
          .expect(200);

        expect(reviewResponse.body.message).toContain('Treatment reviewed successfully');
      }

      // Step 11: Winner Selection
      console.log('🏆 Step 11: Winner Selection...');
      const approvedTreatments = await request(context.app)
        .get('/api/treatments')
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .query({ projectId: context.project.id, status: 'approved' })
        .expect(200);

      expect(approvedTreatments.body.treatments.length).toBeGreaterThan(0);
      
      const winningTreatment = approvedTreatments.body.treatments[0];
      context.selectedWinner = winningTreatment;

      const selectionData = {
        treatmentId: winningTreatment.id,
        clientFeedback: 'Excellent creative vision and execution plan. We are excited to work with you!',
        agreedRate: 85000 * 100, // Convert to cents
        projectDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        contractTerms: 'Standard production contract with milestone payments',
        reasonForSelection: 'Best overall creative approach and team capability'
      };

      const selectionResponse = await request(context.app)
        .put(`/api/treatments/${winningTreatment.id}/select`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .send(selectionData)
        .expect(200);

      expect(selectionResponse.body.message).toContain('Winner selected successfully');
      expect(selectionResponse.body.selection.winnerId).toBe(winningTreatment.userId);

      // Step 12: Project Award
      console.log('🎖️ Step 12: Project Award...');
      const awardData = {
        winnerId: winningTreatment.userId,
        clientFeedback: 'We are thrilled to award this project to you. Looking forward to an amazing collaboration!',
        agreedRate: 85000 * 100,
        projectDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        contractTerms: 'Full production contract with milestone payments and IP rights',
        reasonForSelection: 'Outstanding creative vision, professional approach, and perfect team fit'
      };

      const awardResponse = await request(context.app)
        .post(`/api/projects/${context.project.id}/award`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .send(awardData)
        .expect(200);

      expect(awardResponse.body.message).toContain('Project awarded successfully');
      expect(awardResponse.body.award.winnerId).toBe(winningTreatment.userId);
      expect(awardResponse.body.projectStatus).toBe('awarded');

      // Step 13: Verify Final State
      console.log('🔍 Step 13: Verifying Final State...');
      
      // Check project status
      const [finalProject] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, context.project.id));
      
      expect(finalProject.status).toBe('awarded');
      expect(finalProject.awardDate).toBeDefined();
      expect(finalProject.finalOutcome).toBe('completed');

      // Check winner match status
      const [winnerMatch] = await db
        .select()
        .from(creatorProjectMatches)
        .where(
          and(
            eq(creatorProjectMatches.projectId, context.project.id),
            eq(creatorProjectMatches.creatorId, winningTreatment.userId)
          )
        );
      
      expect(winnerMatch.matchStatus).toBe('contracted');
      expect(winnerMatch.finalOutcome).toBe('contracted');
      expect(winnerMatch.clientResponse).toBe('selected');

      // Check workflow state
      const workflowState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(workflowState.value).toBe('project_awarded');

      // Verify analytics data was created
      const analyticsData = await db
        .select()
        .from(matchingAnalytics)
        .where(eq(matchingAnalytics.projectId, context.project.id));
      
      expect(analyticsData.length).toBeGreaterThan(0);

      console.log('✅ Complete workflow test passed successfully!');
    });

    it('should handle workflow state transitions correctly', async () => {
      // Test workflow state progression
      let currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('idle');

      // Transition through states
      await WorkflowHelpers.transitionTo(context.project.id, 'matching_initiated');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('matching_initiated');

      await WorkflowHelpers.transitionTo(context.project.id, 'admin_review');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('admin_review');

      await WorkflowHelpers.transitionTo(context.project.id, 'availability_check');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('availability_check');

      await WorkflowHelpers.transitionTo(context.project.id, 'client_shortlisting');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('client_shortlisting');

      await WorkflowHelpers.transitionTo(context.project.id, 'treatments_requested');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('treatments_requested');

      await WorkflowHelpers.transitionTo(context.project.id, 'treatments_received');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('treatments_received');

      await WorkflowHelpers.transitionTo(context.project.id, 'winner_selected');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('winner_selected');

      await WorkflowHelpers.transitionTo(context.project.id, 'project_awarded');
      currentState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(currentState.value).toBe('project_awarded');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle authentication failures', async () => {
      const response = await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', 'Bearer invalid-token')
        .send({})
        .expect(401);

      expect(response.body.error).toContain('Authentication');
    });

    it('should handle authorization failures', async () => {
      const response = await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${context.client.authToken}`) // Client trying admin action
        .send({})
        .expect(403);

      expect(response.body.error).toContain('admin');
    });

    it('should handle invalid project ID', async () => {
      const response = await request(context.app)
        .post('/api/projects/99999/matching/initiate')
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({})
        .expect(404);

      expect(response.body.error).toContain('Project not found');
    });

    it('should handle workflow state conflicts', async () => {
      // Try to skip steps in workflow
      const response = await request(context.app)
        .post(`/api/projects/${context.project.id}/shortlist`)
        .set('Authorization', `Bearer ${context.client.authToken}`)
        .send({
          talentIds: [context.talent[0].userId],
          notes: 'Test shortlist'
        })
        .expect(400);

      expect(response.body.error).toContain('workflow');
    });

    it('should handle database errors gracefully', async () => {
      // Mock database error
      const mockError = jest.spyOn(db, 'select').mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      const response = await request(context.app)
        .get(`/api/projects/${context.project.id}/matching/status`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .expect(500);

      expect(response.body.error).toContain('Failed');
      
      mockError.mockRestore();
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle large batch processing efficiently', async () => {
      const startTime = Date.now();
      
      const response = await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          batchSize: 50,
          minMatchScore: "0.60"
        })
        .expect(200);

      const endTime = Date.now();
      const processingTime = endTime - startTime;
      
      expect(processingTime).toBeLessThan(10000); // Should complete within 10 seconds
      expect(response.body.message).toContain('initiated');
    });

    it('should handle concurrent requests', async () => {
      const requests = [];
      
      for (let i = 0; i < 5; i++) {
        requests.push(
          request(context.app)
            .get(`/api/projects/${context.project.id}/matching/status`)
            .set('Authorization', `Bearer ${context.admin.authToken}`)
        );
      }

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.status).toBe(200);
      });
    });
  });

  describe('Data Integrity and Consistency', () => {
    it('should maintain data consistency across workflow steps', async () => {
      // Start workflow
      await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({})
        .expect(200);

      // Check database state
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, context.project.id));
      
      expect(project.status).toBe('matching_initiated');

      // Verify workflow state matches project status
      const workflowState = WorkflowHelpers.getCurrentState(context.project.id);
      expect(workflowState.value).toBe('matching_initiated');
    });

    it('should handle transaction rollbacks on errors', async () => {
      // This test would require more complex setup to simulate transaction failures
      // For now, we verify that failed operations don't leave partial state
      
      const originalProjectState = await db
        .select()
        .from(projects)
        .where(eq(projects.id, context.project.id));

      // Attempt an operation that should fail
      await request(context.app)
        .post(`/api/projects/${context.project.id}/matching/initiate`)
        .set('Authorization', `Bearer ${context.admin.authToken}`)
        .send({
          batchSize: -1 // Invalid batch size
        })
        .expect(400);

      // Verify project state unchanged
      const currentProjectState = await db
        .select()
        .from(projects)
        .where(eq(projects.id, context.project.id));

      expect(currentProjectState[0].status).toBe(originalProjectState[0].status);
    });
  });
});