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

    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('sslmode=require') ? { rejectUnauthorized: false } : false,
      max: 10,                        // Increased max connections
      min: 2,                         // Increased min connections
      idleTimeoutMillis: 30000,       // Increased idle timeout to 30s
      connectionTimeoutMillis: 60000, // Increased connection timeout to 60s
      query_timeout: 60000,           // Increased query timeout to 60s
      statement_timeout: 60000,       // Increased statement timeout to 60s
      keepAlive: true,                // Enable keep-alive for stability
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: false,         // Prevent pool from closing when idle
    });

    this.pool.on('error', (err) => {
      console.error('PostgreSQL pool error:', err.message);
      this.isConnected = false;
      
      // Don't attempt reconnection for termination errors - they're usually temporary
      if ((err as any).code !== '57P01') {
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
    if (!this._db) {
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

  async close() {
    await this.pool.end();
    this.isConnected = false;
  }

  getConnectionStatus() {
    return this.isConnected;
  }
}

const dbWrapper = new DatabaseWrapper();
export const db = dbWrapper.db;
export { dbWrapper };