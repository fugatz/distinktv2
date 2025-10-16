/**
 * TikTok API Client Wrapper
 * Handles auto-refresh, retry logic, and graceful error handling
 */

import { tikTokApi } from '../services/tiktok-api.js';
import { normalizeTikTokError, getErrorAction, formatErrorForLog } from './tiktok-errors.js';
import { db } from '../db.js';
import { tikTokOAuthTokens } from '../../shared/schema.js';
import { eq, and, desc } from 'drizzle-orm';

export type Tokens = {
  accessToken: string;
  refreshToken: string;
  accessExp: number;     // ms epoch
  refreshExp: number;    // ms epoch
};

/**
 * Execute a TikTok API operation with automatic token refresh and retry logic
 * 
 * @param userId - User/Creator ID for token lookup
 * @param dbGet - Function to retrieve tokens from database
 * @param dbSave - Function to save updated tokens to database
 * @param op - The actual TikTok API operation to execute
 * @returns Result from the TikTok API operation
 */
export async function withTikTok<T>(
  userId: number,
  dbGet: (userId: number) => Promise<Tokens>,
  dbSave: (userId: number, t: Tokens) => Promise<void>,
  op: (accessToken: string) => Promise<T>
): Promise<T> {
  const t = await dbGet(userId);

  // Proactive refresh when <10 min to expiry
  if (t.accessExp - Date.now() < 10 * 60 * 1000) {
    console.log(`🔄 [TIKTOK-CLIENT] Proactively refreshing token (expires soon)`);
    await refreshAndPersist(userId, t, dbSave);
  }

  try {
    return await op(t.accessToken);
  } catch (e: any) {
    const n = normalizeTikTokError(e);
    const action = getErrorAction(n);
    
    console.error(`❌ [TIKTOK-CLIENT] API error:`, formatErrorForLog(n));

    // Auto-refresh on auth errors
    if (action === 'refresh') {
      console.log(`🔄 [TIKTOK-CLIENT] Auto-refreshing token after auth error`);
      try {
        await refreshAndPersist(userId, t, dbSave);
        // Retry once with new token
        const t2 = await dbGet(userId);
        return await op(t2.accessToken);
      } catch (refreshErr: any) {
        const refreshNorm = normalizeTikTokError(refreshErr);
        console.error(`❌ [TIKTOK-CLIENT] Refresh failed:`, formatErrorForLog(refreshNorm));
        
        // Refresh failed - user needs to re-auth
        const err = new Error('TikTok session expired. Please reconnect your account.');
        (err as any).status = 401;
        (err as any).needsReauth = true;
        throw err;
      }
    }

    // Retry with backoff for rate limits / service issues
    if (action === 'retry' && n.retryAfterSec) {
      console.log(`⏳ [TIKTOK-CLIENT] Retrying after ${n.retryAfterSec}s...`);
      await delay(n.retryAfterSec * 1000);
      const t2 = await dbGet(userId);
      return await op(t2.accessToken);
    }

    // Re-authorization required
    if (action === 'reauth') {
      const err = new Error(
        `TikTok authorization issue: ${n.description ?? n.category ?? 'Please reconnect'}`
      );
      (err as any).status = 403;
      (err as any).needsReauth = true;
      throw err;
    }

    // Bubble error with clean message (include log_id for support)
    const err = new Error(
      `[TikTok ${n.status ?? '?'}] ${n.category ?? 'error'}: ${n.description ?? n.rawPreview ?? 'unknown'}`
      + (n.logId ? ` (log_id=${n.logId})` : '')
    );
    (err as any).status = n.status ?? 500;
    throw err;
  }
}

/**
 * Refresh access token and persist to database
 * Updates both access and refresh tokens (refresh token may change!)
 */
async function refreshAndPersist(
  userId: number,
  t: Tokens,
  dbSave: (userId: number, tok: Tokens) => Promise<void>
) {
  const r = await tikTokApi.refreshAccessToken(t.refreshToken);
  
  const updated: Tokens = {
    accessToken: r.access_token,
    refreshToken: r.refresh_token,  // Important: may change!
    accessExp: Date.now() + r.expires_in * 1000,
    refreshExp: Date.now() + r.refresh_expires_in * 1000
  };
  
  await dbSave(userId, updated);
  console.log(`✅ [TIKTOK-CLIENT] Tokens refreshed and persisted for user ${userId}`);
}

/**
 * Delay utility for retry logic
 */
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

/**
 * Database helper: Get tokens for a creator
 * Filters for active status and orders by ID descending to get latest token
 */
export async function dbGetTokens(creatorId: number): Promise<Tokens> {
  const [tokenRecord] = await db.select()
    .from(tikTokOAuthTokens)
    .where(and(
      eq(tikTokOAuthTokens.creatorId, creatorId),
      eq(tikTokOAuthTokens.connectionStatus, 'active')
    ))
    .orderBy(desc(tikTokOAuthTokens.id))
    .limit(1);

  if (!tokenRecord) {
    const err = new Error('TikTok account not connected');
    (err as any).status = 404;
    (err as any).needsConnection = true;
    throw err;
  }

  if (!tokenRecord.refreshToken) {
    const err = new Error('TikTok refresh token missing');
    (err as any).status = 401;
    (err as any).needsReauth = true;
    throw err;
  }

  return {
    accessToken: tokenRecord.accessToken,
    refreshToken: tokenRecord.refreshToken,
    accessExp: tokenRecord.expiresAt?.getTime() ?? Date.now(),
    // Refresh tokens typically last much longer than access tokens (30-90 days)
    refreshExp: (tokenRecord.expiresAt?.getTime() ?? Date.now()) + (90 * 24 * 60 * 60 * 1000)
  };
}

/**
 * Database helper: Save tokens for a creator
 * Maintains connectionStatus as 'active' and resets error counters
 */
export async function dbSaveTokens(creatorId: number, tokens: Tokens): Promise<void> {
  await db.update(tikTokOAuthTokens)
    .set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(tokens.accessExp),
      connectionStatus: 'active',
      lastRefreshedAt: new Date(),
      refreshAttempts: 0,
      lastErrorMessage: null,
      updatedAt: new Date()
    })
    .where(and(
      eq(tikTokOAuthTokens.creatorId, creatorId),
      eq(tikTokOAuthTokens.connectionStatus, 'active')
    ));
}
