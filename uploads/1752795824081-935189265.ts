import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  curateMatches,
  approveMatches,
  getAuditLogs
} from './admin-curation-api';
import { WorkflowHelpers } from './workflow-state-machine';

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
  }),
  desc: jest.fn()
}));

// Mock schema
jest.mock('./schema', () => ({
  projects: {},
  creatorProjectMatches: {},
  users: {},
  creatorProfiles: {},
  adminActionLogs: {}
}));

describe('Admin Curation API', () => {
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
      },
      ip: '127.0.0.1',
      headers: {
        'user-agent': 'Test Agent'
      }
    };
  });

  describe('curateMatches', () => {
    beforeEach(() => {
      mockReq.params = { id: '123' };
      mockReq.body = {
        matches: [
          {
            matchId: 1,
            tier: 'gold',
            adminNotes: 'Excellent match',
            status: 'approved'
          },
          {
            matchId: 2,
            tier: 'silver',
            adminNotes: 'Good potential'
          }
        ],
        reason: 'Initial curation'
      };
    });

    it('should successfully curate matches', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123, title: 'Test Project' }])
        })
      });

      // Mock existing matches
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            { id: 1, projectId: 123, creatorId: 456 },
            { id: 2, projectId: 123, creatorId: 789 }
          ])
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockReturnValue({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([{ 
                id: 1, 
                tier: 'gold',
                adminNotes: 'Excellent match',
                status: 'approved'
              }])
            })
          })
        }),
        insert: jest.fn().mockReturnValue({
          values: jest.fn().mockResolvedValue(undefined)
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock approved count check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 2 }])
        })
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'matching_completed'
      });

      await curateMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Matches curated successfully',
        updatedCount: 2,
        matches: expect.any(Array)
      });

      // Verify audit logs were created
      expect(mockTx.insert).toHaveBeenCalled();
      expect(mockTx.insert().values).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            action: 'curate',
            resourceType: 'match',
            resourceId: 1,
            changes: expect.objectContaining({
              tier: { old: null, new: 'gold' }
            })
          })
        ])
      );
    });

    it('should handle missing project', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await curateMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle missing matches', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123 }])
        })
      });

      // Mock only one match found
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            { id: 1, projectId: 123 }
          ])
        })
      });

      await curateMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Some matches not found',
        missingIds: [2]
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        matches: [], // Empty array should fail validation
        reason: 'Test'
      };

      await curateMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('approveMatches', () => {
    beforeEach(() => {
      mockReq.params = { id: '123' };
      mockReq.body = {
        matchIds: [1, 2, 3],
        notifyTalent: true
      };
    });

    it('should successfully approve matches', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123 }])
        })
      });

      // Mock existing matches with creators
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              { 
                match: { id: 1, projectId: 123, status: 'pending' },
                creator: { id: 456, name: 'Creator 1' }
              },
              { 
                match: { id: 2, projectId: 123, status: 'pending' },
                creator: { id: 789, name: 'Creator 2' }
              },
              { 
                match: { id: 3, projectId: 123, status: 'pending' },
                creator: { id: 101, name: 'Creator 3' }
              }
            ])
          })
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockReturnValue({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([
                { id: 1, status: 'approved' },
                { id: 2, status: 'approved' },
                { id: 3, status: 'approved' }
              ])
            })
          })
        }),
        insert: jest.fn().mockReturnValue({
          values: jest.fn().mockResolvedValue(undefined)
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'admin_review'
      });

      await approveMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Matches approved successfully',
        approvedCount: 3,
        notifyTalent: true,
        matches: expect.any(Array)
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'curation_completed');
    });

    it('should prevent approving already approved matches', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123 }])
        })
      });

      // Mock matches with some already approved
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              { 
                match: { id: 1, projectId: 123, status: 'approved' },
                creator: { id: 456 }
              },
              { 
                match: { id: 2, projectId: 123, status: 'pending' },
                creator: { id: 789 }
              },
              { 
                match: { id: 3, projectId: 123, status: 'approved' },
                creator: { id: 101 }
              }
            ])
          })
        })
      });

      await approveMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Some matches are already approved',
        approvedIds: [1, 3]
      });
    });
  });

  describe('getAuditLogs', () => {
    beforeEach(() => {
      mockReq.query = {
        projectId: '123',
        action: 'curate',
        limit: '10',
        offset: '0'
      };
    });

    it('should retrieve audit logs with filters', async () => {
      // Mock logs query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  offset: jest.fn().mockResolvedValue([
                    {
                      log: {
                        id: 1,
                        userId: 1,
                        action: 'curate',
                        resourceType: 'match',
                        resourceId: 1,
                        projectId: 123,
                        changes: { tier: { old: null, new: 'gold' } },
                        createdAt: new Date()
                      },
                      user: {
                        id: 1,
                        email: 'admin@example.com',
                        name: 'Admin User'
                      }
                    }
                  ])
                })
              })
            })
          })
        })
      });

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 1 }])
        })
      });

      await getAuditLogs(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        logs: expect.arrayContaining([
          expect.objectContaining({
            userId: 1,
            action: 'curate',
            userName: 'Admin User',
            userEmail: 'admin@example.com'
          })
        ]),
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false
        }
      });
    });

    it('should handle date range filters', async () => {
      mockReq.query = {
        startDate: '2024-01-01',
        endDate: '2024-12-31',
        limit: '50',
        offset: '0'
      };

      // Mock empty results
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                offset: jest.fn().mockResolvedValue([])
              })
            })
          })
        })
      });

      // Mock count
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      await getAuditLogs(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        logs: [],
        pagination: {
          total: 0,
          limit: 50,
          offset: 0,
          hasMore: false
        }
      });
    });

    it('should handle errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database error');
      });

      await getAuditLogs(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to get audit logs',
        details: 'Database error'
      });
    });
  });
});