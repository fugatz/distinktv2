import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, desc, sql, inArray, gte, lte } from 'drizzle-orm';
import { 
  projects, 
  creatorProjectMatches, 
  aiMatchingConfigurations, 
  projectMetrics,
  users,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  creatorProfiles,
  UserRole
} from './schema';
import { WorkflowHelpers } from './workflow-state-machine';
import { requireAuth, requireProjectAccess, rateLimit } from './auth-middleware';
import Redis from 'ioredis';

// Redis client instance
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB || '0'),
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true
});

// Cache configuration
const CACHE_CONFIG = {
  STATUS_TTL: 30, // 30 seconds for status
  MATCHES_TTL: 300, // 5 minutes for matches
  KEY_PREFIX: 'matching:'
};

// Helper types
interface MatchingStatusResponse {
  projectId: number;
  status: string;
  workflowState: string;
  progress: {
    percentage: number;
    currentStep: string;
    totalSteps: number;
    completedSteps: number;
    estimatedTimeRemaining?: number;
  };
  configuration?: {
    id: number;
    batchSize: number;
    minMatchScore: string;
    status: string;
    totalProcessed: number;
    totalMatched: number;
    currentBatch: number;
    createdAt: Date;
    updatedAt: Date;
  };
  metrics?: {
    totalMatched: number;
    totalProcessed: number;
    avgMatchScore?: number;
    lastUpdated?: Date;
  };
  lastActivity: Date;
}

interface MatchResult {
  id: number;
  talentId: number;
  talentName: string;
  talentEmail: string;
  role: UserRole;
  matchScore: number;
  tier?: string;
  status?: string;
  aiScores?: {
    audienceAlignment: number;
    contentStyleMatch: number;
    brandSafety: number;
    performancePrediction: number;
    budgetCompatibility: number;
    availabilityMatch: number;
  };
  strengths?: string[];
  concerns?: string[];
  recommendations?: string[];
  confidence?: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Get matching status for a project
 * GET /api/projects/:id/matching/status
 */
export async function getMatchingStatus(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({
        error: 'Missing required parameter: projectId'
      });
    }

    // Try to get from cache first
    const cacheKey = `${CACHE_CONFIG.KEY_PREFIX}status:${projectId}`;
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      console.log(`📋 Cache hit for matching status: ${projectId}`);
      return res.status(200).json(JSON.parse(cachedData));
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get current workflow state
    const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
    const workflowContext = workflowState.context;

    // Get AI matching configuration
    const [configuration] = await db
      .select()
      .from(aiMatchingConfigurations)
      .where(eq(aiMatchingConfigurations.projectId, parseInt(projectId)))
      .orderBy(desc(aiMatchingConfigurations.createdAt))
      .limit(1);

    // Get project metrics
    const [metrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, parseInt(projectId)));

    // Calculate progress based on workflow state
    const progress = calculateMatchingProgress(workflowState.value, configuration, metrics);

    // Build response
    const statusResponse: MatchingStatusResponse = {
      projectId: parseInt(projectId),
      status: project.status || 'unknown',
      workflowState: workflowState.value,
      progress,
      lastActivity: workflowContext.timestamps?.lastActivity || project.updatedAt || new Date()
    };

    // Add configuration if exists
    if (configuration) {
      statusResponse.configuration = {
        id: configuration.id,
        batchSize: configuration.batchSize,
        minMatchScore: configuration.minMatchScore,
        status: configuration.status,
        totalProcessed: configuration.totalProcessed || 0,
        totalMatched: configuration.totalMatched || 0,
        currentBatch: configuration.currentBatch || 0,
        createdAt: configuration.createdAt,
        updatedAt: configuration.updatedAt
      };
    }

    // Add metrics if exists
    if (metrics) {
      // Calculate average match score if matches exist
      let avgMatchScore: number | undefined;
      if (metrics.totalDirectorsMatched > 0) {
        const [avgScoreResult] = await db
          .select({
            avgScore: sql<number>`AVG(${creatorProjectMatches.matchScore})`
          })
          .from(creatorProjectMatches)
          .where(eq(creatorProjectMatches.projectId, parseInt(projectId)));
        
        avgMatchScore = avgScoreResult?.avgScore;
      }

      statusResponse.metrics = {
        totalMatched: metrics.totalDirectorsMatched || 0,
        totalProcessed: metrics.totalDirectorsProcessed || 0,
        avgMatchScore,
        lastUpdated: metrics.updatedAt
      };
    }

    // Cache the response
    await redis.set(cacheKey, JSON.stringify(statusResponse), 'EX', CACHE_CONFIG.STATUS_TTL);

    res.status(200).json(statusResponse);

  } catch (error) {
    console.error('Error getting matching status:', error);
    res.status(500).json({
      error: 'Failed to get matching status',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get matches for a project with filtering and pagination
 * GET /api/projects/:id/matches
 */
export async function getProjectMatches(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const {
      tier,
      status,
      role,
      minScore,
      maxScore,
      limit = '50',
      offset = '0',
      sortBy = 'matchScore',
      sortOrder = 'desc'
    } = req.query;

    if (!projectId) {
      return res.status(400).json({
        error: 'Missing required parameter: projectId'
      });
    }

    // Build cache key based on query parameters
    const cacheKey = `${CACHE_CONFIG.KEY_PREFIX}matches:${projectId}:${JSON.stringify(req.query)}`;
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      console.log(`📋 Cache hit for project matches: ${projectId}`);
      return res.status(200).json(JSON.parse(cachedData));
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Build query conditions
    const conditions = [eq(creatorProjectMatches.projectId, parseInt(projectId))];

    if (tier) {
      conditions.push(eq(creatorProjectMatches.tier, tier as string));
    }

    if (status) {
      conditions.push(eq(creatorProjectMatches.status, status as string));
    }

    if (minScore) {
      conditions.push(gte(creatorProjectMatches.matchScore, parseFloat(minScore as string)));
    }

    if (maxScore) {
      conditions.push(lte(creatorProjectMatches.matchScore, parseFloat(maxScore as string)));
    }

    // Get matches with user information
    const matchesQuery = db
      .select({
        match: creatorProjectMatches,
        user: users
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(and(...conditions));

    // Apply sorting
    const sortColumn = sortBy === 'matchScore' 
      ? creatorProjectMatches.matchScore 
      : creatorProjectMatches.createdAt;
    
    const orderedQuery = sortOrder === 'asc' 
      ? matchesQuery.orderBy(sortColumn)
      : matchesQuery.orderBy(desc(sortColumn));

    // Apply pagination
    const matches = await orderedQuery
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    // Get total count for pagination
    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(creatorProjectMatches)
      .where(and(...conditions));

    const totalCount = countResult?.count || 0;

    // Transform matches to response format
    const matchResults: MatchResult[] = matches.map(({ match, user }) => ({
      id: match.id,
      talentId: match.creatorId,
      talentName: user.name || 'Unknown',
      talentEmail: user.email,
      role: user.role as UserRole,
      matchScore: match.matchScore,
      tier: match.tier || undefined,
      status: match.status || undefined,
      aiScores: {
        audienceAlignment: match.audienceAlignment,
        contentStyleMatch: match.contentStyleMatch,
        brandSafety: match.brandSafety,
        performancePrediction: match.performancePrediction,
        budgetCompatibility: match.budgetCompatibility,
        availabilityMatch: match.availabilityMatch
      },
      strengths: match.strengths ? JSON.parse(match.strengths) : undefined,
      concerns: match.concerns ? JSON.parse(match.concerns) : undefined,
      recommendations: match.recommendations ? JSON.parse(match.recommendations) : undefined,
      confidence: match.confidence,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt
    }));

    const response = {
      matches: matchResults,
      pagination: {
        total: totalCount,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        hasMore: parseInt(offset as string) + parseInt(limit as string) < totalCount
      },
      filters: {
        tier,
        status,
        role,
        minScore: minScore ? parseFloat(minScore as string) : undefined,
        maxScore: maxScore ? parseFloat(maxScore as string) : undefined
      }
    };

    // Cache the response
    await redis.set(cacheKey, JSON.stringify(response), 'EX', CACHE_CONFIG.MATCHES_TTL);

    res.status(200).json(response);

  } catch (error) {
    console.error('Error getting project matches:', error);
    res.status(500).json({
      error: 'Failed to get project matches',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get creator-project matches with filtering
 * GET /api/creator-project-matches
 */
export async function getCreatorProjectMatches(req: Request, res: Response) {
  try {
    const {
      projectId,
      creatorId,
      tier,
      status,
      minScore,
      maxScore,
      limit = '50',
      offset = '0',
      sortBy = 'matchScore',
      sortOrder = 'desc'
    } = req.query;

    // Build cache key based on query parameters
    const cacheKey = `${CACHE_CONFIG.KEY_PREFIX}creator-matches:${JSON.stringify(req.query)}`;
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      console.log(`📋 Cache hit for creator-project matches`);
      return res.status(200).json(JSON.parse(cachedData));
    }

    // Build query conditions
    const conditions = [];

    if (projectId) {
      conditions.push(eq(creatorProjectMatches.projectId, parseInt(projectId as string)));
    }

    if (creatorId) {
      conditions.push(eq(creatorProjectMatches.creatorId, parseInt(creatorId as string)));
    }

    if (tier) {
      conditions.push(eq(creatorProjectMatches.tier, tier as string));
    }

    if (status) {
      conditions.push(eq(creatorProjectMatches.status, status as string));
    }

    if (minScore) {
      conditions.push(gte(creatorProjectMatches.matchScore, parseFloat(minScore as string)));
    }

    if (maxScore) {
      conditions.push(lte(creatorProjectMatches.matchScore, parseFloat(maxScore as string)));
    }

    // Get matches with user and project information
    const matchesQuery = db
      .select({
        match: creatorProjectMatches,
        user: users,
        project: projects
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .innerJoin(projects, eq(creatorProjectMatches.projectId, projects.id));

    if (conditions.length > 0) {
      matchesQuery.where(and(...conditions));
    }

    // Apply sorting
    const sortColumn = sortBy === 'matchScore' 
      ? creatorProjectMatches.matchScore 
      : creatorProjectMatches.createdAt;
    
    const orderedQuery = sortOrder === 'asc' 
      ? matchesQuery.orderBy(sortColumn)
      : matchesQuery.orderBy(desc(sortColumn));

    // Apply pagination
    const matches = await orderedQuery
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    // Get total count for pagination
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(creatorProjectMatches);

    if (conditions.length > 0) {
      countQuery.where(and(...conditions));
    }

    const [countResult] = await countQuery;
    const totalCount = countResult?.count || 0;

    // Transform matches to response format
    const matchResults = matches.map(({ match, user, project }) => ({
      id: match.id,
      project: {
        id: project.id,
        title: project.title,
        status: project.status
      },
      talent: {
        id: user.id,
        name: user.name || 'Unknown',
        email: user.email,
        role: user.role
      },
      matchScore: match.matchScore,
      tier: match.tier || undefined,
      status: match.status || undefined,
      aiScores: {
        audienceAlignment: match.audienceAlignment,
        contentStyleMatch: match.contentStyleMatch,
        brandSafety: match.brandSafety,
        performancePrediction: match.performancePrediction,
        budgetCompatibility: match.budgetCompatibility,
        availabilityMatch: match.availabilityMatch
      },
      strengths: match.strengths ? JSON.parse(match.strengths) : undefined,
      concerns: match.concerns ? JSON.parse(match.concerns) : undefined,
      recommendations: match.recommendations ? JSON.parse(match.recommendations) : undefined,
      confidence: match.confidence,
      createdAt: match.createdAt,
      updatedAt: match.updatedAt
    }));

    const response = {
      matches: matchResults,
      pagination: {
        total: totalCount,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        hasMore: parseInt(offset as string) + parseInt(limit as string) < totalCount
      },
      filters: {
        projectId: projectId ? parseInt(projectId as string) : undefined,
        creatorId: creatorId ? parseInt(creatorId as string) : undefined,
        tier,
        status,
        minScore: minScore ? parseFloat(minScore as string) : undefined,
        maxScore: maxScore ? parseFloat(maxScore as string) : undefined
      }
    };

    // Cache the response
    await redis.set(cacheKey, JSON.stringify(response), 'EX', CACHE_CONFIG.MATCHES_TTL);

    res.status(200).json(response);

  } catch (error) {
    console.error('Error getting creator-project matches:', error);
    res.status(500).json({
      error: 'Failed to get creator-project matches',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Invalidate cache for a project
 * POST /api/projects/:id/matching/cache/invalidate
 */
export async function invalidateMatchingCache(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({
        error: 'Missing required parameter: projectId'
      });
    }

    // Delete all cache keys for this project
    const pattern = `${CACHE_CONFIG.KEY_PREFIX}*:${projectId}:*`;
    const keys = await redis.keys(pattern);
    
    if (keys.length > 0) {
      await redis.del(...keys);
    }

    // Also delete status cache
    await redis.del(`${CACHE_CONFIG.KEY_PREFIX}status:${projectId}`);

    console.log(`🗑️ Invalidated ${keys.length + 1} cache entries for project ${projectId}`);

    res.status(200).json({
      message: 'Cache invalidated successfully',
      keysDeleted: keys.length + 1
    });

  } catch (error) {
    console.error('Error invalidating cache:', error);
    res.status(500).json({
      error: 'Failed to invalidate cache',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get match statistics for a project
 * GET /api/projects/:id/matching/statistics
 */
export async function getMatchingStatistics(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({
        error: 'Missing required parameter: projectId'
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get statistics
    const [stats] = await db
      .select({
        totalMatches: sql<number>`count(*)`,
        avgMatchScore: sql<number>`avg(${creatorProjectMatches.matchScore})`,
        minMatchScore: sql<number>`min(${creatorProjectMatches.matchScore})`,
        maxMatchScore: sql<number>`max(${creatorProjectMatches.matchScore})`,
        avgConfidence: sql<number>`avg(${creatorProjectMatches.confidence})`,
        tierCounts: sql<string>`
          json_build_object(
            'gold', sum(case when ${creatorProjectMatches.tier} = 'gold' then 1 else 0 end),
            'silver', sum(case when ${creatorProjectMatches.tier} = 'silver' then 1 else 0 end),
            'bronze', sum(case when ${creatorProjectMatches.tier} = 'bronze' then 1 else 0 end)
          )
        `,
        statusCounts: sql<string>`
          json_build_object(
            'approved', sum(case when ${creatorProjectMatches.status} = 'approved' then 1 else 0 end),
            'pending', sum(case when ${creatorProjectMatches.status} = 'pending' then 1 else 0 end),
            'rejected', sum(case when ${creatorProjectMatches.status} = 'rejected' then 1 else 0 end)
          )
        `
      })
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId)));

    // Get score distribution
    const scoreDistribution = await db
      .select({
        range: sql<string>`
          case 
            when ${creatorProjectMatches.matchScore} >= 0.9 then '90-100%'
            when ${creatorProjectMatches.matchScore} >= 0.8 then '80-89%'
            when ${creatorProjectMatches.matchScore} >= 0.7 then '70-79%'
            when ${creatorProjectMatches.matchScore} >= 0.6 then '60-69%'
            when ${creatorProjectMatches.matchScore} >= 0.5 then '50-59%'
            else 'Below 50%'
          end
        `,
        count: sql<number>`count(*)`
      })
      .from(creatorProjectMatches)
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId)))
      .groupBy(sql`range`)
      .orderBy(sql`range`);

    const response = {
      projectId: parseInt(projectId),
      statistics: {
        totalMatches: stats?.totalMatches || 0,
        scores: {
          average: stats?.avgMatchScore || 0,
          min: stats?.minMatchScore || 0,
          max: stats?.maxMatchScore || 0
        },
        avgConfidence: stats?.avgConfidence || 0,
        tierDistribution: stats?.tierCounts ? JSON.parse(stats.tierCounts) : {},
        statusDistribution: stats?.statusCounts ? JSON.parse(stats.statusCounts) : {},
        scoreDistribution: scoreDistribution.reduce((acc, { range, count }) => {
          acc[range] = count;
          return acc;
        }, {} as Record<string, number>)
      }
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Error getting matching statistics:', error);
    res.status(500).json({
      error: 'Failed to get matching statistics',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Helper function to calculate matching progress
 */
function calculateMatchingProgress(
  workflowState: string,
  configuration?: any,
  metrics?: any
): {
  percentage: number;
  currentStep: string;
  totalSteps: number;
  completedSteps: number;
  estimatedTimeRemaining?: number;
} {
  // Define workflow steps and their progress weights
  const workflowSteps = {
    'idle': { step: 1, name: 'Waiting to Start', weight: 0 },
    'matching_initiated': { step: 2, name: 'Matching Initiated', weight: 10 },
    'matching_in_progress': { step: 3, name: 'Matching in Progress', weight: 30 },
    'matching_completed': { step: 4, name: 'Matching Completed', weight: 40 },
    'admin_review': { step: 5, name: 'Admin Review', weight: 50 },
    'curation_in_progress': { step: 6, name: 'Curation in Progress', weight: 60 },
    'curation_completed': { step: 7, name: 'Curation Completed', weight: 70 },
    'availability_check_initiated': { step: 8, name: 'Availability Check Started', weight: 75 },
    'availability_check_in_progress': { step: 9, name: 'Availability Check in Progress', weight: 80 },
    'availability_check_completed': { step: 10, name: 'Availability Check Completed', weight: 85 },
    'client_review': { step: 11, name: 'Client Review', weight: 90 },
    'shortlisting_in_progress': { step: 12, name: 'Shortlisting in Progress', weight: 92 },
    'shortlisting_completed': { step: 13, name: 'Shortlisting Completed', weight: 95 },
    'project_awarded': { step: 14, name: 'Project Awarded', weight: 100 }
  };

  const currentStepInfo = workflowSteps[workflowState] || { step: 1, name: 'Unknown', weight: 0 };
  const totalSteps = Object.keys(workflowSteps).length;
  
  let percentage = currentStepInfo.weight;

  // Adjust percentage based on batch processing progress if in matching phase
  if (workflowState === 'matching_in_progress' && configuration) {
    const batchProgress = configuration.currentBatch / (configuration.maxBatches || 1);
    const matchingPhaseWeight = workflowSteps['matching_completed'].weight - workflowSteps['matching_in_progress'].weight;
    percentage += matchingPhaseWeight * batchProgress;
  }

  // Calculate estimated time remaining based on historical data
  let estimatedTimeRemaining: number | undefined;
  if (configuration && configuration.status === 'running') {
    const elapsedTime = Date.now() - new Date(configuration.createdAt).getTime();
    const progressRate = configuration.totalProcessed / elapsedTime;
    const remainingItems = (configuration.maxBatches || 1) * configuration.batchSize - configuration.totalProcessed;
    estimatedTimeRemaining = remainingItems / progressRate;
  }

  return {
    percentage: Math.min(Math.round(percentage), 100),
    currentStep: currentStepInfo.name,
    totalSteps,
    completedSteps: currentStepInfo.step - 1,
    estimatedTimeRemaining
  };
}

// Export Redis client cleanup function
export async function cleanupRedis(): Promise<void> {
  await redis.quit();
}

// Export middleware-wrapped endpoints for use in routes
export const matchingStatusEndpoints = {
  // Status endpoint with authentication and rate limiting
  getMatchingStatus: [
    requireAuth,
    requireProjectAccess,
    rateLimit({ windowMs: 60000, max: 60 }), // 60 requests per minute
    getMatchingStatus
  ],

  // Project matches endpoint with authentication
  getProjectMatches: [
    requireAuth,
    requireProjectAccess,
    rateLimit({ windowMs: 60000, max: 30 }), // 30 requests per minute
    getProjectMatches
  ],

  // Creator matches endpoint with authentication
  getCreatorProjectMatches: [
    requireAuth,
    rateLimit({ windowMs: 60000, max: 30 }), // 30 requests per minute
    getCreatorProjectMatches
  ],

  // Cache invalidation endpoint (admin only)
  invalidateMatchingCache: [
    requireAuth,
    requireProjectAccess,
    rateLimit({ windowMs: 60000, max: 10 }), // 10 requests per minute
    invalidateMatchingCache
  ],

  // Statistics endpoint with authentication
  getMatchingStatistics: [
    requireAuth,
    requireProjectAccess,
    rateLimit({ windowMs: 60000, max: 30 }), // 30 requests per minute
    getMatchingStatistics
  ]
};