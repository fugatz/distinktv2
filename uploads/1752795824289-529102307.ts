import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { BatchProcessingService } from './batch-processing-service';
import { BatchScheduler } from './batch-scheduler';
import { BatchLogger } from './batch-logger';

// Mock Redis
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    ping: jest.fn().mockResolvedValue('PONG'),
    quit: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
    lazyConnect: true
  }));
});

// Mock Bull
jest.mock('bull', () => {
  return jest.fn().mockImplementation(() => ({
    add: jest.fn(),
    process: jest.fn(),
    on: jest.fn(),
    getWaiting: jest.fn().mockResolvedValue([]),
    getActive: jest.fn().mockResolvedValue([]),
    getCompleted: jest.fn().mockResolvedValue([]),
    getFailed: jest.fn().mockResolvedValue([]),
    getDelayed: jest.fn().mockResolvedValue([]),
    getPaused: jest.fn().mockResolvedValue([]),
    getJob: jest.fn(),
    clean: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
    isReady: jest.fn().mockResolvedValue(true),
    close: jest.fn().mockResolvedValue(undefined)
  }));
});

// Mock the database
jest.mock('./db', () => ({
  db: {
    select: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    transaction: jest.fn()
  }
}));

// Mock the AI enhanced matcher
jest.mock('./ai-enhanced-matching', () => ({
  aiEnhancedMatcher: {
    processProject: jest.fn()
  }
}));

// Mock drizzle-orm
jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  sql: jest.fn()
}));

// Mock the schema
jest.mock('./schema', () => ({
  aiMatchingConfigurations: {},
  projectMetrics: {}
}));

// Mock node-cron
jest.mock('node-cron', () => ({
  schedule: jest.fn().mockReturnValue({
    stop: jest.fn()
  })
}));

describe('BatchProcessingService', () => {
  let service: BatchProcessingService;
  let mockDb: any;
  let mockAiEnhancedMatcher: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Get mocked modules
    mockDb = require('./db').db;
    mockAiEnhancedMatcher = require('./ai-enhanced-matching').aiEnhancedMatcher;
    
    // Create service instance
    service = new BatchProcessingService({
      redis: {
        host: 'localhost',
        port: 6379,
        db: 0
      },
      queue: {
        name: 'test-queue',
        concurrency: 1,
        removeOnComplete: 10,
        removeOnFail: 5
      },
      workers: {
        maxConcurrency: 1,
        stalledInterval: 30000,
        maxStalledCount: 3
      },
      retry: {
        attempts: 2,
        backoff: {
          type: 'exponential',
          delay: 1000
        }
      }
    });
  });

  afterEach(async () => {
    await service.shutdown();
  });

  describe('Job Management', () => {
    it('should add a job to the queue', async () => {
      const mockJob = { id: 'test-job-1', data: {} };
      const mockQueue = service['queue'];
      mockQueue.add = jest.fn().mockResolvedValue(mockJob);

      const job = await service.addJob(1, 123, 20, 0.85, 5);

      expect(mockQueue.add).toHaveBeenCalledWith(
        {
          configurationId: 1,
          projectId: 123,
          batchSize: 20,
          minMatchScore: 0.85,
          maxBatches: 5,
          retryCount: 0
        },
        expect.objectContaining({
          jobId: 'matching-123-1'
        })
      );
      expect(job).toBe(mockJob);
    });

    it('should get queue statistics', async () => {
      const mockQueue = service['queue'];
      mockQueue.getWaiting = jest.fn().mockResolvedValue([1, 2, 3]);
      mockQueue.getActive = jest.fn().mockResolvedValue([1, 2]);
      mockQueue.getCompleted = jest.fn().mockResolvedValue([1, 2, 3, 4, 5]);
      mockQueue.getFailed = jest.fn().mockResolvedValue([1]);
      mockQueue.getDelayed = jest.fn().mockResolvedValue([]);
      mockQueue.getPaused = jest.fn().mockResolvedValue([]);

      const stats = await service.getQueueStats();

      expect(stats).toEqual({
        waiting: 3,
        active: 2,
        completed: 5,
        failed: 1,
        delayed: 0,
        paused: 0
      });
    });

    it('should cancel a job', async () => {
      const mockJob = {
        id: 'test-job-1',
        remove: jest.fn().mockResolvedValue(undefined)
      };
      const mockQueue = service['queue'];
      mockQueue.getJob = jest.fn().mockResolvedValue(mockJob);

      await service.cancelJob('test-job-1');

      expect(mockQueue.getJob).toHaveBeenCalledWith('test-job-1');
      expect(mockJob.remove).toHaveBeenCalled();
    });

    it('should pause and resume the queue', async () => {
      const mockQueue = service['queue'];
      mockQueue.pause = jest.fn().mockResolvedValue(undefined);
      mockQueue.resume = jest.fn().mockResolvedValue(undefined);

      await service.pauseQueue();
      expect(mockQueue.pause).toHaveBeenCalled();

      await service.resumeQueue();
      expect(mockQueue.resume).toHaveBeenCalled();
    });
  });

  describe('Job Processing', () => {
    it('should process a job successfully', async () => {
      // Mock database operations
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 123,
            batchSize: 20,
            minMatchScore: '0.85'
          }])
        })
      });

      mockDb.update.mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined)
        })
      });

      mockDb.insert.mockReturnValue({
        values: jest.fn().mockResolvedValue(undefined)
      });

      // Mock AI enhanced matcher
      mockAiEnhancedMatcher.processProject.mockResolvedValue({
        totalMatched: 15,
        totalProcessed: 100,
        processingTime: 5000,
        batchInfo: {
          totalBatches: 5,
          completedBatches: 5,
          failedBatches: 0
        }
      });

      // Mock job
      const mockJob = {
        id: 'test-job-1',
        data: {
          configurationId: 1,
          projectId: 123,
          batchSize: 20,
          minMatchScore: 0.85,
          maxBatches: 5
        },
        progress: jest.fn().mockResolvedValue(undefined)
      };

      const result = await service['processJob'](mockJob as any);

      expect(result).toEqual({
        totalMatched: 15,
        totalProcessed: 100,
        processingTime: expect.any(Number),
        batchesCompleted: 5,
        batchesFailed: 0
      });

      expect(mockJob.progress).toHaveBeenCalledWith(0);
      expect(mockJob.progress).toHaveBeenCalledWith(50);
      expect(mockJob.progress).toHaveBeenCalledWith(75);
      expect(mockJob.progress).toHaveBeenCalledWith(100);
    });

    it('should handle job processing errors', async () => {
      // Mock database operations
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 1,
            projectId: 123,
            batchSize: 20,
            minMatchScore: '0.85'
          }])
        })
      });

      mockDb.update.mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined)
        })
      });

      // Mock AI enhanced matcher to throw error
      mockAiEnhancedMatcher.processProject.mockRejectedValue(new Error('Processing failed'));

      // Mock job
      const mockJob = {
        id: 'test-job-1',
        data: {
          configurationId: 1,
          projectId: 123,
          batchSize: 20,
          minMatchScore: 0.85,
          maxBatches: 5
        },
        progress: jest.fn().mockResolvedValue(undefined)
      };

      await expect(service['processJob'](mockJob as any)).rejects.toThrow('Processing failed');
    });

    it('should handle missing configuration', async () => {
      // Mock database operations - no configuration found
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No configuration found
        })
      });

      // Mock job
      const mockJob = {
        id: 'test-job-1',
        data: {
          configurationId: 999,
          projectId: 123,
          batchSize: 20,
          minMatchScore: 0.85,
          maxBatches: 5
        },
        progress: jest.fn().mockResolvedValue(undefined)
      };

      await expect(service['processJob'](mockJob as any)).rejects.toThrow('Configuration 999 not found');
    });
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const mockRedis = service['redis'];
      mockRedis.ping = jest.fn().mockResolvedValue('PONG');

      const mockQueue = service['queue'];
      mockQueue.isReady = jest.fn().mockResolvedValue(true);
      mockQueue.getWaiting = jest.fn().mockResolvedValue([]);
      mockQueue.getActive = jest.fn().mockResolvedValue([]);
      mockQueue.getCompleted = jest.fn().mockResolvedValue([]);
      mockQueue.getFailed = jest.fn().mockResolvedValue([]);
      mockQueue.getDelayed = jest.fn().mockResolvedValue([]);
      mockQueue.getPaused = jest.fn().mockResolvedValue([]);

      const health = await service.healthCheck();

      expect(health.redis).toBe(true);
      expect(health.queue).toBe(true);
      expect(health.stats).toBeDefined();
    });

    it('should return unhealthy status on error', async () => {
      const mockRedis = service['redis'];
      mockRedis.ping = jest.fn().mockRejectedValue(new Error('Redis down'));

      const health = await service.healthCheck();

      expect(health.redis).toBe(false);
      expect(health.queue).toBe(false);
      expect(health.stats).toBe(null);
    });
  });

  describe('Cleanup Operations', () => {
    it('should clean completed jobs', async () => {
      const mockQueue = service['queue'];
      mockQueue.clean = jest.fn().mockResolvedValue(undefined);

      await service.cleanCompletedJobs(3600000); // 1 hour

      expect(mockQueue.clean).toHaveBeenCalledWith(3600000, 'completed');
    });

    it('should clean failed jobs', async () => {
      const mockQueue = service['queue'];
      mockQueue.clean = jest.fn().mockResolvedValue(undefined);

      await service.cleanFailedJobs(7 * 24 * 60 * 60 * 1000); // 7 days

      expect(mockQueue.clean).toHaveBeenCalledWith(7 * 24 * 60 * 60 * 1000, 'failed');
    });
  });
});

describe('BatchScheduler', () => {
  let scheduler: BatchScheduler;
  let mockDb: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Get mocked modules
    mockDb = require('./db').db;
    
    // Create scheduler instance
    scheduler = new BatchScheduler({
      interval: 1000,
      maxRetries: 2,
      retryDelay: 1000,
      batchSize: 5,
      enableCronScheduling: false
    });
  });

  afterEach(async () => {
    await scheduler.stop();
  });

  describe('Configuration Scanning', () => {
    it('should scan and process pending configurations', async () => {
      // Mock database query
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([
              {
                id: 1,
                projectId: 123,
                batchSize: 20,
                minMatchScore: '0.85',
                maxBatches: 5,
                status: 'pending',
                createdAt: new Date()
              }
            ])
          })
        })
      });

      // Mock configuration update
      mockDb.update.mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined)
        })
      });

      // Mock batch processing service
      const mockBatchService = require('./batch-processing-service').batchProcessingService;
      mockBatchService.addJob = jest.fn().mockResolvedValue({ id: 'test-job-1' });

      await scheduler['scanConfigurations']();

      expect(mockBatchService.addJob).toHaveBeenCalledWith(
        1, 123, 20, 0.85, 5, expect.any(Object)
      );
    });

    it('should skip invalid configurations', async () => {
      // Mock database query with invalid configuration
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([
              {
                id: 1,
                projectId: 123,
                batchSize: -1, // Invalid batch size
                minMatchScore: '0.85',
                maxBatches: 5,
                status: 'pending',
                createdAt: new Date()
              }
            ])
          })
        })
      });

      // Mock batch processing service
      const mockBatchService = require('./batch-processing-service').batchProcessingService;
      mockBatchService.addJob = jest.fn();

      await scheduler['scanConfigurations']();

      expect(mockBatchService.addJob).not.toHaveBeenCalled();
    });

    it('should handle database errors during scanning', async () => {
      // Mock database query to throw error
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockRejectedValue(new Error('Database error'))
          })
        })
      });

      // Should not throw error - should handle gracefully
      await expect(scheduler['scanConfigurations']()).resolves.not.toThrow();
    });
  });

  describe('Configuration Validation', () => {
    it('should validate valid configuration', () => {
      const validConfig = {
        id: 1,
        projectId: 123,
        batchSize: 20,
        minMatchScore: '0.85',
        maxBatches: 5
      };

      const isValid = scheduler['validateConfiguration'](validConfig);
      expect(isValid).toBe(true);
    });

    it('should reject configuration with missing fields', () => {
      const invalidConfig = {
        id: 1,
        projectId: 123,
        // Missing batchSize
        minMatchScore: '0.85',
        maxBatches: 5
      };

      const isValid = scheduler['validateConfiguration'](invalidConfig);
      expect(isValid).toBe(false);
    });

    it('should reject configuration with invalid batch size', () => {
      const invalidConfig = {
        id: 1,
        projectId: 123,
        batchSize: 0,
        minMatchScore: '0.85',
        maxBatches: 5
      };

      const isValid = scheduler['validateConfiguration'](invalidConfig);
      expect(isValid).toBe(false);
    });

    it('should reject configuration with invalid match score', () => {
      const invalidConfig = {
        id: 1,
        projectId: 123,
        batchSize: 20,
        minMatchScore: '1.5', // Invalid score > 1
        maxBatches: 5
      };

      const isValid = scheduler['validateConfiguration'](invalidConfig);
      expect(isValid).toBe(false);
    });
  });

  describe('Priority Calculation', () => {
    it('should calculate higher priority for smaller batch sizes', () => {
      const smallBatchConfig = {
        id: 1,
        batchSize: 5,
        createdAt: new Date()
      };

      const largeBatchConfig = {
        id: 2,
        batchSize: 100,
        createdAt: new Date()
      };

      const smallBatchPriority = scheduler['calculateJobPriority'](smallBatchConfig);
      const largeBatchPriority = scheduler['calculateJobPriority'](largeBatchConfig);

      expect(smallBatchPriority).toBeGreaterThan(largeBatchPriority);
    });

    it('should calculate higher priority for recent configurations', () => {
      const recentConfig = {
        id: 1,
        batchSize: 20,
        createdAt: new Date() // Recent
      };

      const oldConfig = {
        id: 2,
        batchSize: 20,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      };

      const recentPriority = scheduler['calculateJobPriority'](recentConfig);
      const oldPriority = scheduler['calculateJobPriority'](oldConfig);

      expect(recentPriority).toBeGreaterThan(oldPriority);
    });
  });

  describe('Retry Failed Configurations', () => {
    it('should retry failed configurations', async () => {
      // Mock database query for failed configurations
      mockDb.select.mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            orderBy: jest.fn().mockResolvedValue([
              {
                id: 1,
                projectId: 123,
                status: 'failed',
                updatedAt: new Date()
              }
            ])
          })
        })
      });

      // Mock configuration update
      mockDb.update.mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(undefined)
        })
      });

      await scheduler.retryFailedConfigurations();

      expect(mockDb.update).toHaveBeenCalled();
    });
  });

  describe('Scheduler Lifecycle', () => {
    it('should start and stop scheduler', async () => {
      await scheduler.start();
      expect(scheduler.getStats().isRunning).toBe(true);

      await scheduler.stop();
      expect(scheduler.getStats().isRunning).toBe(false);
    });

    it('should handle multiple start calls', async () => {
      await scheduler.start();
      await scheduler.start(); // Should not throw error

      expect(scheduler.getStats().isRunning).toBe(true);
    });

    it('should handle multiple stop calls', async () => {
      await scheduler.start();
      await scheduler.stop();
      await scheduler.stop(); // Should not throw error

      expect(scheduler.getStats().isRunning).toBe(false);
    });
  });
});

describe('BatchLogger', () => {
  let logger: BatchLogger;

  beforeEach(() => {
    logger = new BatchLogger({
      logLevel: 'info',
      enableConsole: false,
      enableFile: false
    });
  });

  describe('Logging Methods', () => {
    it('should log job started event', () => {
      const logSpy = jest.spyOn(logger['logger'], 'info');

      logger.logJobStarted('job-123', 1, 456);

      expect(logSpy).toHaveBeenCalledWith(
        'Batch processing job started',
        expect.objectContaining({
          jobId: 'job-123',
          configurationId: 1,
          projectId: 456
        })
      );
    });

    it('should log job completed event', () => {
      const logSpy = jest.spyOn(logger['logger'], 'info');

      const result = {
        totalMatched: 15,
        totalProcessed: 100,
        processingTime: 5000,
        batchesCompleted: 5,
        batchesFailed: 0
      };

      logger.logJobCompleted('job-123', 1, 456, result);

      expect(logSpy).toHaveBeenCalledWith(
        'Batch processing job completed',
        expect.objectContaining({
          jobId: 'job-123',
          configurationId: 1,
          projectId: 456,
          processedCount: 100,
          matchedCount: 15,
          processingTime: 5000
        })
      );
    });

    it('should log job failed event', () => {
      const logSpy = jest.spyOn(logger['logger'], 'error');
      const error = new Error('Test error');

      logger.logJobFailed('job-123', 1, 456, error, 2);

      expect(logSpy).toHaveBeenCalledWith(
        'Batch processing job failed',
        expect.objectContaining({
          jobId: 'job-123',
          configurationId: 1,
          projectId: 456,
          error: expect.objectContaining({
            name: 'Error',
            message: 'Test error'
          })
        })
      );
    });

    it('should log progress update', () => {
      const logSpy = jest.spyOn(logger['logger'], 'info');

      const progress = {
        configurationId: 1,
        projectId: 456,
        currentBatch: 3,
        totalBatches: 5,
        processedCount: 60,
        matchedCount: 12,
        progressPercentage: 60,
        estimatedTimeRemaining: 2000,
        processingRate: 30
      };

      logger.logProgressUpdate(progress);

      expect(logSpy).toHaveBeenCalledWith(
        'Progress update',
        expect.objectContaining({
          configurationId: 1,
          projectId: 456,
          batchNumber: 3,
          totalBatches: 5,
          processedCount: 60,
          matchedCount: 12
        })
      );
    });
  });

  describe('Child Logger', () => {
    it('should create child logger with default context', () => {
      const childLogger = logger.child({
        configurationId: 1,
        projectId: 456
      });

      const logSpy = jest.spyOn(logger['logger'], 'info');

      childLogger.info('Test message', { batchNumber: 3 });

      expect(logSpy).toHaveBeenCalledWith(
        'Test message',
        expect.objectContaining({
          configurationId: 1,
          projectId: 456,
          batchNumber: 3
        })
      );
    });

    it('should merge context correctly', () => {
      const childLogger = logger.child({
        configurationId: 1,
        projectId: 456
      });

      const logSpy = jest.spyOn(logger['logger'], 'info');

      childLogger.info('Test message', {
        configurationId: 2, // Should override default
        batchNumber: 3
      });

      expect(logSpy).toHaveBeenCalledWith(
        'Test message',
        expect.objectContaining({
          configurationId: 2, // Overridden value
          projectId: 456, // Default value
          batchNumber: 3 // New value
        })
      );
    });
  });
});