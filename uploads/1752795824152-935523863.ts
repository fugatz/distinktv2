import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { initiateAIMatching, getAIMatchingStatus } from './ai-matching';

// Mock the database
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
    transaction: jest.fn(),
    update: jest.fn()
  }
}));

// Mock the workflow helpers
jest.mock('./workflow-state-machine', () => ({
  WorkflowHelpers: {
    getCurrentState: jest.fn(),
    canTransition: jest.fn(),
    initiateMatching: jest.fn()
  }
}));

// Mock drizzle-orm
jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  desc: jest.fn()
}));

// Mock the schema
jest.mock('@shared/schema', () => ({
  projects: {},
  aiMatchingConfigurations: {},
  projectMetrics: {},
  directorProfiles: {},
  shortlists: {},
  clientProfiles: {},
  users: {}
}));

describe('AI Matching Initiation API', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockDb: any;
  let mockWorkflowHelpers: any;

  beforeEach(() => {
    mockRequest = {
      params: { projectId: '123' },
      body: {},
      user: { id: 456 }
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };

    // Reset mocks
    jest.clearAllMocks();

    // Get mocked modules
    mockDb = require('./db').db;
    mockWorkflowHelpers = require('./workflow-state-machine').WorkflowHelpers;
  });

  describe('initiateAIMatching', () => {
    it('should successfully initiate AI matching with valid parameters', async () => {
      // Mock database responses
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'idle' }])
        })
      });

      mockDb.insert.mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 123,
            batchSize: 20,
            minMatchScore: '0.85',
            dayRateVariance: '0.15',
            maxBatches: null,
            status: 'running',
            createdAt: new Date()
          }])
        })
      });

      mockDb.transaction.mockImplementation(async (callback) => {
        await callback(mockDb);
      });

      // Mock workflow helpers
      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'idle' });
      mockWorkflowHelpers.canTransition.mockReturnValue(true);
      mockWorkflowHelpers.initiateMatching.mockResolvedValue({ value: 'matching_initiated' });

      // Mock no existing configuration
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'idle' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No existing config
        })
      });

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "AI matching initiated successfully",
          configuration: expect.objectContaining({
            id: 1,
            projectId: 123,
            batchSize: 20,
            minMatchScore: '0.85',
            dayRateVariance: '0.15',
            status: 'running'
          })
        })
      );
    });

    it('should return 400 for missing projectId', async () => {
      mockRequest.params = {};

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Missing required parameter: projectId"
      });
    });

    it('should return 401 for missing admin authentication', async () => {
      mockRequest.user = undefined;

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Authentication required. Admin access only."
      });
    });

    it('should return 404 for non-existent project', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No project found
        })
      });

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Project not found"
      });
    });

    it('should return 400 for invalid project state', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'completed' }])
        })
      });

      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'completed' });
      mockWorkflowHelpers.canTransition.mockReturnValue(false);

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Project is not in a valid state for matching initiation",
        currentState: 'completed',
        details: "Project must be in 'idle' state to initiate matching"
      });
    });

    it('should return 409 for already running matching process', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'idle' }])
        })
      });

      // Mock existing configuration
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, status: 'running' }])
        })
      });

      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'idle' });
      mockWorkflowHelpers.canTransition.mockReturnValue(true);

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "AI matching is already in progress for this project",
        configurationId: 1,
        details: "Complete or cancel the existing matching process before starting a new one"
      });
    });

    it('should validate minMatchScore parameter', async () => {
      mockRequest.body = { minMatchScore: "1.5" }; // Invalid value > 1

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "minMatchScore must be between 0 and 1"
      });
    });

    it('should validate dayRateVariance parameter', async () => {
      mockRequest.body = { dayRateVariance: "-0.1" }; // Invalid value < 0

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "dayRateVariance must be between 0 and 1"
      });
    });

    it('should handle database errors gracefully', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'idle' }])
        })
      });

      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'idle' });
      mockWorkflowHelpers.canTransition.mockReturnValue(true);

      // Mock database error
      mockDb.transaction.mockRejectedValue(new Error('Database connection failed'));

      await initiateAIMatching(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "An error occurred while initiating AI matching",
        details: "Database connection failed"
      });
    });
  });

  describe('getAIMatchingStatus', () => {
    it('should return matching status successfully', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'matching_initiated', matchingStartedAt: new Date() }])
        })
      });

      // Mock configuration exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([{
              id: 1,
              projectId: 123,
              currentBatch: 2,
              maxBatches: 5,
              totalMatched: 10,
              totalProcessed: 50,
              status: 'running',
              updatedAt: new Date()
            }])
          })
        })
      });

      // Mock metrics
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            totalDirectorsMatched: 10,
            totalDirectorsInterested: 5,
            totalDirectorsShortlisted: 2,
            aiMatchingDate: new Date()
          }])
        })
      });

      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'matching_initiated' });

      await getAIMatchingStatus(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 123,
          status: 'matching_initiated',
          workflowState: 'matching_initiated',
          configuration: expect.objectContaining({
            status: 'running'
          }),
          metrics: expect.objectContaining({
            totalMatched: 10,
            totalProcessed: 50
          }),
          progress: expect.objectContaining({
            percentage: 40, // 2/5 * 100
            currentBatch: 2,
            maxBatches: 5,
            isComplete: false
          })
        })
      );
    });

    it('should return 400 for missing projectId', async () => {
      mockRequest.params = {};

      await getAIMatchingStatus(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Missing required parameter: projectId"
      });
    });

    it('should return 404 for non-existent project', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No project found
        })
      });

      await getAIMatchingStatus(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: "Project not found"
      });
    });

    it('should handle missing configuration gracefully', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, status: 'idle' }])
        })
      });

      // Mock no configuration
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([])
          })
        })
      });

      // Mock no metrics
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      mockWorkflowHelpers.getCurrentState.mockReturnValue({ value: 'idle' });

      await getAIMatchingStatus(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 123,
          status: 'idle',
          workflowState: 'idle',
          configuration: null,
          metrics: expect.objectContaining({
            totalMatched: 0,
            totalProcessed: 0
          }),
          progress: expect.objectContaining({
            percentage: 0,
            currentBatch: 0,
            maxBatches: null,
            isComplete: false
          })
        })
      );
    });
  });
});