import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

export async function setupVite(app: Express, server: Server) {
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: {
      middlewareMode: true,
      hmr: { server },
      allowedHosts: true,
    },
    appType: "custom",
  });

  // ✅ Serve static uploaded assets before any other middleware
  const uploadsPath = path.resolve(import.meta.dirname, "..", "uploads");
  app.use(
    "/uploads",
    express.static(uploadsPath, {
      dotfiles: "deny",
      index: false,
      redirect: false,
      setHeaders: (res, filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === ".jpg" || ext === ".jpeg") {
          res.setHeader("Content-Type", "image/jpeg");
        } else if (ext === ".png") {
          res.setHeader("Content-Type", "image/png");
        } else if (ext === ".webp") {
          res.setHeader("Content-Type", "image/webp");
        } else if (ext === ".gif") {
          res.setHeader("Content-Type", "image/gif");
        }
      },
    }),
  );

  // ✅ Serve raw .txt and .xml files directly
  app.use((req, res, next) => {
    if (/\.(txt|xml)$/.test(req.url)) {
      const filePath = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        req.url.slice(1),
      );
      if (fs.existsSync(filePath)) {
        return res.sendFile(filePath);
      }
    }
    next();
  });

  // ✅ Use Vite's dev middleware
  app.use(vite.middlewares);

  // ✅ Catch-all fallback — for SPA routing only, not static files
  app.use("*", async (req, res, next) => {
    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      let template = await fs.promises.readFile(clientTemplate, "utf-8");

      // Inject a cache-busting query param into Vite main.tsx entry
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );

      const transformed = await vite.transformIndexHtml(
        req.originalUrl,
        template,
      );

      res.status(200).set({ "Content-Type": "text/html" }).end(transformed);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}
