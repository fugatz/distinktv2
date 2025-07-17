import Bull, { Queue, Job, JobOptions } from 'bull';
import Redis from 'ioredis';
import { db } from './db';
import { eq, and, sql } from 'drizzle-orm';
import { aiMatchingConfigurations, projectMetrics } from './schema';
import { aiEnhancedMatcher } from './ai-enhanced-matching';
import { EventEmitter } from 'events';

// Types for batch processing
export interface BatchProcessingJob {
  configurationId: number;
  projectId: number;
  batchSize: number;
  minMatchScore: number;
  maxBatches?: number;
  retryCount?: number;
}

export interface BatchProcessingOptions {
  redis: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };
  queue: {
    name: string;
    concurrency: number;
    removeOnComplete: number;
    removeOnFail: number;
  };
  workers: {
    maxConcurrency: number;
    stalledInterval: number;
    maxStalledCount: number;
  };
  retry: {
    attempts: number;
    backoff: {
      type: 'exponential' | 'fixed';
      delay: number;
    };
  };
}

// Default configuration
const DEFAULT_OPTIONS: BatchProcessingOptions = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB || '0')
  },
  queue: {
    name: 'ai-matching-queue',
    concurrency: 5,
    removeOnComplete: 100,
    removeOnFail: 50
  },
  workers: {
    maxConcurrency: 3,
    stalledInterval: 30000,
    maxStalledCount: 3
  },
  retry: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000
    }
  }
};

/**
 * Batch Processing Service for AI Matching
 * 
 * This service manages the batch processing of AI matching jobs using Bull queue
 * and Redis. It handles job creation, processing, error handling, and progress tracking.
 */
export class BatchProcessingService extends EventEmitter {
  private queue: Queue<BatchProcessingJob>;
  private redis: Redis;
  private options: BatchProcessingOptions;
  private isShuttingDown: boolean = false;

  constructor(options: Partial<BatchProcessingOptions> = {}) {
    super();
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.initializeRedis();
    this.initializeQueue();
  }

  /**
   * Initialize Redis connection
   */
  private initializeRedis(): void {
    this.redis = new Redis({
      host: this.options.redis.host,
      port: this.options.redis.port,
      password: this.options.redis.password,
      db: this.options.redis.db,
      retryStrategy: (times: number) => Math.min(times * 100, 3000),
      maxRetriesPerRequest: 3,
      lazyConnect: true
    });

    this.redis.on('connect', () => {
      console.log('✅ Redis connected successfully');
      this.emit('redis:connected');
    });

    this.redis.on('error', (error) => {
      console.error('❌ Redis connection error:', error);
      this.emit('redis:error', error);
    });

    this.redis.on('close', () => {
      console.log('🔌 Redis connection closed');
      this.emit('redis:disconnected');
    });
  }

  /**
   * Initialize Bull queue
   */
  private initializeQueue(): void {
    this.queue = new Bull<BatchProcessingJob>(this.options.queue.name, {
      redis: {
        host: this.options.redis.host,
        port: this.options.redis.port,
        password: this.options.redis.password,
        db: this.options.redis.db
      },
      defaultJobOptions: {
        removeOnComplete: this.options.queue.removeOnComplete,
        removeOnFail: this.options.queue.removeOnFail,
        attempts: this.options.retry.attempts,
        backoff: this.options.retry.backoff
      },
      settings: {
        stalledInterval: this.options.workers.stalledInterval,
        maxStalledCount: this.options.workers.maxStalledCount
      }
    });

    this.setupQueueEventListeners();
    this.setupWorkerProcessing();
  }

  /**
   * Set up queue event listeners for monitoring
   */
  private setupQueueEventListeners(): void {
    this.queue.on('ready', () => {
      console.log('✅ Bull queue is ready');
      this.emit('queue:ready');
    });

    this.queue.on('error', (error) => {
      console.error('❌ Bull queue error:', error);
      this.emit('queue:error', error);
    });

    this.queue.on('active', (job) => {
      console.log(`🚀 Job ${job.id} started processing (Config: ${job.data.configurationId})`);
      this.emit('job:active', job);
    });

    this.queue.on('completed', (job, result) => {
      console.log(`✅ Job ${job.id} completed successfully`);
      this.emit('job:completed', job, result);
    });

    this.queue.on('failed', (job, error) => {
      console.error(`❌ Job ${job.id} failed:`, error);
      this.emit('job:failed', job, error);
    });

    this.queue.on('progress', (job, progress) => {
      console.log(`📊 Job ${job.id} progress: ${progress}%`);
      this.emit('job:progress', job, progress);
    });

    this.queue.on('stalled', (job) => {
      console.warn(`⚠️ Job ${job.id} stalled`);
      this.emit('job:stalled', job);
    });
  }

  /**
   * Set up worker processing
   */
  private setupWorkerProcessing(): void {
    this.queue.process(
      this.options.workers.maxConcurrency,
      this.processJob.bind(this)
    );
  }

  /**
   * Process a single batch job
   */
  private async processJob(job: Job<BatchProcessingJob>): Promise<{
    totalMatched: number;
    totalProcessed: number;
    processingTime: number;
    batchesCompleted: number;
    batchesFailed: number;
  }> {
    const { configurationId, projectId, batchSize, minMatchScore, maxBatches } = job.data;
    
    try {
      // Update configuration status to running
      await this.updateConfigurationStatus(configurationId, 'running');
      
      // Report initial progress
      await job.progress(0);
      
      console.log(`🚀 Starting batch processing for project ${projectId} (Config: ${configurationId})`);
      
      // Get initial batch number
      const [config] = await db
        .select()
        .from(aiMatchingConfigurations)
        .where(eq(aiMatchingConfigurations.id, configurationId));
      
      if (!config) {
        throw new Error(`Configuration ${configurationId} not found`);
      }

      const startTime = Date.now();
      let totalMatched = 0;
      let totalProcessed = 0;
      let batchesCompleted = 0;
      let batchesFailed = 0;
      
      // Process using AI enhanced matcher
      const result = await aiEnhancedMatcher.processProject(projectId);
      
      totalMatched = result.totalMatched;
      totalProcessed = result.totalProcessed;
      batchesCompleted = result.batchInfo.completedBatches;
      batchesFailed = result.batchInfo.failedBatches;
      
      // Update progress to 50% after initial processing
      await job.progress(50);
      
      // Update configuration progress
      await this.updateConfigurationProgress(
        configurationId,
        totalProcessed,
        totalMatched,
        batchesCompleted
      );
      
      // Update progress to 75% after database update
      await job.progress(75);
      
      // Update project metrics
      await this.updateProjectMetrics(projectId, totalMatched, totalProcessed);
      
      // Final progress update
      await job.progress(100);
      
      // Update configuration status to completed
      await this.updateConfigurationStatus(configurationId, 'completed');
      
      const processingTime = Date.now() - startTime;
      
      console.log(`✅ Batch processing completed for project ${projectId}`);
      console.log(`📊 Results: ${totalMatched} matches from ${totalProcessed} candidates`);
      console.log(`⏱️ Processing time: ${processingTime}ms`);
      
      return {
        totalMatched,
        totalProcessed,
        processingTime,
        batchesCompleted,
        batchesFailed
      };
      
    } catch (error) {
      console.error(`❌ Batch processing failed for project ${projectId}:`, error);
      
      // Update configuration status to failed
      await this.updateConfigurationStatus(configurationId, 'failed');
      
      // Re-throw error to let Bull handle retry logic
      throw error;
    }
  }

  /**
   * Add a batch processing job to the queue
   */
  async addJob(
    configurationId: number,
    projectId: number,
    batchSize: number,
    minMatchScore: number,
    maxBatches?: number,
    options: JobOptions = {}
  ): Promise<Job<BatchProcessingJob>> {
    const jobData: BatchProcessingJob = {
      configurationId,
      projectId,
      batchSize,
      minMatchScore,
      maxBatches,
      retryCount: 0
    };

    const job = await this.queue.add(jobData, {
      ...options,
      jobId: `matching-${projectId}-${configurationId}`,
      priority: options.priority || 0,
      delay: options.delay || 0
    });

    console.log(`📝 Added batch processing job ${job.id} for project ${projectId}`);
    
    return job;
  }

  /**
   * Update configuration status
   */
  private async updateConfigurationStatus(
    configurationId: number,
    status: 'running' | 'completed' | 'failed' | 'cancelled'
  ): Promise<void> {
    await db
      .update(aiMatchingConfigurations)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(aiMatchingConfigurations.id, configurationId));
  }

  /**
   * Update configuration progress
   */
  private async updateConfigurationProgress(
    configurationId: number,
    totalProcessed: number,
    totalMatched: number,
    currentBatch: number
  ): Promise<void> {
    await db
      .update(aiMatchingConfigurations)
      .set({
        totalProcessed,
        totalMatched,
        currentBatch,
        updatedAt: new Date()
      })
      .where(eq(aiMatchingConfigurations.id, configurationId));
  }

  /**
   * Update project metrics
   */
  private async updateProjectMetrics(
    projectId: number,
    totalMatched: number,
    totalProcessed: number
  ): Promise<void> {
    const [existingMetrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId));

    const now = new Date();

    if (existingMetrics) {
      await db
        .update(projectMetrics)
        .set({
          totalDirectorsMatched: totalMatched,
          totalDirectorsProcessed: totalProcessed,
          aiMatchingDate: now,
          updatedAt: now
        })
        .where(eq(projectMetrics.projectId, projectId));
    } else {
      await db.insert(projectMetrics).values({
        projectId,
        totalDirectorsMatched: totalMatched,
        totalDirectorsProcessed: totalProcessed,
        aiMatchingDate: now,
        createdAt: now,
        updatedAt: now
      });
    }
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
    paused: number;
  }> {
    const [waiting, active, completed, failed, delayed, paused] = await Promise.all([
      this.queue.getWaiting(),
      this.queue.getActive(),
      this.queue.getCompleted(),
      this.queue.getFailed(),
      this.queue.getDelayed(),
      this.queue.getPaused()
    ]);

    return {
      waiting: waiting.length,
      active: active.length,
      completed: completed.length,
      failed: failed.length,
      delayed: delayed.length,
      paused: paused.length
    };
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string): Promise<Job<BatchProcessingJob> | null> {
    return this.queue.getJob(jobId);
  }

  /**
   * Cancel a job
   */
  async cancelJob(jobId: string): Promise<void> {
    const job = await this.queue.getJob(jobId);
    if (job) {
      await job.remove();
      console.log(`🚫 Job ${jobId} cancelled`);
    }
  }

  /**
   * Pause the queue
   */
  async pauseQueue(): Promise<void> {
    await this.queue.pause();
    console.log('⏸️ Queue paused');
  }

  /**
   * Resume the queue
   */
  async resumeQueue(): Promise<void> {
    await this.queue.resume();
    console.log('▶️ Queue resumed');
  }

  /**
   * Clean completed jobs
   */
  async cleanCompletedJobs(olderThan: number = 24 * 60 * 60 * 1000): Promise<void> {
    await this.queue.clean(olderThan, 'completed');
    console.log(`🧹 Cleaned completed jobs older than ${olderThan}ms`);
  }

  /**
   * Clean failed jobs
   */
  async cleanFailedJobs(olderThan: number = 7 * 24 * 60 * 60 * 1000): Promise<void> {
    await this.queue.clean(olderThan, 'failed');
    console.log(`🧹 Cleaned failed jobs older than ${olderThan}ms`);
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{
    redis: boolean;
    queue: boolean;
    stats: {
      waiting: number;
      active: number;
      completed: number;
      failed: number;
      delayed: number;
      paused: number;
    } | null;
  }> {
    try {
      // Check Redis connection
      const redisHealthy = await this.redis.ping() === 'PONG';
      
      // Check queue health
      const queueHealthy = await this.queue.isReady();
      
      // Get queue statistics
      const stats = await this.getQueueStats();
      
      return {
        redis: redisHealthy,
        queue: queueHealthy,
        stats
      };
    } catch (error) {
      console.error('❌ Health check failed:', error);
      return {
        redis: false,
        queue: false,
        stats: null
      };
    }
  }

  /**
   * Graceful shutdown
   */
  async shutdown(): Promise<void> {
    if (this.isShuttingDown) {
      console.log('⚠️ Shutdown already in progress');
      return;
    }

    this.isShuttingDown = true;
    console.log('🛑 Initiating graceful shutdown...');

    try {
      // Close the queue
      await this.queue.close();
      console.log('✅ Queue closed');

      // Close Redis connection
      await this.redis.quit();
      console.log('✅ Redis connection closed');

      console.log('✅ Graceful shutdown completed');
    } catch (error) {
      console.error('❌ Error during shutdown:', error);
    }
  }
}

// Export singleton instance
export const batchProcessingService = new BatchProcessingService();

// Convenience functions
export async function addBatchJob(
  configurationId: number,
  projectId: number,
  batchSize: number,
  minMatchScore: number,
  maxBatches?: number
): Promise<Job<BatchProcessingJob>> {
  return batchProcessingService.addJob(
    configurationId,
    projectId,
    batchSize,
    minMatchScore,
    maxBatches
  );
}

export async function getBatchQueueStats() {
  return batchProcessingService.getQueueStats();
}

export async function cancelBatchJob(jobId: string): Promise<void> {
  return batchProcessingService.cancelJob(jobId);
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📡 Received SIGTERM, initiating graceful shutdown...');
  await batchProcessingService.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('📡 Received SIGINT, initiating graceful shutdown...');
  await batchProcessingService.shutdown();
  process.exit(0);
});