import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from "../shared/schema";

export class DatabaseWrapper {
  private pool: Pool;
  private _db: ReturnType<typeof drizzle> | null = null;
  private isConnected = false;

  constructor() {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL must be set. Did you forget to provision a database?");
    }

    this.initializePool();
  }

  private initializePool() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL!.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
      max: 8,                         // Reduced max connections to prevent overwhelming the database
      min: 1,                         // Reduced min connections for resource efficiency
      idleTimeoutMillis: 20000,       // Reduced idle timeout to 20s
      connectionTimeoutMillis: 30000, // Reduced connection timeout to 30s
      query_timeout: 30000,           // Reduced query timeout to 30s
      statement_timeout: 30000,       // Reduced statement timeout to 30s
      keepAlive: true,                // Enable keep-alive for stability
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: false,         // Prevent pool from closing when idle
    });

    this.attachEventHandlers();
  }

  private attachEventHandlers() {
    this.pool.on('error', (err) => {
      console.error('PostgreSQL pool error:', err.message, 'Code:', (err as any).code);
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
      console.log('✅ New PostgreSQL client connected');
      
      // Set session timeouts on each connection
      client.query(`
        SET statement_timeout = '30s';
        SET idle_in_transaction_session_timeout = '30s';
      `).catch(err => {
        console.warn('⚠️ Failed to set session timeouts:', err.message);
      });
    });
  }

  get db() {
    if (!this._db || !this.isConnected) {
      this._db = drizzle(this.pool, { schema });
    }
    return this._db;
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
      
      // Reset Drizzle instance before closing pool
      this._db = null;
      
      // Close the existing pool
      if (this.pool) {
        try {
          await this.pool.end();
        } catch (closeError) {
          console.warn('⚠️ Error closing pool:', closeError);
        }
      }
      
      // Create a new pool
      this.initializePool();
      
      // Test the new connection
      await this.testConnection();
      
      // Force recreation of Drizzle instance with new pool
      this._db = null;
      
      console.log('✅ Database pool reinitialized successfully');
    } catch (error) {
      console.error('❌ Failed to reinitialize database pool:', error);
      this.isConnected = false;
      this._db = null;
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
        
        // Handle timeouts and connection termination errors
        const shouldRetry = 
          error.code === '57P01' || // Connection terminated
          error.code === '57P02' || // Connection terminated abnormally 
          error.code === '57P03' || // Connection terminated by admin
          error.code === undefined || // Query timeout/connection timeout
          error.code === 'ECONNRESET' ||
          error.code === 'ENOTFOUND' ||
          error.code === 'ETIMEDOUT' ||
          error.message?.includes('timeout') ||
          error.message?.includes('connection') ||
          error.message?.includes('ECONNRESET');
          
        if (shouldRetry) {
          console.log('🔄 Connection/timeout error, reinitializing pool for retry...');
          await this.reinitializePool();
        }
        
        // Don't retry for data integrity errors
        if (error.code === '23505' || error.code === '23503') { // Unique constraint or foreign key violations
          throw error;
        }
        
        if (attempt === maxRetries) {
          throw new Error(`Database operation failed after ${maxRetries} attempts: ${error.message}`);
        }
        
        // Exponential backoff with longer delays for connection issues
        const delay = shouldRetry ? 2000 * attempt : 1000 * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    throw new Error('Unexpected error in executeWithRetry');
  }
}

const dbWrapper = new DatabaseWrapper();
export const db = dbWrapper.db;
export { dbWrapper };