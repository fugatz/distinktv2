import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, PoolClient } from 'pg';
import * as schema from "../shared/schema";

type PoolStamp = { 
  createdAt: string; 
  nodePid: number; 
  seq: number; 
  appName: string;
};

// Enhanced global singleton pool with stamping to prevent hot-reload leaks
declare global {
  var __PG_POOL__: Pool | undefined;
  var __PG_POOL_STAMP__: PoolStamp | undefined;
}

let poolSequence = 0;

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
    // Use enhanced singleton pattern with stamping to prevent hot-reload from creating multiple pools
    if (!globalThis.__PG_POOL__) {
      const stamp: PoolStamp = { 
        createdAt: new Date().toISOString(), 
        nodePid: process.pid, 
        seq: ++poolSequence,
        appName: `distinkt-dev:${process.pid}:${poolSequence}`
      };
      
      console.log(`🔗 [db-init] Creating singleton pool`, stamp);
      
      this.pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL!.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
        application_name: stamp.appName,
        max: 4,                         // Small pool to expose leaks quickly in dev
        min: 0,                         // No minimum connections to reduce load
        idleTimeoutMillis: 15000,       // Reap idle connections fast
        connectionTimeoutMillis: 5000,  // Fast connection timeout
        query_timeout: 30000,           // Query timeout
        statement_timeout: 30000,       // Statement timeout
        keepAlive: true,                // Enable keep-alive for stability
        keepAliveInitialDelayMillis: 10000,
        allowExitOnIdle: false,         // Prevent pool from closing when idle
      });

      globalThis.__PG_POOL__ = this.pool;
      globalThis.__PG_POOL_STAMP__ = stamp;
      this.attachEventHandlers();
    } else {
      console.log(`🔗 [db-init] Reusing existing singleton pool`, globalThis.__PG_POOL_STAMP__);
      this.pool = globalThis.__PG_POOL__;
      // Event handlers should already be attached to the singleton
    }
  }

  getPoolStamp(): PoolStamp | undefined {
    return globalThis.__PG_POOL_STAMP__;
  }

  // Never let long AI work "hold" a DB client - core pattern for stability
  async withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const pool = this.pool;
    const client = await pool.connect();
    const startTime = Date.now();
    
    try {
      // Ensure nothing runs forever at the session level
      await client.query("SET LOCAL statement_timeout = '30s'");
      const result = await fn(client);
      
      const holdTime = Date.now() - startTime;
      if (holdTime > 2000) {
        console.warn(`🐌 [db-hold] Client held for ${holdTime}ms - consider splitting operation`);
      }
      
      return result;
    } finally {
      client.release();
    }
  }

  // Safe transaction wrapper - keeps transactions short and fast
  async inTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    return this.withClient(async (client) => {
      await client.query("BEGIN");
      try {
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    });
  }

  private attachEventHandlers() {
    this.pool.on('error', (err) => {
      console.error(`🚨 [pg-pool] error code:${(err as any).code} message:${err.message}`);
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
      console.info(`🔗 [pg-pool] connect backend_pid:${backendPid} app:${process.pid}`);
      
      // Defensive per-session timeouts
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
      globalThis.__PG_POOL__ = undefined;
      globalThis.__PG_POOL_STAMP__ = undefined;
      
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
          if (globalThis.__PG_POOL__) {
            await globalThis.__PG_POOL__.end();
            globalThis.__PG_POOL__ = undefined;
            globalThis.__PG_POOL_STAMP__ = undefined;
            console.log('🗑️ Singleton pool drained and reset successfully');
          }
        } catch (drainError) {
          console.warn('⚠️ Error draining pool (non-critical):', drainError);
        }
      }
      
      throw err;
    }
  }

  // Enhanced circuit breaker - prevent cascade new pools during DB flaps
  private dbFailureCount = 0;
  private lastFailureTime = 0;
  private circuitOpen = false;
  private readonly CIRCUIT_BREAKER_THRESHOLD = 3; // Trip after 3 consecutive fails
  private readonly CIRCUIT_BREAKER_TIMEOUT = 3000; // 3 second cooldown

  isCircuitBreakerOpen(): boolean {
    const now = Date.now();
    
    // Test if we should transition from open to half-open
    if (this.circuitOpen && (now - this.lastFailureTime > this.CIRCUIT_BREAKER_TIMEOUT)) {
      this.circuitOpen = false;
      this.dbFailureCount = 0;
      console.log('🔄 [circuit-breaker] Half-open - testing database...');
      return false;
    }
    
    return this.circuitOpen;
  }

  // Wrap critical DB operations with circuit breaker
  async dbGuard<T>(operation: () => Promise<T>): Promise<T> {
    if (this.isCircuitBreakerOpen()) {
      throw new Error('DB_CIRCUIT_OPEN - Database temporarily unavailable');
    }

    try {
      const result = await operation();
      this.resetCircuitBreaker();
      return result;
    } catch (error: any) {
      const fatalCodes = ["57P01", "57P02", "57P03", "08006", "08003"];
      const isFatal = fatalCodes.includes(error?.code) || 
                     error?.message?.includes('terminat') ||
                     error?.message?.includes('connection');

      if (isFatal) {
        this.recordFailure();
        
        if (this.dbFailureCount >= this.CIRCUIT_BREAKER_THRESHOLD) {
          this.circuitOpen = true;
          console.warn(`🚨 [circuit-breaker] OPEN - ${this.dbFailureCount} failures, cooling down for ${this.CIRCUIT_BREAKER_TIMEOUT}ms`);
        }
      }

      throw error;
    }
  }

  private recordFailure(): void {
    this.dbFailureCount++;
    this.lastFailureTime = Date.now();
    console.warn(`🚨 [circuit-breaker] Failure count: ${this.dbFailureCount}/${this.CIRCUIT_BREAKER_THRESHOLD}`);
  }

  private resetCircuitBreaker(): void {
    if (this.dbFailureCount > 0) {
      console.log('✅ [circuit-breaker] Reset - database healthy');
      this.dbFailureCount = 0;
      this.circuitOpen = false;
    }
  }

  // Kill the race on "reconnect" - drain pool on fatal errors (expert recommendation #5)
  async drainPoolOnFatal(code?: string): Promise<void> {
    if (!code) return;
    
    const fatalCodes = ["57P01", "57P02", "57P03", "08006", "08003"];
    if (fatalCodes.includes(code)) {
      console.warn("[db-recover] Draining pool due to fatal error", { code });
      
      if (this.pool) {
        await this.pool.end();
      }
      
      // Clear singleton to force recreation
      globalThis.__PG_POOL__ = undefined;
      globalThis.__PG_POOL_STAMP__ = undefined;
      
      console.log("[db-recover] Pool drained, singleton cleared for recreation");
    }
  }

  // Enhanced query wrapper with fatal error recovery
  async queryWithRecovery<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await this.dbGuard(operation);
    } catch (error: any) {
      await this.drainPoolOnFatal(error?.code);
      throw error;
    }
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