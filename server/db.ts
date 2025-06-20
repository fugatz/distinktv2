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
  ssl: false, // Disable SSL for Replit database
  // Optimized connection pool settings for Replit
  max: 10,                         // Lower connection count for Replit
  idleTimeoutMillis: 60000,        // Keep connections longer
  connectionTimeoutMillis: 10000,  // Longer timeout
  keepAlive: true,                 // Keep connections alive
  keepAliveInitialDelayMillis: 1000,  // Delay keep-alive packets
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