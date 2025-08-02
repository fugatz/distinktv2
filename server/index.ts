import express, { type Request, type Response, type NextFunction } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { setupAuth } from "./auth";
import { setupSocialProviders } from "./authProviders";
import { securityHeaders } from "./middleware/security";
import { startupManager } from "./startup";
import path from "path";
import fs from "fs";
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

// Load environment variables from .env file
config();

// Get the directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// CORS configuration for authentication cookies (CRITICAL FIX)
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://distinkt.co', 'https://www.distinkt.co']
    : true, // Allow all origins in development
  credentials: true, // CRITICAL: Allow cookies to be sent with requests
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser()); // Parse cookies from request headers

// Add middleware for proper MIME types (must be before static file serving)
app.use((req, res, next) => {
  if (req.path.endsWith('.svg')) {
    res.setHeader('Content-Type', 'image/svg+xml');
  } else if (req.path.endsWith('.json')) {
    res.setHeader('Content-Type', 'application/json');
  } else if (req.path.endsWith('.geojson')) {
    res.setHeader('Content-Type', 'application/geo+json');
  } else if (req.path.endsWith('.webp')) {
    res.setHeader('Content-Type', 'image/webp');
  } else if (req.path.endsWith('.ico')) {
    res.setHeader('Content-Type', 'image/x-icon');
  } else if (req.path.endsWith('.jpg') || req.path.endsWith('.jpeg')) {
    res.setHeader('Content-Type', 'image/jpeg');
  } else if (req.path.endsWith('.png')) {
    res.setHeader('Content-Type', 'image/png');
  } else if (req.path.endsWith('.gif')) {
    res.setHeader('Content-Type', 'image/gif');
  }
  
  // Add CORS headers for uploaded files
  if (req.path.startsWith('/uploads/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  }
  
  next();
});

// Uploads middleware registered at top - no duplicate registration needed

// Serve static files from public directory (for GeoJSON data and SVG files)
app.use('/data', express.static(path.join(__dirname, '../public/data')));
app.use(express.static(path.join(__dirname, '../public')));

// Setup authentication - enabled for login functionality
setupAuth(app);

// Setup social authentication providers (Google, Apple)
setupSocialProviders(app);

// Apply security headers middleware (CSP is now handled by HTML meta tag)
// app.use(securityHeaders);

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
  try {
    // Ensure proper startup sequence
    console.log("🚀 Initializing server startup...");
    await startupManager.ensureStartup();
    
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

  // ✅ Re-assert /uploads AFTER serveStatic to override catch-all
  app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));
  
  // 🧪 Debug middleware to catch missing files
  app.use("/uploads", (req, res, next) => {
    console.warn("⚠️ Uploads middleware hit, but file not found:", req.originalUrl);
    res.status(404).json({ error: "File not found", path: req.originalUrl });
  });

  // Clean single uploads middleware registration at top ensures proper file serving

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

  // ✅ Make absolutely sure this is BELOW serveStatic(app)
  app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

  // ✅ Temporary debug: warn if fallback intercepts
  app.use((req, res, next) => {
    if (req.originalUrl.startsWith("/uploads")) {
      console.warn("⚠️ Still falling through to fallback for:", req.originalUrl);
    }
    next();
  });

  server.listen(port, "0.0.0.0", () => {
      log(`serving on port ${port}`);
    });
  } catch (startupError) {
    console.error("❌ Server startup failed:", startupError);
    
    // Attempt graceful shutdown
    setTimeout(() => {
      console.error("🔄 Attempting server restart...");
      process.exit(1);
    }, 5000);
  }
})();
