import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "@shared/schema";

// Initialize Neon database client
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

// Create a client instance
const sql = neon(databaseUrl);

// Create a drizzle instance using the client
export const db = drizzle(sql, { schema });

// No need to close the connection with neon - it's handled automatically
