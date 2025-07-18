import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  getMatchingStatus,
  getProjectMatches,
  getCreatorProjectMatches,
  invalidateMatchingCache,
  getMatchingStatistics,
  cleanupRedis
} from './matching-status-api';
import { WorkflowHelpers } from './workflow-state-machine';
import Redis from 'ioredis';

// Mock Redis
jest.mock('ioredis');
const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  keys: jest.fn(),
  quit: jest.fn().mockResolvedValue(undefined)
};
(Redis as jest.MockedClass<typeof Redis>).mockImplementation(() => mockRedis as any);

// Mock database
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn()
  }
}));

// Mock workflow helpers
jest.mock('./workflow-state-machine', () => ({
  WorkflowHelpers: {
    getCurrentState: jest.fn()
  }
}));

// Mock drizzle-orm
jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  desc: jest.fn(),
  sql: jest.fn(),
  inArray: jest.fn(),
  gte: jest.fn(),
  lte: jest.fn()
}));

// Mock schema
jest.mock('./schema', () => ({
  projects: {},
  creatorProjectMatches: {},
  aiMatchingConfigurations: {},
  projectMetrics: {},
  users: {},
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {},
  creatorProfiles: {},
  UserRole: {}
}));

describe('Matching Status API', () => {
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
  });

  afterEach(async () => {
    await cleanupRedis();
  });

  describe('getMatchingStatus', () => {
    beforeEach(() => {
      mockReq = {
        params: { id: '123' }
      };
    });

    it('should return cached status if available', async () => {
      const cachedData = {
        projectId: 123,
        status: 'in_progress',
        workflowState: 'matching_in_progress',
        progress: {
          percentage: 50,
          currentStep: 'Matching in Progress',
          totalSteps: 14,
          completedSteps: 3
        }
      };

      mockRedis.get.mockResolvedValue(JSON.stringify(cachedData));

      await getMatchingStatus(mockReq as Request, mockRes as Response);

      expect(mockRedis.get).toHaveBeenCalledWith('matching:status:123');
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(cachedData);
    });

    it('should fetch and cache status if not cached', async () => {
      mockRedis.get.mockResolvedValue(null);

      // Mock database queries
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'active',
            updatedAt: new Date()
          }]),
          orderBy: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([{
              id: 1,
              projectId: 123,
              batchSize: 20,
              minMatchScore: '0.85',
              status: 'running',
              totalProcessed: 50,
              totalMatched: 15,
              currentBatch: 3,
              createdAt: new Date(),
              updatedAt: new Date()
            }])
          })
        })
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'matching_in_progress',
        context: {
          projectId: 123,
          timestamps: {
            lastActivity: new Date()
          }
        }
      });

      await getMatchingStatus(mockReq as Request, mockRes as Response);

      expect(mockRedis.set).toHaveBeenCalledWith(
        'matching:status:123',
        expect.any(String),
        'EX',
        30
      );
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        projectId: 123,
        status: 'active',
        workflowState: 'matching_in_progress',
        progress: expect.objectContaining({
          percentage: expect.any(Number),
          currentStep: expect.any(String)
        })
      }));
    });

    it('should handle missing project ID', async () => {
      mockReq.params = {};

      await getMatchingStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Missing required parameter: projectId'
      });
    });

    it('should handle project not found', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await getMatchingStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle errors gracefully', async () => {
      mockRedis.get.mockRejectedValue(new Error('Redis error'));

      await getMatchingStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to get matching status',
        details: 'Redis error'
      });
    });
  });

  describe('getProjectMatches', () => {
    beforeEach(() => {
      mockReq = {
        params: { id: '123' },
        query: {
          tier: 'gold',
          status: 'approved',
          limit: '10',
          offset: '0',
          sortBy: 'matchScore',
          sortOrder: 'desc'
        }
      };
    });

    it('should return cached matches if available', async () => {
      const cachedData = {
        matches: [
          {
            id: 1,
            talentId: 456,
            talentName: 'John Doe',
            talentEmail: 'john@example.com',
            role: 'director',
            matchScore: 0.92
          }
        ],
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false
        }
      };

      mockRedis.get.mockResolvedValue(JSON.stringify(cachedData));

      await getProjectMatches(mockReq as Request, mockRes as Response);

      expect(mockRedis.get).toHaveBeenCalledWith(expect.stringContaining('matching:matches:123:'));
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(cachedData);
    });

    it('should fetch matches with filters', async () => {
      mockRedis.get.mockResolvedValue(null);

      // Mock project check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock matches query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  offset: jest.fn().mockResolvedValue([{
                    match: {
                      id: 1,
                      creatorId: 456,
                      matchScore: 0.92,
                      tier: 'gold',
                      status: 'approved',
                      audienceAlignment: 0.9,
                      contentStyleMatch: 0.95,
                      brandSafety: 0.88,
                      performancePrediction: 0.91,
                      budgetCompatibility: 0.93,
                      availabilityMatch: 0.94,
                      confidence: 0.92,
                      createdAt: new Date(),
                      updatedAt: new Date()
                    },
                    user: {
                      id: 456,
                      name: 'John Doe',
                      email: 'john@example.com',
                      role: 'director'
                    }
                  }])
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

      await getProjectMatches(mockReq as Request, mockRes as Response);

      expect(mockRedis.set).toHaveBeenCalled();
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        matches: expect.arrayContaining([
          expect.objectContaining({
            talentName: 'John Doe',
            matchScore: 0.92,
            tier: 'gold'
          })
        ]),
        pagination: expect.objectContaining({
          total: 1,
          limit: 10,
          offset: 0
        })
      }));
    });

    it('should handle pagination correctly', async () => {
      mockReq.query = {
        limit: '5',
        offset: '10'
      };

      mockRedis.get.mockResolvedValue(null);

      // Mock empty results
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 123 }])
        })
      });

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  offset: jest.fn().mockResolvedValue([])
                })
              })
            })
          })
        })
      });

      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 20 }])
        })
      });

      await getProjectMatches(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        matches: [],
        pagination: {
          total: 20,
          limit: 5,
          offset: 10,
          hasMore: true
        }
      }));
    });
  });

  describe('invalidateMatchingCache', () => {
    beforeEach(() => {
      mockReq = {
        params: { id: '123' }
      };
    });

    it('should delete all cache keys for project', async () => {
      mockRedis.keys.mockResolvedValue([
        'matching:matches:123:filter1',
        'matching:matches:123:filter2'
      ]);
      mockRedis.del.mockResolvedValue(2);

      await invalidateMatchingCache(mockReq as Request, mockRes as Response);

      expect(mockRedis.keys).toHaveBeenCalledWith('matching:*:123:*');
      expect(mockRedis.del).toHaveBeenCalledWith(
        'matching:matches:123:filter1',
        'matching:matches:123:filter2'
      );
      expect(mockRedis.del).toHaveBeenCalledWith('matching:status:123');
      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Cache invalidated successfully',
        keysDeleted: 3
      });
    });

    it('should handle no cache keys found', async () => {
      mockRedis.keys.mockResolvedValue([]);

      await invalidateMatchingCache(mockReq as Request, mockRes as Response);

      expect(mockRedis.del).toHaveBeenCalledWith('matching:status:123');
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Cache invalidated successfully',
        keysDeleted: 1
      });
    });
  });

  describe('getMatchingStatistics', () => {
    beforeEach(() => {
      mockReq = {
        params: { id: '123' }
      };
    });

    it('should return project matching statistics', async () => {
      // Mock project check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock statistics query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            totalMatches: 25,
            avgMatchScore: 0.85,
            minMatchScore: 0.65,
            maxMatchScore: 0.95,
            avgConfidence: 0.88,
            tierCounts: JSON.stringify({
              gold: 5,
              silver: 10,
              bronze: 10
            }),
            statusCounts: JSON.stringify({
              approved: 15,
              pending: 8,
              rejected: 2
            })
          }])
        })
      });

      // Mock score distribution query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            groupBy: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([
                { range: '90-100%', count: 5 },
                { range: '80-89%', count: 10 },
                { range: '70-79%', count: 8 },
                { range: '60-69%', count: 2 }
              ])
            })
          })
        })
      });

      await getMatchingStatistics(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        statistics: {
          totalMatches: 25,
          scores: {
            average: 0.85,
            min: 0.65,
            max: 0.95
          },
          avgConfidence: 0.88,
          tierDistribution: {
            gold: 5,
            silver: 10,
            bronze: 10
          },
          statusDistribution: {
            approved: 15,
            pending: 8,
            rejected: 2
          },
          scoreDistribution: {
            '90-100%': 5,
            '80-89%': 10,
            '70-79%': 8,
            '60-69%': 2
          }
        }
      });
    });

    it('should handle no matches found', async () => {
      // Mock project check
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123
          }])
        })
      });

      // Mock empty statistics
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            totalMatches: 0,
            avgMatchScore: null,
            minMatchScore: null,
            maxMatchScore: null,
            avgConfidence: null,
            tierCounts: null,
            statusCounts: null
          }])
        })
      });

      // Mock empty score distribution
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            groupBy: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([])
            })
          })
        })
      });

      await getMatchingStatistics(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        statistics: {
          totalMatches: 0,
          scores: {
            average: 0,
            min: 0,
            max: 0
          },
          avgConfidence: 0,
          tierDistribution: {},
          statusDistribution: {},
          scoreDistribution: {}
        }
      });
    });
  });

  describe('getCreatorProjectMatches', () => {
    beforeEach(() => {
      mockReq = {
        query: {
          projectId: '123',
          creatorId: '456',
          tier: 'gold',
          limit: '10',
          offset: '0'
        }
      };
    });

    it('should return filtered creator-project matches', async () => {
      mockRedis.get.mockResolvedValue(null);

      // Mock matches query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn((table1, condition1) => ({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockReturnValue({
                    offset: jest.fn().mockResolvedValue([{
                      match: {
                        id: 1,
                        projectId: 123,
                        creatorId: 456,
                        matchScore: 0.92,
                        tier: 'gold',
                        createdAt: new Date(),
                        updatedAt: new Date()
                      },
                      user: {
                        id: 456,
                        name: 'John Doe',
                        email: 'john@example.com',
                        role: 'director'
                      },
                      project: {
                        id: 123,
                        title: 'Test Project',
                        status: 'active'
                      }
                    }])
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
          where: jest.fn().mockResolvedValue([{ count: 1 }])
        })
      });

      await getCreatorProjectMatches(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        matches: expect.arrayContaining([
          expect.objectContaining({
            project: {
              id: 123,
              title: 'Test Project',
              status: 'active'
            },
            talent: {
              id: 456,
              name: 'John Doe',
              email: 'john@example.com',
              role: 'director'
            },
            matchScore: 0.92,
            tier: 'gold'
          })
        ]),
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false
        }
      }));
    });

    it('should work without filters', async () => {
      mockReq.query = {};
      mockRedis.get.mockResolvedValue(null);

      // Mock matches query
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

      // Mock count query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ count: 0 }])
        })
      });

      await getCreatorProjectMatches(mockReq as Request, mockRes as Response);

      expect(jsonMock).toHaveBeenCalledWith({
        matches: [],
        pagination: {
          total: 0,
          limit: 50,
          offset: 0,
          hasMore: false
        },
        filters: {
          projectId: undefined,
          creatorId: undefined,
          tier: undefined,
          status: undefined,
          minScore: undefined,
          maxScore: undefined
        }
      });
    });
  });
});