import { db } from './db';
import { eq, and, sql } from 'drizzle-orm';
import { aiMatchingConfigurations } from './schema';
import { batchProcessingService } from './batch-processing-service';
import { EventEmitter } from 'events';
import cron from 'node-cron';

export interface SchedulerOptions {
  interval: number; // in milliseconds
  cronExpression?: string;
  maxRetries: number;
  retryDelay: number;
  batchSize: number;
  enableCronScheduling: boolean;
}

const DEFAULT_SCHEDULER_OPTIONS: SchedulerOptions = {
  interval: 30000, // 30 seconds
  cronExpression: '*/30 * * * * *', // Every 30 seconds
  maxRetries: 3,
  retryDelay: 5000, // 5 seconds
  batchSize: 10,
  enableCronScheduling: true
};

/**
 * Batch Scheduler Service
 * 
 * This service monitors the aiMatchingConfigurations table for new or updated
 * configurations and adds appropriate jobs to the Bull queue for processing.
 */
export class BatchScheduler extends EventEmitter {
  private options: SchedulerOptions;
  private intervalId: NodeJS.Timeout | null = null;
  private cronJob: cron.ScheduledTask | null = null;
  private isRunning: boolean = false;
  private isShuttingDown: boolean = false;
  private processedConfigurations: Set<number> = new Set();

  constructor(options: Partial<SchedulerOptions> = {}) {
    super();
    this.options = { ...DEFAULT_SCHEDULER_OPTIONS, ...options };
  }

  /**
   * Start the scheduler
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ Scheduler is already running');
      return;
    }

    this.isRunning = true;
    console.log('🚀 Starting batch scheduler...');

    try {
      // Perform initial scan
      await this.scanConfigurations();

      // Set up periodic scanning
      if (this.options.enableCronScheduling && this.options.cronExpression) {
        this.setupCronScheduling();
      } else {
        this.setupIntervalScheduling();
      }

      console.log('✅ Batch scheduler started successfully');
      this.emit('scheduler:started');
    } catch (error) {
      console.error('❌ Failed to start batch scheduler:', error);
      this.isRunning = false;
      this.emit('scheduler:error', error);
      throw error;
    }
  }

  /**
   * Stop the scheduler
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      console.log('⚠️ Scheduler is not running');
      return;
    }

    this.isShuttingDown = true;
    console.log('🛑 Stopping batch scheduler...');

    try {
      // Clear interval if exists
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }

      // Stop cron job if exists
      if (this.cronJob) {
        this.cronJob.stop();
        this.cronJob = null;
      }

      this.isRunning = false;
      console.log('✅ Batch scheduler stopped successfully');
      this.emit('scheduler:stopped');
    } catch (error) {
      console.error('❌ Error stopping batch scheduler:', error);
      this.emit('scheduler:error', error);
    }
  }

  /**
   * Set up cron-based scheduling
   */
  private setupCronScheduling(): void {
    if (!this.options.cronExpression) return;

    this.cronJob = cron.schedule(
      this.options.cronExpression,
      async () => {
        if (!this.isShuttingDown) {
          await this.scanConfigurations();
        }
      },
      {
        scheduled: true,
        timezone: 'UTC'
      }
    );

    console.log(`📅 Cron scheduler set up with expression: ${this.options.cronExpression}`);
  }

  /**
   * Set up interval-based scheduling
   */
  private setupIntervalScheduling(): void {
    this.intervalId = setInterval(async () => {
      if (!this.isShuttingDown) {
        await this.scanConfigurations();
      }
    }, this.options.interval);

    console.log(`⏰ Interval scheduler set up with interval: ${this.options.interval}ms`);
  }

  /**
   * Scan configurations for new jobs
   */
  private async scanConfigurations(): Promise<void> {
    try {
      console.log('🔍 Scanning for new matching configurations...');

      // Get pending configurations
      const pendingConfigurations = await db
        .select()
        .from(aiMatchingConfigurations)
        .where(
          and(
            eq(aiMatchingConfigurations.status, 'pending'),
            sql`${aiMatchingConfigurations.createdAt} >= NOW() - INTERVAL '1 hour'` // Only process recent configs
          )
        )
        .orderBy(aiMatchingConfigurations.createdAt);

      if (pendingConfigurations.length === 0) {
        console.log('📝 No pending configurations found');
        return;
      }

      console.log(`📋 Found ${pendingConfigurations.length} pending configurations`);

      // Process each configuration
      for (const config of pendingConfigurations) {
        await this.processConfiguration(config);
      }

      // Clean up old processed configurations from memory
      this.cleanupProcessedConfigurations();

      this.emit('scheduler:scan-completed', pendingConfigurations.length);
    } catch (error) {
      console.error('❌ Error scanning configurations:', error);
      this.emit('scheduler:scan-error', error);
    }
  }

  /**
   * Process a single configuration
   */
  private async processConfiguration(config: any): Promise<void> {
    try {
      // Skip if already processed
      if (this.processedConfigurations.has(config.id)) {
        console.log(`⏭️ Configuration ${config.id} already processed, skipping`);
        return;
      }

      // Validate configuration
      if (!this.validateConfiguration(config)) {
        console.error(`❌ Invalid configuration ${config.id}, skipping`);
        return;
      }

      console.log(`🔄 Processing configuration ${config.id} for project ${config.projectId}`);

      // Add job to queue
      const job = await batchProcessingService.addJob(
        config.id,
        config.projectId,
        config.batchSize,
        parseFloat(config.minMatchScore),
        config.maxBatches,
        {
          priority: this.calculateJobPriority(config),
          delay: this.calculateJobDelay(config)
        }
      );

      // Mark configuration as queued
      await this.updateConfigurationStatus(config.id, 'queued');

      // Add to processed set
      this.processedConfigurations.add(config.id);

      console.log(`✅ Added job ${job.id} for configuration ${config.id}`);
      this.emit('scheduler:job-added', config, job);

    } catch (error) {
      console.error(`❌ Error processing configuration ${config.id}:`, error);
      
      // Mark configuration as failed
      await this.updateConfigurationStatus(config.id, 'failed');
      
      this.emit('scheduler:job-error', config, error);
    }
  }

  /**
   * Validate configuration
   */
  private validateConfiguration(config: any): boolean {
    const required = ['id', 'projectId', 'batchSize', 'minMatchScore'];
    
    for (const field of required) {
      if (config[field] === undefined || config[field] === null) {
        console.error(`❌ Missing required field: ${field}`);
        return false;
      }
    }

    // Validate batch size
    if (config.batchSize <= 0 || config.batchSize > 1000) {
      console.error(`❌ Invalid batch size: ${config.batchSize}`);
      return false;
    }

    // Validate match score
    const minMatchScore = parseFloat(config.minMatchScore);
    if (isNaN(minMatchScore) || minMatchScore < 0 || minMatchScore > 1) {
      console.error(`❌ Invalid minMatchScore: ${config.minMatchScore}`);
      return false;
    }

    return true;
  }

  /**
   * Calculate job priority based on configuration
   */
  private calculateJobPriority(config: any): number {
    let priority = 0;
    
    // Higher priority for smaller batch sizes (faster processing)
    if (config.batchSize <= 10) priority += 10;
    else if (config.batchSize <= 50) priority += 5;
    
    // Higher priority for more recent configurations
    const age = Date.now() - new Date(config.createdAt).getTime();
    const ageInHours = age / (1000 * 60 * 60);
    if (ageInHours < 1) priority += 20;
    else if (ageInHours < 6) priority += 10;
    
    return priority;
  }

  /**
   * Calculate job delay based on configuration
   */
  private calculateJobDelay(config: any): number {
    // No delay for high-priority jobs
    if (config.batchSize <= 10) return 0;
    
    // Small delay for larger batches to prevent overwhelming the system
    if (config.batchSize > 100) return 5000; // 5 seconds
    
    return 0;
  }

  /**
   * Update configuration status
   */
  private async updateConfigurationStatus(
    configId: number,
    status: 'pending' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'
  ): Promise<void> {
    await db
      .update(aiMatchingConfigurations)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(aiMatchingConfigurations.id, configId));
  }

  /**
   * Clean up old processed configurations from memory
   */
  private cleanupProcessedConfigurations(): void {
    // Keep only the last 1000 processed configurations in memory
    if (this.processedConfigurations.size > 1000) {
      const configArray = Array.from(this.processedConfigurations);
      const toKeep = configArray.slice(-500); // Keep last 500
      this.processedConfigurations = new Set(toKeep);
      console.log(`🧹 Cleaned up processed configurations cache`);
    }
  }

  /**
   * Retry failed configurations
   */
  async retryFailedConfigurations(maxAge: number = 24 * 60 * 60 * 1000): Promise<void> {
    try {
      console.log('🔄 Retrying failed configurations...');

      const failedConfigurations = await db
        .select()
        .from(aiMatchingConfigurations)
        .where(
          and(
            eq(aiMatchingConfigurations.status, 'failed'),
            sql`${aiMatchingConfigurations.updatedAt} >= NOW() - INTERVAL '${maxAge} milliseconds'`
          )
        )
        .orderBy(aiMatchingConfigurations.updatedAt);

      if (failedConfigurations.length === 0) {
        console.log('📝 No failed configurations to retry');
        return;
      }

      console.log(`🔄 Found ${failedConfigurations.length} failed configurations to retry`);

      for (const config of failedConfigurations) {
        // Reset status to pending
        await this.updateConfigurationStatus(config.id, 'pending');
        
        // Remove from processed set to allow reprocessing
        this.processedConfigurations.delete(config.id);
        
        console.log(`♻️ Reset configuration ${config.id} for retry`);
      }

      this.emit('scheduler:retry-completed', failedConfigurations.length);
    } catch (error) {
      console.error('❌ Error retrying failed configurations:', error);
      this.emit('scheduler:retry-error', error);
    }
  }

  /**
   * Get scheduler statistics
   */
  getStats(): {
    isRunning: boolean;
    processedConfigurationsCount: number;
    options: SchedulerOptions;
  } {
    return {
      isRunning: this.isRunning,
      processedConfigurationsCount: this.processedConfigurations.size,
      options: this.options
    };
  }

  /**
   * Manual trigger for scanning
   */
  async triggerScan(): Promise<void> {
    if (!this.isRunning) {
      throw new Error('Scheduler is not running');
    }

    console.log('🔍 Manual scan triggered');
    await this.scanConfigurations();
  }
}

// Export singleton instance
export const batchScheduler = new BatchScheduler();

// Convenience functions
export async function startScheduler(options?: Partial<SchedulerOptions>): Promise<void> {
  if (options) {
    const scheduler = new BatchScheduler(options);
    await scheduler.start();
  } else {
    await batchScheduler.start();
  }
}

export async function stopScheduler(): Promise<void> {
  await batchScheduler.stop();
}

export async function triggerManualScan(): Promise<void> {
  await batchScheduler.triggerScan();
}

export async function retryFailedJobs(maxAge?: number): Promise<void> {
  await batchScheduler.retryFailedConfigurations(maxAge);
}

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📡 Received SIGTERM, stopping scheduler...');
  await batchScheduler.stop();
});

process.on('SIGINT', async () => {
  console.log('📡 Received SIGINT, stopping scheduler...');
  await batchScheduler.stop();
});