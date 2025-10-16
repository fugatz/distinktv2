/**
 * TikTok API Error Normalization
 * Standardizes error handling across all TikTok API calls
 */

export type TTError = {
  status?: number;
  category?: string;          // error
  description?: string;       // error_description
  logId?: string;             // log_id
  rawPreview?: string;
  retryAfterSec?: number;
};

/**
 * Normalize TikTok API errors into a consistent format
 * Extracts error, error_description, log_id from response
 * Maps HTTP status to actionable categories
 */
export function normalizeTikTokError(axErr: any): TTError {
  const out: TTError = {};
  out.status = axErr?.response?.status;

  const headers = axErr?.response?.headers || {};
  const ct = headers['content-type'] || headers['Content-Type'] || '';
  const data = axErr?.response?.data;

  // JSON body
  if (ct.includes('json') && data) {
    const body = typeof data === 'string' ? safeParse(data) : data;
    const err = body?.error || body?.data?.error || body?.message;
    const desc = body?.error_description || body?.data?.error_description || body?.description || body?.message;
    const logId = body?.log_id || body?.data?.log_id || body?.error?.log_id;

    out.category = typeof err === 'string' ? err : undefined;
    out.description = typeof desc === 'string' ? desc : undefined;
    out.logId = typeof logId === 'string' ? logId : undefined;
  } else if (data) {
    // HTML/text: keep a preview
    const raw = typeof data === 'string' ? data : JSON.stringify(data);
    out.rawPreview = raw.slice(0, 500);
  }

  const ra = headers['retry-after'];
  if (ra) out.retryAfterSec = /^\d+$/.test(String(ra)) ? Number(ra) : undefined;

  return out;
}

function safeParse(s: string) { 
  try { 
    return JSON.parse(s); 
  } catch { 
    return undefined; 
  } 
}

/**
 * Determine action based on TikTok error category
 */
export function getErrorAction(error: TTError): 'refresh' | 'retry' | 'reauth' | 'fail' {
  // Auth errors: try refresh once
  if (error.status === 401 || error.status === 403 || error.category === 'invalid_grant') {
    return 'refresh';
  }
  
  // Rate limit or service issues: retry with backoff
  if (error.status === 429 || error.status === 503 || error.category === 'temporarily_unavailable') {
    return 'retry';
  }
  
  // These require re-authorization
  if (error.category === 'invalid_scope' || error.category === 'access_denied' || error.category === 'unauthorized_client') {
    return 'reauth';
  }
  
  // Everything else: fail immediately
  return 'fail';
}

/**
 * Format error for logging with log_id for support
 */
export function formatErrorForLog(error: TTError): string {
  const parts = [
    `[TikTok ${error.status ?? '?'}]`,
    error.category ?? 'error',
    error.description ?? error.rawPreview ?? 'unknown'
  ];
  
  if (error.logId) {
    parts.push(`(log_id=${error.logId})`);
  }
  
  return parts.join(': ');
}
