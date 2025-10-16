/**
 * Background job to refresh TikTok tokens before they expire
 * Prevents users from seeing 401 errors by proactively refreshing
 */

import { db } from '../db.js';
import { tikTokOAuthTokens } from '../../shared/schema.js';
import { tikTokApi } from '../services/tiktok-api.js';
import { sql } from 'drizzle-orm';

/**
 * Refresh tokens that are expiring soon
 * @param withinMinutes - Refresh tokens expiring within this many minutes (default: 15)
 */
export async function refreshExpiringTikTokTokens(withinMinutes: number = 15): Promise<void> {
  try {
    console.log(`🔄 [TIKTOK-CRON] Starting background token refresh (within ${withinMinutes} min)`);
    
    const now = new Date();
    const expiryThreshold = new Date(now.getTime() + withinMinutes * 60 * 1000);
    
    // Find tokens expiring soon
    const expiringTokens = await db.select()
      .from(tikTokOAuthTokens)
      .where(sql`${tikTokOAuthTokens.expiresAt} <= ${expiryThreshold} 
                 AND ${tikTokOAuthTokens.expiresAt} > ${now}
                 AND ${tikTokOAuthTokens.connectionStatus} = 'active'`)
      .limit(100); // Process in batches
    
    if (expiringTokens.length === 0) {
      console.log(`✅ [TIKTOK-CRON] No tokens need refresh`);
      return;
    }
    
    console.log(`📋 [TIKTOK-CRON] Found ${expiringTokens.length} tokens to refresh`);
    
    let successCount = 0;
    let failCount = 0;
    
    for (const token of expiringTokens) {
      try {
        if (!token.refreshToken) {
          console.warn(`⚠️ [TIKTOK-CRON] No refresh token for creator ${token.creatorId}, skipping`);
          failCount++;
          continue;
        }
        
        // Refresh the token
        const refreshed = await tikTokApi.refreshAccessToken(token.refreshToken);
        
        // Update database with new tokens
        await db.update(tikTokOAuthTokens)
          .set({
            accessToken: refreshed.access_token,
            refreshToken: refreshed.refresh_token, // May change!
            expiresAt: new Date(Date.now() + refreshed.expires_in * 1000),
            expiresIn: refreshed.expires_in,
            lastRefreshedAt: new Date(),
            refreshAttempts: 0, // Reset on success
            lastErrorMessage: null,
            updatedAt: new Date()
          })
          .where(sql`${tikTokOAuthTokens.id} = ${token.id}`);
        
        successCount++;
        console.log(`✅ [TIKTOK-CRON] Refreshed token for creator ${token.creatorId}`);
        
      } catch (err: any) {
        failCount++;
        console.error(`❌ [TIKTOK-CRON] Failed to refresh token for creator ${token.creatorId}:`, err.message);
        
        // Update error info (but don't mark as revoked - let user request handle that)
        await db.update(tikTokOAuthTokens)
          .set({
            refreshAttempts: sql`${tikTokOAuthTokens.refreshAttempts} + 1`,
            lastErrorMessage: err.message,
            updatedAt: new Date()
          })
          .where(sql`${tikTokOAuthTokens.id} = ${token.id}`);
      }
    }
    
    console.log(`🏁 [TIKTOK-CRON] Background refresh complete: ${successCount} success, ${failCount} failed`);
    
  } catch (error) {
    console.error(`❌ [TIKTOK-CRON] Background refresh job failed:`, error);
  }
}

/**
 * Start the background refresh scheduler
 * Runs every 5 minutes to check for expiring tokens
 */
export function startTikTokRefreshScheduler(): NodeJS.Timeout {
  console.log(`🚀 [TIKTOK-CRON] Starting TikTok token refresh scheduler (every 5 min)`);
  
  // Run immediately on startup
  refreshExpiringTikTokTokens(15).catch(err => 
    console.error('❌ [TIKTOK-CRON] Initial refresh failed:', err)
  );
  
  // Then run every 5 minutes
  return setInterval(() => {
    refreshExpiringTikTokTokens(15).catch(err => 
      console.error('❌ [TIKTOK-CRON] Scheduled refresh failed:', err)
    );
  }, 5 * 60 * 1000); // 5 minutes
}
