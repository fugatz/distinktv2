import express, { type Request, type Response, type NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { setupAuth } from "./auth";
import path from "path";
import { fileURLToPath } from 'url';

// Get the directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Setup authentication - enabled for login functionality
setupAuth(app);

// Add comprehensive security headers for enhanced protection
app.use((req, res, next) => {
  // Enhanced CSP for comprehensive video support and portfolio editing
  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://replit.com https://api.replit.com https://app.boldsign.com https://api.boldsign.com https://player.vimeo.com https://www.youtube.com https://s.ytimg.com https://player.vimeo.com/api/player.js",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://app.boldsign.com",
    "img-src 'self' data: https: http: blob:",
    "font-src 'self' https://fonts.gstatic.com https://app.boldsign.com",
    "connect-src 'self' https://vimeo.com https://player.vimeo.com https://f.vimeocdn.com https://www.youtube.com https://s.ytimg.com https: wss: ws:",
    "media-src 'self' https://player.vimeo.com https://www.youtube.com https: data: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://app.boldsign.com",
    "frame-src 'self' https://app.boldsign.com https://api.boldsign.com https://player.vimeo.com https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://vimeo.com",
    "child-src 'self' https://player.vimeo.com https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com",
    "worker-src 'self' blob:",
    "frame-ancestors 'self'",
    "upgrade-insecure-requests"
  ].join('; ');

  // Set comprehensive security headers
  res.setHeader('Content-Security-Policy', cspDirectives);
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // X-Frame-Options removed to allow video iframe embeds (CSP frame-src provides better control)
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), autoplay=*, fullscreen=*, picture-in-picture=*');
  
  next();
});

app.use((req, res, next) => {
  // Debug admin conversations access
  if (req.path.includes('/api/admin/conversations')) {
    console.log('Debug admin/conversations access:');
    console.log('- User in session:', req.session?.userId || 'No session');
    console.log('- User in request:', req.user || 'No user object');
  }
  
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson: any) {
    capturedJsonResponse = bodyJson;
    return originalResJson.call(this, bodyJson);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  // Global error handler with conditional stack traces
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    
    // Log error details for debugging
    console.error(`Error ${status} on ${req.method} ${req.path}:`, err.message);
    
    // Response object for error
    const errorResponse: any = { message };
    
    // Include stack trace in development
    if (process.env.NODE_ENV === 'development' && err.stack) {
      errorResponse.stack = err.stack;
      errorResponse.details = err;
    }

    // Only send response if not already sent
    if (!res.headersSent) {
      res.status(status).json(errorResponse);
    }
    
    // Log error without throwing (prevents crash)
    if (status >= 500) {
      console.error('Server error stack:', err.stack);
    }
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  
  // Handle port conflicts gracefully
  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Attempting to restart...`);
      // Try to gracefully shutdown and restart
      process.exit(1);
    } else {
      console.error('Server error:', err);
      throw err;
    }
  });

  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
