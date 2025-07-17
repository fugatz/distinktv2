import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { projectWorkflowMachine, WorkflowHelpers } from './workflow-state-machine';
import { interpret } from 'xstate';

// Mock the database operations
jest.mock('./db', () => ({
  db: {
    update: jest.fn().mockReturnValue({
      set: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue(undefined)
      })
    }),
    insert: jest.fn().mockReturnValue({
      values: jest.fn().mockResolvedValue(undefined)
    }),
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockReturnValue({
        where: jest.fn().mockResolvedValue([])
      })
    })
  }
}));

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn()
}));

jest.mock('./schema', () => ({
  projects: {},
  projectMetrics: {},
  matchingAnalytics: {},
  availabilityChecks: {},
  creatorProjectMatches: {},
  treatments: {}
}));

describe('Project Workflow State Machine', () => {
  let service: any;

  beforeEach(() => {
    service = interpret(projectWorkflowMachine.withContext({
      projectId: 1,
      timestamps: {}
    }));
    service.start();
  });

  afterEach(() => {
    service.stop();
  });

  describe('Initial State', () => {
    it('should start in idle state', () => {
      expect(service.getSnapshot().value).toBe('idle');
    });

    it('should accept INITIATE_MATCHING event from idle', () => {
      const snapshot = service.getSnapshot();
      expect(snapshot.can({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 })).toBe(true);
    });
  });

  describe('State Transitions', () => {
    it('should transition from idle to matching_initiated', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      expect(service.getSnapshot().value).toBe('matching_initiated');
    });

    it('should transition from matching_initiated to admin_review', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      expect(service.getSnapshot().value).toBe('admin_review');
    });

    it('should transition from admin_review to admin_curation', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId: 1, approvedMatches: [1, 2, 3] });
      expect(service.getSnapshot().value).toBe('admin_curation');
    });

    it('should transition from admin_curation to availability_pending', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId: 1, approvedMatches: [1, 2, 3] });
      service.send({ type: 'START_AVAILABILITY_CHECK', projectId: 1 });
      expect(service.getSnapshot().value).toBe('availability_pending');
    });

    it('should complete full workflow to awarded state', () => {
      // Initial matching
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId: 1, approvedMatches: [1, 2, 3] });
      service.send({ type: 'START_AVAILABILITY_CHECK', projectId: 1 });
      
      // Availability check
      service.send({ type: 'AVAILABILITY_CHECK_COMPLETE', projectId: 1, responseCount: 5 });
      service.send({ type: 'AVAILABILITY_CHECK_COMPLETE', projectId: 1, responseCount: 5 });
      
      // Client review and shortlisting
      service.send({ type: 'CLIENT_REVIEW_COMPLETE', projectId: 1, shortlistedIds: [1, 2] });
      service.send({ type: 'SHORTLIST_NOTIFIED', projectId: 1 });
      
      // Treatments and selection
      service.send({ type: 'TREATMENTS_READY', projectId: 1 });
      service.send({ type: 'START_SELECTION', projectId: 1 });
      service.send({ type: 'WINNER_SELECTED', projectId: 1, winnerId: 1 });
      service.send({ type: 'PROJECT_AWARDED', projectId: 1, awardedTo: 1 });
      
      expect(service.getSnapshot().value).toBe('awarded');
    });
  });

  describe('Context Updates', () => {
    it('should update context with project and admin IDs', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 123, adminId: 456 });
      const context = service.getSnapshot().context;
      expect(context.projectId).toBe(123);
      expect(context.adminId).toBe(456);
    });

    it('should update context with match count', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 15 });
      const context = service.getSnapshot().context;
      expect(context.matchCount).toBe(15);
    });

    it('should update context with timestamps', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      const context = service.getSnapshot().context;
      expect(context.timestamps.matchingInitiated).toBeInstanceOf(Date);
    });
  });

  describe('Guards', () => {
    it('should prevent availability check without approved matches', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId: 1, approvedMatches: [] });
      
      const snapshot = service.getSnapshot();
      expect(snapshot.can({ type: 'START_AVAILABILITY_CHECK', projectId: 1 })).toBe(false);
    });

    it('should allow availability check with approved matches', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'MATCHING_COMPLETE', projectId: 1, matchCount: 10 });
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId: 1, approvedMatches: [1, 2, 3] });
      
      const snapshot = service.getSnapshot();
      expect(snapshot.can({ type: 'START_AVAILABILITY_CHECK', projectId: 1 })).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should transition to error state on error event', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'ERROR', error: 'Test error' });
      expect(service.getSnapshot().value).toBe('error');
    });

    it('should recover from error state', () => {
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      service.send({ type: 'ERROR', error: 'Test error' });
      service.send({ type: 'INITIATE_MATCHING', projectId: 1, adminId: 1 });
      expect(service.getSnapshot().value).toBe('matching_initiated');
    });
  });
});

describe('Workflow Helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initiateMatching', () => {
    it('should initiate matching successfully', async () => {
      const result = await WorkflowHelpers.initiateMatching(1, 123);
      expect(result).toBeDefined();
      expect(result.context.projectId).toBe(1);
      expect(result.context.adminId).toBe(123);
    });
  });

  describe('completeMatching', () => {
    it('should complete matching with match count', async () => {
      await WorkflowHelpers.initiateMatching(1, 123);
      const result = await WorkflowHelpers.completeMatching(1, 10);
      expect(result).toBeDefined();
      expect(result.context.matchCount).toBe(10);
    });
  });

  describe('getCurrentState', () => {
    it('should return current state', () => {
      const state = WorkflowHelpers.getCurrentState(1);
      expect(state).toBeDefined();
      expect(state.value).toBe('idle');
    });
  });

  describe('canTransition', () => {
    it('should check if transition is valid', () => {
      const canTransition = WorkflowHelpers.canTransition(1, {
        type: 'INITIATE_MATCHING',
        projectId: 1,
        adminId: 1
      });
      expect(canTransition).toBe(true);
    });
  });
});