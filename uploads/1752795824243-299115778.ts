import { createLogger, format, transports, Logger } from 'winston';
import { db } from './db';
import { sql } from 'drizzle-orm';

// Log levels
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug'
}

// Log context interface
export interface LogContext {
  jobId?: string;
  configurationId?: number;
  projectId?: number;
  batchNumber?: number;
  totalBatches?: number;
  processedCount?: number;
  matchedCount?: number;
  processingTime?: number;
  error?: Error;
  metadata?: Record<string, any>;
}

// Progress tracking interface
export interface ProgressUpdate {
  configurationId: number;
  projectId: number;
  currentBatch: number;
  totalBatches: number;
  processedCount: number;
  matchedCount: number;
  progressPercentage: number;
  estimatedTimeRemaining?: number;
  processingRate?: number; // items per second
}

/**
 * Batch Processing Logger
 * 
 * This class provides structured logging for batch processing operations
 * with different log levels, context tracking, and progress monitoring.
 */
export class BatchLogger {
  private logger: Logger;
  private logLevel: LogLevel;
  private enableConsole: boolean;
  private enableFile: boolean;
  private logDirectory: string;

  constructor(options: {
    logLevel?: LogLevel;
    enableConsole?: boolean;
    enableFile?: boolean;
    logDirectory?: string;
  } = {}) {
    this.logLevel = options.logLevel || LogLevel.INFO;
    this.enableConsole = options.enableConsole !== false;
    this.enableFile = options.enableFile !== false;
    this.logDirectory = options.logDirectory || './logs';

    this.setupLogger();
  }

  /**
   * Set up Winston logger with transports
   */
  private setupLogger(): void {
    const logFormat = format.combine(
      format.timestamp(),
      format.errors({ stack: true }),
      format.json(),
      format.prettyPrint()
    );

    const transportsArray: any[] = [];

    // Console transport
    if (this.enableConsole) {
      transportsArray.push(
        new transports.Console({
          level: this.logLevel,
          format: format.combine(
            format.colorize(),
            format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
            format.printf(({ timestamp, level, message, ...meta }) => {
              const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta, null, 2) : '';
              return `${timestamp} [${level}]: ${message} ${metaStr}`;
            })
          )
        })
      );
    }

    // File transports
    if (this.enableFile) {
      // General log file
      transportsArray.push(
        new transports.File({
          filename: `${this.logDirectory}/batch-processing.log`,
          level: this.logLevel,
          format: logFormat,
          maxsize: 50 * 1024 * 1024, // 50MB
          maxFiles: 10,
          tailable: true
        })
      );

      // Error log file
      transportsArray.push(
        new transports.File({
          filename: `${this.logDirectory}/batch-errors.log`,
          level: LogLevel.ERROR,
          format: logFormat,
          maxsize: 50 * 1024 * 1024, // 50MB
          maxFiles: 5,
          tailable: true
        })
      );

      // Progress log file
      transportsArray.push(
        new transports.File({
          filename: `${this.logDirectory}/batch-progress.log`,
          level: LogLevel.INFO,
          format: logFormat,
          maxsize: 10 * 1024 * 1024, // 10MB
          maxFiles: 3,
          tailable: true
        })
      );
    }

    this.logger = createLogger({
      level: this.logLevel,
      transports: transportsArray,
      exitOnError: false
    });
  }

  /**
   * Log error message
   */
  error(message: string, context?: LogContext): void {
    this.logger.error(message, this.formatContext(context));
  }

  /**
   * Log warning message
   */
  warn(message: string, context?: LogContext): void {
    this.logger.warn(message, this.formatContext(context));
  }

  /**
   * Log info message
   */
  info(message: string, context?: LogContext): void {
    this.logger.info(message, this.formatContext(context));
  }

  /**
   * Log debug message
   */
  debug(message: string, context?: LogContext): void {
    this.logger.debug(message, this.formatContext(context));
  }

  /**
   * Log job started
   */
  logJobStarted(jobId: string, configurationId: number, projectId: number): void {
    this.info('Batch processing job started', {
      jobId,
      configurationId,
      projectId,
      metadata: { action: 'job_started' }
    });
  }

  /**
   * Log job completed
   */
  logJobCompleted(
    jobId: string,
    configurationId: number,
    projectId: number,
    result: {
      totalMatched: number;
      totalProcessed: number;
      processingTime: number;
      batchesCompleted: number;
      batchesFailed: number;
    }
  ): void {
    this.info('Batch processing job completed', {
      jobId,
      configurationId,
      projectId,
      processedCount: result.totalProcessed,
      matchedCount: result.totalMatched,
      processingTime: result.processingTime,
      metadata: {
        action: 'job_completed',
        batchesCompleted: result.batchesCompleted,
        batchesFailed: result.batchesFailed,
        successRate: result.batchesCompleted / (result.batchesCompleted + result.batchesFailed),
        processingRate: result.totalProcessed / (result.processingTime / 1000)
      }
    });
  }

  /**
   * Log job failed
   */
  logJobFailed(
    jobId: string,
    configurationId: number,
    projectId: number,
    error: Error,
    retryCount?: number
  ): void {
    this.error('Batch processing job failed', {
      jobId,
      configurationId,
      projectId,
      error,
      metadata: {
        action: 'job_failed',
        retryCount: retryCount || 0,
        errorName: error.name,
        errorMessage: error.message,
        stack: error.stack
      }
    });
  }

  /**
   * Log batch started
   */
  logBatchStarted(
    configurationId: number,
    projectId: number,
    batchNumber: number,
    totalBatches: number
  ): void {
    this.info('Batch processing started', {
      configurationId,
      projectId,
      batchNumber,
      totalBatches,
      metadata: { action: 'batch_started' }
    });
  }

  /**
   * Log batch completed
   */
  logBatchCompleted(
    configurationId: number,
    projectId: number,
    batchNumber: number,
    totalBatches: number,
    processedCount: number,
    matchedCount: number,
    processingTime: number
  ): void {
    this.info('Batch processing completed', {
      configurationId,
      projectId,
      batchNumber,
      totalBatches,
      processedCount,
      matchedCount,
      processingTime,
      metadata: {
        action: 'batch_completed',
        progressPercentage: (batchNumber / totalBatches) * 100,
        processingRate: processedCount / (processingTime / 1000)
      }
    });
  }

  /**
   * Log batch failed
   */
  logBatchFailed(
    configurationId: number,
    projectId: number,
    batchNumber: number,
    totalBatches: number,
    error: Error
  ): void {
    this.error('Batch processing failed', {
      configurationId,
      projectId,
      batchNumber,
      totalBatches,
      error,
      metadata: {
        action: 'batch_failed',
        progressPercentage: (batchNumber / totalBatches) * 100,
        errorName: error.name,
        errorMessage: error.message
      }
    });
  }

  /**
   * Log progress update
   */
  logProgressUpdate(progress: ProgressUpdate): void {
    this.info('Progress update', {
      configurationId: progress.configurationId,
      projectId: progress.projectId,
      batchNumber: progress.currentBatch,
      totalBatches: progress.totalBatches,
      processedCount: progress.processedCount,
      matchedCount: progress.matchedCount,
      metadata: {
        action: 'progress_update',
        progressPercentage: progress.progressPercentage,
        estimatedTimeRemaining: progress.estimatedTimeRemaining,
        processingRate: progress.processingRate
      }
    });
  }

  /**
   * Log system event
   */
  logSystemEvent(event: string, details?: Record<string, any>): void {
    this.info(`System event: ${event}`, {
      metadata: {
        action: 'system_event',
        event,
        ...details
      }
    });
  }

  /**
   * Log performance metrics
   */
  logPerformanceMetrics(metrics: {
    queueStats: any;
    redisStats?: any;
    databaseStats?: any;
    memoryUsage?: any;
    cpuUsage?: any;
  }): void {
    this.info('Performance metrics', {
      metadata: {
        action: 'performance_metrics',
        ...metrics
      }
    });
  }

  /**
   * Log configuration update
   */
  logConfigurationUpdate(
    configurationId: number,
    oldStatus: string,
    newStatus: string,
    details?: Record<string, any>
  ): void {
    this.info('Configuration status updated', {
      configurationId,
      metadata: {
        action: 'configuration_update',
        oldStatus,
        newStatus,
        ...details
      }
    });
  }

  /**
   * Log database operation
   */
  logDatabaseOperation(
    operation: string,
    table: string,
    recordCount: number,
    duration: number,
    configurationId?: number
  ): void {
    this.debug('Database operation', {
      configurationId,
      metadata: {
        action: 'database_operation',
        operation,
        table,
        recordCount,
        duration,
        recordsPerSecond: recordCount / (duration / 1000)
      }
    });
  }

  /**
   * Log queue operation
   */
  logQueueOperation(
    operation: string,
    jobId?: string,
    configurationId?: number,
    details?: Record<string, any>
  ): void {
    this.debug('Queue operation', {
      jobId,
      configurationId,
      metadata: {
        action: 'queue_operation',
        operation,
        ...details
      }
    });
  }

  /**
   * Format context for logging
   */
  private formatContext(context?: LogContext): Record<string, any> {
    if (!context) return {};

    const formatted: Record<string, any> = {};

    // Add standard fields
    if (context.jobId) formatted.jobId = context.jobId;
    if (context.configurationId) formatted.configurationId = context.configurationId;
    if (context.projectId) formatted.projectId = context.projectId;
    if (context.batchNumber) formatted.batchNumber = context.batchNumber;
    if (context.totalBatches) formatted.totalBatches = context.totalBatches;
    if (context.processedCount) formatted.processedCount = context.processedCount;
    if (context.matchedCount) formatted.matchedCount = context.matchedCount;
    if (context.processingTime) formatted.processingTime = context.processingTime;

    // Add error information
    if (context.error) {
      formatted.error = {
        name: context.error.name,
        message: context.error.message,
        stack: context.error.stack
      };
    }

    // Add metadata
    if (context.metadata) {
      formatted.metadata = context.metadata;
    }

    return formatted;
  }

  /**
   * Create a child logger with default context
   */
  child(defaultContext: LogContext): ChildLogger {
    return new ChildLogger(this, defaultContext);
  }

  /**
   * Get log statistics
   */
  async getLogStats(since?: Date): Promise<{
    totalLogs: number;
    errorLogs: number;
    warnLogs: number;
    infoLogs: number;
    debugLogs: number;
  }> {
    // This would typically query a log aggregation system
    // For now, return placeholder data
    return {
      totalLogs: 0,
      errorLogs: 0,
      warnLogs: 0,
      infoLogs: 0,
      debugLogs: 0
    };
  }
}

/**
 * Child Logger for maintaining context
 */
export class ChildLogger {
  private parent: BatchLogger;
  private defaultContext: LogContext;

  constructor(parent: BatchLogger, defaultContext: LogContext) {
    this.parent = parent;
    this.defaultContext = defaultContext;
  }

  private mergeContext(context?: LogContext): LogContext {
    return { ...this.defaultContext, ...context };
  }

  error(message: string, context?: LogContext): void {
    this.parent.error(message, this.mergeContext(context));
  }

  warn(message: string, context?: LogContext): void {
    this.parent.warn(message, this.mergeContext(context));
  }

  info(message: string, context?: LogContext): void {
    this.parent.info(message, this.mergeContext(context));
  }

  debug(message: string, context?: LogContext): void {
    this.parent.debug(message, this.mergeContext(context));
  }
}

// Export singleton instance
export const batchLogger = new BatchLogger({
  logLevel: (process.env.LOG_LEVEL as LogLevel) || LogLevel.INFO,
  enableConsole: process.env.NODE_ENV !== 'production',
  enableFile: true,
  logDirectory: process.env.LOG_DIRECTORY || './logs'
});

// Convenience functions
export function logJobStarted(jobId: string, configurationId: number, projectId: number): void {
  batchLogger.logJobStarted(jobId, configurationId, projectId);
}

export function logJobCompleted(
  jobId: string,
  configurationId: number,
  projectId: number,
  result: any
): void {
  batchLogger.logJobCompleted(jobId, configurationId, projectId, result);
}

export function logJobFailed(
  jobId: string,
  configurationId: number,
  projectId: number,
  error: Error,
  retryCount?: number
): void {
  batchLogger.logJobFailed(jobId, configurationId, projectId, error, retryCount);
}

export function logProgressUpdate(progress: ProgressUpdate): void {
  batchLogger.logProgressUpdate(progress);
}

export function logSystemEvent(event: string, details?: Record<string, any>): void {
  batchLogger.logSystemEvent(event, details);
}