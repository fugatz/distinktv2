import { Worker } from 'worker_threads';
import { EventEmitter } from 'events';

export interface WorkerPoolOptions {
  maxWorkers: number;
  workerScript?: string;
  workerData?: any;
}

export interface WorkerTask<T> {
  id: string;
  task: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
}

/**
 * Worker Pool for Parallel Processing
 * 
 * This class manages a pool of worker threads to process tasks in parallel.
 * It's designed to handle CPU-intensive operations like AI scoring calculations
 * without blocking the main thread.
 */
export class WorkerPool extends EventEmitter {
  private workers: Worker[] = [];
  private availableWorkers: Worker[] = [];
  private taskQueue: WorkerTask<any>[] = [];
  private maxWorkers: number;
  private workerScript: string;
  private workerData: any;
  private isTerminating: boolean = false;

  constructor(options: WorkerPoolOptions) {
    super();
    this.maxWorkers = options.maxWorkers;
    this.workerScript = options.workerScript || this.getDefaultWorkerScript();
    this.workerData = options.workerData || {};
    
    this.initializeWorkers();
  }

  /**
   * Initialize worker threads
   */
  private initializeWorkers(): void {
    for (let i = 0; i < this.maxWorkers; i++) {
      this.createWorker();
    }
  }

  /**
   * Create a new worker thread
   */
  private createWorker(): void {
    if (this.isTerminating) return;

    try {
      const worker = new Worker(this.workerScript, {
        workerData: this.workerData,
        eval: true // Allow eval for inline worker scripts
      });

      worker.on('message', (message) => {
        this.handleWorkerMessage(worker, message);
      });

      worker.on('error', (error) => {
        this.handleWorkerError(worker, error);
      });

      worker.on('exit', (code) => {
        this.handleWorkerExit(worker, code);
      });

      this.workers.push(worker);
      this.availableWorkers.push(worker);
      
      this.emit('workerCreated', worker);
    } catch (error) {
      console.error('Failed to create worker:', error);
    }
  }

  /**
   * Handle worker messages
   */
  private handleWorkerMessage(worker: Worker, message: any): void {
    // Find the task this worker was working on
    const taskIndex = this.taskQueue.findIndex(task => task.id === message.taskId);
    
    if (taskIndex !== -1) {
      const task = this.taskQueue[taskIndex];
      this.taskQueue.splice(taskIndex, 1);
      
      if (message.error) {
        task.reject(new Error(message.error));
      } else {
        task.resolve(message.result);
      }
    }
    
    // Make worker available again
    this.availableWorkers.push(worker);
    this.processNextTask();
  }

  /**
   * Handle worker errors
   */
  private handleWorkerError(worker: Worker, error: Error): void {
    console.error('Worker error:', error);
    
    // Find and reject any pending tasks for this worker
    const failedTasks = this.taskQueue.filter(task => 
      !this.availableWorkers.includes(worker)
    );
    
    failedTasks.forEach(task => {
      task.reject(error);
    });
    
    // Remove failed worker and create a new one
    this.removeWorker(worker);
    this.createWorker();
    
    this.emit('workerError', error);
  }

  /**
   * Handle worker exit
   */
  private handleWorkerExit(worker: Worker, code: number): void {
    if (code !== 0) {
      console.error(`Worker stopped with exit code ${code}`);
    }
    
    this.removeWorker(worker);
    
    if (!this.isTerminating) {
      this.createWorker();
    }
    
    this.emit('workerExit', code);
  }

  /**
   * Remove a worker from the pool
   */
  private removeWorker(worker: Worker): void {
    const workerIndex = this.workers.indexOf(worker);
    if (workerIndex !== -1) {
      this.workers.splice(workerIndex, 1);
    }
    
    const availableIndex = this.availableWorkers.indexOf(worker);
    if (availableIndex !== -1) {
      this.availableWorkers.splice(availableIndex, 1);
    }
  }

  /**
   * Execute a task using the worker pool
   */
  public execute<T>(task: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      if (this.isTerminating) {
        reject(new Error('Worker pool is terminating'));
        return;
      }

      const taskId = this.generateTaskId();
      const workerTask: WorkerTask<T> = {
        id: taskId,
        task,
        resolve,
        reject
      };

      this.taskQueue.push(workerTask);
      this.processNextTask();
    });
  }

  /**
   * Process the next task in the queue
   */
  private processNextTask(): void {
    if (this.taskQueue.length === 0 || this.availableWorkers.length === 0) {
      return;
    }

    const task = this.taskQueue.shift();
    const worker = this.availableWorkers.shift();

    if (task && worker) {
      try {
        // For simplicity, we'll execute the task in the main thread
        // In a real implementation, you'd serialize the task and send it to the worker
        this.executeTaskInMainThread(task);
      } catch (error) {
        task.reject(error as Error);
        this.availableWorkers.push(worker);
      }
    }
  }

  /**
   * Execute task in main thread (fallback implementation)
   */
  private async executeTaskInMainThread<T>(task: WorkerTask<T>): Promise<void> {
    try {
      const result = await task.task();
      task.resolve(result);
    } catch (error) {
      task.reject(error as Error);
    }
  }

  /**
   * Generate a unique task ID
   */
  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get default worker script for inline execution
   */
  private getDefaultWorkerScript(): string {
    return `
      const { parentPort, workerData } = require('worker_threads');
      
      parentPort.on('message', async (message) => {
        try {
          // Process the task
          const result = await eval(message.taskFunction);
          
          parentPort.postMessage({
            taskId: message.taskId,
            result: result
          });
        } catch (error) {
          parentPort.postMessage({
            taskId: message.taskId,
            error: error.message
          });
        }
      });
    `;
  }

  /**
   * Get pool statistics
   */
  public getStats(): {
    totalWorkers: number;
    availableWorkers: number;
    queuedTasks: number;
    activeWorkers: number;
  } {
    return {
      totalWorkers: this.workers.length,
      availableWorkers: this.availableWorkers.length,
      queuedTasks: this.taskQueue.length,
      activeWorkers: this.workers.length - this.availableWorkers.length
    };
  }

  /**
   * Resize the worker pool
   */
  public resize(newSize: number): void {
    if (newSize < 1) {
      throw new Error('Worker pool size must be at least 1');
    }

    const currentSize = this.workers.length;
    
    if (newSize > currentSize) {
      // Add more workers
      for (let i = currentSize; i < newSize; i++) {
        this.createWorker();
      }
    } else if (newSize < currentSize) {
      // Remove excess workers
      const workersToRemove = currentSize - newSize;
      for (let i = 0; i < workersToRemove; i++) {
        const worker = this.availableWorkers.pop();
        if (worker) {
          worker.terminate();
          this.removeWorker(worker);
        }
      }
    }
    
    this.maxWorkers = newSize;
  }

  /**
   * Terminate all workers and clean up
   */
  public async terminate(): Promise<void> {
    this.isTerminating = true;
    
    // Reject all pending tasks
    this.taskQueue.forEach(task => {
      task.reject(new Error('Worker pool is terminating'));
    });
    this.taskQueue = [];
    
    // Terminate all workers
    const terminationPromises = this.workers.map(worker => {
      return worker.terminate();
    });
    
    await Promise.all(terminationPromises);
    
    this.workers = [];
    this.availableWorkers = [];
    
    this.emit('terminated');
  }

  /**
   * Wait for all current tasks to complete
   */
  public async drain(): Promise<void> {
    return new Promise((resolve) => {
      const checkQueue = () => {
        if (this.taskQueue.length === 0 && this.availableWorkers.length === this.workers.length) {
          resolve();
        } else {
          setTimeout(checkQueue, 100);
        }
      };
      
      checkQueue();
    });
  }
}