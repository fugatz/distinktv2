import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { getAvailableTalent } from './availability-check-api';

// Mock dependencies
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    from: jest.fn(),
    where: jest.fn(),
    innerJoin: jest.fn(),
    orderBy: jest.fn(),
    limit: jest.fn(),
    offset: jest.fn()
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
  projects: {},
  creativeAvailabilityChecks: {
    id: 'id',
    projectId: 'projectId',
    userId: 'userId',
    role: 'role',
    status: 'status',
    interestLevel: 'interestLevel',
    availabilityNotes: 'availabilityNotes',
    quotedRate: 'quotedRate',
    hasCalendarConflict: 'hasCalendarConflict',
    conflictDates: 'conflictDates',
    workLocationPreference: 'workLocationPreference',
    workLocationCountry: 'workLocationCountry',
    workLocationCity: 'workLocationCity',
    responseReceivedAt: 'responseReceivedAt'
  },
  users: {
    id: 'id',
    name: 'name',
    email: 'email'
  },
  creatorProjectMatches: {
    id: 'id',
    projectId: 'projectId',
    creatorId: 'creatorId',
    matchScore: 'matchScore',
    tier: 'tier',
    confidence: 'confidence',
    aiAnalysis: 'aiAnalysis'
  },
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {},
  creatorProfiles: {}
}));

// Mock helper functions
const mockGetTalentProfileByRole = jest.fn();
const mockGetCachedResult = jest.fn();
const mockSetCachedResult = jest.fn();

jest.mock('./availability-check-api', () => {
  const originalModule = jest.requireActual('./availability-check-api');
  return {
    ...originalModule,
    getTalentProfileByRole: mockGetTalentProfileByRole,
    getCachedResult: mockGetCachedResult,
    setCachedResult: mockSetCachedResult
  };
});

describe('Available Talent Query API', () => {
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

    // Setup default request
    mockReq = {
      user: {
        id: 1,
        email: 'admin@example.com',
        role: 'admin'
      },
      params: { id: '123' },
      query: {
        role: 'director',
        minInterestLevel: '3',
        sortBy: 'interest_level',
        sortOrder: 'desc',
        limit: '10',
        offset: '0'
      }
    };

    // Mock cache functions
    mockGetCachedResult.mockResolvedValue(null);
    mockSetCachedResult.mockResolvedValue(undefined);
  });

  describe('getAvailableTalent', () => {
    it('should successfully return available talent', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock query builder chain
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([
          {
            check: {
              id: 1,
              userId: 10,
              role: 'director',
              status: 'responded',
              interestLevel: 4,
              availabilityNotes: 'Very interested',
              quotedRate: 150000,
              hasCalendarConflict: false,
              responseReceivedAt: new Date('2024-01-01T12:00:00Z')
            },
            user: {
              id: 10,
              name: 'John Director',
              email: 'john@example.com'
            },
            match: {
              id: 1,
              matchScore: 0.92,
              tier: 'gold',
              confidence: 0.88,
              aiAnalysis: { score: 0.92, factors: ['experience', 'style'] }
            }
          }
        ]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock talent profile
      mockGetTalentProfileByRole.mockResolvedValue({
        id: 1,
        userId: 10,
        location: 'New York',
        bio: 'Experienced director'
      });

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 1 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        availableTalent: [
          {
            id: 1,
            userId: 10,
            role: 'director',
            user: {
              id: 10,
              name: 'John Director',
              email: 'john@example.com'
            },
            profile: {
              id: 1,
              userId: 10,
              location: 'New York',
              bio: 'Experienced director'
            },
            availability: {
              interestLevel: 4,
              availabilityNotes: 'Very interested',
              quotedRate: 150000,
              hasCalendarConflict: false,
              conflictDates: undefined,
              workLocationPreference: undefined,
              workLocationCountry: undefined,
              workLocationCity: undefined,
              responseReceivedAt: expect.any(Date)
            },
            match: {
              id: 1,
              matchScore: 0.92,
              tier: 'gold',
              confidence: 0.88,
              aiAnalysis: { score: 0.92, factors: ['experience', 'style'] }
            }
          }
        ],
        filters: {
          role: 'director',
          minInterestLevel: 3,
          sortBy: 'interest_level',
          sortOrder: 'desc'
        },
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false
        },
        summary: {
          totalAvailable: 1,
          averageInterestLevel: 4,
          averageMatchScore: 0.92,
          roleDistribution: {
            director: 1
          }
        }
      });
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should return cached result when available', async () => {
      const cachedResult = {
        projectId: 123,
        availableTalent: [],
        filters: { role: 'director' },
        pagination: { total: 0 }
      };

      mockGetCachedResult.mockResolvedValue(cachedResult);

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(cachedResult);
    });

    it('should validate query parameters', async () => {
      mockReq.query = {
        minInterestLevel: '6' // Invalid - should be 1-5
      };

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid query parameters',
        details: expect.any(Object)
      });
    });

    it('should handle empty results', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock empty query results
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 0 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        availableTalent: [],
        filters: {
          role: 'director',
          minInterestLevel: 3,
          sortBy: 'interest_level',
          sortOrder: 'desc'
        },
        pagination: {
          total: 0,
          limit: 10,
          offset: 0,
          hasMore: false
        },
        summary: {
          totalAvailable: 0,
          averageInterestLevel: 0,
          averageMatchScore: 0,
          roleDistribution: {}
        }
      });
    });

    it('should handle different sorting options', async () => {
      mockReq.query = {
        sortBy: 'match_score',
        sortOrder: 'asc'
      };

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock query builder
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 0 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({
            sortBy: 'match_score',
            sortOrder: 'asc'
          })
        })
      );
    });

    it('should handle pagination correctly', async () => {
      mockReq.query = {
        limit: '5',
        offset: '10'
      };

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock query builder
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock count query with high total
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 20 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          pagination: {
            total: 20,
            limit: 5,
            offset: 10,
            hasMore: true
          }
        })
      );
    });

    it('should handle role filtering', async () => {
      mockReq.query = {
        role: 'photographer'
      };

      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock query builder
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 0 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({
            role: 'photographer'
          })
        })
      );
    });

    it('should handle database errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to get available talent',
        details: 'Database connection failed'
      });
    });

    it('should handle profile lookup errors gracefully', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock query builder with results
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([
          {
            check: {
              id: 1,
              userId: 10,
              role: 'director',
              status: 'responded',
              interestLevel: 4,
              responseReceivedAt: new Date()
            },
            user: { id: 10, name: 'John', email: 'john@example.com' },
            match: { id: 1, matchScore: 0.9, tier: 'gold' }
          }
        ]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock profile lookup failure
      mockGetTalentProfileByRole.mockResolvedValue(null);

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 1 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(
        expect.objectContaining({
          availableTalent: [
            expect.objectContaining({
              profile: null
            })
          ]
        })
      );
    });

    it('should set cache with correct TTL', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock empty query results
      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnValue(Promise.resolve([]))
      };

      mockDb.select.mockReturnValueOnce(mockQueryBuilder);

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 0 }])
          })
        })
      });

      await getAvailableTalent(mockReq as Request, mockRes as Response);

      expect(mockSetCachedResult).toHaveBeenCalledWith(
        expect.stringContaining('available-talent:123'),
        expect.any(Object),
        300 // 5 minutes TTL
      );
    });
  });
});