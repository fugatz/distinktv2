import { db } from './db';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  projectRoleRequirements, 
  directorProfiles, 
  photographerProfiles, 
  editorProfiles, 
  creatorProfiles,
  users,
  creatorProjectMatches,
  aiMatchingConfigurations,
  projectMetrics,
  UserRole
} from './schema';
import { RulesBasedMatcher, TalentMatch } from './rules-based-matching';
import { WorkerPool } from './worker-pool';

// Enhanced match result with AI scoring
export interface AIMatchResult extends TalentMatch {
  // AI-specific scoring factors
  aiScores: {
    audienceAlignment: number;
    contentStyleMatch: number;
    brandSafety: number;
    performancePrediction: number;
    budgetCompatibility: number;
    availabilityMatch: number;
  };
  
  // Analysis components
  strengths: string[];
  concerns: string[];
  recommendations: string[];
  
  // Additional metadata
  confidence: number;
  processingTime: number;
  modelVersion: string;
}

// Configuration for AI matching
export interface AIMatchingConfiguration {
  projectId: number;
  batchSize: number;
  minMatchScore: number;
  weights: {
    audienceAlignment: number;
    contentStyleMatch: number;
    brandSafety: number;
    performancePrediction: number;
    budgetCompatibility: number;
    availabilityMatch: number;
  };
  enableParallelProcessing: boolean;
  maxConcurrentWorkers: number;
}

// Default scoring weights
const DEFAULT_WEIGHTS = {
  audienceAlignment: 0.25,
  contentStyleMatch: 0.20,
  brandSafety: 0.15,
  performancePrediction: 0.20,
  budgetCompatibility: 0.10,
  availabilityMatch: 0.10
};

/**
 * AI-Enhanced Matching Service
 * 
 * This service builds on the rules-based matching to provide AI-enhanced scoring
 * and analysis. It uses sophisticated algorithms to calculate multiple scoring factors
 * and provides detailed analysis for each match.
 */
export class AIEnhancedMatcher {
  private workerPool: WorkerPool;
  private rulesBasedMatcher: RulesBasedMatcher;
  private modelVersion: string = '1.0.0';
  
  constructor() {
    this.rulesBasedMatcher = new RulesBasedMatcher();
    this.workerPool = new WorkerPool({ maxWorkers: 4 });
  }

  /**
   * Main method to process AI matching for a project
   */
  async processProject(projectId: number): Promise<{
    matches: AIMatchResult[];
    totalProcessed: number;
    totalMatched: number;
    processingTime: number;
    batchInfo: {
      totalBatches: number;
      completedBatches: number;
      failedBatches: number;
    };
  }> {
    const startTime = Date.now();
    
    // Get matching configuration
    const config = await this.getMatchingConfiguration(projectId);
    
    // Get initial matches from rules-based matcher
    const initialMatches = await this.rulesBasedMatcher.findMatches(projectId, {
      minScore: config.minMatchScore * 0.7 // Lower threshold for AI processing
    });
    
    if (initialMatches.length === 0) {
      return {
        matches: [],
        totalProcessed: 0,
        totalMatched: 0,
        processingTime: Date.now() - startTime,
        batchInfo: {
          totalBatches: 0,
          completedBatches: 0,
          failedBatches: 0
        }
      };
    }
    
    // Process matches in batches
    const batchInfo = await this.processBatches(projectId, initialMatches, config);
    
    // Get final enhanced matches
    const enhancedMatches = await this.getEnhancedMatches(projectId, config.minMatchScore);
    
    // Update project metrics
    await this.updateProjectMetrics(projectId, enhancedMatches.length, initialMatches.length);
    
    return {
      matches: enhancedMatches,
      totalProcessed: initialMatches.length,
      totalMatched: enhancedMatches.length,
      processingTime: Date.now() - startTime,
      batchInfo
    };
  }

  /**
   * Get matching configuration for a project
   */
  private async getMatchingConfiguration(projectId: number): Promise<AIMatchingConfiguration> {
    const [config] = await db
      .select()
      .from(aiMatchingConfigurations)
      .where(eq(aiMatchingConfigurations.projectId, projectId))
      .orderBy(sql`${aiMatchingConfigurations.createdAt} DESC`)
      .limit(1);

    return {
      projectId,
      batchSize: config?.batchSize || 20,
      minMatchScore: parseFloat(config?.minMatchScore || '0.85'),
      weights: DEFAULT_WEIGHTS,
      enableParallelProcessing: true,
      maxConcurrentWorkers: 4
    };
  }

  /**
   * Process matches in batches
   */
  private async processBatches(
    projectId: number,
    matches: TalentMatch[],
    config: AIMatchingConfiguration
  ): Promise<{
    totalBatches: number;
    completedBatches: number;
    failedBatches: number;
  }> {
    const batches = this.createBatches(matches, config.batchSize);
    let completedBatches = 0;
    let failedBatches = 0;

    for (const batch of batches) {
      try {
        if (config.enableParallelProcessing) {
          await this.processMatchBatchParallel(projectId, batch, config);
        } else {
          await this.processMatchBatchSequential(projectId, batch, config);
        }
        completedBatches++;
      } catch (error) {
        console.error(`Failed to process batch:`, error);
        failedBatches++;
      }
    }

    return {
      totalBatches: batches.length,
      completedBatches,
      failedBatches
    };
  }

  /**
   * Create batches from matches array
   */
  private createBatches<T>(array: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < array.length; i += batchSize) {
      batches.push(array.slice(i, i + batchSize));
    }
    return batches;
  }

  /**
   * Process a batch of matches in parallel
   */
  private async processMatchBatchParallel(
    projectId: number,
    batch: TalentMatch[],
    config: AIMatchingConfiguration
  ): Promise<void> {
    const tasks = batch.map(match => 
      this.workerPool.execute(async () => {
        return this.enhanceMatch(projectId, match, config);
      })
    );

    const enhancedMatches = await Promise.all(tasks);
    await this.saveEnhancedMatches(projectId, enhancedMatches);
  }

  /**
   * Process a batch of matches sequentially
   */
  private async processMatchBatchSequential(
    projectId: number,
    batch: TalentMatch[],
    config: AIMatchingConfiguration
  ): Promise<void> {
    const enhancedMatches: AIMatchResult[] = [];
    
    for (const match of batch) {
      const enhanced = await this.enhanceMatch(projectId, match, config);
      enhancedMatches.push(enhanced);
    }
    
    await this.saveEnhancedMatches(projectId, enhancedMatches);
  }

  /**
   * Enhance a single match with AI scoring
   */
  private async enhanceMatch(
    projectId: number,
    match: TalentMatch,
    config: AIMatchingConfiguration
  ): Promise<AIMatchResult> {
    const processingStart = Date.now();
    
    // Calculate AI scores
    const aiScores = await this.calculateAIScores(projectId, match);
    
    // Calculate overall match score using weighted average
    const overallScore = this.calculateWeightedScore(aiScores, config.weights);
    
    // Generate analysis
    const analysis = await this.generateAnalysis(projectId, match, aiScores);
    
    return {
      ...match,
      matchScore: overallScore,
      aiScores,
      strengths: analysis.strengths,
      concerns: analysis.concerns,
      recommendations: analysis.recommendations,
      confidence: this.calculateConfidence(aiScores),
      processingTime: Date.now() - processingStart,
      modelVersion: this.modelVersion
    };
  }

  /**
   * Calculate AI scores for all factors
   */
  private async calculateAIScores(projectId: number, match: TalentMatch): Promise<{
    audienceAlignment: number;
    contentStyleMatch: number;
    brandSafety: number;
    performancePrediction: number;
    budgetCompatibility: number;
    availabilityMatch: number;
  }> {
    // Get project details for comparison
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    return {
      audienceAlignment: await this.calculateAudienceAlignment(project, match),
      contentStyleMatch: await this.calculateContentStyleMatch(project, match),
      brandSafety: await this.calculateBrandSafety(project, match),
      performancePrediction: await this.calculatePerformancePrediction(project, match),
      budgetCompatibility: this.calculateBudgetCompatibility(project, match),
      availabilityMatch: await this.calculateAvailabilityMatch(project, match)
    };
  }

  /**
   * Calculate audience alignment score
   */
  private async calculateAudienceAlignment(project: any, match: TalentMatch): Promise<number> {
    // This would ideally use ML models to compare audience demographics
    // For now, we'll use heuristics based on available data
    
    let score = 0.5; // Base score
    
    // Check if target audience data is available
    if (project.targetAudience && match.profile.audienceData) {
      // Compare age demographics
      const ageScore = this.compareAgeRanges(
        project.targetAudience.ageRange,
        match.profile.audienceData.ageRange
      );
      score += ageScore * 0.3;
      
      // Compare interests/categories
      const interestScore = this.compareInterests(
        project.targetAudience.interests,
        match.profile.audienceData.interests
      );
      score += interestScore * 0.3;
      
      // Compare geographic distribution
      const geoScore = this.compareGeographicDistribution(
        project.targetAudience.geography,
        match.profile.audienceData.geography
      );
      score += geoScore * 0.2;
    }
    
    return Math.min(Math.max(score, 0), 1);
  }

  /**
   * Calculate content style match score
   */
  private async calculateContentStyleMatch(project: any, match: TalentMatch): Promise<number> {
    let score = 0.5; // Base score
    
    // Compare visual style preferences
    if (project.visualStyle && match.profile.portfolioStyle) {
      const styleScore = this.compareVisualStyles(
        project.visualStyle,
        match.profile.portfolioStyle
      );
      score += styleScore * 0.4;
    }
    
    // Compare content categories
    if (project.contentCategory && match.profile.specializations) {
      const categoryScore = this.compareCategorySpecializations(
        project.contentCategory,
        match.profile.specializations
      );
      score += categoryScore * 0.3;
    }
    
    // Compare brand tone
    if (project.brandTone && match.profile.contentTone) {
      const toneScore = this.compareBrandTone(
        project.brandTone,
        match.profile.contentTone
      );
      score += toneScore * 0.3;
    }
    
    return Math.min(Math.max(score, 0), 1);
  }

  /**
   * Calculate brand safety score
   */
  private async calculateBrandSafety(project: any, match: TalentMatch): Promise<number> {
    let score = 0.8; // Start with high safety assumption
    
    // Check for controversial content in portfolio
    if (match.profile.contentFlags) {
      const flagScore = this.evaluateContentFlags(
        match.profile.contentFlags,
        project.brandSafetyRequirements
      );
      score = Math.min(score, flagScore);
    }
    
    // Check engagement quality
    if (match.profile.engagementQuality) {
      const engagementScore = this.evaluateEngagementQuality(
        match.profile.engagementQuality
      );
      score = Math.min(score, engagementScore);
    }
    
    // Check past brand collaborations
    if (match.profile.pastCollaborations) {
      const collaborationScore = this.evaluatePastCollaborations(
        match.profile.pastCollaborations,
        project.brandCategory
      );
      score = Math.min(score, collaborationScore);
    }
    
    return Math.min(Math.max(score, 0), 1);
  }

  /**
   * Calculate performance prediction score
   */
  private async calculatePerformancePrediction(project: any, match: TalentMatch): Promise<number> {
    let score = 0.5; // Base score
    
    // Historical performance metrics
    if (match.profile.performanceHistory) {
      const historyScore = this.evaluatePerformanceHistory(
        match.profile.performanceHistory,
        project.expectedOutcomes
      );
      score += historyScore * 0.4;
    }
    
    // Engagement rates
    if (match.profile.engagementRates) {
      const engagementScore = this.evaluateEngagementRates(
        match.profile.engagementRates,
        project.targetMetrics
      );
      score += engagementScore * 0.3;
    }
    
    // Content consistency
    if (match.profile.contentConsistency) {
      const consistencyScore = this.evaluateContentConsistency(
        match.profile.contentConsistency
      );
      score += consistencyScore * 0.3;
    }
    
    return Math.min(Math.max(score, 0), 1);
  }

  /**
   * Calculate budget compatibility score
   */
  private calculateBudgetCompatibility(project: any, match: TalentMatch): number {
    // Use the existing budget score from rules-based matching
    return match.matchFactors.budget || 0.5;
  }

  /**
   * Calculate availability match score
   */
  private async calculateAvailabilityMatch(project: any, match: TalentMatch): Promise<number> {
    // Use the existing availability score from rules-based matching
    return match.matchFactors.availability || 0.8;
  }

  /**
   * Calculate weighted overall score
   */
  private calculateWeightedScore(
    scores: any,
    weights: { [key: string]: number }
  ): number {
    let totalScore = 0;
    let totalWeight = 0;
    
    Object.entries(scores).forEach(([factor, score]) => {
      const weight = weights[factor] || 0;
      totalScore += (score as number) * weight;
      totalWeight += weight;
    });
    
    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  /**
   * Generate analysis (strengths, concerns, recommendations)
   */
  private async generateAnalysis(
    projectId: number,
    match: TalentMatch,
    aiScores: any
  ): Promise<{
    strengths: string[];
    concerns: string[];
    recommendations: string[];
  }> {
    const strengths: string[] = [];
    const concerns: string[] = [];
    const recommendations: string[] = [];
    
    // Analyze each score factor
    Object.entries(aiScores).forEach(([factor, score]) => {
      const s = score as number;
      
      if (s >= 0.8) {
        strengths.push(this.getStrengthMessage(factor, s));
      } else if (s <= 0.4) {
        concerns.push(this.getConcernMessage(factor, s));
        recommendations.push(this.getRecommendationMessage(factor, s));
      }
    });
    
    // Add overall recommendations
    if (strengths.length > concerns.length) {
      recommendations.push('This talent shows strong overall alignment with project requirements');
    } else if (concerns.length > strengths.length) {
      recommendations.push('Consider additional screening or provide specific guidance to address concerns');
    }
    
    return { strengths, concerns, recommendations };
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(aiScores: any): number {
    const scores = Object.values(aiScores) as number[];
    const variance = this.calculateVariance(scores);
    const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    
    // Higher confidence for consistent scores and higher average
    return Math.max(0, Math.min(1, (1 - variance) * avgScore));
  }

  /**
   * Calculate variance for confidence scoring
   */
  private calculateVariance(scores: number[]): number {
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const squaredDiffs = scores.map(score => Math.pow(score - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / scores.length;
  }

  /**
   * Save enhanced matches to database
   */
  private async saveEnhancedMatches(projectId: number, matches: AIMatchResult[]): Promise<void> {
    if (matches.length === 0) return;
    
    const matchRecords = matches.map(match => ({
      projectId,
      creatorId: match.talentId,
      matchScore: match.matchScore,
      audienceAlignment: match.aiScores.audienceAlignment,
      contentStyleMatch: match.aiScores.contentStyleMatch,
      brandSafety: match.aiScores.brandSafety,
      performancePrediction: match.aiScores.performancePrediction,
      budgetCompatibility: match.aiScores.budgetCompatibility,
      availabilityMatch: match.aiScores.availabilityMatch,
      strengths: JSON.stringify(match.strengths),
      concerns: JSON.stringify(match.concerns),
      recommendations: JSON.stringify(match.recommendations),
      confidence: match.confidence,
      processingTime: match.processingTime,
      modelVersion: match.modelVersion,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    
    await db.insert(creatorProjectMatches).values(matchRecords);
  }

  /**
   * Get enhanced matches from database
   */
  private async getEnhancedMatches(projectId: number, minScore: number): Promise<AIMatchResult[]> {
    const matches = await db
      .select()
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(
        and(
          eq(creatorProjectMatches.projectId, projectId),
          sql`${creatorProjectMatches.matchScore} >= ${minScore}`
        )
      )
      .orderBy(sql`${creatorProjectMatches.matchScore} DESC`);
    
    return matches.map(match => ({
      talentId: match.creator_project_matches.creatorId,
      role: 'creator' as UserRole, // This would need to be determined from the actual role
      matchScore: match.creator_project_matches.matchScore,
      matchReasons: [], // Would need to be reconstructed
      matchFactors: {
        budget: match.creator_project_matches.budgetCompatibility,
        location: 0, // Would need to be calculated
        experience: 0, // Would need to be calculated
        skills: 0, // Would need to be calculated
        availability: match.creator_project_matches.availabilityMatch
      },
      profile: {}, // Would need to be populated
      user: match.users,
      aiScores: {
        audienceAlignment: match.creator_project_matches.audienceAlignment,
        contentStyleMatch: match.creator_project_matches.contentStyleMatch,
        brandSafety: match.creator_project_matches.brandSafety,
        performancePrediction: match.creator_project_matches.performancePrediction,
        budgetCompatibility: match.creator_project_matches.budgetCompatibility,
        availabilityMatch: match.creator_project_matches.availabilityMatch
      },
      strengths: (() => {
        try {
          return JSON.parse(match.creator_project_matches.strengths || '[]');
        } catch {
          return [];
        }
      })(),
      concerns: (() => {
        try {
          return JSON.parse(match.creator_project_matches.concerns || '[]');
        } catch {
          return [];
        }
      })(),
      recommendations: (() => {
        try {
          return JSON.parse(match.creator_project_matches.recommendations || '[]');
        } catch {
          return [];
        }
      })(),
      confidence: match.creator_project_matches.confidence,
      processingTime: match.creator_project_matches.processingTime,
      modelVersion: match.creator_project_matches.modelVersion
    }));
  }

  /**
   * Update project metrics
   */
  private async updateProjectMetrics(
    projectId: number,
    matchedCount: number,
    processedCount: number
  ): Promise<void> {
    const [existingMetrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId));
    
    if (existingMetrics) {
      await db
        .update(projectMetrics)
        .set({
          totalDirectorsMatched: matchedCount,
          totalDirectorsProcessed: processedCount,
          aiMatchingDate: new Date(),
          updatedAt: new Date()
        })
        .where(eq(projectMetrics.projectId, projectId));
    } else {
      await db.insert(projectMetrics).values({
        projectId,
        totalDirectorsMatched: matchedCount,
        totalDirectorsProcessed: processedCount,
        aiMatchingDate: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  }

  // Helper methods for scoring calculations
  private compareAgeRanges(projectRange: any, talentRange: any): number {
    // Implementation for age range comparison
    return 0.7; // Placeholder
  }

  private compareInterests(projectInterests: any, talentInterests: any): number {
    // Implementation for interest comparison
    return 0.8; // Placeholder
  }

  private compareGeographicDistribution(projectGeo: any, talentGeo: any): number {
    // Implementation for geographic comparison
    return 0.6; // Placeholder
  }

  private compareVisualStyles(projectStyle: any, talentStyle: any): number {
    // Implementation for visual style comparison
    return 0.75; // Placeholder
  }

  private compareCategorySpecializations(projectCategory: any, talentSpecs: any): number {
    // Implementation for category specialization comparison
    return 0.85; // Placeholder
  }

  private compareBrandTone(projectTone: any, talentTone: any): number {
    // Implementation for brand tone comparison
    return 0.7; // Placeholder
  }

  private evaluateContentFlags(flags: any, requirements: any): number {
    // Implementation for content flag evaluation
    return 0.9; // Placeholder
  }

  private evaluateEngagementQuality(quality: any): number {
    // Implementation for engagement quality evaluation
    return 0.8; // Placeholder
  }

  private evaluatePastCollaborations(collaborations: any, brandCategory: any): number {
    // Implementation for past collaboration evaluation
    return 0.85; // Placeholder
  }

  private evaluatePerformanceHistory(history: any, expectedOutcomes: any): number {
    // Implementation for performance history evaluation
    return 0.7; // Placeholder
  }

  private evaluateEngagementRates(rates: any, targetMetrics: any): number {
    // Implementation for engagement rate evaluation
    return 0.8; // Placeholder
  }

  private evaluateContentConsistency(consistency: any): number {
    // Implementation for content consistency evaluation
    return 0.75; // Placeholder
  }

  private getStrengthMessage(factor: string, score: number): string {
    const messages = {
      audienceAlignment: 'Strong audience alignment with target demographics',
      contentStyleMatch: 'Excellent content style match with project requirements',
      brandSafety: 'High brand safety score with minimal risk factors',
      performancePrediction: 'Strong performance prediction based on historical data',
      budgetCompatibility: 'Excellent budget compatibility',
      availabilityMatch: 'High availability alignment with project timeline'
    };
    return messages[factor as keyof typeof messages] || `Strong ${factor} score`;
  }

  private getConcernMessage(factor: string, score: number): string {
    const messages = {
      audienceAlignment: 'Limited audience alignment with target demographics',
      contentStyleMatch: 'Content style may not align well with project requirements',
      brandSafety: 'Potential brand safety concerns identified',
      performancePrediction: 'Performance prediction indicates potential challenges',
      budgetCompatibility: 'Budget requirements may not align well',
      availabilityMatch: 'Availability concerns with project timeline'
    };
    return messages[factor as keyof typeof messages] || `Concerns with ${factor}`;
  }

  private getRecommendationMessage(factor: string, score: number): string {
    const messages = {
      audienceAlignment: 'Consider additional audience analysis or targeting adjustments',
      contentStyleMatch: 'Provide detailed creative briefs to align content style',
      brandSafety: 'Conduct additional brand safety screening',
      performancePrediction: 'Consider performance guarantees or milestone-based payments',
      budgetCompatibility: 'Negotiate budget terms or consider alternative compensation',
      availabilityMatch: 'Discuss timeline flexibility or priority scheduling'
    };
    return messages[factor as keyof typeof messages] || `Address ${factor} concerns`;
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    await this.workerPool.terminate();
  }
}

// Export singleton instance
export const aiEnhancedMatcher = new AIEnhancedMatcher();

// Convenience function for processing a project
export async function processAIMatching(projectId: number): Promise<{
  matches: AIMatchResult[];
  totalProcessed: number;
  totalMatched: number;
  processingTime: number;
}> {
  const result = await aiEnhancedMatcher.processProject(projectId);
  return {
    matches: result.matches,
    totalProcessed: result.totalProcessed,
    totalMatched: result.totalMatched,
    processingTime: result.processingTime
  };
}