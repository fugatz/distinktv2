import OpenAI from "openai";
import { storage } from "../storage";
import type {
  Project,
  DirectorProfile,
  Tag,
  AiMatchingConfiguration,
  InsertAiMatchingConfiguration,
  InsertAiMatchingResult,
  AiMatchingResult
} from "@shared/schema";
import { validateGPT5OutputProduction, MatchResult, GPT5ValidationError } from "../utils/gpt5-validation";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface TieredMatchingOptions {
  batchSize?: number;
  minMatchScore?: number;
  dayRateVariance?: number;
  maxBatches?: number;
}

export interface BatchProcessingResult {
  batchNumber: number;
  processedCount: number;
  matchedCount: number;
  highestScore: number;
  averageScore: number;
  processingTimeMs: number;
}

export interface TieredMatchingProgress {
  configurationId: number;
  currentBatch: number;
  totalProcessed: number;
  totalMatched: number;
  status: "running" | "completed" | "paused" | "error";
  batches: BatchProcessingResult[];
}

/**
 * Advanced AI Matching Service with Iterative Batching
 * Implements tiered matching strategy with configurable parameters
 */
export class TieredAIMatchingService {
  
  /**
   * Start a new tiered matching process for a project
   */
  async startTieredMatching(
    projectId: number, 
    userId: number,
    options: TieredMatchingOptions = {}
  ): Promise<TieredMatchingProgress> {
    
    const project = await storage.getProject(projectId);
    if (!project) {
      throw new Error(`Project with ID ${projectId} not found`);
    }

    // Create configuration record
    const configuration = await this.createMatchingConfiguration(projectId, userId, options);
    
    console.log(`Starting tiered AI matching for project ${projectId} with configuration ${configuration.id}`);
    
    // Process first batch immediately
    const progress = await this.processBatch(configuration.id);
    
    return progress;
  }

  /**
   * Continue processing the next batch for an existing configuration
   */
  async continueMatching(configurationId: number): Promise<TieredMatchingProgress> {
    const configuration = await storage.getAiMatchingConfiguration(configurationId);
    if (!configuration) {
      throw new Error(`Configuration with ID ${configurationId} not found`);
    }

    if (configuration.status === "completed") {
      throw new Error("Matching process already completed");
    }

    return await this.processBatch(configurationId);
  }

  /**
   * Get current progress for a matching configuration
   */
  async getMatchingProgress(configurationId: number): Promise<TieredMatchingProgress> {
    const configuration = await storage.getAiMatchingConfiguration(configurationId);
    if (!configuration) {
      throw new Error(`Configuration with ID ${configurationId} not found`);
    }

    const results = await storage.getAiMatchingResults(configurationId);
    const batches = this.aggregateBatchResults(results);

    return {
      configurationId: configuration.id,
      currentBatch: configuration.currentBatch,
      totalProcessed: configuration.totalProcessed,
      totalMatched: configuration.totalMatched,
      status: configuration.status,
      batches
    };
  }

  /**
   * Process a single batch of directors
   */
  private async processBatch(configurationId: number): Promise<TieredMatchingProgress> {
    const startTime = Date.now();
    
    const configuration = await storage.getAiMatchingConfiguration(configurationId);
    if (!configuration) {
      throw new Error(`Configuration with ID ${configurationId} not found`);
    }

    const project = await storage.getProject(configuration.projectId);
    if (!project) {
      throw new Error(`Project with ID ${configuration.projectId} not found`);
    }

    // Get previously evaluated director IDs to exclude
    const previouslyEvaluated = await storage.getEvaluatedDirectorIds(configurationId);
    
    // Get next batch of eligible directors
    const eligibleDirectors = await this.getNextBatchOfDirectors(
      project, 
      configuration, 
      previouslyEvaluated
    );

    if (eligibleDirectors.length === 0) {
      // No more directors to process - mark as completed
      await storage.updateAiMatchingConfiguration(configurationId, {
        status: "completed"
      });
      
      return await this.getMatchingProgress(configurationId);
    }

    console.log(`Processing batch ${configuration.currentBatch} with ${eligibleDirectors.length} directors`);

    const projectTags = await storage.getProjectTags(configuration.projectId);
    const batchResults: InsertAiMatchingResult[] = [];
    let matchedCount = 0;

    // Process each director in the batch
    for (const director of eligibleDirectors) {
      try {
        const matchResult = await this.evaluateDirectorMatch(
          project, 
          director, 
          projectTags, 
          director.tags
        );

        const result: InsertAiMatchingResult = {
          configurationId: configuration.id,
          projectId: configuration.projectId,
          directorId: director.id,
          batchNumber: configuration.currentBatch,
          matchScore: matchResult.matchScore.toString(),
          confidenceLevel: matchResult.confidence,
          reasoning: matchResult.reasoning,
          matchFactors: matchResult.matchFactors,
          processingTime: Date.now() - startTime
        };

        // Only save if meets minimum threshold
        if (matchResult.matchScore >= parseFloat(configuration.minMatchScore)) {
          batchResults.push(result);
          matchedCount++;
        }
        
      } catch (error) {
        console.warn(`Error processing director ${director.id}:`, error);
      }
    }

    // Save batch results
    if (batchResults.length > 0) {
      await storage.saveAiMatchingResults(batchResults);
    }

    // Update configuration progress
    const shouldContinue = this.shouldContinueMatching(configuration, matchedCount, eligibleDirectors.length);
    
    await storage.updateAiMatchingConfiguration(configurationId, {
      currentBatch: configuration.currentBatch + 1,
      totalProcessed: configuration.totalProcessed + eligibleDirectors.length,
      totalMatched: configuration.totalMatched + matchedCount,
      status: shouldContinue ? "running" : "completed"
    });

    return await this.getMatchingProgress(configurationId);
  }

  /**
   * Get next batch of directors excluding previously evaluated ones
   */
  private async getNextBatchOfDirectors(
    project: Project,
    configuration: AiMatchingConfiguration,
    excludeIds: number[]
  ): Promise<(DirectorProfile & { name: string, tags: Tag[] })[]> {
    
    const projectBudget = project.budget ? parseInt(project.budget.replace(/[^0-9]/g, '')) : null;
    const dayRateVariance = parseFloat(configuration.dayRateVariance);
    const maxDayRate = projectBudget ? projectBudget * (1 + dayRateVariance) * 0.1 : null;

    // Get directors with SQL pre-filtering
    const { directors } = await storage.getDirectors({
      page: 1,
      limit: configuration.batchSize,
      availableForWork: true
    });

    // Apply additional filters
    return directors.filter(director => {
      // Exclude previously evaluated
      if (excludeIds.includes(director.id)) {
        return false;
      }

      // Budget filter with variance
      if (maxDayRate && director.dayRate) {
        const directorDayRate = parseInt(director.dayRate.replace(/[^0-9]/g, ''));
        if (directorDayRate > maxDayRate) {
          return false;
        }
      }

      // Profile completeness
      if (!director.bio || director.bio.length < 50) {
        return false;
      }

      // Location compatibility (basic)
      if (project.location && director.location) {
        const projectLoc = project.location.toLowerCase();
        const directorLoc = director.location.toLowerCase();
        if (!directorLoc.includes(projectLoc) && !projectLoc.includes(directorLoc)) {
          // Could add more sophisticated location matching
        }
      }

      return true;
    });
  }

  /**
   * Evaluate a single director against the project using AI
   */
  private async evaluateDirectorMatch(
    project: Project,
    director: DirectorProfile & { name: string, tags: Tag[] },
    projectTags: Tag[],
    directorTags: Tag[]
  ): Promise<{
    matchScore: number;
    confidence: "high" | "medium" | "low";
    reasoning: string;
    matchFactors: string[];
  }> {
    
    const prompt = `Evaluate the following director–project pairing and respond with **JSON only**.  
Do not include any text outside the JSON. Follow the schema exactly.  

PROJECT:
- Title: ${project.title}
- Brief: ${project.brief || 'No brief provided'}
- Budget: ${project.budget || 'Not specified'}
- Location: ${project.location || 'Not specified'}
- Tags: ${projectTags.map(t => t.name).join(', ')}

DIRECTOR:
- Name: ${director.name}
- Experience: ${director.experienceLevel || 'Not specified'}
- Location: ${director.location || 'Not specified'}
- Bio: ${director.bio || 'No bio available'}
- Day Rate: ${director.dayRate || 'Not specified'}
- Tags: ${directorTags.map(t => t.name).join(', ')}

**Output JSON Schema**:
{
  "matchScore": number,        // required, float between 0.0 and 1.0
  "confidence": string,        // one of: "high", "medium", "low"
  "reasoning": string,         // brief explanation (max 50 words)
  "matchFactors": [string]     // array of specific factors influencing score
}

Respond with valid JSON only — no markdown, no prose, no comments.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 1, // GPT-5 only supports default temperature
      max_completion_tokens: 2500,
    });

    // Use GPT-5 validation with production-ready error handling
    const validatedResult = validateGPT5OutputProduction(
      response.choices[0].message.content || "{}",
      `tiered-matching-project-${project.id}-director-${director.id}`
    );
    
    if (!validatedResult) {
      console.error(`🚨 GPT-5 validation failed for director ${director.id}, using fallback`);
      return {
        matchScore: 0.1,
        confidence: "low" as const,
        reasoning: "GPT-5 validation failed - manual review required",
        matchFactors: ["validation_error"]
      };
    }
    
    const result = validatedResult;
    
    return {
      matchScore: Math.max(0, Math.min(1, result.matchScore || 0)),
      confidence: result.confidence || "medium",
      reasoning: result.reasoning || "AI evaluation completed",
      matchFactors: result.matchFactors || []
    };
  }

  /**
   * Create a new matching configuration
   */
  private async createMatchingConfiguration(
    projectId: number,
    userId: number,
    options: TieredMatchingOptions
  ): Promise<AiMatchingConfiguration> {
    
    const configData: InsertAiMatchingConfiguration = {
      projectId,
      createdBy: userId,
      batchSize: options.batchSize || 20,
      minMatchScore: (options.minMatchScore || 0.85).toString(),
      dayRateVariance: (options.dayRateVariance || 0.15).toString(),
      maxBatches: options.maxBatches || null,
    };

    return await storage.createAiMatchingConfiguration(configData);
  }

  /**
   * Determine if matching should continue based on results and limits
   */
  private shouldContinueMatching(
    configuration: AiMatchingConfiguration,
    currentBatchMatches: number,
    currentBatchSize: number
  ): boolean {
    
    // Stop if we've hit max batches limit
    if (configuration.maxBatches && configuration.currentBatch >= configuration.maxBatches) {
      return false;
    }

    // Stop if current batch was smaller than configured size (no more directors)
    if (currentBatchSize < configuration.batchSize) {
      return false;
    }

    // Stop if we haven't found any matches in this batch (diminishing returns)
    if (currentBatchMatches === 0) {
      return false;
    }

    return true;
  }

  /**
   * Aggregate batch results for progress reporting
   */
  private aggregateBatchResults(results: AiMatchingResult[]): BatchProcessingResult[] {
    const batchMap = new Map<number, AiMatchingResult[]>();
    
    // Group results by batch number
    results.forEach(result => {
      const batchNumber = result.batchNumber;
      if (!batchMap.has(batchNumber)) {
        batchMap.set(batchNumber, []);
      }
      batchMap.get(batchNumber)!.push(result);
    });

    // Calculate batch statistics
    return Array.from(batchMap.entries()).map(([batchNumber, batchResults]) => {
      const scores = batchResults.map(r => parseFloat(r.matchScore));
      const processingTimes = batchResults.map(r => r.processingTime || 0);
      
      return {
        batchNumber,
        processedCount: batchResults.length,
        matchedCount: batchResults.length, // All results that made it here passed threshold
        highestScore: Math.max(...scores),
        averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
        processingTimeMs: Math.max(...processingTimes)
      };
    }).sort((a, b) => a.batchNumber - b.batchNumber);
  }
}

export const tieredAIMatchingService = new TieredAIMatchingService();