import { Request, Response, Express } from 'express';
import express from 'express';
import { storage } from './storage.js';
import { sendError } from './utils/responseHelpers';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import * as authController from './controllers/auth.js';
import { extractBrief } from "./controllers/briefExtractionController.js";

export async function registerRoutes(app: Express): Promise<Server> {
  // Use the existing storage instance instead of creating a new one
  
  // SEO routes commented out - sitemap controller needs to be implemented
  // app.get("/sitemap.xml", sitemapController.generateSitemap);
  // app.get("/robots.txt", sitemapController.generateRobotsTxt);

  // Configure multer for project file uploads  
  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        const fs = require('fs');
        const uploadsDir = 'uploads';
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }
        cb(null, uploadsDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
      }
    }),
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit for PDFs per PRD
    fileFilter: (req, file, cb) => {
      if (file.mimetype === 'application/pdf' || 
          file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          file.mimetype === 'text/plain' ||
          file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only PDF, DOCX, TXT, and image files are allowed'));
      }
    }
  });

  // AI brief extraction endpoint - MUST BE BEFORE GLOBAL AUTH MIDDLEWARE
  // Support both 'file' and 'files' field names for compatibility
  const briefUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit for PDFs per PRD
    fileFilter: (req, file, cb) => {
      if (file.mimetype === 'application/pdf' || 
          file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          file.mimetype === 'text/plain') {
        cb(null, true);
      } else {
        cb(new Error('Only PDF, DOCX, and TXT files are allowed'));
      }
    }
  });
  
  app.post('/api/ai/extract-brief', briefUpload.fields([
    { name: 'file', maxCount: 5 },
    { name: 'files', maxCount: 5 }
  ]), extractBrief);

  // Authentication routes
  app.post("/api/auth/register", authController.register);
  app.post("/api/auth/login", authController.login);
  app.post("/api/auth/logout", authController.logout);
  app.post("/api/auth/change-password", authController.requireAuth, authController.changePassword);
  app.get("/api/auth/me", authController.getCurrentUser);
  app.get("/api/auth/users", authController.requireAuth, authController.getUsers);

  // File upload routes - for project creation forms
  app.post('/api/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.json({ 
      url: fileUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size 
    });
  });

  // Static file serving
  app.use('/uploads', express.static('uploads'));

  // Import project controller
  const projectsController = await import('./controllers/projects.js');
  
  // Project routes
  app.get("/api/projects", authController.requireAuth, projectsController.getProjects);
  app.get("/api/projects/:id", authController.requireAuth, projectsController.getProjectById);
  app.post("/api/projects", authController.requireAuth, projectsController.createProject);
  app.put("/api/projects/:id", authController.requireAuth, projectsController.updateProject);
  app.delete("/api/projects/:id", authController.requireAuth, projectsController.deleteProject);
  
  // Project documents routes
  app.get("/api/projects/:projectId/documents", authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const documents = await storage.getProjectDocuments(projectId);
      res.json(documents);
    } catch (error) {
      console.error("Error getting project documents:", error);
      res.status(500).json({ message: "Failed to get project documents" });
    }
  });

  // Tags endpoint
  app.get("/api/tags", authController.requireAuth, async (req, res) => {
    try {
      const tags = await storage.getAllTags();
      res.json(tags);
    } catch (error) {
      console.error("Error getting tags:", error);
      res.status(500).json({ message: "Failed to get tags" });
    }
  });

  // Create HTTP server and Socket.IO server
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.NODE_ENV === 'production' 
        ? ['https://distinkt.replit.app', 'https://distinkt.co']
        : 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  // Socket.IO setup
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  return httpServer;
}