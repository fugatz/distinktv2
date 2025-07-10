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
      ssl: false,
      max: 5,                         // Maximum connections
      min: 1,                         // Minimum connections
      idleTimeoutMillis: 10000,       // Close idle connections after 10s
      connectionTimeoutMillis: 30000, // 30s to connect (increased from 5s)
      query_timeout: 30000,           // 30s query timeout
      statement_timeout: 30000,       // 30s statement timeout
      keepAlive: true,                // Enable keep-alive for stability
      keepAliveInitialDelayMillis: 10000,
    });

    this.pool.on('error', (err) => {
      console.error('PostgreSQL pool error:', err.message);
      this.isConnected = false;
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
    try {
      const client = await this.pool.connect();
      await client.query('SELECT 1');
      client.release();
      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      this.isConnected = false;
      return false;
    }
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