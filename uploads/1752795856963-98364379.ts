import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { RulesBasedMatcher, findTalentMatches } from './rules-based-matching';

// Mock the database
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    from: jest.fn(),
    innerJoin: jest.fn(),
    leftJoin: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn()
  }
}));

// Mock drizzle-orm
jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  or: jest.fn(),
  gte: jest.fn(),
  lte: jest.fn(),
  inArray: jest.fn(),
  sql: jest.fn()
}));

// Mock the schema
jest.mock('./schema', () => ({
  projects: {},
  projectRoleRequirements: {},
  directorProfiles: { 
    id: 'id',
    userId: 'userId',
    budgetMin: 'budgetMin',
    budgetMax: 'budgetMax',
    location: 'location',
    experienceLevel: 'experienceLevel',
    remoteWorkCapable: 'remoteWorkCapable',
    willingToTravel: 'willingToTravel',
    skills: 'skills'
  },
  photographerProfiles: {},
  editorProfiles: {},
  creatorProfiles: {},
  users: {},
  creativeAvailabilityChecks: {}
}));

describe('RulesBasedMatcher', () => {
  let matcher: RulesBasedMatcher;
  let mockDb: any;

  beforeEach(() => {
    matcher = new RulesBasedMatcher();
    mockDb = require('./db').db;
    jest.clearAllMocks();
  });

  describe('findMatches', () => {
    it('should find matches for a project with default options', async () => {
      // Mock project exists
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      });

      // Mock role requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000,
            location: 'New York',
            experienceLevelRequired: 'mid',
            requiredSkills: ['cinematography', 'editing'],
            niceToHaveSkills: ['color grading']
          }])
        })
      });

      // Mock talent matches
      const mockTalentResults = [
        {
          profile: {
            id: 1,
            userId: 101,
            budgetMin: 1200,
            budgetMax: 4000,
            location: 'New York',
            experienceLevel: 'mid',
            skills: ['cinematography', 'editing', 'color grading'],
            remoteWorkCapable: false,
            willingToTravel: true
          },
          user: {
            id: 101,
            name: 'John Director',
            email: 'john@example.com'
          },
          availability: null
        }
      ];

      // Mock the complex query chain
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000,
            location: 'New York',
            experienceLevelRequired: 'mid',
            requiredSkills: ['cinematography', 'editing'],
            niceToHaveSkills: ['color grading']
          }])
        })
      }).mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1);

      expect(matches).toHaveLength(1);
      expect(matches[0]).toMatchObject({
        talentId: 1,
        role: 'director',
        matchScore: expect.any(Number),
        matchReasons: expect.any(Array),
        matchFactors: expect.objectContaining({
          budget: expect.any(Number),
          location: expect.any(Number),
          experience: expect.any(Number),
          skills: expect.any(Number),
          availability: expect.any(Number)
        })
      });
    });

    it('should throw error for non-existent project', async () => {
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No project found
        })
      });

      await expect(matcher.findMatches(999)).rejects.toThrow('Project 999 not found');
    });

    it('should throw error for project without role requirements', async () => {
      // Mock project exists
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      });

      // Mock no role requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No role requirements
        })
      });

      await expect(matcher.findMatches(1)).rejects.toThrow('No role requirements found for project 1');
    });

    it('should filter matches by minimum score', async () => {
      // Mock project and requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000
          }])
        })
      });

      // Mock talent with low match score
      const mockTalentResults = [
        {
          profile: {
            id: 1,
            userId: 101,
            budgetMin: 10000, // Budget mismatch
            budgetMax: 15000,
            location: 'Los Angeles', // Location mismatch
            experienceLevel: 'junior', // Experience mismatch
            skills: []
          },
          user: { id: 101, name: 'Low Match Director' },
          availability: null
        }
      ];

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1, { minScore: 0.8 });

      expect(matches).toHaveLength(0); // Should be filtered out due to low score
    });

    it('should apply pagination correctly', async () => {
      // Mock project and requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000
          }])
        })
      });

      // Mock multiple talent results
      const mockTalentResults = Array.from({ length: 10 }, (_, i) => ({
        profile: {
          id: i + 1,
          userId: i + 101,
          budgetMin: 1000 + i * 100,
          budgetMax: 4000 + i * 100,
          location: 'New York',
          experienceLevel: 'mid',
          skills: ['cinematography']
        },
        user: { id: i + 101, name: `Director ${i + 1}` },
        availability: null
      }));

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1, { limit: 5, offset: 2 });

      expect(matches).toHaveLength(5);
      expect(matches[0].talentId).toBe(3); // Should start from offset 2
    });

    it('should filter by specific roles', async () => {
      // Mock project and requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([
            {
              id: 1,
              projectId: 1,
              role: 'director',
              budgetMin: 1000,
              budgetMax: 5000
            },
            {
              id: 2,
              projectId: 1,
              role: 'photographer',
              budgetMin: 500,
              budgetMax: 2000
            }
          ])
        })
      });

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue([
                {
                  profile: { id: 1, userId: 101 },
                  user: { id: 101, name: 'Director' },
                  availability: null
                }
              ])
            })
          })
        })
      });

      const matches = await matcher.findMatches(1, { roles: ['director'] });

      expect(matches).toHaveLength(1);
      expect(matches[0].role).toBe('director');
    });
  });

  describe('Score calculations', () => {
    beforeEach(() => {
      // Mock basic project/requirements setup for score tests
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000,
            location: 'New York',
            experienceLevelRequired: 'mid',
            requiredSkills: ['cinematography', 'editing'],
            niceToHaveSkills: ['color grading']
          }])
        })
      });
    });

    it('should calculate high score for perfect match', async () => {
      const mockTalentResults = [
        {
          profile: {
            id: 1,
            userId: 101,
            budgetMin: 1200,
            budgetMax: 4000,
            location: 'New York',
            experienceLevel: 'mid',
            skills: ['cinematography', 'editing', 'color grading'],
            remoteWorkCapable: false,
            willingToTravel: false
          },
          user: { id: 101, name: 'Perfect Match Director' },
          availability: null
        }
      ];

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1);

      expect(matches[0].matchScore).toBeGreaterThan(0.8);
      expect(matches[0].matchFactors.budget).toBeGreaterThan(0.8);
      expect(matches[0].matchFactors.location).toBe(1);
      expect(matches[0].matchFactors.experience).toBe(1);
      expect(matches[0].matchFactors.skills).toBeGreaterThan(0.8);
    });

    it('should calculate lower score for partial match', async () => {
      const mockTalentResults = [
        {
          profile: {
            id: 1,
            userId: 101,
            budgetMin: 4500, // Budget mismatch
            budgetMax: 6000,
            location: 'Los Angeles', // Location mismatch
            experienceLevel: 'junior', // Experience mismatch
            skills: ['cinematography'] // Partial skills match
          },
          user: { id: 101, name: 'Partial Match Director' },
          availability: null
        }
      ];

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1);

      expect(matches[0].matchScore).toBeLessThan(0.6);
      expect(matches[0].matchFactors.budget).toBeLessThan(0.5);
      expect(matches[0].matchFactors.location).toBeLessThan(0.5);
      expect(matches[0].matchFactors.experience).toBeLessThan(0.8);
      expect(matches[0].matchFactors.skills).toBeGreaterThan(0.3);
    });

    it('should generate appropriate match reasons', async () => {
      const mockTalentResults = [
        {
          profile: {
            id: 1,
            userId: 101,
            budgetMin: 1200,
            budgetMax: 4000,
            location: 'New York',
            experienceLevel: 'mid',
            skills: ['cinematography', 'editing'],
            remoteWorkCapable: false,
            willingToTravel: false
          },
          user: { id: 101, name: 'Good Match Director' },
          availability: null
        }
      ];

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue(mockTalentResults)
            })
          })
        })
      });

      const matches = await matcher.findMatches(1);

      expect(matches[0].matchReasons).toContain('Budget requirements align well');
      expect(matches[0].matchReasons).toContain('Located in the same area as project');
      expect(matches[0].matchReasons).toContain('Has the required experience level');
      expect(matches[0].matchReasons).toContain('Has most required skills');
    });
  });

  describe('Convenience function', () => {
    it('should work with findTalentMatches function', async () => {
      // Mock project and requirements
      mockDb.select.mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ id: 1, title: 'Test Project' }])
        })
      }).mockReturnValueOnce({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 1,
            role: 'director',
            budgetMin: 1000,
            budgetMax: 5000
          }])
        })
      });

      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          innerJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockResolvedValue([
                {
                  profile: { id: 1, userId: 101 },
                  user: { id: 101, name: 'Director' },
                  availability: null
                }
              ])
            })
          })
        })
      });

      const matches = await findTalentMatches(1, { limit: 5 });

      expect(matches).toBeDefined();
      expect(Array.isArray(matches)).toBe(true);
    });
  });
});