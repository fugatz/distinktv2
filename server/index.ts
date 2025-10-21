import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
// import rateLimit from "express-rate-limit";
import { registerRoutes } from "./routes";
import { setupVite, log } from "./vite";
import { setupAuth } from "./auth";
import { setupSocialProviders } from "./authProviders";
import { securityHeaders } from "./middleware/security";
import { startupManager } from "./startup";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { config } from "dotenv";

// Load environment variables from .env file
config();

// Get the directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Simple static file serving for production
function serveStatic(app: express.Express) {
  // Serve built client files
  const clientPath = path.resolve(__dirname, "../dist/public");
  console.log(`📂 Looking for client build at: ${clientPath}`);
  console.log(`📂 Client path exists: ${fs.existsSync(clientPath)}`);
  
  if (fs.existsSync(clientPath)) {
    // Serve static assets with proper cache control
    app.use(express.static(clientPath, { 
      index: false,
      setHeaders: (res, path) => {
        // Hashed assets (e.g., index-PkrJ_n-x.js, index-CLdXxVeB.css) can be cached forever
        if (path.match(/\.(js|css)$/) && path.match(/-[a-zA-Z0-9_-]+\.(js|css)$/)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        // index.html should never be cached (always check for new versions)
        else if (path.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
        // Other assets (images, fonts, etc.) - cache for 1 day but revalidate
        else {
          res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
        }
      }
    }));
    
    // Catch-all for SPA routing (must be last and MUST NOT interfere with /uploads)
    app.get("*", (req, res, next) => {
      // Skip SPA fallback for upload requests - let the earlier middleware handle them
      if (req.path.startsWith("/uploads/") || req.path.startsWith("/api/")) {
        return next();
      }
      
      const indexPath = path.join(clientPath, "index.html");
      console.log(`🏠 Serving SPA fallback for ${req.path}: ${indexPath}`);
      // Send index.html with no-cache headers
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(indexPath);
    });
  } else {
    console.warn(`⚠️ Client build directory not found: ${clientPath}`);
    // Fallback route when no build exists - but allow health checks to pass
    app.get("*", (req, res, next) => {
      // Skip for upload and API requests
      if (req.path.startsWith("/uploads/") || req.path.startsWith("/api/")) {
        return next();
      }
      
      // Allow health check endpoints to work even without client build
      if (req.path === "/health" || req.path === "/") {
        return res.status(200).json({
          status: "ok",
          message: "Distinkt Talent Ecosystem API is running",
          timestamp: new Date().toISOString(),
          env: process.env.NODE_ENV || "development",
          clientBuild: false,
        });
      }
      
      res.status(503).json({
        error: "Service Unavailable",
        message: "Client application not built for production"
      });
    });
  }
}

// ====================
// 0. DIAGNOSTIC TOOLS (REMOVE AFTER DEBUGGING)
// ====================

// Path logger - MUST BE FIRST to see raw incoming requests
app.use((req, _res, next) => {
  console.log('🔍 [EDGE->EXPRESS]', { url: req.url, originalUrl: req.originalUrl, path: req.path });
  next();
});

// Echo routes - test both with and without /api prefix
app.all(['/api/tiktok/echo', '/tiktok/echo'], (req, res) => {
  res.json({
    message: 'Echo route hit!',
    path: req.path,
    originalUrl: req.originalUrl,
    url: req.url,
    baseUrl: req.baseUrl,
    timestamp: new Date().toISOString()
  });
});

// ====================
// 1. CORE MIDDLEWARE  
// ====================

const isProd = process.env.NODE_ENV === "production";
const host = process.env.APP_HOST; // e.g. "distinkt.co" in prod, "xxx.replit.dev" in dev

// Enable trust proxy for all environments (required for secure cookies behind proxies)
app.set("trust proxy", 1);

// CORS configuration - environment-specific origins with credentials
app.use(
  cors({
    origin: isProd
      ? ["https://distinkt.co", "https://www.distinkt.co"]
      : [
          "http://localhost:3000",
          "http://localhost:5000", 
          "http://127.0.0.1:5000",
          /https:\/\/.*\.replit\.dev$/,
          /https:\/\/.*\.replit\.app$/,
          /https:\/\/.*\.picard\.replit\.dev$/,
          /https:\/\/.*\.saintpablo\.replit\.dev$/,
        ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["Set-Cookie"],
  }),
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" })); // Set reasonable limit
app.use(express.urlencoded({ extended: false, limit: "10mb" }));
app.use(cookieParser());

// ====================
// 2. SECURITY MIDDLEWARE
// ====================

// Apply security headers middleware (needed for OneSignal in dev too)
// Skip security headers for /uploads to prevent interference with image serving
app.use((req, res, next) => {
  if (req.url.startsWith("/uploads/")) {
    return next(); // Skip security headers for uploads
  }
  return securityHeaders(req, res, next);
});

// Rate limiting disabled for now - can be re-enabled when needed
// const globalLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 1000, // Limit each IP to 1000 requests per windowMs
//   message: "Too many requests from this IP, please try again later.",
//   standardHeaders: true, // Return rate limit info in headers
//   legacyHeaders: false,
// });
// app.use(globalLimiter);

// const uploadLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100, // Limit each IP to 100 upload requests per windowMs
//   message: "Too many upload requests, please try again later.",
// });

// ====================
// 3. MIME TYPE & SECURITY VALIDATION
// ====================

app.use((req, res, next) => {
  // Security: Block dangerous file extensions (but allow .js for frontend)
  const blockedExtensions = [
    ".exe",
    ".bat", 
    ".cmd",
    ".sh",
    ".ps1",
    ".dll",
    ".scr",
    ".vbs",
    ".jar",
  ];
  // Don't block .js files for frontend assets, only for uploads
  if (req.path.startsWith("/uploads/") && blockedExtensions.some((ext) => req.path.toLowerCase().endsWith(ext))) {
    return res.status(403).send("Forbidden file type");
  }

  // Set proper MIME types for static files
  const mimeTypes: { [key: string]: string } = {
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".geojson": "application/geo+json",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".pdf": "application/pdf",
    ".css": "text/css",
    ".js": "application/javascript",
    ".html": "text/html",
  };

  // Find and set the appropriate MIME type
  const ext = path.extname(req.path).toLowerCase();
  if (mimeTypes[ext]) {
    res.setHeader("Content-Type", mimeTypes[ext]);
  }

  // Add CORS headers for uploaded files
  if (req.path.startsWith("/uploads/")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept",
    );
    // Remove nosniff header for uploads to prevent MIME type issues
    res.setHeader("Content-Disposition", "inline");
  }

  next();
});

// ====================
// 4. STATIC FILE SERVING
// ====================

// NOTE: Static uploads serving is DISABLED here to prevent MIME type conflicts
// Custom image routes in routes.ts handle /uploads/photos/ and /uploads/portfolio/
// with proper Content-Type headers and environment-aware path resolution

// Serve static files from public directory
app.use(
  "/data",
  express.static(path.join(__dirname, "../public/data"), {
    dotfiles: "deny",
    index: false,
  }),
);
app.use(
  express.static(path.join(__dirname, "../public"), {
    dotfiles: "deny",
  }),
);

// ====================
// 5. AUTHENTICATION
// ====================

// Setup authentication
setupAuth(app);

// Setup social authentication providers (Google, Apple)
setupSocialProviders(app);

// Bridge middleware: normalize both auth paradigms to prevent auth holes
app.use((req, _res, next) => {
  // If Passport logged in, mirror to session
  if (!req.session?.userId && req.user?.id) {
    req.session.userId = req.user.id;
  }
  // If session-auth exists but passport missing, hydrate req.user for TikTok compatibility  
  if (req.session?.userId && !req.user) {
    // Note: We don't hydrate req.user here to keep session-based auth as primary
    // TikTok callback specifically sets both req.session.userId and req.user
  }
  next();
});

// ====================
// 6. REQUEST LOGGING & MONITORING
// ====================

app.use((req, res, next) => {
  // Debug admin conversations access
  if (req.path.includes("/api/admin/conversations")) {
    console.log("Debug admin/conversations access:");
    console.log("- User in session:", req.session?.userId || "No session");
    console.log("- User in request:", req.user || "No user object");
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

// ====================
// 7. DEBUG ENDPOINTS (Development Only)
// ====================

if (process.env.NODE_ENV === "development") {
  // Middleware inspection endpoint
  app.get("/_debug/middleware", (req, res) => {
    res.json({
      stack: app._router.stack.map((layer: any) => ({
        name: layer.name || "anonymous",
        regexp: layer.regexp?.toString(),
        route: layer.route?.path,
      })),
    });
  });

  // Health check endpoint
  app.get("/_debug/health", (req, res) => {
    res.json({
      status: "ok",
      env: process.env.NODE_ENV,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    });
  });
}

// ====================
// 8. SERVER INITIALIZATION
// ====================

(async () => {
  try {
    // Ensure proper startup sequence
    console.log("🚀 Initializing server startup...");
    await startupManager.ensureStartup();
    
    // Start DB pool monitoring
    setInterval(() => {
      try {
        console.log(`🗄️  DB Pool Stats: Monitoring database connections...`);
      } catch (error) {
        console.error('❌ Failed to get DB pool stats:', error);
      }
    }, 60000); // Every 60 seconds

    // PRIORITY: Serve generated thumbnails and documents BEFORE API routes
    // Generated thumbnails go to public/uploads, uploaded files go to uploads
    app.use(
      "/uploads",
      express.static(path.resolve(__dirname, "../public/uploads"), {
        dotfiles: "deny",
        index: false,
        redirect: false,
        fallthrough: false,  // Don't fall through to SPA - return 404 for missing files
        maxAge: "30d",       // Cache thumbnails since they have timestamped names
        etag: true,
        setHeaders: (res, filePath) => {
          const ext = path.extname(filePath).toLowerCase();
          // Set proper MIME types for generated images
          if (ext === ".png") {
            res.setHeader("Content-Type", "image/png");
          } else if (ext === ".jpg" || ext === ".jpeg") {
            res.setHeader("Content-Type", "image/jpeg");
          } else if (ext === ".pdf") {
            res.setHeader("Content-Type", "application/pdf");
          }
        }
      }),
    );

    // Also serve original uploaded files from the uploads directory
    app.use(
      "/uploads",
      express.static(path.resolve(__dirname, "../uploads"), {
        dotfiles: "deny",
        index: false,
        redirect: false,
        fallthrough: true,  // Allow fallthrough to try other middlewares
      }),
    );

    // Register API routes (including custom image serving routes)
    const server = await registerRoutes(app);

    // Health check endpoint for deployment monitoring
    app.get("/health", (req, res) => {
      res.status(200).json({
        status: "ok",
        message: "Distinkt Talent Ecosystem API is running",
        timestamp: new Date().toISOString(),
        env: process.env.NODE_ENV || "development",
        uptime: process.uptime(),
      });
    });

    // Setup client serving (Vite in dev, static in prod)
    // Temporarily revert to production mode until Vite path issues are resolved
    const forceProductionMode = true; // Revert to static serving to ensure functionality
    
    if (app.get("env") === "development" && !forceProductionMode) {
      await setupVite(app, server as any);
      
      // Uploads are already served by middleware registered before Vite setup
    } else {
      // Production: serve static files before error handlers
      console.log("🏭 Running in production mode - serving built static files");
      serveStatic(app);
    }

    // ====================
    // 9. FALLBACK ROUTE LOGGING (After all routes)
    // ====================

    // Log any requests that fall through (helpful for debugging)
    app.use((req, res, next) => {
      if (
        req.originalUrl.startsWith("/uploads") ||
        req.originalUrl.startsWith("/api")
      ) {
        console.warn(`⚠️ Unhandled route: ${req.method} ${req.originalUrl}`);
      }
      next();
    });

    // ====================
    // 10. ERROR HANDLING
    // ====================

    // 404 Handler (before error handler)
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (!res.headersSent) {
        res.status(404).json({
          error: "Not Found",
          message: `Route ${req.method} ${req.path} not found`,
          path: req.path,
        });
      }
    });

    // Global error handler (must be last)
    app.use((err: any, req: Request, res: Response, next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      // Log error details for debugging
      console.error(
        `Error ${status} on ${req.method} ${req.path}:`,
        err.message,
      );

      // Response object for error
      const errorResponse: any = {
        error: status >= 500 ? "Internal Server Error" : "Error",
        message:
          status >= 500 && process.env.NODE_ENV === "production"
            ? "An error occurred processing your request"
            : message,
      };

      // Include stack trace in development
      if (process.env.NODE_ENV === "development") {
        errorResponse.stack = err.stack;
        errorResponse.details = err;
      }

      // Only send response if not already sent
      if (!res.headersSent) {
        res.status(status).json(errorResponse);
      }

      // Log full error in development or for 500s
      if (status >= 500 || process.env.NODE_ENV === "development") {
        console.error("Full error:", err);
      }
    });

    // ====================
    // 11. START SERVER
    // ====================

    const port = parseInt(process.env.PORT || "5000", 10);

    // Handle port conflicts gracefully
    server.on("error", (err: any) => {
      if (err.code === "EADDRINUSE") {
        console.error(`Port ${port} is already in use.`);
        process.exit(1);
      } else {
        console.error("Server error:", err);
        throw err;
      }
    });

    server.listen(port, "0.0.0.0", () => {
      log(
        `✅ Server running on port ${port} in ${process.env.NODE_ENV || "development"} mode`,
      );
      
      // Start TikTok token refresh scheduler
      import('./jobs/tiktok-refresh.js').then(({ startTikTokRefreshScheduler }) => {
        startTikTokRefreshScheduler();
      }).catch(err => {
        console.error('⚠️ Failed to start TikTok refresh scheduler:', err);
      });
      
      // Start OAuth state cleanup scheduler (removes expired states every 15 minutes)
      import('./jobs/oauth-cleanup.js').then(({ startOAuthCleanupScheduler }) => {
        startOAuthCleanupScheduler();
      }).catch(err => {
        console.error('⚠️ Failed to start OAuth cleanup scheduler:', err);
      });
    });
  } catch (startupError) {
    console.error("❌ Server startup failed:", startupError);
    process.exit(1);
  }
})().catch((err) => {
  console.error("💥 Fatal error during startup:", err);
  process.exit(1);
});
