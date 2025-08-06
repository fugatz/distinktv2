/**
 * Environment configuration for file serving and path mapping
 */

export const environment = {
  // File storage configuration
  LIVE_SITE_DOMAIN: process.env.LIVE_SITE_DOMAIN || 'https://distinkt.co',
  ENABLE_LIVE_PROXY: process.env.NODE_ENV === 'development' && (process.env.ENABLE_LIVE_PROXY !== 'false'),
  
  // Path configuration
  isReplit: !!process.env.REPLIT_ENVIRONMENT,
  replitHome: process.env.REPL_HOME || '/home/runner/workspace',
  isDevelopment: process.env.NODE_ENV !== 'production',
  
  // Upload paths
  getUploadPaths: (filename: string) => {
    const isReplit = !!process.env.REPLIT_ENVIRONMENT;
    const replitHome = process.env.REPL_HOME || '/home/runner/workspace';
    
    if (isReplit) {
      return [
        // Replit-specific paths (standardized across dev and live)
        `${replitHome}/uploads/photos/${filename}`,
        `${process.cwd()}/uploads/photos/${filename}`,
        `/tmp/uploads/photos/${filename}`,
        `/app/uploads/photos/${filename}`
      ];
    } else {
      return [
        // Non-Replit deployment paths
        `${process.cwd()}/uploads/photos/${filename}`,
        `/app/uploads/photos/${filename}`,
        `/tmp/uploads/photos/${filename}`
      ];
    }
  }
};