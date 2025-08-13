// oauth-errors.ts
export type OAuthError = {
  provider: "tiktok" | "google" | "apple";
  kind:
    | "sandbox_block"
    | "config_mismatch"      // redirect/client_key/client_secret/PKCE
    | "token_exchange_fail"
    | "state_pkce_invalid"
    | "network_retryable"
    | "rate_limited"
    | "access_denied"
    | "unknown";
  cause: string;             // short, dev-facing
  hint?: string;             // concrete next step
  http?: { status: number };
  rawCode?: string;          // Provider error or subcode (redacted safe)
  corrId?: string;           // correlation ID for tracing
};

export function normalizeTikTokError(respOrErr: any, corrId?: string): OAuthError {
  // Handle network-level failures first (Status: 0 cases)
  const status = respOrErr?.response?.status ?? respOrErr?.status ?? 0;
  
  // Check for network failures specifically - often indicates sandbox restrictions
  if (status === 0 || respOrErr?.message?.includes('Network failure')) {
    return {
      provider: "tiktok", kind: "sandbox_block", corrId,
      cause: "TikTok Login Kit requires app approval",
      hint: "Login Kit doesn't work in sandbox mode. Submit your TikTok app for production review and approval."
    };
  }
  
  const rawData = respOrErr?.response?.data ?? respOrErr?.data ?? {};
  
  // TikTok has multiple error schemas - normalize all variants:
  // 1. Login Kit/OAuth: { error, error_description, log_id }
  // 2. API v2 general: { code, message, log_id }
  // 3. Wrapped variants: { data: { error: {...} } }
  // 4. SDK variants: { error: { code, message } }
  
  const data = rawData?.data ?? rawData; // Handle wrapped responses
  
  // Extract error code from all known patterns
  const code = 
    data?.error ??                    // OAuth direct: { error: "invalid_grant" }
    data?.error?.code ??              // Nested: { error: { code: "..." } }
    data?.code ??                     // API v2: { code: "..." }
    data?.err_code ??                 // Alternative: { err_code: "..." }
    data?.error_code ??               // Alternative: { error_code: "..." }
    respOrErr?.error;                 // Top-level from query params
  
  // Extract message from all known patterns  
  const message = 
    data?.error_description ??        // OAuth: { error_description: "..." }
    data?.message ??                  // API v2: { message: "..." }
    data?.error?.message ??           // Nested: { error: { message: "..." } }
    data?.error_message ??            // Alternative: { error_message: "..." }
    respOrErr?.error_description;     // Top-level from query params
  
  // Extract log_id for TikTok support tracing
  const logId = data?.log_id ?? data?.logId ?? data?.request_id;

  if (status === 429) return {
    provider: "tiktok", kind: "rate_limited", http: { status }, corrId,
    cause: "Rate limited by TikTok",
    hint: "Back off and retry with exponential delay."
  };

  // Sandbox-ish signals you might see—tune to real payloads you capture
  if (String(code).includes("sandbox") || String(message).includes("sandbox") || data?.message?.includes("sandbox")) return {
    provider: "tiktok", kind: "sandbox_block", http: { status }, corrId,
    cause: "Sandbox restriction",
    hint: "Use sandbox-approved account or switch to live app."
  };

  // Check for more TikTok-specific errors based on actual API responses
  if (code === "invalid_client_secret" || code === "client_secret_invalid") return {
    provider: "tiktok", kind: "config_mismatch", http: { status }, corrId,
    cause: "Invalid client secret",
    hint: "Check TIKTOK_CLIENT_SECRET environment variable."
  };

  if (code === "invalid_client_key" || code === "client_key_invalid") return {
    provider: "tiktok", kind: "config_mismatch", http: { status }, corrId,
    cause: "Invalid client key",
    hint: "Check TIKTOK_CLIENT_KEY environment variable."
  };

  if (code === "redirect_uri_mismatch" || String(message).includes("redirect_uri")) return {
    provider: "tiktok", kind: "config_mismatch", http: { status }, corrId,
    cause: "Redirect URI mismatch",
    hint: "Redirect URI must exactly match TikTok app configuration."
  };

  // Additional TikTok-specific error patterns
  if (code === "unsupported_response_type" || code === "invalid_scope") return {
    provider: "tiktok", kind: "config_mismatch", http: { status }, corrId,
    cause: "Invalid OAuth configuration",
    hint: "Check response_type and scope parameters in auth request."
  };

  if (String(message).includes("Invalid authorization code") || code === "code_expired") return {
    provider: "tiktok", kind: "token_exchange_fail", http: { status }, corrId,
    cause: "Authorization code expired or invalid",
    hint: "Code may have been used already or expired. Try fresh login."
  };

  if (String(message).includes("application not approved") || String(message).includes("sandbox")) return {
    provider: "tiktok", kind: "sandbox_block", http: { status }, corrId,
    cause: "App not approved for production",
    hint: "TikTok app is in sandbox mode. Contact TikTok for approval."
  };

  // Classic config issues
  if (code === "invalid_client" || code === "unauthorized_client") return {
    provider: "tiktok", kind: "config_mismatch", http: { status }, corrId,
    cause: "Client key/secret or redirect mismatch",
    hint: "Ensure redirect_uri exactly matches console and PKCE/confidential mode."
  };

  if (code === "invalid_grant" || code === "invalid_request") return {
    provider: "tiktok", kind: "token_exchange_fail", http: { status }, corrId,
    cause: "Auth code expired/used or missing code_verifier",
    hint: "Use fresh code; include code_verifier; check time skew."
  };

  // Network timeouts/5xx should be retryable
  if (status >= 500 || respOrErr?.code === "ECONNRESET" || respOrErr?.code === "ETIMEDOUT") return {
    provider: "tiktok", kind: "network_retryable", http: { status }, corrId,
    cause: "Network/5xx during exchange",
    hint: "Retry with jitter (max 3)."
  };

  // User explicitly denied access
  if (code === "access_denied" || respOrErr?.error === "access_denied") return {
    provider: "tiktok", kind: "access_denied", http: { status }, corrId,
    cause: "User denied authorization",
    hint: "User cancelled TikTok login flow."
  };

  // Handle no_code scenario
  if (respOrErr?.error === "no_code") return {
    provider: "tiktok", kind: "token_exchange_fail", http: { status }, corrId,
    cause: "No authorization code provided",
    hint: "TikTok authorization may have failed or been cancelled."
  };

  // Handle invalid_state scenario
  if (respOrErr?.error === "invalid_state") return {
    provider: "tiktok", kind: "state_pkce_invalid", http: { status }, corrId,
    cause: "State parameter validation failed",
    hint: "CSRF protection triggered. Please try logging in again."
  };

  // Log the full unrecognized response for debugging
  logWithCorrId('TT_UNKNOWN_RESPONSE', corrId || generateCorrId(), {
    status,
    code,
    message,
    logId,
    data: safeSample(data, 1000),
    rawData: safeSample(rawData, 500),
    fullResponse: safeSample(respOrErr, 1000),
    errorType: respOrErr?.constructor?.name,
    axiosError: respOrErr?.isAxiosError || false
  });

  return {
    provider: "tiktok", kind: "unknown", http: { status }, corrId,
    cause: "Unrecognized TikTok response",
    hint: `Status: ${status}, Code: ${code || 'none'}, Message: ${message || 'none'}${logId ? `, LogID: ${logId}` : ''}. Check server logs for full details.`,
    rawCode: code?.toString()
  };
}

// Wire-level response analysis for debugging
export function sniffResponse(status: number, headers: any, bodyText: string, corrId?: string) {
  const ct = headers?.['content-type'] || '';
  const analysis = {
    status,
    contentType: ct,
    contentLength: bodyText.length,
    looksHtml: /^\s*</.test(bodyText) || ct.includes("text/html"),
    looksJson: ct.includes("application/json"),
    snippet: safeSample(bodyText, 300),
  };
  
  logWithCorrId('TT_WIRE_FACTS', corrId || generateCorrId(), analysis);
  return analysis;
}

// Safe data sampling that redacts sensitive information
export function safeSample(data: any, maxLength = 500): any {
  if (!data) return data;
  
  let sanitized = JSON.parse(JSON.stringify(data)); // deep clone
  
  // Redact sensitive fields
  const sensitiveFields = ['client_secret', 'access_token', 'refresh_token', 'password', 'email'];
  
  function redactObject(obj: any): any {
    if (typeof obj !== 'object' || obj === null) return obj;
    
    for (const key in obj) {
      if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object') {
        obj[key] = redactObject(obj[key]);
      }
    }
    return obj;
  }
  
  sanitized = redactObject(sanitized);
  
  // Truncate if too long
  const stringified = JSON.stringify(sanitized);
  if (stringified.length > maxLength) {
    return JSON.parse(stringified.substring(0, maxLength) + '...');
  }
  
  return sanitized;
}

// Generate correlation ID
export function generateCorrId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Structured logging with correlation ID
export function logWithCorrId(at: string, corrId: string, data: any = {}) {
  console.log(JSON.stringify({
    at,
    corrId,
    timestamp: new Date().toISOString(),
    ...data
  }));
}