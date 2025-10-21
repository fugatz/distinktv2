import { db } from '../db.js';
import { oauthStates } from '../../shared/schema.js';
import { lt } from 'drizzle-orm';

/**
 * Clean up expired OAuth states from database
 * Runs every 15 minutes to keep the oauth_states table tidy
 */
async function cleanupExpiredOAuthStates() {
  try {
    const now = new Date();
    
    // Delete all expired states
    const result = await db.delete(oauthStates)
      .where(lt(oauthStates.expiresAt, now));
    
    // Log cleanup if any states were deleted
    if (result.rowCount && result.rowCount > 0) {
      console.log(`🧹 [OAUTH-CLEANUP] Cleaned up ${result.rowCount} expired OAuth state(s)`);
    }
  } catch (error) {
    console.error('❌ [OAUTH-CLEANUP] Error cleaning up expired states:', error);
  }
}

/**
 * Start OAuth state cleanup scheduler
 * Runs cleanup every 15 minutes
 */
export function startOAuthCleanupScheduler() {
  console.log('🧹 Starting OAuth state cleanup scheduler (runs every 15 minutes)');
  
  // Run cleanup immediately on startup
  cleanupExpiredOAuthStates();
  
  // Schedule cleanup every 15 minutes
  setInterval(() => {
    cleanupExpiredOAuthStates();
  }, 15 * 60 * 1000); // 15 minutes in milliseconds
}
