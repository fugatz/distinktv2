import { Request, Response } from 'express';
import { batchProcessingService, batchScheduler } from './batch-processing-service';
import { startScheduler, stopScheduler, triggerManualScan, retryFailedJobs } from './batch-scheduler';
import { batchLogger } from './batch-logger';
import { db } from './db';
import { eq, and, desc, sql } from 'drizzle-orm';
import { aiMatchingConfigurations, projectMetrics } from './schema';

/**
 * Get batch processing queue statistics
 * GET /api/batch-processing/queue/stats
 */
export async function getBatchQueueStats(req: Request, res: Response) {
  try {
    const stats = await batchProcessingService.getQueueStats();
    const health = await batchProcessingService.healthCheck();

    res.status(200).json({
      queueStats: stats,
      health: health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting batch queue stats:', error);
    res.status(500).json({
      error: 'Failed to get batch queue statistics',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch processing job details
 * GET /api/batch-processing/jobs/:jobId
 */
export async function getBatchJob(req: Request, res: Response) {
  try {
    const { jobId } = req.params;

    if (!jobId) {
      return res.status(400).json({
        error: 'Missing required parameter: jobId'
      });
    }

    const job = await batchProcessingService.getJob(jobId);

    if (!job) {
      return res.status(404).json({
        error: 'Job not found'
      });
    }

    res.status(200).json({
      job: {
        id: job.id,
        data: job.data,
        opts: job.opts,
        progress: job.progress,
        returnvalue: job.returnvalue,
        finishedOn: job.finishedOn,
        processedOn: job.processedOn,
        timestamp: job.timestamp,
        attemptsMade: job.attemptsMade,
        failedReason: job.failedReason
      }
    });
  } catch (error) {
    console.error('Error getting batch job:', error);
    res.status(500).json({
      error: 'Failed to get batch job details',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Cancel a batch processing job
 * DELETE /api/batch-processing/jobs/:jobId
 */
export async function cancelBatchJob(req: Request, res: Response) {
  try {
    const { jobId } = req.params;

    if (!jobId) {
      return res.status(400).json({
        error: 'Missing required parameter: jobId'
      });
    }

    await batchProcessingService.cancelJob(jobId);

    batchLogger.logSystemEvent('job_cancelled', { jobId });

    res.status(200).json({
      message: 'Job cancelled successfully',
      jobId
    });
  } catch (error) {
    console.error('Error cancelling batch job:', error);
    res.status(500).json({
      error: 'Failed to cancel batch job',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Pause batch processing queue
 * POST /api/batch-processing/queue/pause
 */
export async function pauseBatchQueue(req: Request, res: Response) {
  try {
    await batchProcessingService.pauseQueue();

    batchLogger.logSystemEvent('queue_paused');

    res.status(200).json({
      message: 'Queue paused successfully'
    });
  } catch (error) {
    console.error('Error pausing batch queue:', error);
    res.status(500).json({
      error: 'Failed to pause batch queue',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Resume batch processing queue
 * POST /api/batch-processing/queue/resume
 */
export async function resumeBatchQueue(req: Request, res: Response) {
  try {
    await batchProcessingService.resumeQueue();

    batchLogger.logSystemEvent('queue_resumed');

    res.status(200).json({
      message: 'Queue resumed successfully'
    });
  } catch (error) {
    console.error('Error resuming batch queue:', error);
    res.status(500).json({
      error: 'Failed to resume batch queue',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Clean completed jobs from queue
 * POST /api/batch-processing/queue/clean/completed
 */
export async function cleanCompletedJobs(req: Request, res: Response) {
  try {
    const { olderThan = 24 * 60 * 60 * 1000 } = req.body; // Default: 24 hours

    await batchProcessingService.cleanCompletedJobs(olderThan);

    batchLogger.logSystemEvent('completed_jobs_cleaned', { olderThan });

    res.status(200).json({
      message: 'Completed jobs cleaned successfully',
      olderThan
    });
  } catch (error) {
    console.error('Error cleaning completed jobs:', error);
    res.status(500).json({
      error: 'Failed to clean completed jobs',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Clean failed jobs from queue
 * POST /api/batch-processing/queue/clean/failed
 */
export async function cleanFailedJobs(req: Request, res: Response) {
  try {
    const { olderThan = 7 * 24 * 60 * 60 * 1000 } = req.body; // Default: 7 days

    await batchProcessingService.cleanFailedJobs(olderThan);

    batchLogger.logSystemEvent('failed_jobs_cleaned', { olderThan });

    res.status(200).json({
      message: 'Failed jobs cleaned successfully',
      olderThan
    });
  } catch (error) {
    console.error('Error cleaning failed jobs:', error);
    res.status(500).json({
      error: 'Failed to clean failed jobs',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch scheduler statistics
 * GET /api/batch-processing/scheduler/stats
 */
export async function getSchedulerStats(req: Request, res: Response) {
  try {
    const stats = batchScheduler.getStats();

    res.status(200).json({
      scheduler: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting scheduler stats:', error);
    res.status(500).json({
      error: 'Failed to get scheduler statistics',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Start batch scheduler
 * POST /api/batch-processing/scheduler/start
 */
export async function startBatchScheduler(req: Request, res: Response) {
  try {
    const { options } = req.body;

    await startScheduler(options);

    batchLogger.logSystemEvent('scheduler_started', options);

    res.status(200).json({
      message: 'Batch scheduler started successfully',
      options
    });
  } catch (error) {
    console.error('Error starting batch scheduler:', error);
    res.status(500).json({
      error: 'Failed to start batch scheduler',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Stop batch scheduler
 * POST /api/batch-processing/scheduler/stop
 */
export async function stopBatchScheduler(req: Request, res: Response) {
  try {
    await stopScheduler();

    batchLogger.logSystemEvent('scheduler_stopped');

    res.status(200).json({
      message: 'Batch scheduler stopped successfully'
    });
  } catch (error) {
    console.error('Error stopping batch scheduler:', error);
    res.status(500).json({
      error: 'Failed to stop batch scheduler',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Trigger manual scan of configurations
 * POST /api/batch-processing/scheduler/scan
 */
export async function triggerSchedulerScan(req: Request, res: Response) {
  try {
    await triggerManualScan();

    batchLogger.logSystemEvent('manual_scan_triggered');

    res.status(200).json({
      message: 'Manual scan triggered successfully'
    });
  } catch (error) {
    console.error('Error triggering manual scan:', error);
    res.status(500).json({
      error: 'Failed to trigger manual scan',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Retry failed configurations
 * POST /api/batch-processing/scheduler/retry-failed
 */
export async function retryFailedConfigurations(req: Request, res: Response) {
  try {
    const { maxAge = 24 * 60 * 60 * 1000 } = req.body; // Default: 24 hours

    await retryFailedJobs(maxAge);

    batchLogger.logSystemEvent('failed_configurations_retried', { maxAge });

    res.status(200).json({
      message: 'Failed configurations retried successfully',
      maxAge
    });
  } catch (error) {
    console.error('Error retrying failed configurations:', error);
    res.status(500).json({
      error: 'Failed to retry failed configurations',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch processing configurations
 * GET /api/batch-processing/configurations
 */
export async function getBatchConfigurations(req: Request, res: Response) {
  try {
    const { status, projectId, limit = 50, offset = 0 } = req.query;

    let query = db.select().from(aiMatchingConfigurations);

    // Apply filters
    const conditions = [];
    if (status) {
      conditions.push(eq(aiMatchingConfigurations.status, status as string));
    }
    if (projectId) {
      conditions.push(eq(aiMatchingConfigurations.projectId, parseInt(projectId as string)));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const configurations = await query
      .orderBy(desc(aiMatchingConfigurations.createdAt))
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    res.status(200).json({
      configurations,
      pagination: {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        total: configurations.length
      }
    });
  } catch (error) {
    console.error('Error getting batch configurations:', error);
    res.status(500).json({
      error: 'Failed to get batch configurations',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch processing configuration details
 * GET /api/batch-processing/configurations/:configId
 */
export async function getBatchConfiguration(req: Request, res: Response) {
  try {
    const { configId } = req.params;

    if (!configId) {
      return res.status(400).json({
        error: 'Missing required parameter: configId'
      });
    }

    const [configuration] = await db
      .select()
      .from(aiMatchingConfigurations)
      .where(eq(aiMatchingConfigurations.id, parseInt(configId)));

    if (!configuration) {
      return res.status(404).json({
        error: 'Configuration not found'
      });
    }

    res.status(200).json({
      configuration
    });
  } catch (error) {
    console.error('Error getting batch configuration:', error);
    res.status(500).json({
      error: 'Failed to get batch configuration',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Update batch processing configuration status
 * PUT /api/batch-processing/configurations/:configId/status
 */
export async function updateConfigurationStatus(req: Request, res: Response) {
  try {
    const { configId } = req.params;
    const { status } = req.body;

    if (!configId || !status) {
      return res.status(400).json({
        error: 'Missing required parameters: configId, status'
      });
    }

    const validStatuses = ['pending', 'queued', 'running', 'completed', 'failed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status value',
        validStatuses
      });
    }

    const [configuration] = await db
      .select()
      .from(aiMatchingConfigurations)
      .where(eq(aiMatchingConfigurations.id, parseInt(configId)));

    if (!configuration) {
      return res.status(404).json({
        error: 'Configuration not found'
      });
    }

    await db
      .update(aiMatchingConfigurations)
      .set({
        status,
        updatedAt: new Date()
      })
      .where(eq(aiMatchingConfigurations.id, parseInt(configId)));

    batchLogger.logConfigurationUpdate(
      parseInt(configId),
      configuration.status,
      status
    );

    res.status(200).json({
      message: 'Configuration status updated successfully',
      configId: parseInt(configId),
      oldStatus: configuration.status,
      newStatus: status
    });
  } catch (error) {
    console.error('Error updating configuration status:', error);
    res.status(500).json({
      error: 'Failed to update configuration status',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch processing metrics
 * GET /api/batch-processing/metrics
 */
export async function getBatchProcessingMetrics(req: Request, res: Response) {
  try {
    const { timeRange = '24h' } = req.query;

    // Calculate time range
    let startDate: Date;
    const endDate = new Date();

    switch (timeRange) {
      case '1h':
        startDate = new Date(endDate.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);
    }

    // Get configuration metrics
    const configMetrics = await db
      .select({
        status: aiMatchingConfigurations.status,
        count: sql<number>`count(*)`,
        avgProcessingTime: sql<number>`avg(extract(epoch from (updated_at - created_at)) * 1000)`,
        totalProcessed: sql<number>`sum(total_processed)`,
        totalMatched: sql<number>`sum(total_matched)`
      })
      .from(aiMatchingConfigurations)
      .where(
        and(
          sql`${aiMatchingConfigurations.createdAt} >= ${startDate}`,
          sql`${aiMatchingConfigurations.createdAt} <= ${endDate}`
        )
      )
      .groupBy(aiMatchingConfigurations.status);

    // Get queue statistics
    const queueStats = await batchProcessingService.getQueueStats();

    // Get health status
    const health = await batchProcessingService.healthCheck();

    res.status(200).json({
      timeRange,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString()
      },
      configurationMetrics: configMetrics,
      queueStats,
      health,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting batch processing metrics:', error);
    res.status(500).json({
      error: 'Failed to get batch processing metrics',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get batch processing dashboard data
 * GET /api/batch-processing/dashboard
 */
export async function getBatchProcessingDashboard(req: Request, res: Response) {
  try {
    // Get recent configurations
    const recentConfigurations = await db
      .select()
      .from(aiMatchingConfigurations)
      .orderBy(desc(aiMatchingConfigurations.createdAt))
      .limit(10);

    // Get queue statistics
    const queueStats = await batchProcessingService.getQueueStats();

    // Get health status
    const health = await batchProcessingService.healthCheck();

    // Get scheduler stats
    const schedulerStats = batchScheduler.getStats();

    // Get configuration status counts
    const statusCounts = await db
      .select({
        status: aiMatchingConfigurations.status,
        count: sql<number>`count(*)`
      })
      .from(aiMatchingConfigurations)
      .where(
        sql`${aiMatchingConfigurations.createdAt} >= NOW() - INTERVAL '7 days'`
      )
      .groupBy(aiMatchingConfigurations.status);

    res.status(200).json({
      recentConfigurations,
      queueStats,
      health,
      schedulerStats,
      statusCounts,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error getting batch processing dashboard:', error);
    res.status(500).json({
      error: 'Failed to get batch processing dashboard',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Health check endpoint
 * GET /api/batch-processing/health
 */
export async function batchProcessingHealthCheck(req: Request, res: Response) {
  try {
    const health = await batchProcessingService.healthCheck();
    const schedulerStats = batchScheduler.getStats();

    const overallHealth = health.redis && health.queue && schedulerStats.isRunning;

    res.status(overallHealth ? 200 : 503).json({
      status: overallHealth ? 'healthy' : 'unhealthy',
      components: {
        redis: health.redis,
        queue: health.queue,
        scheduler: schedulerStats.isRunning
      },
      stats: health.stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in health check:', error);
    res.status(503).json({
      status: 'unhealthy',
      error: 'Health check failed',
      details: error instanceof Error ? error.message : String(error),
      timestamp: new Date().toISOString()
    });
  }
}