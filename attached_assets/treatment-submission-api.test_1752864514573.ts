import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  createTreatments,
  getTreatments,
  submitTreatment,
  reviewTreatment
} from './treatment-submission-api';
import { WorkflowHelpers } from './workflow-state-machine';
import { addDays } from 'date-fns';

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
  creatorProjectMatches: {},
  creativeAvailabilityChecks: {},
  treatments: {},
  users: {},
  creatorProfiles: {},
  directorProfiles: {},
  photographerProfiles: {},
  editorProfiles: {}
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  addDays: jest.fn((date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000)),
  addHours: jest.fn((date, hours) => new Date(date.getTime() + hours * 60 * 60 * 1000)),
  isBefore: jest.fn((date1, date2) => date1 < date2),
  isAfter: jest.fn((date1, date2) => date1 > date2)
}));

// Mock multer
jest.mock('multer', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    array: jest.fn(() => (req: any, res: any, next: any) => {
      req.files = [];
      next();
    })
  })),
  diskStorage: jest.fn()
}));

// Mock fs
jest.mock('fs', () => ({
  existsSync: jest.fn(() => true),
  mkdirSync: jest.fn()
}));

describe('Treatment Submission API', () => {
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

  describe('createTreatments', () => {
    beforeEach(() => {
      mockReq.params = { id: '123' };
      mockReq.body = {
        deadline: '2024-01-15T12:00:00Z',
        message: 'Please submit your creative treatments',
        roles: ['director', 'photographer']
      };
    });

    it('should successfully create treatment requests', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project',
            status: 'client_shortlisting'
          }])
        })
      });

      // Mock shortlisted talent
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([
              {
                match: { 
                  id: 1, 
                  creatorId: 10, 
                  projectId: 123, 
                  clientResponse: 'shortlisted',
                  role: 'director'
                },
                user: { id: 10, name: 'John Director', email: 'john@example.com' }
              },
              {
                match: { 
                  id: 2, 
                  creatorId: 20, 
                  projectId: 123, 
                  clientResponse: 'shortlisted',
                  role: 'photographer'
                },
                user: { id: 20, name: 'Jane Photographer', email: 'jane@example.com' }
              }
            ])
          })
        })
      });

      // Mock transaction
      const mockTx = {
        insert: jest.fn().mockReturnValue({
          values: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([
              { id: 1, status: 'pending' },
              { id: 2, status: 'pending' }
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
        value: 'client_shortlisting'
      });

      await createTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Treatment requests created successfully',
        projectId: 123,
        treatmentsCreated: 2,
        deadline: new Date('2024-01-15T12:00:00Z'),
        recipients: expect.arrayContaining([
          expect.objectContaining({
            userId: 10,
            role: 'director',
            name: 'John Director'
          }),
          expect.objectContaining({
            userId: 20,
            role: 'photographer',
            name: 'Jane Photographer'
          })
        ])
      });

      // Verify workflow transition
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'treatments_requested');
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await createTreatments(mockReq as Request, mockRes as Response);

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

      await createTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only admins and clients can create treatment requests'
      });
    });

    it('should handle no shortlisted talent', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock empty shortlisted talent
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      await createTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'No shortlisted talent found for this project',
        roles: ['director', 'photographer']
      });
    });
  });

  describe('getTreatments', () => {
    beforeEach(() => {
      mockReq.query = {
        projectId: '123',
        status: 'submitted',
        limit: '10',
        offset: '0'
      };
    });

    it('should successfully return treatments', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 123,
            title: 'Test Project'
          }])
        })
      });

      // Mock treatments query
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn((table1, condition1) => ({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockReturnValue({
                    offset: jest.fn().mockResolvedValue([
                      {
                        treatment: {
                          id: 1,
                          content: 'Treatment content',
                          status: 'submitted',
                          attachments: ['file1.pdf'],
                          submittedAt: new Date(),
                          updatedAt: new Date(),
                          feedback: null
                        },
                        user: {
                          id: 10,
                          name: 'John Director',
                          email: 'john@example.com'
                        },
                        match: {
                          id: 1,
                          matchScore: 0.9,
                          tier: 'gold',
                          confidence: 0.85,
                          role: 'director'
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
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{ count: 1 }])
          })
        })
      });

      await getTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        treatments: expect.arrayContaining([
          expect.objectContaining({
            id: 1,
            projectId: 123,
            userId: 10,
            role: 'director',
            content: 'Treatment content',
            status: 'submitted',
            user: expect.objectContaining({
              id: 10,
              name: 'John Director'
            }),
            match: expect.objectContaining({
              matchScore: 0.9,
              tier: 'gold'
            })
          })
        ]),
        pagination: {
          total: 1,
          limit: 10,
          offset: 0,
          hasMore: false
        },
        summary: expect.objectContaining({
          totalTreatments: 1,
          statusDistribution: expect.any(Object),
          roleDistribution: expect.any(Object)
        })
      });
    });

    it('should handle project not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      });

      await getTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Project not found'
      });
    });

    it('should validate query parameters', async () => {
      mockReq.query = {
        projectId: 'invalid'
      };

      await getTreatments(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid query parameters',
        details: expect.any(Object)
      });
    });
  });

  describe('submitTreatment', () => {
    beforeEach(() => {
      mockReq.user = { id: 1, email: 'talent@example.com', role: 'talent' };
      mockReq.params = { id: '1' };
      mockReq.body = {
        content: 'This is my creative treatment for the project. It includes detailed vision and approach.',
        title: 'Creative Treatment for Test Project',
        budget: 50000,
        timeline: '2 weeks production',
        notes: 'Additional notes about the treatment'
      };
      mockReq.files = [
        { filename: 'treatment.pdf', originalname: 'treatment.pdf', mimetype: 'application/pdf' }
      ] as Express.Multer.File[];
    });

    it('should successfully submit treatment', async () => {
      // Mock existing treatment
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: {
                id: 1,
                status: 'pending',
                content: 'Pending content'
              },
              match: {
                id: 1,
                creatorId: 1,
                projectId: 123
              }
            }])
          })
        })
      });

      // Mock transaction
      const mockTx = {
        update: jest.fn().mockReturnValue({
          set: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              returning: jest.fn().mockResolvedValue([{
                id: 1,
                content: 'This is my creative treatment for the project. It includes detailed vision and approach.',
                status: 'submitted',
                attachments: ['treatment.pdf'],
                submittedAt: new Date()
              }])
            })
          })
        }),
        select: jest.fn().mockReturnValue({
          from: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue([{ count: 0 }])
            })
          })
        })
      };

      mockDb.transaction.mockImplementation(async (callback) => {
        return callback(mockTx);
      });

      // Mock workflow state
      (WorkflowHelpers.getCurrentState as jest.Mock).mockReturnValue({
        value: 'treatments_requested'
      });

      await submitTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Treatment submitted successfully',
        treatment: expect.objectContaining({
          id: 1,
          content: 'This is my creative treatment for the project. It includes detailed vision and approach.',
          status: 'submitted',
          attachments: ['treatment.pdf']
        }),
        projectId: 123
      });

      // Verify workflow transition when all treatments are submitted
      expect(WorkflowHelpers.transitionTo).toHaveBeenCalledWith(123, 'treatments_received');
    });

    it('should handle treatment not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      await submitTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment not found'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = { id: 2, email: 'other@example.com', role: 'talent' };

      // Mock existing treatment with different user
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: { id: 1, status: 'pending' },
              match: { id: 1, creatorId: 1, projectId: 123 }
            }])
          })
        })
      });

      await submitTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Access denied. You can only submit your own treatments.'
      });
    });

    it('should handle non-pending status', async () => {
      // Mock existing treatment with submitted status
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: { id: 1, status: 'submitted' },
              match: { id: 1, creatorId: 1, projectId: 123 }
            }])
          })
        })
      });

      await submitTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment is not in pending status',
        currentStatus: 'submitted'
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        content: 'Too short', // Less than 50 characters
        title: 'Test'
      };

      await submitTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });

  describe('reviewTreatment', () => {
    beforeEach(() => {
      mockReq.params = { id: '1' };
      mockReq.body = {
        status: 'approved',
        feedback: 'Excellent treatment, very creative approach',
        clientNotes: 'This is our preferred direction'
      };
    });

    it('should successfully review treatment', async () => {
      // Mock existing treatment
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: {
                id: 1,
                status: 'submitted',
                content: 'Treatment content'
              },
              match: {
                id: 1,
                creatorId: 10,
                projectId: 123
              }
            }])
          })
        })
      });

      // Mock update
      mockDb.update.mockReturnValueOnce({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            returning: jest.fn().mockResolvedValue([{
              id: 1,
              status: 'approved',
              feedback: 'Excellent treatment, very creative approach',
              clientNotes: 'This is our preferred direction',
              reviewedByClient: true,
              reviewDate: new Date()
            }])
          })
        })
      });

      await reviewTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: 'Treatment reviewed successfully',
        treatment: expect.objectContaining({
          id: 1,
          status: 'approved',
          feedback: 'Excellent treatment, very creative approach',
          clientNotes: 'This is our preferred direction'
        })
      });
    });

    it('should handle treatment not found', async () => {
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([])
          })
        })
      });

      await reviewTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment not found'
      });
    });

    it('should handle unauthorized access', async () => {
      mockReq.user = { id: 1, email: 'talent@example.com', role: 'talent' };

      // Mock existing treatment
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: { id: 1, status: 'submitted' },
              match: { id: 1, creatorId: 10, projectId: 123 }
            }])
          })
        })
      });

      await reviewTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(403);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Only clients and admins can review treatments'
      });
    });

    it('should handle non-submitted status', async () => {
      // Mock existing treatment with pending status
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockResolvedValue([{
              treatment: { id: 1, status: 'pending' },
              match: { id: 1, creatorId: 10, projectId: 123 }
            }])
          })
        })
      });

      await reviewTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Treatment is not in submitted status',
        currentStatus: 'pending'
      });
    });

    it('should validate input data', async () => {
      mockReq.body = {
        status: 'invalid_status',
        feedback: 'Valid feedback'
      };

      await reviewTreatment(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid request data',
        details: expect.any(Object)
      });
    });
  });
});