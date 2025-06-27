import { Request, Response, NextFunction } from 'express';

export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // Content Security Policy - Enhanced for video support
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://replit.com https://api.replit.com https://app.boldsign.com https://api.boldsign.com https://player.vimeo.com https://www.youtube.com https://s.ytimg.com https://player.vimeo.com/api/player.js",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://app.boldsign.com",
    "font-src 'self' https://fonts.gstatic.com https://app.boldsign.com",
    "img-src 'self' data: https: http: blob:",
    "media-src 'self' https://player.vimeo.com https://www.youtube.com blob:",
    "frame-src 'self' https://app.boldsign.com https://api.boldsign.com https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com https://vimeo.com",
    "child-src 'self' https://player.vimeo.com https://www.youtube.com https://www.youtube-nocookie.com",
    "connect-src 'self' https://vimeo.com https://player.vimeo.com https://f.vimeocdn.com https://www.youtube.com https://s.ytimg.com https: wss: ws:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://app.boldsign.com",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests"
  ];

  // Apply enhanced CSP for director portfolio routes and API routes
  if (req.path.startsWith('/director/portfolio') || req.path.startsWith('/api/')) {
    res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
  }

  // Other security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  next();
};