import { Request, Response, Express } from 'express';
import express from 'express';
import { storage } from './storage.js';

// Utility function for sending errors
const sendError = (res: any, statusCode: number, message: string, details?: any) => {
  const errorResponse: any = { error: message };
  if (details) errorResponse.details = details;
  return res.status(statusCode).json(errorResponse);
};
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
  
  // Shared projects endpoint
  app.get("/api/projects/shared", authController.requireAuth, async (req, res) => {
    try {
      if (!req.user || !req.user.email) {
        return sendError(res, 403, "Authentication required");
      }
      
      const userEmail = req.user.email;
      const sharedProjects = await storage.getSharedProjects(userEmail);
      
      // Log who viewed shared projects (for audit trail)
      console.log(`User ${userEmail} viewed ${sharedProjects.length} shared projects`);
      
      res.json(sharedProjects);
    } catch (error) {
      console.error("Error getting shared projects:", error);
      res.status(500).json({ message: "Failed to get shared projects" });
    }
  });
  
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

  // Client dashboard endpoint
  app.get("/api/client/dashboard", authController.requireAuth, async (req, res) => {
    try {
      if (!req.user || req.user.role !== 'client') {
        return sendError(res, 403, "Access denied");
      }

      // Get client profile for this user
      let clientProfile = await storage.getClientProfileByUserId(req.user.id);
      
      // If no client profile exists, return empty data for new clients
      if (!clientProfile) {
        const emptyStats = {
          totalProjects: 0,
          activeProjects: 0,
          completedProjects: 0,
          pendingResponses: 0,
          totalDirectorsMatched: 0,
          messageCount: 0
        };

        return res.json({
          projects: [],
          stats: emptyStats
        });
      }

      // Get projects and calculate stats for existing clients
      const projects = await storage.getClientProjects(clientProfile.id);
      
      const stats = {
        totalProjects: projects.length,
        activeProjects: projects.filter((p) => ['matching', 'shortlisting', 'selection', 'availability_check'].includes(p.status)).length,
        completedProjects: projects.filter((p) => p.status === 'completed').length,
        pendingResponses: projects.filter((p) => ['pending_review', 'matching', 'draft'].includes(p.status)).length,
        totalDirectorsMatched: 0, // Calculate from actual data instead of hardcoded
        messageCount: 0 // Calculate from actual data instead of hardcoded
      };

      // Return both projects and stats in a single response
      res.json({
        projects,
        stats
      });
    } catch (error) {
      console.error('Error fetching client dashboard data:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Client profile endpoint
  app.get("/api/client-profile", authController.requireAuth, async (req, res) => {
    try {
      if (!req.user || req.user.role !== 'client') {
        return sendError(res, 403, "Access denied");
      }

      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      
      if (!clientProfile) {
        return res.status(404).json({ message: "Client profile not found" });
      }

      res.json(clientProfile);
    } catch (error) {
      console.error('Error fetching client profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Import directors controller
  const directorsController = await import('./controllers/directors.js');

  // Director routes
  app.get("/api/directors/:id", directorsController.getDirectorById);
  app.patch("/api/directors/:id", authController.requireAuth, directorsController.updateDirector);
  app.get("/api/director/profile/current", authController.requireAuth, directorsController.getCurrentUserDirectorProfile);
  
  // Director portfolio routes
  app.get("/api/directors/:id/portfolio", directorsController.getPortfolioItems);
  app.post("/api/directors/:id/portfolio", authController.requireAuth, directorsController.addPortfolioItem);
  app.delete("/api/directors/:id/portfolio/:itemId", authController.requireAuth, directorsController.removePortfolioItem);
  app.post("/api/directors/:id/portfolio/reorder", authController.requireAuth, directorsController.reorderPortfolioItems);
  app.patch("/api/directors/:id/portfolio/:itemId/visibility", authController.requireAuth, directorsController.togglePortfolioItemVisibility);
  app.patch("/api/directors/:id/portfolio/:itemId/featured", authController.requireAuth, directorsController.togglePortfolioItemFeatured);

  // Enhanced questionnaire endpoints for multi-role support
  app.post('/api/users/:id/profile/init', authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      if (userId !== req.user.id) {
        return sendError(res, 403, "Access denied");
      }

      // Get user data
      const user = await storage.getUserById(userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      // Get profile based on user role
      let profile = null;
      if (user.role === 'director') {
        profile = await storage.getDirectorProfileByUserId(userId);
        if (!profile) {
          // Create new director profile
          profile = await storage.createDirectorProfile({
            userId,
            bio: '',
            location: '',
            experienceLevel: 'mid',
            specialties: [],
            dayRate: null,
            availability: 'available',
            website: null,
            instagram: null,
            vimeo: null,
            linkedin: null
          });
        }
      } else if (user.role === 'creator') {
        profile = await storage.getCreatorProfileByUserId(userId);
      } else if (user.role === 'photographer') {
        profile = await storage.getPhotographerProfileByUserId(userId);
      } else if (user.role === 'editor') {
        profile = await storage.getEditorProfileByUserId(userId);
      }
      
      res.json({
        success: true,
        user,
        profile,
        role: user.role
      });
    } catch (error) {
      console.error('Error initializing profile:', error);
      sendError(res, 500, "Failed to initialize profile");
    }
  });

  // Enhanced questionnaire endpoint for multi-role support
  app.get('/api/users/:id/questionnaire', authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const role = req.query.role as string;
      
      if (userId !== req.user.id) {
        return sendError(res, 403, "Access denied");
      }

      // Get user data
      const user = await storage.getUserById(userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      // Get questionnaire data based on role
      let questionnaireData = null;
      if (role === 'director' || user.role === 'director') {
        // Get director profile first
        const profile = await storage.getDirectorProfileByUserId(userId);
        if (profile) {
          questionnaireData = await storage.getDirectorQuestionnaire(profile.id);
        }
      }
      
      res.json({
        success: true,
        user,
        questionnaire: questionnaireData,
        role: user.role
      });
    } catch (error) {
      console.error('Error fetching questionnaire:', error);
      sendError(res, 500, "Failed to fetch questionnaire");
    }
  });

  // Director profile current endpoint for profile edit form
  app.get('/api/director/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'director') {
        return sendError(res, 403, "Director access required");
      }

      // Get director profile for current user
      const profile = await storage.getDirectorProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Director profile not found");
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current director profile:', error);
      sendError(res, 500, "Failed to fetch director profile");
    }
  });

  // Companies endpoint
  app.get("/api/companies", authController.requireAuth, async (req, res) => {
    try {
      // Return empty array for now as companies feature is not yet implemented
      // In the future, this would fetch companies from the database
      res.json([]);
    } catch (error) {
      console.error('Error fetching companies:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Public API endpoints (no authentication required)
  app.get("/api/public/directors/:id", async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      // Get director profile and user data
      const director = await storage.getDirectorProfile(directorId);
      if (!director) {
        return sendError(res, 404, "Director not found");
      }
      
      const user = await storage.getUser(director.userId);
      
      res.json({
        id: director.id,
        userId: director.userId,
        name: user?.name || 'Unknown Director',
        bio: director.bio,
        location: director.location,
        experienceLevel: director.experienceLevel,
        specialties: director.specialties || [],
        dayRate: director.dayRate,
        profileImageUrl: director.photoUrl || user?.profileImageUrl
      });
    } catch (error) {
      console.error('Error fetching director profile:', error);
      sendError(res, 500, "Failed to fetch director profile");
    }
  });

  app.get("/api/public/directors/:id/portfolio", async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      // Get director profile and user data
      const director = await storage.getDirectorProfile(directorId);
      if (!director) {
        return sendError(res, 404, "Director not found");
      }
      
      const user = await storage.getUser(director.userId);
      const allPortfolioItems = await storage.getDirectorPortfolioItems(directorId);
      
      // Filter to only show public items
      const publicPortfolioItems = allPortfolioItems?.filter(item => item.isPublic !== false) || [];
      
      res.json({
        id: director.id,
        name: user?.name || 'Unknown Director',
        talentType: 'director',
        bio: director.bio,
        extendedBio: director.extendedBio,
        pressContent: director.pressContent,
        contactInfo: director.contactInfo,
        website: director.website,
        photoUrl: director.photoUrl,
        portfolioItems: publicPortfolioItems
      });
    } catch (error) {
      console.error('Error fetching director portfolio:', error);
      sendError(res, 500, "Failed to fetch director portfolio");
    }
  });

  // Authenticated photographer portfolio endpoint
  app.get("/api/photographers/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      
      // Get photographer profile and user data
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }
      
      const user = await storage.getUser(photographer.userId);
      const portfolioItems = await storage.getPhotographerPortfolioItems(photographerId);
      
      res.json({
        id: photographer.id,
        name: user?.name || 'Unknown Photographer',
        talentType: 'photographer',
        bio: photographer.bio,
        extendedBio: photographer.extendedBio,
        pressContent: photographer.pressContent,
        contactInfo: photographer.contactInfo,
        website: photographer.website,
        photoUrl: photographer.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching photographer portfolio:', error);
      sendError(res, 500, "Failed to fetch photographer portfolio");
    }
  });

  // Authenticated editor portfolio endpoint
  app.get("/api/editors/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      // Get editor profile and user data
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }
      
      const user = await storage.getUser(editor.userId);
      const portfolioItems = await storage.getEditorPortfolioItems(editorId);
      
      res.json({
        id: editor.id,
        name: user?.name || 'Unknown Editor',
        talentType: 'editor',
        bio: editor.bio,
        extendedBio: editor.extendedBio,
        pressContent: editor.pressContent,
        contactInfo: editor.contactInfo,
        website: editor.website,
        photoUrl: editor.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching editor portfolio:', error);
      sendError(res, 500, "Failed to fetch editor portfolio");
    }
  });

  // Authenticated creator portfolio endpoint
  app.get("/api/creators/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      // Get creator profile and user data
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }
      
      const user = await storage.getUser(creator.userId);
      const portfolioItems = await storage.getCreatorPortfolioItems(creatorId);
      
      res.json({
        id: creator.id,
        name: user?.name || 'Unknown Creator',
        talentType: 'creator',
        bio: creator.bio,
        extendedBio: creator.extendedBio,
        pressContent: creator.pressContent,
        contactInfo: creator.contactInfo,
        website: creator.website,
        photoUrl: creator.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching creator portfolio:', error);
      sendError(res, 500, "Failed to fetch creator portfolio");
    }
  });

  // Public photographer portfolio endpoint (no authentication required)
  app.get("/api/public/photographers/:id/portfolio", async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      
      // Get photographer profile and user data
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }
      
      const user = await storage.getUser(photographer.userId);
      const portfolioItems = await storage.getPhotographerPortfolioItems(photographerId);
      
      res.json({
        id: photographer.id,
        name: user?.name || 'Unknown Photographer',
        talentType: 'photographer',
        bio: photographer.bio,
        extendedBio: photographer.extendedBio,
        pressContent: photographer.pressContent,
        contactInfo: photographer.contactInfo,
        website: photographer.website,
        photoUrl: photographer.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching photographer portfolio:', error);
      sendError(res, 500, "Failed to fetch photographer portfolio");
    }
  });

  // Public editor portfolio endpoint (no authentication required)
  app.get("/api/public/editors/:id/portfolio", async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      // Get editor profile and user data
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }
      
      const user = await storage.getUser(editor.userId);
      const portfolioItems = await storage.getEditorPortfolioItems(editorId);
      
      res.json({
        id: editor.id,
        name: user?.name || 'Unknown Editor',
        talentType: 'editor',
        bio: editor.bio,
        extendedBio: editor.extendedBio,
        pressContent: editor.pressContent,
        contactInfo: editor.contactInfo,
        website: editor.website,
        photoUrl: editor.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching editor portfolio:', error);
      sendError(res, 500, "Failed to fetch editor portfolio");
    }
  });

  // Public creator portfolio endpoint (no authentication required)
  app.get("/api/public/creators/:id/portfolio", async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      // Get creator profile and user data
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }
      
      const user = await storage.getUser(creator.userId);
      const portfolioItems = await storage.getCreatorPortfolioItems(creatorId);
      
      res.json({
        id: creator.id,
        name: user?.name || 'Unknown Creator',
        talentType: 'creator',
        bio: creator.bio,
        extendedBio: creator.extendedBio,
        pressContent: creator.pressContent,
        contactInfo: creator.contactInfo,
        website: creator.website,
        photoUrl: creator.photoUrl,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching creator portfolio:', error);
      sendError(res, 500, "Failed to fetch creator portfolio");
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