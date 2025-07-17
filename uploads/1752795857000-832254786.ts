import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { talentAvailabilityRespond } from './availability-check-api';
import { WorkflowHelpers } from './workflow-state-machine';
import { addHours, addDays } from 'date-fns';

// Mock dependencies
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn()
  }
}));

jest.mock('./workflow-state-machine', () => ({
  WorkflowHelpers: {
    getCurrentState: jest.fn(),
    transitionTo: jest.fn()
  }
}));

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  sql: jest.fn((strings, ...values) => {
    if (Array.isArray(strings)) {
      return strings.join('');
    }
    return strings;
  })
}));

// Mock schema
jest.mock('./schema', () => ({
  creativeAvailabilityChecks: {}
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  addHours: jest.fn((date, hours) => new Date(date.getTime() + hours * 60 * 60 * 1000)),
  addDays: jest.fn((date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000))
}));

describe('Talent Availability Respond API', () => {
  let mockDb: any;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Get mocked modules
    mockDb = require('./db').db;
    
    // Setup response mocks
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnThis();
    
    mockRes = {
      status: statusMock,
      json: jsonMock
    };

    // Setup default request with talent user
    mockReq = {
      user: {
        id: 1,
        email: 'talent@example.com',
        role: 'talent'
      },
      params: { id: '1' },
      body: {
        interestLevel: 4,
        availabilityNotes: 'Very interested in this project',
        quotedRate: 150000, // $1500 in cents
        hasCalendarConflict: false,
        workLocationPreference: 'on_location'
      }
    };
  });

  describe('talentAvailabilityRespond', () => {
    it('should successfully submit talent response', async () => {
      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending',
            responseDeadline: addHours(new Date(), 24), // 24 hours from now
            requestSentAt: new Date()
          }])
        })
      });

      // Mock update
      mockDb.update.mockReturnValueOnce({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              userId: 1,
              projectId: 123,
              status: 'responded',
              interestLevel: 4,
              availabilityNotes: 'Very interested in this project',
              quotedRate: 150000,
              responseReceivedAt: new Date()
            }])
          })
        })
      });

      // Mock remaining checks query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 2 }])
        })
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'availability_check_initiated'
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Availability response submitted successfully',
        check: expect.objectContaining({
          id: 1,
          status: 'responded',
          interestLevel: 4,
          availabilityNotes: 'Very interested in this project',
          quotedRate: 150000
        }),
        remainingChecks: 2,
        projectId: 123
      });
    });

    it('should handle availability check not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Availability check not found'
      });
    });

    it('should handle access denied for wrong user', async () => {
      mockReq.user = { id: 2, email: 'other@example.com', role: 'talent' };

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1, // Different user
            projectId: 123,
            status: 'pending'
          }])
        })
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Access denied. You can only respond to your own availability checks.'
      });
    });

    it('should handle non-pending status', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'responded' // Already responded
          }])
        })
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Availability check is not in pending status',
        currentStatus: 'responded'
      });
    });

    it('should handle expired deadline', async () => {
      const pastDeadline = addHours(new Date(), -1); // 1 hour ago
      
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending',
            responseDeadline: pastDeadline
          }])
        })
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Response deadline has passed',
        deadline: pastDeadline
      });
    });

    it('should validate interest level range', async () => {
      mockReq.body = {
        ...mockReq.body,
        interestLevel: 6 // Invalid - should be 1-5
      };

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });

    it('should validate quoted rate minimum', async () => {
      mockReq.body = {
        ...mockReq.body,
        quotedRate: -100 // Invalid - should be >= 0
      };

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });

    it('should handle all availability checks complete', async () => {
      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending',
            responseDeadline: addHours(new Date(), 24),
            requestSentAt: new Date()
          }])
        })
      });

      // Mock update
      mockDb.update.mockReturnValueOnce({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              userId: 1,
              projectId: 123,
              status: 'responded',
              interestLevel: 4,
              responseReceivedAt: new Date()
            }])
          })
        })
      });

      // Mock no remaining checks
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'availability_check_in_progress'
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'availability_check_completed');
    });

    it('should handle missing required fields', async () => {
      mockReq.body = {
        interestLevel: 4
        // Missing quotedRate
      };

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });

    it('should handle database errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to process availability response',
        details: 'Database connection failed'
      });
    });

    it('should handle workflow state transitions correctly', async () => {
      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending',
            responseDeadline: addHours(new Date(), 24),
            requestSentAt: new Date()
          }])
        })
      });

      // Mock update
      mockDb.update.mockReturnValueOnce({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              userId: 1,
              projectId: 123,
              status: 'responded',
              interestLevel: 5,
              responseReceivedAt: new Date()
            }])
          })
        })
      });

      // Mock no remaining checks
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      // Mock workflow state in different phase
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'availability_check_initiated'
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'availability_check_completed');
    });

    it('should handle optional fields correctly', async () => {
      mockReq.body = {
        interestLevel: 3,
        quotedRate: 200000,
        hasCalendarConflict: true,
        conflictDates: ['2024-01-15', '2024-01-16'],
        workLocationPreference: 'remote',
        workLocationCountry: 'United States',
        workLocationCity: 'San Francisco'
      };

      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending',
            responseDeadline: addHours(new Date(), 24),
            requestSentAt: new Date()
          }])
        })
      });

      // Mock update
      mockDb.update.mockReturnValueOnce({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              userId: 1,
              projectId: 123,
              status: 'responded',
              interestLevel: 3,
              quotedRate: 200000,
              hasCalendarConflict: true,
              conflictDates: ['2024-01-15', '2024-01-16'],
              workLocationPreference: 'remote',
              workLocationCountry: 'United States',
              workLocationCity: 'San Francisco',
              responseReceivedAt: new Date()
            }])
          })
        })
      });

      // Mock remaining checks
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 1 }])
        })
      });

      await talentAvailabilityRespond(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Availability response submitted successfully',
        check: expect.objectContaining({
          id: 1,
          status: 'responded',
          interestLevel: 3,
          quotedRate: 200000
        }),
        remainingChecks: 1,
        projectId: 123
      });
    });
  });
});