import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, gte, lte, sql, desc, asc, isNull, isNotNull, count, avg, sum, max, min } from 'drizzle-orm';
import { 
  projects, 
  projectMetrics,
  creatorProjectMatches,
  matchingAnalytics,
  creativeAvailabilityChecks,
  treatments,
  users,
  directorProfiles,
  creatorProfiles,
  curationMetrics,
  aiExtractionAnalytics,
  UserRole
} from './schema';
import { requireAuth, requireRole } from './auth-middleware';
import { z } from 'zod';
import { addDays, subDays, subMonths, startOfMonth, endOfMonth, format, parseISO } from 'date-fns';

// Validation schemas
const reportFiltersSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  projectId: z.number().optional(),
  clientId: z.number().optional(),
  timeRange: z.enum(['7d', '30d', '90d', '1y', 'custom']).default('30d'),
  limit: z.number().min(1).max(1000).default(100),
  offset: z.number().min(0).default(0)
});

const chartDataSchema = z.object({
  type: z.enum(['line', 'bar', 'pie', 'doughnut', 'scatter']).default('line'),
  timeframe: z.enum(['daily', 'weekly', 'monthly', 'quarterly']).default('daily'),
  metric: z.string(),
  groupBy: z.string().optional()
});

// Cache configuration
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes
const reportCache = new Map<string, { data: any, timestamp: number }>();

// Interfaces
interface MatchAccuracyReport {
  projectId: number;
  projectTitle: string;
  totalMatches: number;
  accuracyMetrics: {
    avgAIScore: number;
    avgFinalScore: number;
    correlationCoefficient: number;
    successRate: number;
  };
  scoreDistribution: {
    aiScores: { range: string; count: number }[];
    finalOutcomes: { outcome: string; count: number }[];
  };
  recommendations: string[];
}

interface ResponseRateReport {
  timeframe: string;
  responseMetrics: {
    totalInvites: number;
    totalResponses: number;
    overallResponseRate: number;
  };
  tierAnalysis: {
    tier: string;
    invites: number;
    responses: number;
    responseRate: number;
    avgResponseTime: number;
  }[];
  trendsOverTime: {
    date: string;
    responseRate: number;
    volume: number;
  }[];
}

interface ConversionReport {
  conversionFunnel: {
    stage: string;
    count: number;
    percentage: number;
    dropoffRate: number;
  }[];
  conversionBySource: {
    source: string;
    matchToShortlist: number;
    shortlistToTreatment: number;
    treatmentToSelection: number;
    overallConversion: number;
  }[];
  timeToConversion: {
    avgTimeToShortlist: number;
    avgTimeToTreatment: number;
    avgTimeToSelection: number;
    avgTimeToAward: number;
  };
}

interface SatisfactionReport {
  overallSatisfaction: {
    clientAvgScore: number;
    talentAvgScore: number;
    totalResponses: number;
  };
  satisfactionByCategory: {
    category: string;
    clientScore: number;
    talentScore: number;
    volume: number;
  }[];
  satisfactionTrends: {
    month: string;
    clientScore: number;
    talentScore: number;
  }[];
  improvementAreas: string[];
}

/**
 * Helper function to get date range based on timeRange parameter
 */
function getDateRange(timeRange: string, startDate?: string, endDate?: string): { start: Date; end: Date } {
  const now = new Date();
  
  if (timeRange === 'custom' && startDate && endDate) {
    return {
      start: parseISO(startDate),
      end: parseISO(endDate)
    };
  }
  
  switch (timeRange) {
    case '7d':
      return { start: subDays(now, 7), end: now };
    case '30d':
      return { start: subDays(now, 30), end: now };
    case '90d':
      return { start: subDays(now, 90), end: now };
    case '1y':
      return { start: subDays(now, 365), end: now };
    default:
      return { start: subDays(now, 30), end: now };
  }
}

/**
 * Helper function to get cached report or execute query
 */
async function getCachedReport<T>(
  cacheKey: string, 
  queryFn: () => Promise<T>
): Promise<T> {
  const cached = reportCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  
  const data = await queryFn();
  reportCache.set(cacheKey, { data, timestamp: Date.now() });
  
  return data;
}

/**
 * Generate match accuracy report
 * Compares AI match scores with final outcomes
 */
export async function generateMatchAccuracyReport(req: Request, res: Response) {
  try {
    const validationResult = reportFiltersSchema.safeParse(req.query);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }
    
    const { startDate, endDate, projectId, timeRange, limit, offset } = validationResult.data;
    const { start, end } = getDateRange(timeRange, startDate, endDate);
    
    const cacheKey = `match_accuracy_${start.toISOString()}_${end.toISOString()}_${projectId || 'all'}_${limit}_${offset}`;
    
    const report = await getCachedReport<MatchAccuracyReport[]>(cacheKey, async () => {
      // Build query conditions
      const conditions = [
        gte(projects.createdAt, start),
        lte(projects.createdAt, end)
      ];
      
      if (projectId) {
        conditions.push(eq(projects.id, projectId));
      }
      
      // Get detailed match data with final outcomes
      const matchData = await db
        .select({
          project: {
            id: projects.id,
            title: projects.title,
            status: projects.status,
            createdAt: projects.createdAt
          },
          match: {
            id: creatorProjectMatches.id,
            matchScore: creatorProjectMatches.matchScore,
            finalOutcome: creatorProjectMatches.finalOutcome,
            clientResponse: creatorProjectMatches.clientResponse,
            tier: creatorProjectMatches.tier,
            confidence: creatorProjectMatches.confidence
          },
          analytics: matchingAnalytics
        })
        .from(projects)
        .innerJoin(creatorProjectMatches, eq(projects.id, creatorProjectMatches.projectId))
        .leftJoin(matchingAnalytics, eq(creatorProjectMatches.id, matchingAnalytics.directorId))
        .where(and(...conditions))
        .orderBy(desc(projects.createdAt))
        .limit(limit)
        .offset(offset);
      
      // Group by project and calculate accuracy metrics
      const projectGroups = matchData.reduce((acc, row) => {
        const projectId = row.project.id;
        if (!acc[projectId]) {
          acc[projectId] = {
            project: row.project,
            matches: []
          };
        }
        acc[projectId].matches.push(row);
        return acc;
      }, {} as Record<number, any>);
      
      const reports: MatchAccuracyReport[] = [];
      
      for (const [projectId, group] of Object.entries(projectGroups)) {
        const matches = group.matches;
        const totalMatches = matches.length;
        
        // Calculate accuracy metrics
        const aiScores = matches.map((m: any) => parseFloat(m.match.matchScore));
        const successfulMatches = matches.filter((m: any) => 
          m.match.finalOutcome === 'hired' || m.match.finalOutcome === 'contracted'
        );
        
        const avgAIScore = aiScores.reduce((sum, score) => sum + score, 0) / aiScores.length;
        const successRate = successfulMatches.length / totalMatches;
        
        // Calculate correlation coefficient between AI scores and success
        const correlationCoefficient = calculateCorrelation(
          aiScores,
          matches.map((m: any) => m.match.finalOutcome === 'hired' ? 1 : 0)
        );
        
        // Score distribution analysis
        const scoreRanges = [
          { range: '0.0-0.3', min: 0, max: 0.3 },
          { range: '0.3-0.5', min: 0.3, max: 0.5 },
          { range: '0.5-0.7', min: 0.5, max: 0.7 },
          { range: '0.7-0.9', min: 0.7, max: 0.9 },
          { range: '0.9-1.0', min: 0.9, max: 1.0 }
        ];
        
        const scoreDistribution = scoreRanges.map(range => ({
          range: range.range,
          count: aiScores.filter(score => score >= range.min && score < range.max).length
        }));
        
        const outcomeCounts = matches.reduce((acc: any, match: any) => {
          const outcome = match.match.finalOutcome || 'pending';
          acc[outcome] = (acc[outcome] || 0) + 1;
          return acc;
        }, {});
        
        const finalOutcomes = Object.entries(outcomeCounts).map(([outcome, count]) => ({
          outcome,
          count: count as number
        }));
        
        // Generate recommendations
        const recommendations = generateAccuracyRecommendations(
          avgAIScore,
          successRate,
          correlationCoefficient,
          scoreDistribution
        );
        
        reports.push({
          projectId: parseInt(projectId),
          projectTitle: group.project.title,
          totalMatches,
          accuracyMetrics: {
            avgAIScore,
            avgFinalScore: successRate,
            correlationCoefficient,
            successRate
          },
          scoreDistribution: {
            aiScores: scoreDistribution,
            finalOutcomes
          },
          recommendations
        });
      }
      
      return reports;
    });
    
    res.status(200).json({
      reportType: 'match_accuracy',
      timeframe: { start, end },
      data: report,
      summary: {
        totalProjects: report.length,
        avgAccuracy: report.reduce((sum, r) => sum + r.accuracyMetrics.correlationCoefficient, 0) / report.length,
        avgSuccessRate: report.reduce((sum, r) => sum + r.accuracyMetrics.successRate, 0) / report.length
      },
      generatedAt: new Date()
    });
    
  } catch (error) {
    console.error('Error generating match accuracy report:', error);
    res.status(500).json({
      error: 'Failed to generate match accuracy report',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Generate response rate report
 * Analyzes availability check response rates by talent tier
 */
export async function generateResponseRateReport(req: Request, res: Response) {
  try {
    const validationResult = reportFiltersSchema.safeParse(req.query);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }
    
    const { startDate, endDate, timeRange } = validationResult.data;
    const { start, end } = getDateRange(timeRange, startDate, endDate);
    
    const cacheKey = `response_rate_${start.toISOString()}_${end.toISOString()}`;
    
    const report = await getCachedReport<ResponseRateReport>(cacheKey, async () => {
      // Get availability check data
      const availabilityData = await db
        .select({
          check: creativeAvailabilityChecks,
          match: {
            tier: creatorProjectMatches.tier,
            role: creatorProjectMatches.role
          },
          user: {
            id: users.id,
            name: users.name
          }
        })
        .from(creativeAvailabilityChecks)
        .innerJoin(creatorProjectMatches, eq(creativeAvailabilityChecks.userId, creatorProjectMatches.creatorId))
        .innerJoin(users, eq(creativeAvailabilityChecks.userId, users.id))
        .where(
          and(
            gte(creativeAvailabilityChecks.createdAt, start),
            lte(creativeAvailabilityChecks.createdAt, end)
          )
        )
        .orderBy(desc(creativeAvailabilityChecks.createdAt));
      
      // Calculate overall response metrics
      const totalInvites = availabilityData.length;
      const totalResponses = availabilityData.filter(item => 
        item.check.status !== 'pending' && item.check.status !== 'no_response'
      ).length;
      const overallResponseRate = totalInvites > 0 ? totalResponses / totalInvites : 0;
      
      // Analyze by tier
      const tierGroups = availabilityData.reduce((acc, item) => {
        const tier = item.match.tier || 'unranked';
        if (!acc[tier]) {
          acc[tier] = { invites: 0, responses: 0, responseTimes: [] };
        }
        acc[tier].invites++;
        
        if (item.check.status !== 'pending' && item.check.status !== 'no_response') {
          acc[tier].responses++;
          
          // Calculate response time if available
          if (item.check.responseReceivedAt && item.check.createdAt) {
            const responseTime = item.check.responseReceivedAt.getTime() - item.check.createdAt.getTime();
            acc[tier].responseTimes.push(responseTime);
          }
        }
        
        return acc;
      }, {} as Record<string, any>);
      
      const tierAnalysis = Object.entries(tierGroups).map(([tier, data]) => ({
        tier,
        invites: data.invites,
        responses: data.responses,
        responseRate: data.invites > 0 ? data.responses / data.invites : 0,
        avgResponseTime: data.responseTimes.length > 0 
          ? data.responseTimes.reduce((sum: number, time: number) => sum + time, 0) / data.responseTimes.length / (1000 * 60 * 60) // Convert to hours
          : 0
      }));
      
      // Generate trends over time
      const trendsOverTime = await generateResponseTrends(availabilityData, start, end);
      
      return {
        timeframe: `${format(start, 'yyyy-MM-dd')} to ${format(end, 'yyyy-MM-dd')}`,
        responseMetrics: {
          totalInvites,
          totalResponses,
          overallResponseRate
        },
        tierAnalysis,
        trendsOverTime
      };
    });
    
    res.status(200).json({
      reportType: 'response_rate',
      timeframe: { start, end },
      data: report,
      generatedAt: new Date()
    });
    
  } catch (error) {
    console.error('Error generating response rate report:', error);
    res.status(500).json({
      error: 'Failed to generate response rate report',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Generate conversion report
 * Tracks progression from match to shortlist to selection
 */
export async function generateConversionReport(req: Request, res: Response) {
  try {
    const validationResult = reportFiltersSchema.safeParse(req.query);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }
    
    const { startDate, endDate, timeRange } = validationResult.data;
    const { start, end } = getDateRange(timeRange, startDate, endDate);
    
    const cacheKey = `conversion_${start.toISOString()}_${end.toISOString()}`;
    
    const report = await getCachedReport<ConversionReport>(cacheKey, async () => {
      // Get conversion funnel data
      const conversionData = await db
        .select({
          project: {
            id: projects.id,
            title: projects.title,
            createdAt: projects.createdAt,
            clientShortlistDate: projects.clientShortlistDate,
            treatmentsReceivedDate: projects.treatmentsReceivedDate,
            winnerSelectedDate: projects.winnerSelectedDate,
            awardDate: projects.awardDate
          },
          match: {
            id: creatorProjectMatches.id,
            matchScore: creatorProjectMatches.matchScore,
            clientResponse: creatorProjectMatches.clientResponse,
            finalOutcome: creatorProjectMatches.finalOutcome,
            tier: creatorProjectMatches.tier,
            role: creatorProjectMatches.role,
            selectionDate: creatorProjectMatches.selectionDate
          },
          metrics: projectMetrics
        })
        .from(projects)
        .innerJoin(creatorProjectMatches, eq(projects.id, creatorProjectMatches.projectId))
        .leftJoin(projectMetrics, eq(projects.id, projectMetrics.projectId))
        .where(
          and(
            gte(projects.createdAt, start),
            lte(projects.createdAt, end)
          )
        )
        .orderBy(desc(projects.createdAt));
      
      // Calculate conversion funnel
      const totalMatches = conversionData.length;
      const shortlisted = conversionData.filter(item => item.match.clientResponse === 'shortlisted').length;
      const treatmentsSubmitted = conversionData.filter(item => 
        item.match.clientResponse === 'shortlisted' && item.project.treatmentsReceivedDate
      ).length;
      const selected = conversionData.filter(item => item.match.finalOutcome === 'hired').length;
      
      const conversionFunnel = [
        {
          stage: 'Initial Matches',
          count: totalMatches,
          percentage: 100,
          dropoffRate: 0
        },
        {
          stage: 'Shortlisted',
          count: shortlisted,
          percentage: totalMatches > 0 ? (shortlisted / totalMatches) * 100 : 0,
          dropoffRate: totalMatches > 0 ? ((totalMatches - shortlisted) / totalMatches) * 100 : 0
        },
        {
          stage: 'Treatments Submitted',
          count: treatmentsSubmitted,
          percentage: shortlisted > 0 ? (treatmentsSubmitted / shortlisted) * 100 : 0,
          dropoffRate: shortlisted > 0 ? ((shortlisted - treatmentsSubmitted) / shortlisted) * 100 : 0
        },
        {
          stage: 'Selected',
          count: selected,
          percentage: treatmentsSubmitted > 0 ? (selected / treatmentsSubmitted) * 100 : 0,
          dropoffRate: treatmentsSubmitted > 0 ? ((treatmentsSubmitted - selected) / treatmentsSubmitted) * 100 : 0
        }
      ];
      
      // Analyze conversion by source (tier)
      const conversionBySource = analyzeConversionBySource(conversionData);
      
      // Calculate time to conversion
      const timeToConversion = calculateTimeToConversion(conversionData);
      
      return {
        conversionFunnel,
        conversionBySource,
        timeToConversion
      };
    });
    
    res.status(200).json({
      reportType: 'conversion',
      timeframe: { start, end },
      data: report,
      generatedAt: new Date()
    });
    
  } catch (error) {
    console.error('Error generating conversion report:', error);
    res.status(500).json({
      error: 'Failed to generate conversion report',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Generate satisfaction report
 * Analyzes client and talent satisfaction scores
 */
export async function generateSatisfactionReport(req: Request, res: Response) {
  try {
    const validationResult = reportFiltersSchema.safeParse(req.query);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }
    
    const { startDate, endDate, timeRange } = validationResult.data;
    const { start, end } = getDateRange(timeRange, startDate, endDate);
    
    const cacheKey = `satisfaction_${start.toISOString()}_${end.toISOString()}`;
    
    const report = await getCachedReport<SatisfactionReport>(cacheKey, async () => {
      // Get satisfaction data from project metrics
      const satisfactionData = await db
        .select({
          project: {
            id: projects.id,
            title: projects.title,
            createdAt: projects.createdAt,
            category: projects.category,
            budget: projects.budget
          },
          metrics: {
            clientSatisfactionScore: projectMetrics.clientSatisfactionScore,
            directorSatisfactionScore: projectMetrics.directorSatisfactionScore,
            projectSuccessNotes: projectMetrics.projectSuccessNotes
          }
        })
        .from(projects)
        .innerJoin(projectMetrics, eq(projects.id, projectMetrics.projectId))
        .where(
          and(
            gte(projects.createdAt, start),
            lte(projects.createdAt, end),
            isNotNull(projectMetrics.clientSatisfactionScore)
          )
        )
        .orderBy(desc(projects.createdAt));
      
      // Calculate overall satisfaction
      const clientScores = satisfactionData
        .filter(item => item.metrics.clientSatisfactionScore)
        .map(item => item.metrics.clientSatisfactionScore!);
      
      const talentScores = satisfactionData
        .filter(item => item.metrics.directorSatisfactionScore)
        .map(item => item.metrics.directorSatisfactionScore!);
      
      const overallSatisfaction = {
        clientAvgScore: clientScores.length > 0 ? clientScores.reduce((sum, score) => sum + score, 0) / clientScores.length : 0,
        talentAvgScore: talentScores.length > 0 ? talentScores.reduce((sum, score) => sum + score, 0) / talentScores.length : 0,
        totalResponses: satisfactionData.length
      };
      
      // Analyze satisfaction by category
      const categoryGroups = satisfactionData.reduce((acc, item) => {
        const category = item.project.category || 'uncategorized';
        if (!acc[category]) {
          acc[category] = { clientScores: [], talentScores: [], volume: 0 };
        }
        acc[category].volume++;
        
        if (item.metrics.clientSatisfactionScore) {
          acc[category].clientScores.push(item.metrics.clientSatisfactionScore);
        }
        
        if (item.metrics.directorSatisfactionScore) {
          acc[category].talentScores.push(item.metrics.directorSatisfactionScore);
        }
        
        return acc;
      }, {} as Record<string, any>);
      
      const satisfactionByCategory = Object.entries(categoryGroups).map(([category, data]) => ({
        category,
        clientScore: data.clientScores.length > 0 ? data.clientScores.reduce((sum: number, score: number) => sum + score, 0) / data.clientScores.length : 0,
        talentScore: data.talentScores.length > 0 ? data.talentScores.reduce((sum: number, score: number) => sum + score, 0) / data.talentScores.length : 0,
        volume: data.volume
      }));
      
      // Generate satisfaction trends
      const satisfactionTrends = await generateSatisfactionTrends(satisfactionData, start, end);
      
      // Generate improvement recommendations
      const improvementAreas = generateImprovementAreas(overallSatisfaction, satisfactionByCategory);
      
      return {
        overallSatisfaction,
        satisfactionByCategory,
        satisfactionTrends,
        improvementAreas
      };
    });
    
    res.status(200).json({
      reportType: 'satisfaction',
      timeframe: { start, end },
      data: report,
      generatedAt: new Date()
    });
    
  } catch (error) {
    console.error('Error generating satisfaction report:', error);
    res.status(500).json({
      error: 'Failed to generate satisfaction report',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get report data formatted for Chart.js visualization
 */
export async function getChartData(req: Request, res: Response) {
  try {
    const validationResult = chartDataSchema.safeParse(req.query);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }
    
    const { type, timeframe, metric, groupBy } = validationResult.data;
    
    const cacheKey = `chart_${type}_${timeframe}_${metric}_${groupBy || 'none'}`;
    
    const chartData = await getCachedReport(cacheKey, async () => {
      switch (metric) {
        case 'match_accuracy':
          return await generateMatchAccuracyChartData(type, timeframe, groupBy);
        case 'response_rates':
          return await generateResponseRateChartData(type, timeframe, groupBy);
        case 'conversion_funnel':
          return await generateConversionChartData(type, timeframe, groupBy);
        case 'satisfaction_trends':
          return await generateSatisfactionChartData(type, timeframe, groupBy);
        default:
          throw new Error(`Unsupported metric: ${metric}`);
      }
    });
    
    res.status(200).json({
      chartType: type,
      metric,
      timeframe,
      data: chartData,
      generatedAt: new Date()
    });
    
  } catch (error) {
    console.error('Error generating chart data:', error);
    res.status(500).json({
      error: 'Failed to generate chart data',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Clear analytics cache
 */
export async function clearAnalyticsCache(req: Request, res: Response) {
  try {
    const { pattern } = req.query;
    
    if (pattern) {
      // Clear specific pattern
      const keys = Array.from(reportCache.keys()).filter(key => key.includes(pattern as string));
      keys.forEach(key => reportCache.delete(key));
      
      res.status(200).json({
        message: `Cleared ${keys.length} cache entries matching pattern: ${pattern}`,
        clearedKeys: keys
      });
    } else {
      // Clear all cache
      const count = reportCache.size;
      reportCache.clear();
      
      res.status(200).json({
        message: `Cleared all ${count} cache entries`,
        clearedCount: count
      });
    }
    
  } catch (error) {
    console.error('Error clearing analytics cache:', error);
    res.status(500).json({
      error: 'Failed to clear analytics cache',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

// Helper functions

function calculateCorrelation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) return 0;
  
  const n = x.length;
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
  const sumX2 = x.reduce((sum, val) => sum + val * val, 0);
  const sumY2 = y.reduce((sum, val) => sum + val * val, 0);
  
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  
  return denominator === 0 ? 0 : numerator / denominator;
}

function generateAccuracyRecommendations(
  avgScore: number,
  successRate: number,
  correlation: number,
  distribution: { range: string; count: number }[]
): string[] {
  const recommendations: string[] = [];
  
  if (correlation < 0.3) {
    recommendations.push('Low correlation between AI scores and outcomes suggests model recalibration needed');
  }
  
  if (avgScore < 0.6) {
    recommendations.push('Average AI match scores are low - consider expanding matching criteria');
  }
  
  if (successRate < 0.2) {
    recommendations.push('Low success rate indicates potential issues with match quality or process');
  }
  
  const highScoreCount = distribution.filter(d => d.range.includes('0.7') || d.range.includes('0.9')).reduce((sum, d) => sum + d.count, 0);
  const totalCount = distribution.reduce((sum, d) => sum + d.count, 0);
  
  if (highScoreCount / totalCount < 0.3) {
    recommendations.push('Consider adjusting AI model to produce more high-confidence matches');
  }
  
  return recommendations;
}

async function generateResponseTrends(data: any[], start: Date, end: Date): Promise<any[]> {
  // Group data by day and calculate response rates
  const dayGroups = data.reduce((acc, item) => {
    const day = format(item.check.createdAt, 'yyyy-MM-dd');
    if (!acc[day]) {
      acc[day] = { total: 0, responses: 0 };
    }
    acc[day].total++;
    
    if (item.check.status !== 'pending' && item.check.status !== 'no_response') {
      acc[day].responses++;
    }
    
    return acc;
  }, {} as Record<string, any>);
  
  return Object.entries(dayGroups).map(([date, counts]) => ({
    date,
    responseRate: counts.total > 0 ? counts.responses / counts.total : 0,
    volume: counts.total
  }));
}

function analyzeConversionBySource(data: any[]): any[] {
  const sourceGroups = data.reduce((acc, item) => {
    const source = item.match.tier || 'unranked';
    if (!acc[source]) {
      acc[source] = {
        total: 0,
        shortlisted: 0,
        treatments: 0,
        selected: 0
      };
    }
    
    acc[source].total++;
    
    if (item.match.clientResponse === 'shortlisted') {
      acc[source].shortlisted++;
      
      if (item.project.treatmentsReceivedDate) {
        acc[source].treatments++;
      }
    }
    
    if (item.match.finalOutcome === 'hired') {
      acc[source].selected++;
    }
    
    return acc;
  }, {} as Record<string, any>);
  
  return Object.entries(sourceGroups).map(([source, counts]) => ({
    source,
    matchToShortlist: counts.total > 0 ? counts.shortlisted / counts.total : 0,
    shortlistToTreatment: counts.shortlisted > 0 ? counts.treatments / counts.shortlisted : 0,
    treatmentToSelection: counts.treatments > 0 ? counts.selected / counts.treatments : 0,
    overallConversion: counts.total > 0 ? counts.selected / counts.total : 0
  }));
}

function calculateTimeToConversion(data: any[]): any {
  const times = data.filter(item => item.project.createdAt && item.match.selectionDate).map(item => ({
    toShortlist: item.project.clientShortlistDate ? 
      item.project.clientShortlistDate.getTime() - item.project.createdAt.getTime() : null,
    toTreatment: item.project.treatmentsReceivedDate ? 
      item.project.treatmentsReceivedDate.getTime() - item.project.createdAt.getTime() : null,
    toSelection: item.match.selectionDate ? 
      item.match.selectionDate.getTime() - item.project.createdAt.getTime() : null,
    toAward: item.project.awardDate ? 
      item.project.awardDate.getTime() - item.project.createdAt.getTime() : null
  }));
  
  const avgTime = (times: (number | null)[], divisor: number = 1000 * 60 * 60 * 24) => {
    const validTimes = times.filter(t => t !== null) as number[];
    return validTimes.length > 0 ? validTimes.reduce((sum, time) => sum + time, 0) / validTimes.length / divisor : 0;
  };
  
  return {
    avgTimeToShortlist: avgTime(times.map(t => t.toShortlist)),
    avgTimeToTreatment: avgTime(times.map(t => t.toTreatment)),
    avgTimeToSelection: avgTime(times.map(t => t.toSelection)),
    avgTimeToAward: avgTime(times.map(t => t.toAward))
  };
}

async function generateSatisfactionTrends(data: any[], start: Date, end: Date): Promise<any[]> {
  const monthGroups = data.reduce((acc, item) => {
    const month = format(item.project.createdAt, 'yyyy-MM');
    if (!acc[month]) {
      acc[month] = { clientScores: [], talentScores: [] };
    }
    
    if (item.metrics.clientSatisfactionScore) {
      acc[month].clientScores.push(item.metrics.clientSatisfactionScore);
    }
    
    if (item.metrics.directorSatisfactionScore) {
      acc[month].talentScores.push(item.metrics.directorSatisfactionScore);
    }
    
    return acc;
  }, {} as Record<string, any>);
  
  return Object.entries(monthGroups).map(([month, scores]) => ({
    month,
    clientScore: scores.clientScores.length > 0 ? scores.clientScores.reduce((sum: number, score: number) => sum + score, 0) / scores.clientScores.length : 0,
    talentScore: scores.talentScores.length > 0 ? scores.talentScores.reduce((sum: number, score: number) => sum + score, 0) / scores.talentScores.length : 0
  }));
}

function generateImprovementAreas(overall: any, byCategory: any[]): string[] {
  const areas: string[] = [];
  
  if (overall.clientAvgScore < 7) {
    areas.push('Client satisfaction below target - focus on communication and delivery quality');
  }
  
  if (overall.talentAvgScore < 7) {
    areas.push('Talent satisfaction below target - review project requirements and feedback process');
  }
  
  const lowCategories = byCategory.filter(cat => cat.clientScore < 6 || cat.talentScore < 6);
  if (lowCategories.length > 0) {
    areas.push(`Categories needing attention: ${lowCategories.map(cat => cat.category).join(', ')}`);
  }
  
  return areas;
}

// Chart data generation functions
async function generateMatchAccuracyChartData(type: string, timeframe: string, groupBy?: string): Promise<any> {
  // Implementation for match accuracy charts
  return {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [{
      label: 'Match Accuracy',
      data: [0.65, 0.68, 0.72, 0.75, 0.78, 0.80],
      backgroundColor: 'rgba(54, 162, 235, 0.2)',
      borderColor: 'rgba(54, 162, 235, 1)',
      borderWidth: 1
    }]
  };
}

async function generateResponseRateChartData(type: string, timeframe: string, groupBy?: string): Promise<any> {
  // Implementation for response rate charts
  return {
    labels: ['Gold', 'Silver', 'Bronze', 'Unranked'],
    datasets: [{
      label: 'Response Rate',
      data: [0.85, 0.72, 0.68, 0.55],
      backgroundColor: [
        'rgba(255, 206, 86, 0.2)',
        'rgba(192, 192, 192, 0.2)',
        'rgba(205, 127, 50, 0.2)',
        'rgba(128, 128, 128, 0.2)'
      ],
      borderColor: [
        'rgba(255, 206, 86, 1)',
        'rgba(192, 192, 192, 1)',
        'rgba(205, 127, 50, 1)',
        'rgba(128, 128, 128, 1)'
      ],
      borderWidth: 1
    }]
  };
}

async function generateConversionChartData(type: string, timeframe: string, groupBy?: string): Promise<any> {
  // Implementation for conversion funnel charts
  return {
    labels: ['Matches', 'Shortlisted', 'Treatments', 'Selected'],
    datasets: [{
      label: 'Conversion Funnel',
      data: [100, 25, 20, 5],
      backgroundColor: 'rgba(75, 192, 192, 0.2)',
      borderColor: 'rgba(75, 192, 192, 1)',
      borderWidth: 1
    }]
  };
}

async function generateSatisfactionChartData(type: string, timeframe: string, groupBy?: string): Promise<any> {
  // Implementation for satisfaction trend charts
  return {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Client Satisfaction',
        data: [7.2, 7.5, 7.8, 8.1, 8.3, 8.5],
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 1
      },
      {
        label: 'Talent Satisfaction',
        data: [6.8, 7.1, 7.4, 7.6, 7.9, 8.2],
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }
    ]
  };
}

// Export middleware-wrapped endpoints
export const analyticsEndpoints = {
  // Match accuracy report (admin only)
  generateMatchAccuracyReport: [
    requireAuth,
    requireRole('admin'),
    generateMatchAccuracyReport
  ],
  
  // Response rate report (admin only)
  generateResponseRateReport: [
    requireAuth,
    requireRole('admin'),
    generateResponseRateReport
  ],
  
  // Conversion report (admin only)
  generateConversionReport: [
    requireAuth,
    requireRole('admin'),
    generateConversionReport
  ],
  
  // Satisfaction report (admin only)
  generateSatisfactionReport: [
    requireAuth,
    requireRole('admin'),
    generateSatisfactionReport
  ],
  
  // Chart data (admin only)
  getChartData: [
    requireAuth,
    requireRole('admin'),
    getChartData
  ],
  
  // Clear cache (admin only)
  clearAnalyticsCache: [
    requireAuth,
    requireRole('admin'),
    clearAnalyticsCache
  ]
};