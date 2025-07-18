import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  batchCreateAvailabilityChecks,
  updateAvailabilityResponse,
  queryAvailabilityChecks
} from './availability-check-api';
import { WorkflowHelpers } from './workflow-state-machine';
import { addHours } from 'date-fns';

// Mock dependencies
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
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
  inArray: jest.fn(),
  sql: jest.fn((strings, ...values) => {
    if (Array.isArray(strings)) {
      return strings.join('');
    }
    return strings;
  })
}));

// Mock schema
jest.mock('./schema', () => ({
  projects: {},
  creativeAvailabilityChecks: {},
  users: {},
  creatorProfiles: {},
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {},
  UserRole: {}
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  addHours: jest.fn((date, hours) => new Date(date.getTime() + hours * 60 * 60 * 1000)),
  addDays: jest.fn((date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000)),
  format: jest.fn(() => '2024-01-01T12:00:00Z')
}));

describe('Availability Check API', () => {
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

    // Setup default request with user
    mockReq = {
      user: {
        id: 1,
        email: 'admin@example.com',
        role: 'admin'
      }
    };
  });

  describe('batchCreateAvailabilityChecks', () => {
    beforeEach(() => {
      mockReq.body = {
        projectId: 123,
        talentIds: [1, 2, 3],
        message: 'Please confirm your availability',
        responseDeadlineHours: 72
      };
    });

    it('should successfully create availability checks', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'curation_completed'
          }])
        })
      });

      // Mock talent profiles queries
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                profile: { id: 1, userId: 10, location: 'New York', bio: 'Director bio' },
                user: { id: 10, name: 'John Director', email: 'john@example.com' }
              }
            ])
          })
        })
      });

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                profile: { id: 2, userId: 20, location: 'Los Angeles', bio: 'Photographer bio' },
                user: { id: 20, name: 'Jane Photographer', email: 'jane@example.com' }
              }
            ])
          })
        })
      });

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                profile: { id: 3, userId: 30, location: 'Chicago', bio: 'Editor bio' },
                user: { id: 30, name: 'Bob Editor', email: 'bob@example.com' }
              }
            ])
          })
        })
      });

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      // Mock existing checks query (none exist)
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      // Mock transaction
      const mockTx = {
        insert: jest.fn().mockReturnValue({
          values: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([
              { id: 1, userId: 10, projectId: 123, status: 'pending', role: 'director' },
              { id: 2, userId: 20, projectId: 123, status: 'pending', role: 'photographer' },
              { id: 3, userId: 30, projectId: 123, status: 'pending', role: 'editor' }
            ])
          })
        }),
        update: jest.fn().mockReturnValue({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue(undefined)
          })
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'curation_completed'
      });

      await batchCreateAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Availability checks created successfully',
        createdCount: 3,
        skippedCount: 0,
        responseDeadline: expect.any(String),
        checks: expect.arrayContaining([
          expect.objectContaining({
            id: expect.any(Number),
            userId: expect.any(Number),
            role: expect.any(String),
            status: 'pending'
          })
        ])
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'availability_check_initiated');
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await batchCreateAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle no valid talent found', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, title: 'Test Project' }])
        })
      });

      // Mock empty talent profiles (no results from any talent type)
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      await batchCreateAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'No valid talent found',
        details: 'None of the provided talent IDs correspond to valid talent profiles'
      });
    });

    it('should skip existing availability checks', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, title: 'Test Project' }])
        })
      });

      // Mock talent profiles
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                profile: { id: 1, userId: 10 },
                user: { id: 10, name: 'John Director', email: 'john@example.com' }
              }
            ])
          })
        })
      });

      // Mock empty results for other talent types
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      // Mock existing checks (talent already has check)
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ userId: 10 }])
        })
      });

      await batchCreateAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'All talent already have availability checks for this project',
        existingChecks: 1
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        projectId: 123,
        talentIds: [], // Empty array should fail validation
        message: 'Test message'
      };

      await batchCreateAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('updateAvailabilityResponse', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
      mockReq.body = {
        availabilityCheckId: 1,
        status: 'available',
        response: 'I am available for this project',
        hasCalendarConflict: false,
        workLocationPreference: 'on_location'
      };
    });

    it('should successfully update availability response', async () => {
      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending'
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
              status: 'available',
              creativeResponse: 'I am available for this project'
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

      await updateAvailabilityResponse(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Availability response updated successfully',
        check: expect.objectContaining({
          id: 1,
          status: 'available'
        }),
        remainingChecks: 2
      });
    });

    it('should handle availability check not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await updateAvailabilityResponse(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Availability check not found'
      });
    });

    it('should handle access denied for non-owner', async () => {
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

      await updateAvailabilityResponse(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Access denied'
      });
    });

    it('should trigger workflow transition when all checks complete', async () => {
      // Mock existing availability check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            userId: 1,
            projectId: 123,
            status: 'pending'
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
              status: 'available'
            }])
          })
        })
      });

      // Mock remaining checks query (no more pending)
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'availability_check_in_progress'
      });

      await updateAvailabilityResponse(mockReq as Request, mockRes as Response);

      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'availability_check_completed');
    });
  });

  describe('queryAvailabilityChecks', () => {
    beforeEach(() => {
      mockReq.query = {
        projectId: '123',
        status: 'pending',
        limit: '10',
        offset: '0'
      };
    });

    it('should return filtered availability checks', async () => {
      // Mock availability checks query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn((table1, condition1) => ({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockReturnValue({
                    offset: jest.fn().mockResolvedValue([
                      {
                        check: {
                          id: 1,
                          userId: 10,
                          projectId: 123,
                          status: 'pending',
                          responseDeadline: new Date('2024-01-01T12:00:00Z')
                        },
                        user: {
                          id: 10,
                          name: 'John Director',
                          email: 'john@example.com'
                        },
                        project: {
                          id: 123,
                          title: 'Test Project',
                          status: 'availability_check_sent'
                        }
                      }
                    ])
                  })
                })
              })
            })
          }))
        })
      });

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 5 }])
        })
      });

      await queryAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        checks: expect.arrayContaining([
          expect.objectContaining({
            id: 1,
            userId: 10,
            status: 'pending',
            user: {
              id: 10,
              name: 'John Director',
              email: 'john@example.com'
            },
            project: {
              id: 123,
              title: 'Test Project',
              status: 'availability_check_sent'
            },
            isOverdue: expect.any(Boolean)
          })
        ]),
        pagination: {
          total: 5,
          limit: 10,
          offset: 0,
          hasMore: false
        }
      });
    });

    it('should handle overdue filter', async () => {
      mockReq.query = {
        overdue: 'true',
        limit: '10',
        offset: '0'
      };

      // Mock empty results
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn((table1, condition1) => ({
            innerJoin: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  offset: jest.fn().mockResolvedValue([])
                })
              })
            })
          }))
        })
      });

      // Mock count
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      await queryAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        checks: [],
        pagination: {
          total: 0,
          limit: 10,
          offset: 0,
          hasMore: false
        }
      });
    });

    it('should handle errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database error');
      });

      await queryAvailabilityChecks(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to query availability checks',
        details: 'Database error'
      });
    });
  });
});