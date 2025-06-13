import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Use node-postgres for better compatibility with robust error handling
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  // Connection pool settings to prevent crashes
  max: 20,                         // Maximum number of connections in the pool
  idleTimeoutMillis: 30000,        // Close idle clients after 30 seconds
  connectionTimeoutMillis: 5000,   // Error if no connection in 5 seconds
  keepAlive: true,                 // Keep connections alive
  keepAliveInitialDelayMillis: 0,  // Immediately send keep-alive packets
});

// Add error listener to prevent uncaught exceptions from crashing the process
pool.on('error', (err) => {
  console.error('🔥 Unexpected PostgreSQL error on idle client:', err);
  console.error('Connection will be automatically replaced by the pool');
});

// Add connection event logging for debugging
pool.on('connect', (client) => {
  console.log('✅ New PostgreSQL client connected');
});

pool.on('acquire', (client) => {
  console.log('🔄 PostgreSQL client acquired from pool');
});

pool.on('remove', (client) => {
  console.log('🗑️ PostgreSQL client removed from pool');
});

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  console.log('Received SIGTERM. Graceful shutdown starting...');
  await pool.end();
  console.log('PostgreSQL pool closed');
});

process.on('SIGINT', async () => {
  console.log('Received SIGINT. Graceful shutdown starting...');
  await pool.end();
  console.log('PostgreSQL pool closed');
});

export const db = drizzle(pool, { schema });