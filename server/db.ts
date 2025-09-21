import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "../shared/schema";
import { dbWrapper } from './db-wrapper';

// Export singleton DatabaseWrapper
export { dbWrapper };

// Export function that returns fresh drizzle instances instead of cached ones
export function getDb() {
  // Always return a fresh drizzle instance using the current pool
  return drizzle(dbWrapper.getCurrentPool(), { schema });
}

// Export the wrapped db instance for backward compatibility, but ensure it returns fresh instances
export const db = getDb();