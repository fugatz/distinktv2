import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from "../shared/schema";

// Global singleton pool to prevent hot-reload leaks
declare global {
  var __globalPgPool__: Pool | undefined;
}

export class DatabaseWrapper {
  private pool: Pool;
  private isConnected = false;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
    }

    this.initializePool();
  }

  private initializePool() {
    // Use singleton pattern to prevent hot-reload from creating multiple pools
    if (!globalThis.__globalPgPool__) {
      console.log(`🔗 [db-init] Creating new singleton pool for process ${process.pid}`);
      
      this.pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL!.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
        application_name: `distinkt-dev:${process.pid}`, // Track by process ID
        max: 2,                         // Ultra-conservative for stability  
        min: 0,                         // No minimum connections to reduce load
        idleTimeoutMillis: 5000,        // Aggressive idle cleanup
        connectionTimeoutMillis: 3000,  // Very fast timeout to detect issues
        query_timeout: 30000,           // Reduced query timeout to 30s
        statement_timeout: 30000,       // Reduced statement timeout to 30s
        keepAlive: true,                // Enable keep-alive for stability
        keepAliveInitialDelayMillis: 10000,
        allowExitOnIdle: false,         // Prevent pool from closing when idle
      });

      globalThis.__globalPgPool__ = this.pool;
      this.attachEventHandlers();
    } else {
      console.log(`🔗 [db-init] Reusing existing singleton pool for process ${process.pid}`);
      this.pool = globalThis.__globalPgPool__;
      // Event handlers should already be attached to the singleton
    }
  }

  private attachEventHandlers() {
    this.pool.on('error', (err) => {
      console.error(`🚨 [pg-pool] pool error pid:${process.pid} code:${(err as any).code} message:${err.message}`);
      this.isConnected = false;
      
      // Handle specific connection termination errors
      if ((err as any).code === '57P01' || (err as any).code === '57P02' || (err as any).code === '57P03') {
        console.log('🔄 Connection terminated by administrator, reinitializing pool...');
        this.reinitializePool();
      } else {
        // For other errors, attempt reconnection after delay
        setTimeout(async () => {
          try {
            console.log('🔄 Attempting to reconnect to database...');
            await this.testConnection();
            console.log('✅ Database reconnection successful');
          } catch (reconnectError) {
            console.error('❌ Database reconnection failed:', reconnectError);
          }
        }, 5000);
      }
    });

    this.pool.on('connect', (client) => {
      this.isConnected = true;
      const backendPid = (client as any).processID;
      console.log(`🔗 [pg-pool] connect backend_pid:${backendPid} process_pid:${process.pid}`);
      
      // Set enhanced session timeouts and safety settings on each connection
      client.query(`
        SET statement_timeout = '30s';
        SET idle_in_transaction_session_timeout = '15s';
        SET lock_timeout = '5s';
      `).catch(err => {
        console.warn('⚠️ Failed to set session timeouts:', err.message);
      });
    });

    this.pool.on('acquire', (client) => {
      const backendPid = (client as any).processID;
      console.info(`📤 [pg-pool] acquire backend_pid:${backendPid}`);
    });

    this.pool.on('remove', (client) => {
      const backendPid = (client as any).processID;
      console.warn(`🗑️ [pg-pool] remove backend_pid:${backendPid}`);
    });
  }

  // Remove cached db getter - use getDb() function instead to get fresh instances
  get db() {
    // Always return a fresh drizzle instance to avoid using cached instances with ended pools
    return drizzle(this.pool, { schema });
  }

  // Expose current pool for fresh drizzle instances
  getCurrentPool() {
    return this.pool;
  }

  async testConnection(): Promise<boolean> {
    let retries = 3;
    while (retries > 0) {
      try {
        const client = await this.pool.connect();
        await client.query('SELECT 1');
        client.release();
        this.isConnected = true;
        return true;
      } catch (error) {
        retries--;
        console.error(`Database connection test failed (${3 - retries}/3):`, error);
        
        if (retries > 0) {
          console.log(`⏳ Retrying connection in 2 seconds...`);
          await new Promise(resolve => setTimeout(resolve, 2000));
        } else {
          this.isConnected = false;
          return false;
        }
      }
    }
    return false;
  }

  async reinitializePool() {
    try {
      console.log('🔄 Reinitializing database pool...');
      
      // Mark as disconnected immediately
      this.isConnected = false;
      
      // Store reference to old pool
      const oldPool = this.pool;
      
      // Clear the global singleton so initializePool creates a new one
      globalThis.__globalPgPool__ = undefined;
      
      // Create a new pool first
      this.initializePool();
      
      // Test the new connection before proceeding
      const connected = await this.testConnection();
      if (!connected) {
        throw new Error('Failed to establish connection with new pool');
      }
      
      // Only close old pool after new pool is verified working
      if (oldPool && oldPool !== this.pool) {
        try {
          // Wait for any ongoing operations to complete, then close synchronously
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Close old pool synchronously to avoid race conditions
          await oldPool.end();
          console.log('🗑️ Old database pool closed successfully');
        } catch (closeError) {
          // Log but don't fail reinitialization if old pool close fails
          console.warn('⚠️ Error closing old pool (non-critical):', closeError);
        }
      }
      
      console.log('✅ Database pool reinitialized successfully');
    } catch (error) {
      console.error('❌ Failed to reinitialize database pool:', error);
      this.isConnected = false;
      throw error; // Re-throw to allow retry logic to handle
    }
  }

  // Safe query wrapper that drains pool on fatal connection errors (dev-only)
  async safeExecute<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (err: any) {
      const fatalCodes = ["57P01", "57P02", "57P03", "08006", "08003"];
      
      if (fatalCodes.includes(err?.code)) {
        console.warn(`🚨 [db-safe] Fatal connection error code:${err.code}, draining singleton pool`);
        
        // Drain the singleton pool to force recreation
        try {
          if (globalThis.__globalPgPool__) {
            await globalThis.__globalPgPool__.end();
            globalThis.__globalPgPool__ = undefined;
            console.log('🗑️ Singleton pool drained and reset successfully');
          }
        } catch (drainError) {
          console.warn('⚠️ Error draining pool (non-critical):', drainError);
        }
      }
      
      throw err;
    }
  }

  // Emergency circuit breaker - avoid rapid retries when DB is completely down
  private dbFailureCount = 0;
  private lastFailureTime = 0;
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private readonly CIRCUIT_BREAKER_TIMEOUT = 30000; // 30 seconds

  isCircuitBreakerOpen(): boolean {
    const now = Date.now();
    
    // Reset circuit breaker after timeout
    if (now - this.lastFailureTime > this.CIRCUIT_BREAKER_TIMEOUT) {
      this.dbFailureCount = 0;
      return false;
    }
    
    return this.dbFailureCount >= this.CIRCUIT_BREAKER_THRESHOLD;
  }

  recordFailure(): void {
    this.dbFailureCount++;
    this.lastFailureTime = Date.now();
    console.warn(`🚨 [circuit-breaker] DB failure count: ${this.dbFailureCount}/${this.CIRCUIT_BREAKER_THRESHOLD}`);
  }

  resetCircuitBreaker(): void {
    this.dbFailureCount = 0;
    this.lastFailureTime = 0;
    console.log('✅ [circuit-breaker] Reset - database appears healthy');
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
    }
    this.isConnected = false;
  }

  getConnectionStatus() {
    return this.isConnected;
  }

  // Add method to execute operations with retry logic specifically for 57P01 errors and timeouts
  async executeWithRetry<T>(operation: () => Promise<T>, maxRetries = 3): Promise<T> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Ensure pool is connected before attempting operation
        if (!this.isConnected) {
          console.log('🔄 Pool not connected, waiting for connection...');
          await this.testConnection();
        }
        
        return await operation();
      } catch (error: any) {
        console.error(`❌ Database operation failed (attempt ${attempt}/${maxRetries}):`, error.message, 'Code:', error.code);
        
        // Check for pool-ended conditions and other retriable errors
        const poolEndedConditions = 
          error.message?.includes('Cannot use a pool after calling end') ||
          error.message?.includes('terminating connection due to administrator command') ||
          error.message?.includes('Pool has ended') ||
          error.message?.includes('pool is ending') ||
          error.message?.includes('pool.connect is not a function') ||
          (error.cause && String(error.cause).includes('Cannot use a pool after calling end'));

        const connectionErrors = 
          error.code === '57P01' || // Connection terminated
          error.code === '57P02' || // Connection terminated abnormally 
          error.code === '57P03' || // Connection terminated by admin
          error.code === 'ECONNRESET' ||
          error.code === 'ENOTFOUND' ||
          error.code === 'ETIMEDOUT' ||
          error.code === '08001' || // SQL client unable to establish connection
          error.code === '08003' || // Connection does not exist
          error.code === '08006' || // Connection failure
          error.message?.includes('connection terminated') ||
          error.message?.includes('Connection terminated') ||
          error.message?.includes('ECONNRESET');

        const timeoutErrors = 
          (error.message?.includes('timeout') && !error.message.includes('query'));

        const shouldRetry = poolEndedConditions || connectionErrors || timeoutErrors;
          
        // Don't retry for data integrity errors or query errors
        if (error.code === '23505' || error.code === '23503' || error.code === '42P01' || error.code === '42703') {
          throw error;
        }
        
        // Enhanced retry logic for undefined error codes
        if (error.code === undefined) {
          // If it's clearly a pool/connection issue, retry
          if (poolEndedConditions || error.message?.includes('connection terminated')) {
            console.log('🔄 Undefined error code but clear connection issue - will retry');
          } else {
            // For other undefined errors, still try once more in case it's transient
            if (attempt === 1) {
              console.log('🔄 Undefined error code, attempting one retry in case transient');
            } else {
              console.error('❌ Undefined error code without clear connection issue - not retrying further:', error.message);
              throw error;
            }
          }
        }
          
        if (shouldRetry && attempt < maxRetries) {
          console.log('🔄 Connection/timeout error, reinitializing pool for retry...');
          await this.reinitializePool();
          
          // Wait progressively longer for each retry
          const delay = Math.min(5000, 1000 * attempt * attempt); // Cap at 5 seconds
          await new Promise(resolve => setTimeout(resolve, delay));
        } else if (attempt === maxRetries) {
          throw new Error(`Database operation failed after ${maxRetries} attempts: ${error.message}`);
        } else {
          // Non-retryable error
          throw error;
        }
      }
    }
    throw new Error('Unexpected error in executeWithRetry');
  }
}

const dbWrapper = new DatabaseWrapper();
export const db = dbWrapper.db;
export { dbWrapper };