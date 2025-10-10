import type { Request, Response, NextFunction } from 'express';

export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Content Security Policy - Fixed malformed directives and added missing domains
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://withpersona.com https://*.withpersona.com https://cdn.withpersona.com https://replit.com https://player.vimeo.com https://www.youtube.com https://s.ytimg.com https://cdn.onesignal.com https://api.onesignal.com https://onesignal.com https://www.tiktok.com https://*.tiktok.com https://sf16-website-login.neutral.ttwstatic.com https://*.ttwstatic.com https://iframely.net https://lf16-tiktok-common.ttwstatic.com https://lf16-cdn-tos.ttwstatic.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://www.gstatic.com https://cdn.video-dns.com data: blob:",
    "style-src 'self' 'unsafe-inline' https://withpersona.com https://*.withpersona.com https://cdn.withpersona.com https://fonts.googleapis.com https://fonts.gstatic.com",
    "font-src 'self' https://withpersona.com https://*.withpersona.com https://cdn.withpersona.com https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://withpersona.com https://*.withpersona.com https://cdn.withpersona.com https://*.gstatic.com https://*.googleusercontent.com https://*.google-analytics.com https://cdn.onesignal.com https://*.video-dns.com https:",
    "media-src 'self' https://withpersona.com https://*.withpersona.com https://player.vimeo.com https://www.youtube.com https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.video-dns.com blob:",
    "frame-src 'self' https://withpersona.com https://*.withpersona.com https://inquiry.withpersona.com https://*.video-dns.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net https://replit.com https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com https://www.tiktok.com https://*.tiktok.com https://www.google.com https://cdn.onesignal.com",
    "child-src 'self' https://withpersona.com https://*.withpersona.com https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com https://www.tiktok.com https://*.tiktok.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net",
    "worker-src 'self' blob: https://cdn.onesignal.com https://withpersona.com https://*.withpersona.com",
    "connect-src 'self' https://withpersona.com https://*.withpersona.com https://inquiry.withpersona.com https://vimeo.com https://player.vimeo.com https://f.vimeocdn.com https://www.youtube.com https://s.ytimg.com https://www.tiktok.com https://*.tiktok.com https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net https://api.onesignal.com https://onesignal.com https://*.onesignal.com https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://*.googletagmanager.com https://logs.browser-intake-us5-datadoghq.com https://*.video-dns.com wss: ws:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests"
  ];

  // Apply CSP to all routes to ensure video support
  res.setHeader('Content-Security-Policy', cspDirectives.join('; '));

  // Other security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Remove X-Frame-Options to allow Persona iframe embedding (CSP frame-src already controls iframe sources)
  // res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Permissions-Policy for Persona camera access (required for Government ID and Selfie verification)
  // See: https://docs.withpersona.com/docs/embedding-persona-iframe#permissions-policy-header
  res.setHeader('Permissions-Policy', 'camera=(self "https://*.withpersona.com")');

  next();
};