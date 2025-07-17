import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response } from 'express';
import { 
  generateMatchAccuracyReport,
  generateResponseRateReport,
  generateConversionReport,
  generateSatisfactionReport,
  getChartData,
  clearAnalyticsCache
} from './analytics-reporting';

// Mock dependencies
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn()
  }
}));

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  gte: jest.fn(),
  lte: jest.fn(),
  sql: jest.fn(),
  desc: jest.fn(),
  asc: jest.fn(),
  isNull: jest.fn(),
  isNotNull: jest.fn(),
  count: jest.fn(),
  avg: jest.fn(),
  sum: jest.fn(),
  max: jest.fn(),
  min: jest.fn()
}));

// Mock schema
jest.mock('./schema', () => ({
  projects: {},
  projectMetrics: {},
  creatorProjectMatches: {},
  matchingAnalytics: {},
  creativeAvailabilityChecks: {},
  treatments: {},
  users: {},
  directorProfiles: {},
  creatorProfiles: {},
  curationMetrics: {},
  aiExtractionAnalytics: {},
  UserRole: {}
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  addDays: jest.fn((date, days) => new Date(date.getTime() + days * 24 * 60 * 60 * 1000)),
  subDays: jest.fn((date, days) => new Date(date.getTime() - days * 24 * 60 * 60 * 1000)),
  subMonths: jest.fn((date, months) => new Date(date.getTime() - months * 30 * 24 * 60 * 60 * 1000)),
  startOfMonth: jest.fn((date) => new Date(date.getFullYear(), date.getMonth(), 1)),
  endOfMonth: jest.fn((date) => new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  format: jest.fn((date, format) => {
    if (format === 'yyyy-MM-dd') return '2024-01-15';
    if (format === 'yyyy-MM') return '2024-01';
    return '2024-01-15';
  }),
  parseISO: jest.fn((str) => new Date(str))
}));

describe('Analytics and Reporting', () => {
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

    // Setup default request with admin user
    mockReq = {
      user: {
        id: 1,
        email: 'admin@example.com',
        role: 'admin'
      },
      query: {
        timeRange: '30d'
      }
    };
  });

  describe('generateMatchAccuracyReport', () => {
    it('should generate match accuracy report successfully', async () => {
      // Mock database response
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockReturnValue({
                    offset: jest.fn().mockResolvedValue([
                      {
                        project: {
                          id: 1,
                          title: 'Test Project',
                          status: 'completed',
                          createdAt: new Date('2024-01-01')
                        },
                        match: {
                          id: 1,
                          matchScore: '0.85',
                          finalOutcome: 'hired',
                          clientResponse: 'shortlisted',
                          tier: 'gold',
                          confidence: 0.9
                        },
                        analytics: {
                          compatibilityScore: 0.87,
                          selectedForShortlist: true,
                          finalOutcome: 'hired'
                        }
                      },
                      {
                        project: {
                          id: 1,
                          title: 'Test Project',
                          status: 'completed',
                          createdAt: new Date('2024-01-01')
                        },
                        match: {
                          id: 2,
                          matchScore: '0.65',
                          finalOutcome: 'declined',
                          clientResponse: 'shortlisted',
                          tier: 'silver',
                          confidence: 0.7
                        },
                        analytics: {
                          compatibilityScore: 0.68,
                          selectedForShortlist: true,
                          finalOutcome: 'declined'
                        }
                      }
                    ])
                  })
                })
              })
            })
          })
        })
      });

      await generateMatchAccuracyReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        reportType: 'match_accuracy',
        timeframe: {
          start: expect.any(Date),
          end: expect.any(Date)
        },
        data: expect.arrayContaining([
          expect.objectContaining({
            projectId: 1,
            projectTitle: 'Test Project',
            totalMatches: 2,
            accuracyMetrics: expect.objectContaining({
              avgAIScore: expect.any(Number),
              avgFinalScore: expect.any(Number),
              correlationCoefficient: expect.any(Number),
              successRate: expect.any(Number)
            }),
            scoreDistribution: expect.objectContaining({
              aiScores: expect.any(Array),
              finalOutcomes: expect.any(Array)
            }),
            recommendations: expect.any(Array)
          })
        ]),
        summary: expect.objectContaining({
          totalProjects: expect.any(Number),
          avgAccuracy: expect.any(Number),
          avgSuccessRate: expect.any(Number)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should handle invalid query parameters', async () => {
      mockReq.query = {
        timeRange: 'invalid_range'
      };

      await generateMatchAccuracyReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid query parameters',
        details: expect.any(Object)
      });
    });

    it('should handle database errors', async () => {
      mockDb.select.mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await generateMatchAccuracyReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to generate match accuracy report',
        details: 'Database connection failed'
      });
    });

    it('should handle custom date range', async () => {
      mockReq.query = {
        timeRange: 'custom',
        startDate: '2024-01-01',
        endDate: '2024-01-31'
      };

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockReturnValue({
                    offset: jest.fn().mockResolvedValue([])
                  })
                })
              })
            })
          })
        })
      });

      await generateMatchAccuracyReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        reportType: 'match_accuracy',
        data: expect.any(Array)
      }));
    });
  });

  describe('generateResponseRateReport', () => {
    it('should generate response rate report successfully', async () => {
      // Mock availability check data
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([
                  {
                    check: {
                      id: 1,
                      status: 'available',
                      createdAt: new Date('2024-01-01'),
                      responseReceivedAt: new Date('2024-01-02')
                    },
                    match: {
                      tier: 'gold',
                      role: 'director'
                    },
                    user: {
                      id: 1,
                      name: 'John Director'
                    }
                  },
                  {
                    check: {
                      id: 2,
                      status: 'unavailable',
                      createdAt: new Date('2024-01-01'),
                      responseReceivedAt: new Date('2024-01-01')
                    },
                    match: {
                      tier: 'silver',
                      role: 'photographer'
                    },
                    user: {
                      id: 2,
                      name: 'Jane Photographer'
                    }
                  },
                  {
                    check: {
                      id: 3,
                      status: 'no_response',
                      createdAt: new Date('2024-01-01'),
                      responseReceivedAt: null
                    },
                    match: {
                      tier: 'bronze',
                      role: 'editor'
                    },
                    user: {
                      id: 3,
                      name: 'Bob Editor'
                    }
                  }
                ])
              })
            })
          })
        })
      });

      await generateResponseRateReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        reportType: 'response_rate',
        timeframe: {
          start: expect.any(Date),
          end: expect.any(Date)
        },
        data: expect.objectContaining({
          timeframe: expect.any(String),
          responseMetrics: expect.objectContaining({
            totalInvites: 3,
            totalResponses: 2,
            overallResponseRate: expect.any(Number)
          }),
          tierAnalysis: expect.arrayContaining([
            expect.objectContaining({
              tier: expect.any(String),
              invites: expect.any(Number),
              responses: expect.any(Number),
              responseRate: expect.any(Number),
              avgResponseTime: expect.any(Number)
            })
          ]),
          trendsOverTime: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should handle empty data', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            innerJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([])
              })
            })
          })
        })
      });

      await generateResponseRateReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        reportType: 'response_rate',
        data: expect.objectContaining({
          responseMetrics: expect.objectContaining({
            totalInvites: 0,
            totalResponses: 0,
            overallResponseRate: 0
          })
        })
      }));
    });
  });

  describe('generateConversionReport', () => {
    it('should generate conversion report successfully', async () => {
      // Mock conversion data
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([
                  {
                    project: {
                      id: 1,
                      title: 'Test Project',
                      createdAt: new Date('2024-01-01'),
                      clientShortlistDate: new Date('2024-01-05'),
                      treatmentsReceivedDate: new Date('2024-01-10'),
                      winnerSelectedDate: new Date('2024-01-15'),
                      awardDate: new Date('2024-01-16')
                    },
                    match: {
                      id: 1,
                      matchScore: '0.85',
                      clientResponse: 'shortlisted',
                      finalOutcome: 'hired',
                      tier: 'gold',
                      role: 'director',
                      selectionDate: new Date('2024-01-15')
                    },
                    metrics: {
                      totalDirectorsMatched: 10,
                      totalDirectorsShortlisted: 3,
                      totalTreatmentsSubmitted: 3
                    }
                  },
                  {
                    project: {
                      id: 1,
                      title: 'Test Project',
                      createdAt: new Date('2024-01-01'),
                      clientShortlistDate: new Date('2024-01-05'),
                      treatmentsReceivedDate: new Date('2024-01-10'),
                      winnerSelectedDate: new Date('2024-01-15'),
                      awardDate: new Date('2024-01-16')
                    },
                    match: {
                      id: 2,
                      matchScore: '0.75',
                      clientResponse: 'shortlisted',
                      finalOutcome: 'declined',
                      tier: 'silver',
                      role: 'photographer',
                      selectionDate: new Date('2024-01-15')
                    },
                    metrics: {
                      totalDirectorsMatched: 10,
                      totalDirectorsShortlisted: 3,
                      totalTreatmentsSubmitted: 3
                    }
                  }
                ])
              })
            })
          })
        })
      });

      await generateConversionReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        reportType: 'conversion',
        timeframe: {
          start: expect.any(Date),
          end: expect.any(Date)
        },
        data: expect.objectContaining({
          conversionFunnel: expect.arrayContaining([
            expect.objectContaining({
              stage: expect.any(String),
              count: expect.any(Number),
              percentage: expect.any(Number),
              dropoffRate: expect.any(Number)
            })
          ]),
          conversionBySource: expect.any(Array),
          timeToConversion: expect.objectContaining({
            avgTimeToShortlist: expect.any(Number),
            avgTimeToTreatment: expect.any(Number),
            avgTimeToSelection: expect.any(Number),
            avgTimeToAward: expect.any(Number)
          })
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should handle zero conversions', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockResolvedValue([
                  {
                    project: {
                      id: 1,
                      title: 'Test Project',
                      createdAt: new Date('2024-01-01'),
                      clientShortlistDate: null,
                      treatmentsReceivedDate: null,
                      winnerSelectedDate: null,
                      awardDate: null
                    },
                    match: {
                      id: 1,
                      matchScore: '0.85',
                      clientResponse: 'pending',
                      finalOutcome: 'pending',
                      tier: 'gold',
                      role: 'director',
                      selectionDate: null
                    },
                    metrics: null
                  }
                ])
              })
            })
          })
        })
      });

      await generateConversionReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        reportType: 'conversion',
        data: expect.objectContaining({
          conversionFunnel: expect.arrayContaining([
            expect.objectContaining({
              stage: 'Initial Matches',
              count: 1,
              percentage: 100
            })
          ])
        })
      }));
    });
  });

  describe('generateSatisfactionReport', () => {
    it('should generate satisfaction report successfully', async () => {
      // Mock satisfaction data
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([
                {
                  project: {
                    id: 1,
                    title: 'Test Project',
                    createdAt: new Date('2024-01-01'),
                    category: 'commercial',
                    budget: 100000
                  },
                  metrics: {
                    clientSatisfactionScore: 8,
                    directorSatisfactionScore: 7,
                    projectSuccessNotes: 'Great project overall'
                  }
                },
                {
                  project: {
                    id: 2,
                    title: 'Test Project 2',
                    createdAt: new Date('2024-01-15'),
                    category: 'commercial',
                    budget: 150000
                  },
                  metrics: {
                    clientSatisfactionScore: 9,
                    directorSatisfactionScore: 8,
                    projectSuccessNotes: 'Excellent collaboration'
                  }
                },
                {
                  project: {
                    id: 3,
                    title: 'Test Project 3',
                    createdAt: new Date('2024-02-01'),
                    category: 'documentary',
                    budget: 50000
                  },
                  metrics: {
                    clientSatisfactionScore: 6,
                    directorSatisfactionScore: 6,
                    projectSuccessNotes: 'Some challenges faced'
                  }
                }
              ])
            })
          })
        })
      });

      await generateSatisfactionReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        reportType: 'satisfaction',
        timeframe: {
          start: expect.any(Date),
          end: expect.any(Date)
        },
        data: expect.objectContaining({
          overallSatisfaction: expect.objectContaining({
            clientAvgScore: expect.any(Number),
            talentAvgScore: expect.any(Number),
            totalResponses: 3
          }),
          satisfactionByCategory: expect.arrayContaining([
            expect.objectContaining({
              category: expect.any(String),
              clientScore: expect.any(Number),
              talentScore: expect.any(Number),
              volume: expect.any(Number)
            })
          ]),
          satisfactionTrends: expect.any(Array),
          improvementAreas: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should handle no satisfaction data', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              orderBy: jest.fn().mockResolvedValue([])
            })
          })
        })
      });

      await generateSatisfactionReport(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        reportType: 'satisfaction',
        data: expect.objectContaining({
          overallSatisfaction: expect.objectContaining({
            clientAvgScore: 0,
            talentAvgScore: 0,
            totalResponses: 0
          })
        })
      }));
    });
  });

  describe('getChartData', () => {
    it('should return chart data for match accuracy', async () => {
      mockReq.query = {
        type: 'line',
        timeframe: 'monthly',
        metric: 'match_accuracy'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        chartType: 'line',
        metric: 'match_accuracy',
        timeframe: 'monthly',
        data: expect.objectContaining({
          labels: expect.any(Array),
          datasets: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should return chart data for response rates', async () => {
      mockReq.query = {
        type: 'pie',
        timeframe: 'daily',
        metric: 'response_rates'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        chartType: 'pie',
        metric: 'response_rates',
        timeframe: 'daily',
        data: expect.objectContaining({
          labels: expect.any(Array),
          datasets: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should return chart data for conversion funnel', async () => {
      mockReq.query = {
        type: 'bar',
        timeframe: 'weekly',
        metric: 'conversion_funnel'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        chartType: 'bar',
        metric: 'conversion_funnel',
        timeframe: 'weekly',
        data: expect.objectContaining({
          labels: expect.any(Array),
          datasets: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should return chart data for satisfaction trends', async () => {
      mockReq.query = {
        type: 'line',
        timeframe: 'monthly',
        metric: 'satisfaction_trends'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        chartType: 'line',
        metric: 'satisfaction_trends',
        timeframe: 'monthly',
        data: expect.objectContaining({
          labels: expect.any(Array),
          datasets: expect.any(Array)
        }),
        generatedAt: expect.any(Date)
      });
    });

    it('should handle unsupported metric', async () => {
      mockReq.query = {
        type: 'line',
        timeframe: 'daily',
        metric: 'unsupported_metric'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to generate chart data',
        details: 'Unsupported metric: unsupported_metric'
      });
    });

    it('should handle invalid query parameters', async () => {
      mockReq.query = {
        type: 'invalid_type',
        timeframe: 'daily',
        metric: 'match_accuracy'
      };

      await getChartData(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Invalid query parameters',
        details: expect.any(Object)
      });
    });
  });

  describe('clearAnalyticsCache', () => {
    it('should clear cache with pattern', async () => {
      mockReq.query = {
        pattern: 'match_accuracy'
      };

      await clearAnalyticsCache(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: expect.stringContaining('Cleared'),
        clearedKeys: expect.any(Array)
      });
    });

    it('should clear all cache when no pattern provided', async () => {
      mockReq.query = {};

      await clearAnalyticsCache(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(200);
      expect(jsonMock).toHaveBeenCalledWith({
        message: expect.stringContaining('Cleared all'),
        clearedCount: expect.any(Number)
      });
    });

    it('should handle errors during cache clearing', async () => {
      // Mock error by making query processing fail
      mockReq.query = null as any;

      await clearAnalyticsCache(mockReq as Request, mockRes as Response);

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(jsonMock).toHaveBeenCalledWith({
        error: 'Failed to clear analytics cache',
        details: expect.any(String)
      });
    });
  });
});