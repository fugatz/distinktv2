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

  // ✅ Serve static uploads before Vite catch-all
  const uploadsPath = path.resolve(import.meta.dirname, "..", "uploads");
  app.use(
    "/uploads",
    express.static(uploadsPath, {
      dotfiles: "deny",
      index: false,
      redirect: false,
      setHeaders: (res, filePath) => {
        if (path.extname(filePath) === ".jpg") {
          res.setHeader("Content-Type", "image/jpeg");
        } else if (path.extname(filePath) === ".png") {
          res.setHeader("Content-Type", "image/png");
        } else if (path.extname(filePath) === ".webp") {
          res.setHeader("Content-Type", "image/webp");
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

  // 🔄 Vite handles everything else
  app.use(vite.middlewares);

  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}
