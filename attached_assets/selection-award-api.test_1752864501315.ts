import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  selectWinner,
  awardProject,
  getSelectionStatus
} from './selection-award-api';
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
  creativeAvailabilityChecks: {},
  treatments: {},
  shortlists: {},
  users: {},
  creatorProfiles: {},
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {},
  UserRole: {}
}));

describe('Selection and Award API', () => {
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
      }
    };
  });

  describe('selectWinner', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
      mockReq.body = {
        treatmentId: 1,
        clientFeedback: 'Excellent treatment, very creative approach',
        agreedRate: 75000, // In cents
        projectDeadline: '2024-02-01T10:00:00Z',
        contractTerms: 'Standard contract terms apply',
        reasonForSelection: 'Best creative vision and execution plan'
      };
    });

    it('should successfully select winner', async () => {
      // Mock treatment data
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              innerJoin: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([{
                  treatment: {
                    id: 1,
                    status: 'submitted',
                    content: 'Creative treatment content',
                    shortlistId: 1
                  },
                  match: {
                    id: 1,
                    creatorId: 10,
                    projectId: 123,
                    role: 'director'
                  },
                  user: {
                    id: 10,
                    name: 'John Director',
                    email: 'john@example.com'
                  },
                  project: {
                    id: 123,
                    title: 'Test Project',
                    status: 'treatments_received'
                  }
                }])
              })
            })
          })
        })
      });

      // Mock existing winner check (no winner)
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      // Mock shortlisted talent
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue([
                {
                  match: {
                    id: 1,
                    creatorId: 10,
                    projectId: 123,
                    clientResponse: 'shortlisted'
                  },
                  user: {
                    id: 10,
                    name: 'John Director',
                    email: 'john@example.com'
                  },
                  treatment: {
                    id: 1,
                    status: 'submitted'
                  }
                },
                {
                  match: {
                    id: 2,
                    creatorId: 20,
                    projectId: 123,
                    clientResponse: 'shortlisted'
                  },
                  user: {
                    id: 20,
                    name: 'Jane Photographer',
                    email: 'jane@example.com'
                  },
                  treatment: {
                    id: 2,
                    status: 'submitted'
                  }
                }
              ])
            })
          })
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockImplementation((table) => ({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([{
                id: 1,
                status: 'selected',
                feedback: 'Excellent treatment, very creative approach',
                reviewedByClient: true,
                reviewDate: new Date()
              }])
            })
          })
        }))
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'treatments_received'
      });

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Winner selected successfully',
        selection: {
          treatmentId: 1,
          projectId: 123,
          winnerId: 10,
          winnerName: 'John Director',
          winnerRole: 'director',
          agreedRate: 75000,
          selectionDate: expect.any(Date),
          clientFeedback: 'Excellent treatment, very creative approach'
        },
        projectStatus: 'winner_selected',
        rejectedCount: 1
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'winner_selected');
    });

    it('should handle treatment not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              innerJoin: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([])
              })
            })
          })
        })
      });

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment not found'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = { id: 1, email: 'talent@example.com', role: 'talent' };

      // Mock treatment exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              innerJoin: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([{
                  treatment: { id: 1, status: 'submitted' },
                  match: { id: 1, creatorId: 10, projectId: 123 },
                  user: { id: 10, name: 'John Director' },
                  project: { id: 123, title: 'Test Project' }
                }])
              })
            })
          })
        })
      });

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only clients can select winners'
      });
    });

    it('should handle treatment not in selectable state', async () => {
      // Mock treatment with wrong status
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              innerJoin: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([{
                  treatment: {
                    id: 1,
                    status: 'pending', // Not submitted or approved
                    content: 'Treatment content'
                  },
                  match: { id: 1, creatorId: 10, projectId: 123 },
                  user: { id: 10, name: 'John Director' },
                  project: { id: 123, title: 'Test Project' }
                }])
              })
            })
          })
        })
      });

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment is not in a selectable state',
        currentStatus: 'pending'
      });
    });

    it('should handle project already has winner', async () => {
      // Mock treatment data
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              innerJoin: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([{
                  treatment: { id: 1, status: 'submitted' },
                  match: { id: 1, creatorId: 10, projectId: 123 },
                  user: { id: 10, name: 'John Director' },
                  project: { id: 123, title: 'Test Project' }
                }])
              })
            })
          })
        })
      });

      // Mock existing winner
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 2,
            creatorId: 20,
            clientResponse: 'selected'
          }])
        })
      });

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project already has a selected winner',
        winnerId: 20
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        treatmentId: 'invalid', // Should be number
        clientFeedback: 'Valid feedback'
      };

      await selectWinner(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('awardProject', () => {
    beforeEach(() => {
      mockReq.params = { id: '123' };
      mockReq.body = {
        winnerId: 10,
        clientFeedback: 'Great work, looking forward to collaboration',
        agreedRate: 75000,
        projectDeadline: '2024-02-15T10:00:00Z',
        contractTerms: 'Standard contract with milestone payments',
        reasonForSelection: 'Best overall proposal and team fit'
      };
    });

    it('should successfully award project', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'winner_selected',
            clientFeedback: 'Previous feedback'
          }])
        })
      });

      // Mock winner match
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              match: {
                id: 1,
                creatorId: 10,
                projectId: 123,
                clientResponse: 'selected',
                agreedRate: 70000,
                role: 'director'
              },
              user: {
                id: 10,
                name: 'John Director',
                email: 'john@example.com'
              }
            }])
          })
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockImplementation((table) => ({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([{
                id: 1,
                matchStatus: 'contracted',
                agreedRate: 75000,
                finalOutcome: 'contracted',
                awardDate: new Date()
              }])
            })
          })
        }))
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'winner_selected'
      });

      await awardProject(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Project awarded successfully',
        award: {
          projectId: 123,
          projectTitle: 'Test Project',
          winnerId: 10,
          winnerName: 'John Director',
          winnerRole: 'director',
          agreedRate: 75000,
          awardDate: expect.any(Date),
          contractTerms: 'Standard contract with milestone payments',
          clientFeedback: 'Great work, looking forward to collaboration'
        },
        projectStatus: 'awarded'
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'project_awarded');
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await awardProject(mockReq as Request, mockRes as Response);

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

      await awardProject(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only clients can award projects'
      });
    });

    it('should handle winner not found', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock winner not found
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      await awardProject(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Winner not found or not selected for this project',
        winnerId: 10
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        winnerId: 'invalid', // Should be number
        clientFeedback: 'Valid feedback'
      };

      await awardProject(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('getSelectionStatus', () => {
    beforeEach(() => {
      mockReq.params = { id: '123' };
      mockReq.query = {
        includeAnalytics: 'true',
        includeRejectedTalent: 'true'
      };
    });

    it('should successfully return selection status with winner', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'winner_selected',
            clientShortlistDate: new Date('2024-01-01T12:00:00Z')
          }])
        })
      });

      // Mock selection data
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([
                  {
                    match: {
                      id: 1,
                      creatorId: 10,
                      clientResponse: 'selected',
                      matchScore: 0.9,
                      role: 'director',
                      agreedRate: 75000,
                      selectionDate: new Date('2024-01-10T12:00:00Z'),
                      awardDate: new Date('2024-01-11T12:00:00Z'),
                      clientFeedback: 'Excellent work',
                      contractTerms: 'Standard terms',
                      finalOutcome: 'contracted'
                    },
                    user: {
                      id: 10,
                      name: 'John Director',
                      email: 'john@example.com'
                    },
                    treatment: {
                      id: 1,
                      status: 'selected'
                    }
                  },
                  {
                    match: {
                      id: 2,
                      creatorId: 20,
                      clientResponse: 'shortlisted',
                      matchScore: 0.8,
                      role: 'photographer',
                      finalOutcome: 'not_selected',
                      selectionDate: new Date('2024-01-10T12:00:00Z')
                    },
                    user: {
                      id: 20,
                      name: 'Jane Photographer',
                      email: 'jane@example.com'
                    },
                    treatment: {
                      id: 2,
                      status: 'not_selected'
                    }
                  }
                ])
              })
            })
          })
        })
      });

      await getSelectionStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        projectTitle: 'Test Project',
        projectStatus: 'winner_selected',
        hasWinner: true,
        selection: {
          winnerId: 10,
          winnerName: 'John Director',
          winnerRole: 'director',
          winnerEmail: 'john@example.com',
          treatmentId: 1,
          agreedRate: 75000,
          selectionDate: expect.any(Date),
          awardDate: expect.any(Date),
          clientFeedback: 'Excellent work',
          contractTerms: 'Standard terms',
          finalOutcome: 'contracted'
        },
        shortlistedCount: 2,
        treatmentsSubmitted: 2,
        rejectedTalent: [{
          userId: 20,
          name: 'Jane Photographer',
          role: 'photographer',
          treatmentId: 2,
          rejectionDate: expect.any(Date)
        }],
        analytics: {
          totalShortlisted: 2,
          treatmentsSubmitted: 2,
          selectionRate: 0.5,
          avgMatchScore: 0.85,
          timeToSelection: expect.any(Number),
          roleDistribution: {
            director: 1,
            photographer: 1
          }
        }
      });
    });

    it('should return status without winner', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'treatments_received'
          }])
        })
      });

      // Mock selection data without winner
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([
                  {
                    match: {
                      id: 1,
                      creatorId: 10,
                      clientResponse: 'shortlisted',
                      matchScore: 0.9,
                      role: 'director'
                    },
                    user: {
                      id: 10,
                      name: 'John Director',
                      email: 'john@example.com'
                    },
                    treatment: {
                      id: 1,
                      status: 'submitted'
                    }
                  }
                ])
              })
            })
          })
        })
      });

      await getSelectionStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        projectId: 123,
        projectTitle: 'Test Project',
        projectStatus: 'treatments_received',
        hasWinner: false,
        selection: null,
        shortlistedCount: 1,
        treatmentsSubmitted: 1,
        rejectedTalent: [],
        analytics: expect.any(Object)
      });
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await getSelectionStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should handle invalid query parameters', async () => {
      mockReq.query = {
        includeAnalytics: 'invalid_boolean'
      };

      await getSelectionStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid query parameters',
        details: expect.any(Object)
      });
    });

    it('should handle database errors gracefully', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await getSelectionStatus(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to get selection status',
        details: 'Database connection failed'
      });
    });
  });
});