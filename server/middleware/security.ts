import type { Request, Response, NextFunction } from 'express';

export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Content Security Policy
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://replit.com https://player.vimeo.com https://www.youtube.com https://s.ytimg.com https://player.vimeo.com/api/player.js https://cdn.onesignal.com https://api.onesignal.com https://onesignal.com https://www.tiktok.com https://*.tiktok.com https://sf16-website-login.neutral.ttwstatic.com https://*.ttwstatic.com https://iframely.net https://lf16-tiktok-common.ttwstatic.com https://lf16-cdn-tos.ttwstatic.com https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com data: blob:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: http: blob:",
    "media-src 'self' https://player.vimeo.com https://www.youtube.com https://*.tiktokcdn.com https://*.tiktokcdn-us.com blob:",
    "frame-src 'self' https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com https://www.tiktok.com https://*.tiktok.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net",
    "child-src 'self' https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com https://www.tiktok.com https://*.tiktok.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net",
    "worker-src 'self' blob: https://cdn.onesignal.com",
    "connect-src 'self' https://vimeo.com https://player.vimeo.com https://f.vimeocdn.com https://www.youtube.com https://s.ytimg.com https://www.tiktok.com https://*.tiktok.com https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://app.boldsign.com https://*.boldsign.com https://*.boldsign.net https://api.onesignal.com https://onesignal.com https://*.onesignal.com https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://*.googletagmanager.com wss: ws:",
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
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  next();
};