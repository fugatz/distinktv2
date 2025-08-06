/**
 * Development-only utility functions
 * 
 * CRITICAL: These functions prevent production environment pollution
 * and protect against automated "fixes" that could break live systems.
 */

/**
 * Returns true only in development environment
 * Use this to guard development-only features like proxies, debug modes, etc.
 * 
 * @example
 * ```typescript
 * if (DEV_ONLY()) {
 *   console.log('Debug info only shown in development');
 *   enableProxy = true;
 * }
 * ```
 */
export function DEV_ONLY(): boolean {
  return process.env.NODE_ENV === 'development';
}

/**
 * Returns true only in production environment
 * Use this to guard production-only features like analytics, error reporting, etc.
 */
export function PROD_ONLY(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Guard function to prevent dangerous operations in production
 * Throws error if attempted in production environment
 * 
 * @param operation - Description of the operation being guarded
 * @example
 * ```typescript
 * GUARD_DEV_ONLY('enabling proxy server');
 * enableProxyServer(); // Only runs in development
 * ```
 */
export function GUARD_DEV_ONLY(operation: string): void {
  if (!DEV_ONLY()) {
    throw new Error(`PRODUCTION SAFETY: Cannot ${operation} in production environment`);
  }
}

/**
 * Safe environment variable access with validation
 * Prevents accidental enablement of development features in production
 */
export function getEnvFlag(key: string, defaultValue: boolean = false): boolean {
  const value = process.env[key];
  
  // If in production and trying to enable a dev feature, block it
  if (PROD_ONLY() && key.includes('PROXY') && value === 'true') {
    console.warn(`⚠️  PRODUCTION SAFETY: Blocked ${key}=true in production`);
    return false;
  }
  
  return value === 'true' || defaultValue;
}