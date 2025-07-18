import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  createShortlist,
  updateShortlist,
  getShortlist
} from './client-shortlisting-api';
import { WorkflowHelpers } from './workflow-state-machine';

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
  creatorProjectMatches: {},
  users: {},
  creatorProfiles: {},
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {}
}));

describe('Client Shortlisting API', () => {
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

    // Setup default request with client user
    mockReq = {
      user: {
        id: 1,
        email: 'client@example.com',
        role: 'client'
      },
      params: { id: '123' }
    };
  });

  describe('createShortlist', () => {
    beforeEach(() => {
      mockReq.body = {
        talentIds: [1, 2, 3],
        roles: ['director', 'photographer'],
        notes: 'These are our top choices',
        deadline: '2024-01-15T12:00:00Z',
        notifyTalent: true
      };
    });

    it('should successfully create a shortlist', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'availability_check_completed'
          }])
        })
      });

      // Mock existing matches
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                match: { id: 1, creatorId: 1, projectId: 123, clientResponse: null, matchScore: 0.9 },
                user: { id: 1, name: 'John Director', email: 'john@example.com' }
              },
              {
                match: { id: 2, creatorId: 2, projectId: 123, clientResponse: null, matchScore: 0.8 },
                user: { id: 2, name: 'Jane Photographer', email: 'jane@example.com' }
              },
              {
                match: { id: 3, creatorId: 3, projectId: 123, clientResponse: null, matchScore: 0.7 },
                user: { id: 3, name: 'Bob Editor', email: 'bob@example.com' }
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
                { id: 1, creatorId: 1, clientResponse: 'shortlisted' },
                { id: 2, creatorId: 2, clientResponse: 'shortlisted' },
                { id: 3, creatorId: 3, clientResponse: 'shortlisted' }
              ])
            })
          })
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock shortlist data retrieval
      const mockGetShortlistData = jest.fn().mockResolvedValue([
        {
          id: 1,
          userId: 1,
          role: 'director',
          matchScore: 0.9,
          user: { id: 1, name: 'John Director', email: 'john@example.com' },
          profile: { id: 1, location: 'New York' }
        },
        {
          id: 2,
          userId: 2,
          role: 'photographer',
          matchScore: 0.8,
          user: { id: 2, name: 'Jane Photographer', email: 'jane@example.com' },
          profile: { id: 2, location: 'Los Angeles' }
        },
        {
          id: 3,
          userId: 3,
          role: 'editor',
          matchScore: 0.7,
          user: { id: 3, name: 'Bob Editor', email: 'bob@example.com' },
          profile: { id: 3, location: 'Chicago' }
        }
      ]);

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'availability_check_completed'
      });

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Shortlist created successfully',
        projectId: 123,
        shortlistedCount: 3,
        deadline: new Date('2024-01-15T12:00:00Z'),
        shortlist: expect.any(Array),
        notifyTalent: true
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'client_shortlisting');
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = { id: 1, email: 'talent@example.com', role: 'talent' };

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only clients can create shortlists'
      });
    });

    it('should handle talent not found in matches', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock only 2 out of 3 matches found
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                match: { id: 1, creatorId: 1, projectId: 123 },
                user: { id: 1, name: 'John Director', email: 'john@example.com' }
              },
              {
                match: { id: 2, creatorId: 2, projectId: 123 },
                user: { id: 2, name: 'Jane Photographer', email: 'jane@example.com' }
              }
            ])
          })
        })
      });

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Some talent not found in project matches',
        missingIds: [3]
      });
    });

    it('should handle already shortlisted talent', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock matches with one already shortlisted
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                match: { id: 1, creatorId: 1, projectId: 123, clientResponse: 'shortlisted' },
                user: { id: 1, name: 'John Director', email: 'john@example.com' }
              },
              {
                match: { id: 2, creatorId: 2, projectId: 123, clientResponse: null },
                user: { id: 2, name: 'Jane Photographer', email: 'jane@example.com' }
              },
              {
                match: { id: 3, creatorId: 3, projectId: 123, clientResponse: null },
                user: { id: 3, name: 'Bob Editor', email: 'bob@example.com' }
              }
            ])
          })
        })
      });

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Some talent are already shortlisted',
        shortlistedIds: [1]
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        talentIds: [], // Empty array should fail validation
        notes: 'Test notes'
      };

      await createShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('updateShortlist', () => {
    beforeEach(() => {
      mockReq.body = {
        talentIds: [1, 2, 4], // Add 4, remove 3
        notes: 'Updated shortlist notes',
        deadline: '2024-01-20T12:00:00Z',
        notifyTalent: true
      };
    });

    it('should successfully update shortlist', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock current shortlist (talent 1, 2, 3)
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            { id: 1, creatorId: 1, projectId: 123, clientResponse: 'shortlisted' },
            { id: 2, creatorId: 2, projectId: 123, clientResponse: 'shortlisted' },
            { id: 3, creatorId: 3, projectId: 123, clientResponse: 'shortlisted' }
          ])
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockReturnValue({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue(undefined)
          })
        }),
        select: jest.fn().mockReturnValue({
          from: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              { id: 4, creatorId: 4, projectId: 123, clientResponse: null }
            ])
          })
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      await updateShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Shortlist updated successfully',
        projectId: 123,
        changes: { added: 1, removed: 1 },
        shortlistedCount: 3,
        deadline: new Date('2024-01-20T12:00:00Z'),
        shortlist: expect.any(Array)
      });
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await updateShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = { id: 1, email: 'talent@example.com', role: 'talent' };

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      await updateShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only clients can update shortlists'
      });
    });
  });

  describe('getShortlist', () => {
    beforeEach(() => {
      mockReq.query = {
        includeAvailability: 'true'
      };
    });

    it('should successfully return shortlist', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            clientShortlistDate: new Date('2024-01-01T12:00:00Z'),
            treatmentDeadline: new Date('2024-01-15T12:00:00Z')
          }])
        })
      });

      // Mock shortlisted matches
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([
                {
                  match: { id: 1, creatorId: 1, projectId: 123, matchScore: 0.9, role: 'director' },
                  user: { id: 1, name: 'John Director', email: 'john@example.com' }
                },
                {
                  match: { id: 2, creatorId: 2, projectId: 123, matchScore: 0.8, role: 'photographer' },
                  user: { id: 2, name: 'Jane Photographer', email: 'jane@example.com' }
                }
              ])
            })
          })
        })
      });

      await getShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        shortlist: expect.any(Array),
        summary: {
          totalShortlisted: expect.any(Number),
          averageMatchScore: expect.any(Number),
          roleDistribution: expect.any(Object),
          shortlistedDate: expect.any(Date),
          deadline: expect.any(Date)
        }
      });
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await getShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle empty shortlist', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock empty shortlist
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([])
            })
          })
        })
      });

      await getShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        shortlist: [],
        summary: {
          totalShortlisted: 0,
          averageMatchScore: 0,
          roleDistribution: {}
        }
      });
    });

    it('should handle database errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await getShortlist(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to get shortlist',
        details: 'Database connection failed'
      });
    });
  });
});