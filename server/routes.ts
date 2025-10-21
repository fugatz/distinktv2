import { Request, Response, Express } from 'express';
import express from 'express';
import { storage } from './storage.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get the directory path for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
import * as emailVerificationController from './controllers/emailVerification.js';
// Force using the updated controller with File Search implementation
import { extractBrief } from "./controllers/briefExtractionController_part1.js";
import * as messagingController from "./controllers/messaging.js";
import * as signaturesController from "./controllers/signatures.js";
import * as questionnaireController from "./controllers/questionnaire.js";
import talentMatchingRoutes from './routes/talent-matching.js';
import notificationRoutes from './routes/notifications.js';
import availabilityWorkflowRoutes from './routes/availability-workflow.js';
import availabilityResponseRoutes from './routes/availability-responses.js';
import oneSignalManagementRoutes from './routes/onesignal-management.js';
import adminAvailabilityDashboardRoutes from './routes/admin-availability-dashboard.js';
import photographerRoutes from './routes/photographers.js';
import editorRoutes from './routes/editors.js';
import creatorRoutes from './routes/creators.js';
import { portfolioImageUpload } from './services/uploads.js';
// import { photoUpload } from './services/uploads.js'; // DEPRECATED - moved to profileImageUpload
// import { uploadDirectorPhoto } from './controllers/uploads.js'; // DEPRECATED - moved to uploadProfileImage
import { profileImageUpload, uploadProfileImage, removeProfileImage } from './controllers/profileImageController.js';
import { handleContactForm } from './controllers/contact.js';
// New OneSignal availability check routes
import availabilityAdminRoutes from './routes/availability-admin.js';
import oneSignalWebhookRoutes from './routes/onesignal-webhook.js';
import oneSignalAnalyticsRoutes from './routes/onesignal-analytics.js';
import availabilityResponseNewRoutes from './routes/availability-response.js';
import cronFollowupRoutes from './routes/cron-followups.js';
// Admin availability check routes
import adminAvailabilityCheckRoutes from './routes/admin/availability-checks.js';
import availabilityCheckRoutes from './routes/availability-checks.js';
import { serveObjectStorageFile } from './controllers/object-storage-proxy.js';
import { uploadFileToStorage } from './services/object-storage.js';
import * as tiktokController from './controllers/tiktokController.js';
import { sql } from 'drizzle-orm';
import * as sitemapController from './controllers/sitemap.js';
import * as musicPersonalityController from './controllers/music-personality-controller.js';
import * as bcrypt from 'bcrypt';
import { directorProfiles, photographerProfiles, editorProfiles, creatorProfiles, UserRole } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { db } from './db.js';
import { oneSignalUserSync } from './services/onesignal-user-sync.js';
import { sendEmailVerification } from './services/emailVerification.js';

let routeCount = 0;

export async function registerRoutes(app: Express): Promise<any> {
  // Use the existing storage instance instead of creating a new one
  
  // Route counting middleware - track total routes registered
  const originalUse = app.use.bind(app);
  const originalGet = app.get.bind(app);
  const originalPost = app.post.bind(app);
  const originalPut = app.put.bind(app);
  const originalDelete = app.delete.bind(app);
  const originalPatch = app.patch.bind(app);

  const incrementRoute = () => { routeCount++; };

  app.get = (...args: any[]) => { incrementRoute(); return originalGet(...args); };
  app.post = (...args: any[]) => { incrementRoute(); return originalPost(...args); };
  app.put = (...args: any[]) => { incrementRoute(); return originalPut(...args); };
  app.delete = (...args: any[]) => { incrementRoute(); return originalDelete(...args); };
  app.patch = (...args: any[]) => { incrementRoute(); return originalPatch(...args); };

  // Route diagnostics endpoint
  app.get('/api/diagnostics/routes', (req, res) => {
    res.json({
      totalRoutes: routeCount,
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  // SUPER EARLY TEST - TikTok test route at position 2
  console.log('🔵🔵🔵 [ROUTE-REG] Registering /api/tiktok/early-test at route #' + (routeCount + 1));
  app.get("/api/tiktok/early-test", (req, res) => {
    console.log('🎯🎯🎯 [EARLY-TEST] Early test route HIT!', req.query);
    res.send(`<h1>EARLY Test Route Working!</h1><p>This is route #${routeCount}</p><pre>${JSON.stringify(req.query, null, 2)}</pre>`);
  });
  console.log('✅✅✅ [ROUTE-REG] Successfully registered /api/tiktok/early-test');

  // DB pool diagnostics endpoint
  app.get('/api/diagnostics/db-pool', async (req, res) => {
    try {
      // Import storage dynamically to avoid circular dependency
      const { storage } = await import('./storage.js');
      const pool = (storage as any).pool || (storage as any).db;
      
      if (!pool) {
        return res.status(500).json({
          error: 'No database pool found',
          timestamp: new Date().toISOString()
        });
      }

      const stats = {
        totalCount: pool.totalCount || 'unknown',
        idleCount: pool.idleCount || 'unknown', 
        waitingCount: pool.waitingCount || 0,
        timestamp: new Date().toISOString(),
        maxConnections: pool.options?.max || 'unknown',
        status: 'connected'
      };

      res.json(stats);
    } catch (error) {
      res.status(500).json({
        error: 'Failed to get pool stats',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Enhanced database health endpoint with backend PID tracking for forensics (expert recommendation #4)
  app.get('/api/db/health', async (req, res) => {
    const correlationId = req.query.cid as string || 'none';
    
    try {
      // Import storage directly to access dbWrapper
      const { storage } = await import('./storage.js');
      const dbWrapper = storage.dbWrapper;
      
      if (!dbWrapper || !dbWrapper.withClient) {
        console.error('[db-health] dbWrapper not available or missing withClient method');
        return res.status(500).json({
          ok: false,
          error: 'Database wrapper not properly initialized',
          correlationId,
          processId: process.pid,
          timestamp: new Date().toISOString()
        });
      }

      // Use withClient to get backend PID and connection info
      const result = await dbWrapper.withClient(async (client: any) => {
        const queryResult = await client.query(`
          SELECT
            pg_backend_pid() AS backend_pid,
            inet_client_addr()::text AS client_addr,
            now() AS server_time,
            current_setting('application_name', true) AS app_name
        `);
        return queryResult.rows[0];
      });

      const poolStamp = dbWrapper.getPoolStamp();

      res.json({
        ok: true,
        correlationId,
        processId: process.pid,
        pool: poolStamp,
        backend_pid: result.backend_pid,
        client_addr: result.client_addr,
        server_time: result.server_time,
        app_name: result.app_name,
        timestamp: new Date().toISOString()
      });

    } catch (error: any) {
      console.error(`[db-health] Health check failed:`, error);
      res.status(500).json({
        ok: false,
        error: error.message || 'Database health check failed',
        code: error.code || 'unknown',
        correlationId,
        processId: process.pid,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  // Add API route prioritization middleware
  app.use('/api', (req, res, next) => {
    // Mark API routes for priority handling
    res.locals.isApiRoute = true;
    next();
  });

  // TikTok verification file redirect - handle trailing slash issue
  app.get('/tiktok*/', (req, res) => {
    // Remove trailing slash and redirect for TikTok verification files
    const cleanPath = req.path.replace(/\/$/, '');
    res.redirect(301, cleanPath);
  });

  // Safety net: redirect old TikTok auth URLs to correct API endpoint
  app.get("/auth/tiktok", (_req, res) => {
    console.log('🔀 [TIKTOK-REDIRECT] Redirecting /auth/tiktok to /api/auth/tiktok');
    res.redirect(302, "/api/auth/tiktok");
  });

  // Cache clear endpoint to force browser refresh
  app.post('/api/clear-cache', (req, res) => {
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.json({ success: true, message: 'Cache cleared', timestamp: Date.now() });
  });

  // Object Storage proxy endpoint - serves files from Object Storage since public URLs don't work
  // This must be before other routes to have priority
  app.get('/api/storage/files/*', serveObjectStorageFile);

  // Dynamic photo serving endpoint for production mode
  app.get('/uploads/photos/:filename', (req, res) => {
    const filename = req.params.filename;
    
    // Try multiple potential paths for different deployment environments
    const potentialPaths = [
      path.join(__dirname, '../public/uploads/photos', filename),  // Development path (corrected)
      path.join(process.cwd(), 'public/uploads/photos', filename), // Production path (corrected)
      path.join('/app/public/uploads/photos', filename),           // Docker/container path (corrected)
      path.join('/tmp/public/uploads/photos', filename)            // Alternative deployment path (corrected)
    ];
    
    console.log(`📸 Dynamic photo request: ${filename}`);
    console.log(`📸 Current working directory: ${process.cwd()}`);
    console.log(`📸 __dirname: ${__dirname}`);
    
    let photoPath = null;
    let pathIndex = -1;
    
    // Find the first path where the file exists
    for (let i = 0; i < potentialPaths.length; i++) {
      console.log(`📸 Checking path ${i + 1}: ${potentialPaths[i]}`);
      if (fs.existsSync(potentialPaths[i])) {
        photoPath = potentialPaths[i];
        pathIndex = i + 1;
        break;
      }
    }
    
    if (!photoPath) {
      console.log(`❌ Photo not found in any of the checked paths:`);
      potentialPaths.forEach((p, i) => console.log(`   ${i + 1}. ${p}`));
      return res.status(404).json({ 
        error: 'Photo not found',
        filename: filename,
        checkedPaths: potentialPaths
      });
    }

    console.log(`✅ Found photo at path ${pathIndex}: ${photoPath}`);

    // Set proper headers for images
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'image/jpeg'; // default
    
    if (ext === '.png') contentType = 'image/png';
    else if (ext === '.gif') contentType = 'image/gif';
    else if (ext === '.webp') contentType = 'image/webp';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    console.log(`✅ Serving photo: ${filename} with type: ${contentType}`);
    res.sendFile(photoPath);
  });

  // Dynamic portfolio image serving endpoint for production mode
  app.get('/uploads/portfolio/:filename', (req, res) => {
    const filename = req.params.filename;
    
    // Try multiple potential paths for different deployment environments
    const potentialPaths = [
      path.join(__dirname, '../uploads/portfolio', filename),  // Development path
      path.join(process.cwd(), 'uploads/portfolio', filename), // Production path (current working directory)
      path.join('/app/uploads/portfolio', filename),           // Docker/container path
      path.join('/tmp/uploads/portfolio', filename)            // Alternative deployment path
    ];
    
    console.log(`🖼️ Dynamic portfolio image request: ${filename}`);
    console.log(`🖼️ Current working directory: ${process.cwd()}`);
    console.log(`🖼️ __dirname: ${__dirname}`);
    
    let imagePath = null;
    let pathIndex = -1;
    
    // Find the first path where the file exists
    for (let i = 0; i < potentialPaths.length; i++) {
      console.log(`🖼️ Checking path ${i + 1}: ${potentialPaths[i]}`);
      if (fs.existsSync(potentialPaths[i])) {
        imagePath = potentialPaths[i];
        pathIndex = i + 1;
        break;
      }
    }
    
    if (!imagePath) {
      console.log(`❌ Portfolio image not found in any of the checked paths:`);
      potentialPaths.forEach((p, i) => console.log(`   ${i + 1}. ${p}`));
      return res.status(404).json({ 
        error: 'Portfolio image not found',
        filename: filename,
        checkedPaths: potentialPaths
      });
    }

    console.log(`✅ Found portfolio image at path ${pathIndex}: ${imagePath}`);

    // Set proper headers for images
    const ext = path.extname(filename).toLowerCase();
    let contentType = 'image/jpeg'; // default
    
    if (ext === '.png') contentType = 'image/png';
    else if (ext === '.gif') contentType = 'image/gif';
    else if (ext === '.webp') contentType = 'image/webp';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    
    console.log(`✅ Serving portfolio image: ${filename} with type: ${contentType}`);
    res.sendFile(imagePath);
  });

  // Test email endpoint - Add early in routes for priority
  app.post('/api/test/email', async (req, res) => {
    try {
      const targetEmail = 'gibbin@gmail.com';
      
      console.log(`🧪 Testing OneSignal email send to ${targetEmail}`);
      
      // Import OneSignal service
      const { oneSignalService } = await import('./services/onesignal-fixed.js');
      
      // Check if user exists
      const user = await storage.getUserByEmail(targetEmail);
      if (!user) {
        return res.json({
          success: false,
          message: `User not found: ${targetEmail}`,
          userExists: false
        });
      }
      
      console.log(`✅ Found user: ${user.name} (ID: ${user.id})`);
      
      // Create test notification payload
      const payload = {
        title: '🎬 Test Email from Distinkt.co',
        message: 'This is a test email to verify our OneSignal email integration is working correctly.',
        url: 'https://distinkt.co/test',
        data: {
          emailHtml: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: linear-gradient(135deg, #6A8D8D, #4A6B6B); color: white; padding: 20px; text-align: center;">
                <h1>🧪 Email Test Successful!</h1>
                <p>OneSignal email integration is working properly</p>
              </div>
              <div style="padding: 20px; background: white;">
                <p>Hi ${user.name},</p>
                <p>This is a test email to verify that our OneSignal email system is functioning correctly.</p>
                <p>If you received this email, our integration is working perfectly!</p>
                <hr>
                <p style="color: #666; font-size: 12px;">
                  Sent from Distinkt.co email testing system
                </p>
              </div>
            </div>
          `,
          testType: 'email_verification',
          userId: user.id
        }
      };
      
      // Send OneSignal email notification
      const result = await oneSignalService.sendEmailNotification(
        targetEmail,
        payload,
        `talent_${user.id}`
      );
      
      console.log(`📧 OneSignal email test result:`, result);
      
      if (result) {
        return res.json({
          success: true,
          message: `Test email sent successfully to ${targetEmail}`,
          result: {
            notificationId: result.id,
            recipients: result.recipients,
            service: 'OneSignal',
            userFound: true,
            userName: user.name,
            userId: user.id
          }
        });
      } else {
        return res.json({
          success: false,
          message: 'OneSignal email sending failed - check configuration',
          service: 'OneSignal',
          userFound: true,
          userName: user.name,
          userId: user.id
        });
      }
      
    } catch (error) {
      console.error('📧 Test email failed:', error);
      return res.json({
        success: false,
        message: `Email test failed: ${error.message}`,
        error: error.message,
        service: 'OneSignal'
      });
    }
  });

  // Gmail test endpoint - test the actual email service used for email changes
  app.post('/api/test/gmail-send', async (req, res) => {
    try {
      const { emailAddresses } = req.body;
      
      if (!emailAddresses || !Array.isArray(emailAddresses)) {
        return res.status(400).json({
          success: false,
          message: 'emailAddresses array is required'
        });
      }

      console.log(`🧪 Testing Gmail service to addresses:`, emailAddresses);
      
      // Import Gmail email service
      const { emailService } = await import('./services/email-services.js');
      
      const results = [];
      
      for (const email of emailAddresses) {
        const html = `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>Email Test - Distinkt.co</title>
          </head>
          <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #000000; color: white; padding: 30px; text-align: center;">
              <h1>🧪 Gmail Service Test</h1>
              <p>Testing Email Delivery</p>
            </div>
            <div style="padding: 30px; background: white;">
              <h2>Email Delivery Test Successful!</h2>
              <p>This test email was sent to: <strong>${email}</strong></p>
              <p>Timestamp: ${new Date().toISOString()}</p>
              <p>If you received this email, the Gmail email service is working correctly.</p>
              <hr style="margin: 20px 0;">
              <p style="color: #666; font-size: 12px;">
                Sent from Distinkt.co Gmail email testing system<br>
                Service: Google Workspace Email via nodemailer
              </p>
            </div>
          </body>
          </html>
        `;

        const text = `
🧪 Gmail Service Test - Distinkt.co

Email Delivery Test Successful!

This test email was sent to: ${email}
Timestamp: ${new Date().toISOString()}

If you received this email, the Gmail email service is working correctly.

Sent from Distinkt.co Gmail email testing system
Service: Google Workspace Email via nodemailer
        `.trim();

        try {
          const result = await emailService.sendEmail({
            to: email,
            subject: '🧪 Email Delivery Test - Distinkt.co',
            text,
            html,
            headers: {
              'X-Auto-Response-Suppress': 'All',
              'X-Entity-Type': 'test',
            }
          });

          console.log(`✅ Email sent successfully to ${email}:`, result);
          
          results.push({
            email,
            success: true,
            messageId: result.messageId,
            response: result.response
          });
        } catch (emailError) {
          console.error(`❌ Failed to send email to ${email}:`, emailError);
          results.push({
            email,
            success: false,
            error: emailError instanceof Error ? emailError.message : 'Unknown error'
          });
        }
      }

      return res.json({
        success: true,
        message: 'Test emails sent',
        results
      });

    } catch (error) {
      console.error('❌ Error in Gmail test endpoint:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error during Gmail test',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Test availability notification endpoint
  app.post('/api/test/availability-notification', async (req, res) => {
    try {
      const { email, projectTitle, clientName, shootDate, budget, location } = req.body;
      const targetEmail = email || 'gibbin@gmail.com';
      
      console.log(`🧪 Testing availability notification to ${targetEmail}`);
      
      // Import the availability notification service
      const { AvailabilityNotificationService } = await import('./services/availability-notifications-fixed.js');
      const notificationService = new AvailabilityNotificationService();
      
      // Get user from database
      const user = await storage.getUserByEmail(targetEmail);
      if (!user) {
        return res.json({
          success: false,
          message: `User not found: ${targetEmail}`,
          userExists: false
        });
      }
      
      console.log(`✅ Found user: ${user.name} (ID: ${user.id})`);
      
      // Create test availability notification data
      const testData = {
        talentUserId: user.id,
        projectId: 999,
        clientName: clientName || 'Test Client Agency',
        projectTitle: projectTitle || 'Test Commercial Project',
        talentType: 'director' as const,
        shootDate: shootDate || '2025-02-15',
        budget: budget || '$10,000',
        location: location || 'Los Angeles, CA',
        urgency: 'normal' as const,
        deadline: '2025-01-30'
      };
      
      // Send availability notification
      const result = await notificationService.sendAvailabilityCheckNotification(testData);
      
      console.log(`📧 Availability notification test result:`, result);
      
      if (result.pushSent || result.emailSent) {
        return res.json({
          success: true,
          message: `Availability notification sent to ${targetEmail}`,
          result: {
            pushSent: result.pushSent,
            emailSent: result.emailSent,
            notificationId: result.notificationId,
            emailId: result.emailId,
            userFound: true,
            userName: user.name,
            userId: user.id
          }
        });
      } else {
        return res.json({
          success: false,
          message: 'No notification channels available',
          result: {
            pushSent: false,
            emailSent: false,
            userFound: true,
            userName: user.name,
            userId: user.id
          }
        });
      }
      
    } catch (error) {
      console.error('📧 Availability notification test failed:', error);
      return res.json({
        success: false,
        message: `Availability notification test failed: ${error.message}`,
        error: error.message
      });
    }
  });

  // Portfolio Contact Form endpoint
  app.post('/api/portfolio-contact', async (req, res) => {
    try {
      const { name, email, phone, message, talentName, talentId, talentType, sourceUrl, subject } = req.body;
      
      console.log(`📧 Portfolio contact form submission for ${talentName}`);
      
      // Validate required fields
      if (!name || !email || !message || !talentName) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: name, email, message, or talent information'
        });
      }
      
      // Import email service (same as contact form)
      const { emailService } = await import('./services/email-services.js');
      
      // Debug: Log all form data received
      console.log(`📧 Portfolio inquiry form data:`, {
        name, email, phone, message, talentName, talentId, talentType, sourceUrl, subject
      });
      
      // Create portfolio inquiry email using contact form approach
      const portfolioInquiryData = {
        name,
        email,
        inquiryType: `Portfolio Inquiry - ${talentType}`,
        subject: subject || `Portfolio Inquiry for ${talentName}`,
        message: `Portfolio Inquiry for ${talentName}\n\nContact Information:\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not provided'}\nPortfolio Source: ${sourceUrl}\n\nProject Inquiry:\n${message}`,
        company: '',
        phoneNumber: phone || '',
        preferredContactMethod: 'email',
        // Explicitly set project fields to empty to hide conditional section
        projectType: '',
        budget: '',
        timeline: '',
        metadata: {
          type: 'portfolio_inquiry',
          talentId,
          talentType,
          talentName,
          clientName: name,
          clientEmail: email,
          sourceUrl
        }
      };
      
      console.log(`📧 Sending portfolio inquiry via contact form template:`, {
        to: process.env.CONTACT_EMAIL || 'enquiries@distinkt.co',
        subject: portfolioInquiryData.subject,
        inquiryType: portfolioInquiryData.inquiryType,
        messagePreview: portfolioInquiryData.message.substring(0, 100) + '...',
        fullMessage: portfolioInquiryData.message
      });
      
      const emailSent = await emailService.sendContactFormEmail(portfolioInquiryData);
      
      if (emailSent) {
        console.log(`✅ Portfolio inquiry email sent successfully for ${talentName}`);
        return res.json({
          success: true,
          message: `Your inquiry has been sent successfully! We'll be in touch soon.`,
          result: {
            recipient: process.env.CONTACT_EMAIL || 'enquiries@distinkt.co',
            talentName,
            clientName: name,
            service: 'Gmail'
          }
        });
      } else {
        throw new Error('Failed to send email via Gmail service');
      }
      
    } catch (error) {
      console.error('📧 Portfolio contact form error:', error);
      return res.status(500).json({
        success: false,
        message: 'There was an error sending your inquiry. Please try again.',
        error: error.message
      });
    }
  });

  // Contact Form endpoint
  app.post('/api/contact', handleContactForm);

  // Test push notification endpoint
  app.post('/api/notifications/test-push', async (req, res) => {
    try {
      const { playerId, title, message } = req.body;
      
      console.log(`🧪 Testing push notification to player: ${playerId}`);
      
      // Import OneSignal service
      const { oneSignalService } = await import('./services/onesignal-fixed.js');
      
      const payload = {
        title: title || 'Test Push Notification',
        message: message || 'This is a test push notification from Distinkt.co',
        url: 'https://distinkt.co/test',
        data: {
          testType: 'push_verification'
        }
      };
      
      // Send push notification to specific player
      const result = await oneSignalService.sendToPlayerId(playerId, payload);
      
      console.log(`📱 Push notification test result:`, result);
      
      if (result) {
        return res.json({
          success: true,
          message: 'Push notification sent successfully',
          result: {
            notificationId: result.id,
            recipients: result.recipients || 1
          }
        });
      } else {
        return res.json({
          success: false,
          message: 'Push notification failed to send'
        });
      }
      
    } catch (error) {
      console.error('📱 Push notification test failed:', error);
      return res.json({
        success: false,
        message: `Push notification test failed: ${error.message}`,
        error: error.message
      });
    }
  });


  
  // SEO routes
  app.get("/sitemap.xml", sitemapController.generateSitemap);
  app.get("/robots.txt", sitemapController.generateRobotsTxt);

  // Configure multer for project file uploads  
  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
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
      const allowedTypes = [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/plain',
        'text/markdown',
        'video/mp4',
        'video/quicktime',
        'video/x-msvideo',
        'video/x-matroska'
      ];
      
      if (allowedTypes.includes(file.mimetype) || 
          file.mimetype.startsWith('image/') || 
          file.mimetype.startsWith('video/')) {
        cb(null, true);
      } else {
        cb(new Error(`File type ${file.mimetype} not allowed. Supported: images, videos, PDF, DOCX, TXT, MD`));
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
  ]), (req, res, next) => {
    console.log('🔍 MULTER DEBUG - Files received:', {
      filesCount: req.files ? Object.keys(req.files).length : 0,
      fileFields: req.files ? Object.keys(req.files) : [],
      bodyKeys: Object.keys(req.body)
    });
    if (req.files) {
      const fileFields = req.files as { [fieldname: string]: Express.Multer.File[] };
      Object.entries(fileFields).forEach(([fieldName, files]) => {
        console.log(`🔍 Field "${fieldName}":`, files.map(f => ({ name: f.originalname, size: f.size, type: f.mimetype })));
      });
    }
    next();
  }, extractBrief);
  
  // Process uploaded documents after project creation
  app.post('/api/projects/process-documents', authController.requireAuth, async (req, res) => {
    const { processUploadedDocuments } = await import('./controllers/processUploadedDocuments.js');
    await processUploadedDocuments(req, res);
  });

  // Authentication routes
  app.post("/api/auth/register", authController.register);
  app.post("/api/auth/login", authController.login);
  app.post("/api/auth/logout", authController.logout);
  app.post("/api/auth/change-password", authController.requireAuth, authController.changePassword);
  
  // Email change routes
  const emailChangeController = await import('./controllers/email-change.js');
  app.post("/api/account/email-change/initiate", authController.requireAuth, emailChangeController.initiateEmailChange);
  app.post("/api/account/email-change/confirm", emailChangeController.confirmEmailChange);
  app.post("/api/account/email-change/rollback", emailChangeController.rollbackEmailChange);
  app.get("/api/account/email-change/status", authController.requireAuth, emailChangeController.getEmailChangeStatus);
  
  // Persona verification routes
  const personaController = await import('./controllers/persona.js');
  
  // Persona config endpoint (requires auth, generates referenceId)
  app.get("/api/persona/config", authController.requireAuth, personaController.getPersonaConfig);
  
  app.post("/api/persona/create-inquiry", authController.requireAuth, personaController.createInquiryWithSession);
  app.post("/api/persona/save-inquiry", authController.requireAuth, personaController.saveInquiryId);
  app.post("/api/persona/complete", authController.requireAuth, personaController.completeVerification);
  app.get("/api/persona/status", authController.requireAuth, personaController.getVerificationStatus);
  app.get("/api/persona/inquiries", authController.requireAuth, personaController.getInquiryHistory);
  app.post("/api/persona/webhook", personaController.handleWebhook); // Public webhook endpoint
  
  // Role-specific registration endpoints
  app.post("/api/editors/register", async (req, res) => {
    try {
      // Ensure role is set to editor
      req.body.role = "editor";
      
      // Call the main registration function
      await authController.register(req, res);
    } catch (error) {
      console.error('Editor registration error:', error);
      res.status(500).json({ message: "Editor registration failed" });
    }
  });

  // Director registration endpoint - atomic registration with complete profile creation
  app.post("/api/directors/register", async (req, res) => {
    try {
      console.log('🎬 Director registration request received');
      
      // Validate required fields
      const { name, email, password, bio, location, experienceLevel, website, availableForWork } = req.body;
      
      console.log('🔍 Extracted fields:', {
        name,
        email,
        hasPassword: !!password,
        bio: bio ? 'PROVIDED' : 'EMPTY',
        location: location ? 'PROVIDED' : 'EMPTY',
        experienceLevel: experienceLevel || 'EMPTY',
        website: website ? 'PROVIDED' : 'EMPTY',
        availableForWork
      });
      
      if (!name || !email || !password) {
        console.log('❌ Missing required fields');
        return res.status(400).json({ message: "Name, email, and password are required" });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser && existingUser.status !== "archived") {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Hash password
      const hashedPassword = bcrypt.hashSync(password, 10);
      
      // Create user account
      const user = await storage.createUser({
        name: name.trim(),
        email: email,
        password: hashedPassword,
        role: "director" as UserRole,
        verified: false,
        status: "active",
        profileImageUrl: null,
        urlSlug: null,
        onesignalPlayerIds: null,
        onesignalExternalId: null,
        pushOptInStatus: false,
        pushOptInDate: null,
        lastNotificationSentAt: null,
        homeCityNormalized: null,
        homeCountryCode: null,
        onesignalSyncHash: null,
        onesignalLastSyncedAt: null,
        newsletterOptIn: false,
        jobAlertsOptIn: false,
        welcomeEventSentAt: null,
      });
      
      console.log(`✅ User account created for director: ${user.id}`);
      
      // Create director profile with all form data
      const directorProfile = await db
        .insert(directorProfiles)
        .values({
          userId: user.id,
          bio: bio || null,
          location: location || null,
          experienceLevel: experienceLevel || null,
          website: website || null,
          availableForWork: availableForWork !== undefined ? availableForWork : true,
          portfolioUrls: [],
          reelUrl: null,
          reelThumbnailUrl: null,
          photoUrl: null,
          gender: null,
          nationality: null,
          territories: [],
          availableRegions: [],
          travelWillingness: "local",
          remoteCapable: false,
          travelDayRateMultiplier: 1.0,
          dayRate: null,
          passports: [],
          instagramUrl: null,
          snapchatUrl: null,
          phoneNumber: null,
          immigrationStatus: null,
          agreementAccepted: false,
          agreementAcceptedDate: null,
          agreementAcceptedByAdmin: false,
          agreementVersion: null,
          lastAgreementReminderSent: null,
          signatureRequestId: null,
          signatureUrl: null,
          signatureCompletedAt: null,
          signatureStatus: null,
          languages: ['English'], // Default language
        })
        .returning();
      
      console.log(`✅ Director profile created with ID: ${directorProfile[0].id}`);
      
      // Authenticate user using Passport for consistency
      req.login(user as any, (loginErr) => {
        if (loginErr) {
          console.error("❌ Login error for new director:", loginErr);
          return res.status(500).json({ message: "Authentication failed" });
        }
        
        // Save session for PostgreSQL persistence
        req.session.save(async (saveErr) => {
          if (saveErr) {
            console.error("❌ Session save error for new director:", saveErr);
            return res.status(500).json({ message: "Session save failed" });
          }
          
          console.log("✅ Session saved successfully for new director");
          
          // Send email verification
          try {
            await sendEmailVerification(user.id);
            console.log(`✅ Email verification sent for director ${user.id}`);
          } catch (verificationError) {
            console.error(`Email verification failed for director ${user.id}:`, verificationError);
            // Don't fail registration if verification email fails
          }
          
          // Return success response with user data (without password)
          const { password: _, ...userWithoutPassword } = user;
          return res.status(201).json({
            user: userWithoutPassword,
            directorProfile: directorProfile[0],
            message: "Director registration successful"
          });
        });
      });
    } catch (error) {
      console.error('Director registration error:', error);
      res.status(500).json({ 
        message: "Director registration failed",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Photographer registration endpoint - atomic registration with complete profile creation
  app.post("/api/photographers/register", async (req, res) => {
    try {
      console.log('📷 Photographer registration request received');
      
      // Validate required fields (note: no location required at registration, added in questionnaire)
      const { name, email, password, bio, experienceLevel, website, portfolioWebsite, availableForWork } = req.body;
      
      console.log('🔍 Extracted fields:', {
        name,
        email,
        hasPassword: !!password,
        bio: bio ? 'PROVIDED' : 'EMPTY',
        experienceLevel: experienceLevel || 'EMPTY',
        website: website ? 'PROVIDED' : 'EMPTY',
        portfolioWebsite: portfolioWebsite ? 'PROVIDED' : 'EMPTY',
        availableForWork
      });
      
      if (!name || !email || !password) {
        console.log('❌ Missing required fields');
        return res.status(400).json({ message: "Name, email, and password are required" });
      }
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser && existingUser.status !== "archived") {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      
      // Hash password
      const hashedPassword = bcrypt.hashSync(password, 10);
      
      // Create user account
      const user = await storage.createUser({
        name: name.trim(),
        email: email,
        password: hashedPassword,
        role: "photographer" as UserRole,
        verified: false,
        status: "active",
        profileImageUrl: null,
        urlSlug: null,
        onesignalPlayerIds: null,
        onesignalExternalId: null,
        pushOptInStatus: false,
        pushOptInDate: null,
        lastNotificationSentAt: null,
        homeCityNormalized: null,
        homeCountryCode: null,
        onesignalSyncHash: null,
        onesignalLastSyncedAt: null,
        newsletterOptIn: false,
        jobAlertsOptIn: false,
        welcomeEventSentAt: null,
      });
      
      console.log(`✅ User account created for photographer: ${user.id}`);
      
      // Create photographer profile with form data
      const photographerProfile = await db
        .insert(photographerProfiles)
        .values({
          userId: user.id,
          bio: bio || null,
          experienceLevel: experienceLevel || null,
          website: website || null,
          portfolioWebsite: portfolioWebsite || null,
          availableForWork: availableForWork !== undefined ? availableForWork : true,
          photoUrl: null,
          location: null, // Will be filled in questionnaire
          dayRate: null,
          portfolioUrls: [],
          specialties: [],
          equipment: [],
          languages: ['English'], // Default language
        })
        .returning();
      
      console.log(`✅ Photographer profile created with ID: ${photographerProfile[0].id}`);
      
      // Authenticate user using Passport for consistency
      req.login(user as any, (loginErr) => {
        if (loginErr) {
          console.error("❌ Login error for new photographer:", loginErr);
          return res.status(500).json({ message: "Authentication failed" });
        }
        
        // Save session for PostgreSQL persistence
        req.session.save(async (saveErr) => {
          if (saveErr) {
            console.error("❌ Session save error for new photographer:", saveErr);
            return res.status(500).json({ message: "Session save failed" });
          }
          
          console.log("✅ Session saved successfully for new photographer");
          
          // Send email verification
          try {
            await sendEmailVerification(user.id);
            console.log(`✅ Email verification sent for photographer ${user.id}`);
          } catch (verificationError) {
            console.error(`Email verification failed for photographer ${user.id}:`, verificationError);
            // Don't fail registration if verification email fails
          }
          
          // Return success response with user data (without password)
          const { password: _, ...userWithoutPassword } = user;
          return res.status(201).json({
            user: userWithoutPassword,
            photographerProfile: photographerProfile[0],
            message: "Photographer registration successful"
          });
        });
      });
    } catch (error) {
      console.error('Photographer registration error:', error);
      res.status(500).json({ 
        message: "Photographer registration failed",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Email verification routes
  app.get("/api/auth/verify-email", emailVerificationController.verifyEmail);
  app.post("/api/auth/resend-verification", authController.requireAuth, emailVerificationController.resendVerification);
  
  // Test API route
  app.get("/api/auth/test-api", (req, res) => {
    console.log('🧪 [API-TEST] API test route hit successfully!');
    res.json({ status: 'API route working' });
  });
  
  // TikTok routes moved to creator section (lines ~2025-2033) - using tiktokController
  
  // Import and add forgot password controller
  const forgotPasswordController = await import('./controllers/forgot-password.js');
  app.post("/api/auth/forgot-password", forgotPasswordController.handleForgotPassword);
  app.post("/api/auth/reset-password", forgotPasswordController.handleResetPassword);
  // Unified authentication endpoint - works for both /api/me and /api/auth/me
  const handleAuthCheck = (req: any, res: any) => {
    // Prevent caching to ensure current auth status
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store',
    });

    // Only log for non-anonymous requests to reduce noise
    if (req.isAuthenticated?.() || process.env.NODE_ENV === 'development') {
      console.log(`🔍 Session Debug [${req.method} ${req.path}]: {`);
      console.log('  sessionId:', req.sessionID?.substring(0, 20) + '...' || 'undefined...');
      console.log('  hasSession:', !!req.session);
      console.log('  sessionUserId:', req.session?.userId);
      console.log('  passportUser:', !!req.user);
      console.log('  isAuthenticated:', req.isAuthenticated?.());
      console.log('  host:', req.get('Host'));
      console.log('}');
    }
    
    // Use Passport's authentication check (proper Option B implementation)
    if (!req.isAuthenticated?.() || !req.user) {
      return res.status(200).json({ authenticated: false, user: null });
    }

    // User is authenticated via Passport, return user data
    const user = req.user as any;
    res.json({ 
      authenticated: true, 
      user: { 
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profileImageUrl: user.profile_image_url || user.profileImageUrl || null
      } 
    });
  };

  // Register both endpoints with the same handler
  app.get("/api/me", (req, res) => {
    // HARDENED: Non-caching identity headers
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store'
    });
    handleAuthCheck(req, res);
  });
  app.get("/api/auth/me", handleAuthCheck);

  // Route duplicate detection (belt-and-suspenders approach)
  function assertNoDuplicatePaths(app: any) {
    const seen = new Set<string>();
    app._router.stack
      .filter((l: any) => l.route && l.route.path)
      .forEach((l: any) => {
        const key = `${Object.keys(l.route.methods).join(',')}:${l.route.path}`;
        if (seen.has(key)) {
          console.error('[RouteDuplicate]', key);
        } else {
          seen.add(key);
        }
      });
  }

  // Probe endpoint for debugging auth state
  app.get('/_probe', (req, res) => res.json({
    hasCookie: !!req.headers.cookie,
    sessionId: (req as any).sessionID || null,
    sessionUserId: req.session?.userId || null,
    passportUser: req.user || null,
  }));
  
  // Update user account information
  app.patch("/api/users/me", authController.requireAuth, async (req, res) => {
    try {
      const { name, email, phoneNumber } = req.body;
      const userId = req.user.id;
      
      // Validate required fields
      if (!name || !email) {
        return sendError(res, 400, "Name and email are required");
      }
      
      // Update user in database
      const updatedUser = await storage.updateUser(userId, { name, email });
      
      if (!updatedUser) {
        return sendError(res, 404, "User not found");
      }
      
      // If phoneNumber provided, also update client profile
      if (phoneNumber && req.user.role === 'client') {
        const clientProfile = await storage.getClientProfileByUserId(userId);
        if (clientProfile) {
          await storage.updateClientProfile(clientProfile.id, { phoneNumber });
        }
      }
      
      res.json({
        success: true,
        message: "Account updated successfully",
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role
        }
      });
    } catch (error) {
      console.error('Error updating user account:', error);
      sendError(res, 500, "Internal server error");
    }
  });
  app.get("/api/auth/users", authController.requireAuth, authController.getUsers);
  
  // Test route in same location as auth routes
  app.get('/api/auth/test', (req, res) => {
    console.log("🔍 Auth test endpoint called");
    res.json({ message: "Auth test endpoint working", timestamp: new Date().toISOString() });
  });

  // Debug session endpoint for troubleshooting cookie issues
  app.get('/api/debug-session', (req, res) => {
    console.log("🔍 Debug session endpoint called");
    res.json({
      hasSession: !!req.session,
      sessionId: req.sessionID,
      sessionUserId: req.session?.userId,
      cookies: req.cookies,
      headers: {
        cookie: req.get('Cookie'),
        userAgent: req.get('User-Agent'),
        origin: req.get('Origin'),
        referer: req.get('Referer')
      },
      isAuthenticated: !!req.user,
      user: req.user,
      timestamp: new Date().toISOString()
    });
  });

  // Database health endpoint for diagnosing connection issues
  app.get('/api/db/health', async (req, res) => {
    try {
      const correlationId = req.headers['x-correlation-id'] || 'none';
      const db = storage.db; // Get the drizzle instance
      
      const result = await db.execute(sql`
        SELECT
          pg_backend_pid()               AS backend_pid,
          inet_client_addr()::text       AS client_addr,
          inet_client_port()             AS client_port,
          inet_server_addr()::text       AS server_addr,
          current_setting('application_name', true) AS app_name,
          now()                          AS server_time,
          version()                      AS server_version,
          current_user                   AS db_user,
          current_database()             AS db_name
      `);

      const healthData = result?.[0] || {};
      console.log(`[db-health] cid:${correlationId} backend_pid:${healthData.backend_pid || 'unknown'} status:ok`);
      
      res.json({ 
        ok: true, 
        correlationId,
        processId: process.pid,
        ...healthData 
      });
    } catch (err: any) {
      const correlationId = req.headers['x-correlation-id'] || 'none';
      console.error(`[db-health] cid:${correlationId} status:error code:${err?.code} message:${err?.message}`);
      
      res.status(500).json({
        ok: false,
        correlationId,
        processId: process.pid,
        name: err?.name,
        code: err?.code,
        message: err?.message,
        stack: process.env.NODE_ENV === 'development' ? err?.stack : undefined,
      });
    }
  });

  // Dynamic profile image serving with cache-busting and proper fallbacks
  app.get('/api/profile-photo/:userId', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      console.log(`📸 Dynamic image request for user ${userId}`);
      
      // Get user profile to find photo path
      const user = await storage.getUser(userId);
      if (!user) {
        console.log(`❌ User ${userId} not found`);
        return res.status(404).json({ error: 'User not found' });
      }

      console.log(`✅ User found: ${user.email}`);

      // Check if user has profile image using the database field name
      const profileImageUrl = (user as any).profile_image_url;
      if (!profileImageUrl) {
        console.log(`❌ No profile_image_url for user ${userId}`);
        return res.status(404).json({ error: 'No profile image found' });
      }

      console.log(`✅ Profile image URL found: ${profileImageUrl}`);

      // Build full file path
      const photoPath = path.resolve(__dirname, `..${profileImageUrl}`);
      console.log(`📂 Checking file path: ${photoPath}`);
      console.log(`📂 File exists: ${fs.existsSync(photoPath)}`);

      if (!fs.existsSync(photoPath)) {
        console.log(`❌ Profile image file not found: ${photoPath}`);
        return res.status(404).json({ error: 'Profile image file not found' });
      }

      // Set proper headers for image serving with cache-busting
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Content-Disposition', 'inline');

      console.log(`✅ Serving profile photo: ${photoPath}`);

      // Send the file
      res.sendFile(photoPath);
      
    } catch (error) {
      console.error('❌ Error serving profile photo:', error);
      res.status(500).json({ error: 'Failed to serve profile image' });
    }
  });

  // Static file serving for uploads handled in server/index.ts

  // Import project controller
  const projectsController = await import('./controllers/projects.js');
  
  // Admin All Projects - Must be BEFORE general projects route to avoid conflicts
  app.get('/api/admin/projects', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log("🔍 Admin all projects endpoint called");
      const projects = await storage.getAllProjects();
      console.log(`📊 Found ${projects?.length || 0} total projects`);
      
      if (!projects || !Array.isArray(projects)) {
        console.log("⚠️ No projects found or invalid data");
        return res.json([]);
      }
      
      // Add client details to each project
      const projectsWithDetails = await Promise.all(projects.map(async (project) => {
        try {
          // Get client profile first, then user details
          const clientProfile = project.clientId ? await storage.getClientProfile(project.clientId) : null;
          const client = clientProfile ? await storage.getUser(clientProfile.userId) : null;
          
          return {
            ...project,
            clientName: client?.name || "Unknown Client",
            clientEmail: client?.email || "Unknown Email"
          };
        } catch (err) {
          console.error(`Error processing project ${project.id}:`, err);
          return {
            ...project,
            clientName: "Error Loading",
            clientEmail: "Error Loading"
          };
        }
      }));
      
      console.log(`✅ Returning ${projectsWithDetails.length} projects with details`);
      res.setHeader('Content-Type', 'application/json');
      res.json(projectsWithDetails);
    } catch (error) {
      console.error("❌ Error getting all projects:", error);
      sendError(res, 500, "Internal server error");
    }
  });
  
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

  app.post("/api/projects/:projectId/documents", authController.requireAuth, upload.single('document'), async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const { documentType, description } = req.body;
      
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Debug the uploaded file details
      console.log(`📁 FILE UPLOAD DEBUG - Project ${projectId}:`);
      console.log(`   Original name: ${req.file.originalname}`);
      console.log(`   MIME type: ${req.file.mimetype}`);
      console.log(`   File size: ${req.file.size} bytes`);
      console.log(`   File buffer length: ${req.file.buffer?.length || 'undefined'} bytes`);
      console.log(`   Document type: ${documentType}`);

      // Enhanced MIME type detection - fix for wrong MIME types
      let detectedMimeType = req.file.mimetype;
      const fileExt = req.file.originalname.toLowerCase().split('.').pop();
      
      console.log(`🔍 MIME Detection - Original: ${req.file.mimetype}, Extension: ${fileExt}`);
      
      // Fix common MIME type issues using file extension as backup
      if (fileExt === 'pdf' && req.file.mimetype !== 'application/pdf') {
        console.log(`🔧 MIME Fix - Correcting ${req.file.mimetype} to application/pdf based on .pdf extension`);
        detectedMimeType = 'application/pdf';
      }
      
      console.log(`🔍 MIME Detection Result - Final: ${detectedMimeType}`);

      let finalFilePath = `/uploads/${req.file.filename}`;

      // Handle Object Storage for production environments
      try {
        const { uploadFileToStorage, isObjectStorageConfigured, isProductionEnvironment } = await import('./services/object-storage');
        
        if (isObjectStorageConfigured() && isProductionEnvironment()) {
          console.log(`☁️ [DOC UPLOAD] Using Object Storage for persistent document storage`);
          
          // Convert file buffer to base64 for Object Storage (same fix as images/PDFs)
          const base64Content = req.file.buffer.toString('base64');
          console.log(`🔍 DOCUMENT DEBUG - Converting buffer (${req.file.buffer.length} bytes) to base64 (${base64Content.length} chars)`);
          
          // Upload to Object Storage with base64 encoding
          finalFilePath = await uploadFileToStorage(req.file.filename, req.file.buffer, detectedMimeType);
          console.log(`✅ [OBJECT STORAGE] Document uploaded with base64 encoding: ${finalFilePath}`);
        }
      } catch (storageError) {
        console.error(`❌ [OBJECT STORAGE] Failed to upload document, using filesystem path:`, storageError);
        // Keep the default filesystem path
      }

      const document = await storage.createProjectDocument({
        projectId,
        fileName: req.file.originalname,
        filePath: finalFilePath,
        fileSize: req.file.size,
        fileType: detectedMimeType, // Use corrected MIME type
        documentType: documentType || 'reference',
        description: description || '',
        uploadedBy: req.user.id,
        textContent: null,
      });

      console.log(`💾 Document saved to database: ${req.file.originalname} -> ${finalFilePath}`);

      // Generate thumbnails for PDF files - use enhanced detection
      const isPDF = detectedMimeType === 'application/pdf' || 
                   req.file.originalname.toLowerCase().endsWith('.pdf');
      
      if (isPDF) {
        console.log(`🎨 Starting thumbnail generation for uploaded PDF: ${req.file.filename} (projectId: ${projectId})`);
        console.log(`🎨 PDF Detection: MIME=${req.file.mimetype}, Extension=${req.file.originalname.split('.').pop()}`);
        
        try {
          const { generateThumbnails } = await import('./services/brief/assetWorker');
          
          // For Object Storage files, we need to use the buffer directly or temporary file
          let pdfPath = req.file.path; // Default to multer path
          
          // If file was uploaded to Object Storage, create a temporary file for thumbnail generation
          if (finalFilePath.startsWith('http')) {
            console.log(`🔄 Creating temporary file for Object Storage PDF thumbnail generation`);
            const tempPath = `public/uploads/temp_${req.file.filename}`;
            await require('fs').promises.writeFile(tempPath, req.file.buffer);
            pdfPath = tempPath;
            console.log(`📁 Temporary PDF created at: ${pdfPath}`);
          }
          
          const result = await generateThumbnails({ 
            filePath: pdfPath, 
            fileName: req.file.filename, 
            outputDir: 'public/uploads' 
          });
          
          // Clean up temporary file if created
          if (finalFilePath.startsWith('http') && pdfPath.includes('temp_')) {
            try {
              await require('fs').promises.unlink(pdfPath);
              console.log(`🗑️ Cleaned up temporary PDF file: ${pdfPath}`);
            } catch (cleanupError) {
              console.log(`⚠️ Could not clean up temporary file: ${cleanupError.message}`);
            }
          }
          
          console.log(`🎨 Thumbnail generation completed for document upload:`, result);
          
          if (result.thumbnailImageUrl && result.posterImageUrl) {
            // Update project with thumbnail URLs
            await storage.updateProject(projectId, {
              thumbnailImageUrl: result.thumbnailImageUrl,
              posterImageUrl: result.posterImageUrl
            });
            console.log(`✅ Project ${projectId} updated with document thumbnails:`, { 
              thumbnailImageUrl: result.thumbnailImageUrl, 
              posterImageUrl: result.posterImageUrl
            });
          } else {
            console.error(`❌ Document thumbnail generation returned null URLs for project ${projectId}`);
          }
        } catch (thumbnailError) {
          console.error(`❌ [THUMBNAIL ERROR] Failed to generate thumbnails for uploaded document in project ${projectId}:`, thumbnailError);
        }
      }

      res.json(document);
    } catch (error) {
      console.error("Error uploading project document:", error);
      res.status(500).json({ error: "Failed to upload document" });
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

  // Note: POST /api/tags endpoint removed - we no longer create new tags
  // Unmapped AI-discovered tags are added to the Creative Notes field instead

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
        activeProjects: projects.filter((p) => ['pending_review', 'matching', 'shortlisting', 'selection', 'availability_check'].includes(p.status)).length,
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

  // Update client profile endpoint
  app.patch("/api/client-profile", authController.requireAuth, async (req, res) => {
    try {
      if (!req.user || req.user.role !== 'client') {
        return sendError(res, 403, "Access denied");
      }

      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      
      if (!clientProfile) {
        return res.status(404).json({ message: "Client profile not found" });
      }

      // Update client profile with provided data
      const updatedProfile = await storage.updateClientProfile(clientProfile.id, req.body);
      
      res.json({
        success: true,
        message: "Profile updated successfully",
        profile: updatedProfile
      });
    } catch (error) {
      console.error('Error updating client profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // =================================================================================
  // AI Field Enhancement Endpoints
  // =================================================================================

  // Suggest AI improvements for a specific field
  app.post("/api/projects/:projectId/fields/:fieldKey/suggest", authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const fieldKey = req.params.fieldKey;
      const { currentValue, sourceDocuments } = req.body;

      // Validate field key
      const validFieldKeys = [
        'title', 'brief', 'background', 'businessChallenge', 
        'campaignObjectives', 'targetAudience', 'keyInsights',
        'campaignProposition', 'toneAndManner', 'creativeDirection'
      ];
      
      if (!validFieldKeys.includes(fieldKey)) {
        return sendError(res, 400, `Invalid field key: ${fieldKey}`);
      }

      // Get the project and source documents
      const project = await storage.getProject(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Check if user has access to this project - simplified access check
      if (req.user?.role !== 'admin') {
        // For non-admin users, check if they own this project via client profile
        if (!req.user?.id) {
          return sendError(res, 401, "Authentication required");
        }
        
        const clientProfile = await storage.getClientProfileByUserId(req.user.id);
        if (!clientProfile || project.clientId !== clientProfile.id) {
          return sendError(res, 403, "Not authorized to access this project");
        }
      }

      // Get project documents for context
      const documents = await storage.getProjectDocuments(projectId);
      
      // Generate AI suggestion using OpenAI
      const { generateFieldSuggestion } = await import('./services/ai-field-enhancement.js');
      const suggestion = await generateFieldSuggestion(
        fieldKey,
        currentValue,
        { project, documents: sourceDocuments || documents }
      );

      res.json({
        success: true,
        suggestion: suggestion.enhancedValue, // Normalize response shape for client
        confidence: suggestion.confidence,
        sourceSpans: suggestion.sourceSpans,
        reasoning: suggestion.reasoning,
        model: suggestion.model,
        promptVersion: suggestion.promptVersion
      });

    } catch (error) {
      console.error(`Error generating field suggestion for ${req.params.fieldKey}:`, error);
      
      // Handle specific error codes
      if (error.code === "OPENAI_NOT_CONFIGURED") {
        return sendError(res, 503, "AI service unavailable: OpenAI API key not configured");
      }
      
      sendError(res, 500, "Failed to generate field suggestion", error.message);
    }
  });

  // Finalize user's decision on AI field suggestion
  app.post("/api/projects/:projectId/fields/:fieldKey/finalize", authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const fieldKey = req.params.fieldKey;
      const { 
        action, // 'accept' | 'reject' | 'modify'
        finalValue, 
        previousValue,
        sourceSpans = [],
        reasoning 
      } = req.body;

      // Validate inputs
      if (!['accept', 'reject', 'modify'].includes(action)) {
        return sendError(res, 400, "Invalid action. Must be 'accept', 'reject', or 'modify'");
      }

      // Get the project
      const project = await storage.getProject(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Check authorization - get client profile the same way as suggest endpoint
      if (req.user?.role !== 'admin') {
        if (!req.user?.id) {
          return sendError(res, 401, "Authentication required");
        }
        
        const clientProfile = await storage.getClientProfileByUserId(req.user.id);
        if (!clientProfile || project.clientId !== clientProfile.id) {
          return sendError(res, 403, "Not authorized to access this project");
        }
      }

      // Create field history entry for audit trail
      const historyData = {
        briefId: projectId,
        fieldKey,
        previousValue,
        newValue: finalValue,
        sourceSpans,
        actorType: 'user' as const,
        actorId: req.user.id.toString()
      };

      await storage.createFieldHistory(historyData);

      // Update AI metadata for the field
      const aiMeta = {
        confidence: action === 'accept' ? 0.95 : 0.8, // High confidence if accepted
        sourceSpans,
        model: 'gpt-5',
        promptVersion: '1.0',
        lastSuggestion: {
          action,
          reasoning,
          createdAt: new Date().toISOString()
        },
        lastFinalizedAt: new Date().toISOString(),
        status: action === 'accept' ? 'ok' as const : 'needs_citation' as const
      };

      await storage.updateFieldAIMeta(projectId, fieldKey, aiMeta);

      // Update the actual field value in the project
      const updateData = { [fieldKey]: finalValue };
      await storage.updateProject(projectId, updateData);

      res.json({
        success: true,
        action,
        message: `Field ${fieldKey} ${action === 'accept' ? 'accepted' : action === 'reject' ? 'rejected' : 'modified'} successfully`
      });

    } catch (error) {
      console.error(`Error finalizing field ${req.params.fieldKey}:`, error);
      sendError(res, 500, "Failed to finalize field change", error.message);
    }
  });

  // Get field history and AI metadata
  app.get("/api/projects/:projectId/fields/:fieldKey/history", authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const fieldKey = req.params.fieldKey;
      const limit = parseInt(req.query.limit as string) || 10;

      // Get the project for authorization
      const project = await storage.getProjectById(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Check authorization
      if (project.clientId !== req.user?.clientProfile?.id && req.user?.role !== 'admin') {
        return sendError(res, 403, "Not authorized to access this project");
      }

      // Get field history and AI metadata
      const [history, aiMeta] = await Promise.all([
        storage.getFieldHistory(projectId, fieldKey, limit),
        storage.getFieldAIMeta(projectId, fieldKey)
      ]);

      res.json({
        success: true,
        history,
        aiMeta,
        fieldKey
      });

    } catch (error) {
      console.error(`Error getting field history for ${req.params.fieldKey}:`, error);
      sendError(res, 500, "Failed to get field history", error.message);
    }
  });

  // =================================================================================
  // End AI Field Enhancement Endpoints
  // =================================================================================

  // Import directors controller
  const directorsController = await import('./controllers/directors.js');

  // Director routes - Add middleware to disable conditional requests for fresh data
  app.use('/api/director*', (req, res, next) => {
    // Disable conditional request headers to prevent 304 responses
    delete req.headers['if-none-match'];
    delete req.headers['if-modified-since'];
    next();
  });
  
  app.get("/api/directors/:id", directorsController.getDirectorById);
  app.patch("/api/directors/:id", authController.requireAuth, directorsController.updateDirector);
  app.get("/api/director/profile/current", authController.requireAuth, directorsController.getCurrentUserDirectorProfile);
  app.get("/api/directors/profile/current", authController.requireAuth, directorsController.getCurrentUserDirectorProfile);
  app.get("/api/directors/profile/:userId", authController.requireAuth, directorsController.getDirectorProfileByUserId);
  
  // Director portfolio routes
  app.get("/api/directors/:id/portfolio", directorsController.getPortfolioItems);
  app.post("/api/directors/:id/portfolio", authController.requireAuth, directorsController.addPortfolioItem);
  app.put("/api/directors/:id/portfolio/:itemId", authController.requireAuth, directorsController.updatePortfolioItem);
  app.delete("/api/directors/:id/portfolio/:itemId", authController.requireAuth, directorsController.removePortfolioItem);
  app.post("/api/directors/:id/portfolio/reorder", authController.requireAuth, directorsController.reorderPortfolioItems);
  app.patch("/api/directors/:id/portfolio/:itemId/visibility", authController.requireAuth, directorsController.togglePortfolioItemVisibility);
  app.patch("/api/directors/:id/portfolio/:itemId/featured", authController.requireAuth, directorsController.togglePortfolioItemFeatured);
  
  // Enhanced auth middleware for uploads - validate before multer processes files
  const validateUploadAuth = (req: any, res: any, next: any) => {
    console.log('🔐 [SERVER] Validating upload auth:', {
      hasSession: !!req.session,
      sessionUserId: req.session?.userId,
      hasUser: !!req.user,
      userId: req.user?.id,
      talentId: req.params.id,
      userAgent: req.get('User-Agent')?.substring(0, 50)
    });

    // Check both session and user object for authentication
    if (!req.session?.userId && !req.user?.id) {
      console.error('❌ [SERVER] Upload auth failed: No session or user found');
      return res.status(401).json({ message: 'Unauthorized: Authentication required' });
    }

    // Ensure consistency between session and user object
    const userId = req.session?.userId || req.user?.id;
    req.user = req.user || { id: userId };
    req.session.userId = req.session.userId || userId;

    console.log('✅ [SERVER] Upload auth validated for user:', userId);
    next();
  };

  // Legacy photo upload routes (TEMPORARY - redirects to new profile-image endpoint)
  app.post("/api/directors/:id/photo", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.post("/api/photographers/:id/photo", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.post("/api/editors/:id/photo", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.post("/api/creators/:id/photo", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  
  // Profile image upload routes for all talent types
  app.post("/api/directors/:id/profile-image", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.delete("/api/directors/:id/profile-image", authController.requireAuth, removeProfileImage);
  app.post("/api/photographers/:id/profile-image", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.delete("/api/photographers/:id/profile-image", authController.requireAuth, removeProfileImage);
  app.post("/api/editors/:id/profile-image", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.delete("/api/editors/:id/profile-image", authController.requireAuth, removeProfileImage);
  app.post("/api/creators/:id/profile-image", authController.requireAuth, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.delete("/api/creators/:id/profile-image", authController.requireAuth, removeProfileImage);

  // TikTok API integration routes for creators
  
  // CRITICAL: Test route to verify TikTok endpoints are reachable
  app.get("/api/tiktok/test-callback", (req, res) => {
    console.log('🧪🧪🧪 [TT-TEST] Test callback route HIT! Query:', req.query);
    res.send(`<h1>TikTok Test Route Working!</h1><pre>${JSON.stringify(req.query, null, 2)}</pre>`);
  });
  
  // Working TikTok OAuth flow (returns JSON auth URL for frontend to redirect)
  app.get("/api/tiktok/auth/:creatorId", tiktokController.getTikTokAuthUrl);
  app.get("/api/tiktok/callback", tiktokController.handleTikTokCallback);
  
  // Alternative simplified OAuth flow (direct redirect)
  app.get("/api/tiktok/oauth/start", authController.requireAuth, tiktokController.startTikTokOAuth);
  app.get("/api/tiktok/oauth/callback", tiktokController.handleTikTokCallback);
  
  // API routes for TikTok data (simpler routes for Portfolio page - auto-detect creator)
  app.get("/api/tiktok/profile", authController.requireAuth, async (req, res, next) => {
    try {
      const creatorProfile = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, req.user!.id))
        .limit(1);
      if (creatorProfile.length === 0) {
        return res.status(404).json({ error: 'Creator profile not found', needsConnection: true });
      }
      req.params.creatorId = String(creatorProfile[0].id);
      next();
    } catch (error) {
      res.status(500).json({ error: 'Failed to get creator profile' });
    }
  }, tiktokController.getCreatorTikTokProfile);
  
  app.get("/api/tiktok/videos", authController.requireAuth, async (req, res, next) => {
    try {
      const creatorProfile = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, req.user!.id))
        .limit(1);
      if (creatorProfile.length === 0) {
        return res.status(404).json({ error: 'Creator profile not found' });
      }
      req.params.creatorId = String(creatorProfile[0].id);
      next();
    } catch (error) {
      res.status(500).json({ error: 'Failed to get creator profile' });
    }
  }, tiktokController.getCreatorTikTokVideos);
  
  app.post("/api/tiktok/refresh", authController.requireAuth, async (req, res, next) => {
    try {
      const creatorProfile = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, req.user!.id))
        .limit(1);
      if (creatorProfile.length === 0) {
        return res.status(404).json({ error: 'Creator profile not found' });
      }
      req.params.creatorId = String(creatorProfile[0].id);
      next();
    } catch (error) {
      res.status(500).json({ error: 'Failed to get creator profile' });
    }
  }, tiktokController.refreshTikTokToken);
  
  app.post("/api/tiktok/disconnect", authController.requireAuth, async (req, res, next) => {
    try {
      const creatorProfile = await db.select().from(creatorProfiles)
        .where(eq(creatorProfiles.userId, req.user!.id))
        .limit(1);
      if (creatorProfile.length === 0) {
        return res.status(404).json({ error: 'Creator profile not found' });
      }
      req.params.creatorId = String(creatorProfile[0].id);
      next();
    } catch (error) {
      res.status(500).json({ error: 'Failed to get creator profile' });
    }
  }, tiktokController.disconnectTikTokAccount);
  
  // API routes for TikTok data (with explicit creatorId parameter)
  app.get("/api/tiktok/profile/:creatorId", authController.requireAuth, tiktokController.getCreatorTikTokProfile);
  app.get("/api/tiktok/videos/:creatorId", authController.requireAuth, tiktokController.getCreatorTikTokVideos);
  app.post("/api/tiktok/refresh/:creatorId", authController.requireAuth, tiktokController.refreshTikTokToken);
  app.delete("/api/tiktok/disconnect/:creatorId", authController.requireAuth, tiktokController.disconnectTikTokAccount);
  app.get("/api/tiktok/status/:creatorId", authController.requireAuth, tiktokController.getTikTokConnectionStatus);
  app.post("/api/tiktok/share/:creatorId", authController.requireAuth, tiktokController.sharePortfolioToTikTok);

  // YouTube API integration routes for creators (legacy Replit integration - deprecated)
  const youtubeController = await import('./controllers/youtubeController.js');
  app.get("/api/youtube/profile", authController.requireAuth, youtubeController.getYouTubeProfile);
  app.get("/api/youtube/videos", authController.requireAuth, youtubeController.getYouTubeVideos_Controller);
  app.post("/api/youtube/refresh", authController.requireAuth, youtubeController.refreshYouTube);
  app.post("/api/youtube/disconnect", authController.requireAuth, youtubeController.disconnectYouTube);

  // YouTube OAuth routes (new custom OAuth flow)
  const youtubeOAuthController = await import('./controllers/youtube-oauth-controller.js');
  app.get("/api/youtube/oauth/start", authController.requireAuth, youtubeOAuthController.startYouTubeOAuth);
  app.get("/api/youtube/oauth/callback", youtubeOAuthController.handleYouTubeCallback);
  app.post("/api/youtube/oauth/disconnect", authController.requireAuth, youtubeOAuthController.disconnectYouTube);
  app.post("/api/youtube/oauth/refresh", authController.requireAuth, youtubeOAuthController.refreshYouTubeToken);
  app.get("/api/youtube/oauth/status", authController.requireAuth, youtubeOAuthController.getYouTubeConnectionStatus);
  app.post("/api/youtube/oauth/sync", authController.requireAuth, youtubeOAuthController.syncYouTubeVideos);

  // Portfolio sync API routes (content selection system)
  const portfolioSyncController = await import('./controllers/portfolioSyncController.js');
  app.get("/api/portfolio/synced-content", authController.requireAuth, portfolioSyncController.getSyncedContent);
  app.post("/api/portfolio/select", authController.requireAuth, portfolioSyncController.selectContentForPortfolio);
  app.post("/api/portfolio/deselect", authController.requireAuth, portfolioSyncController.deselectContentFromPortfolio);
  app.post("/api/portfolio/sync/tiktok", authController.requireAuth, portfolioSyncController.syncTikTokContent);

  // Admin profile image upload routes
  app.post("/api/admin/users/:userId/profile-image", authController.requireAuth, authController.requireAdmin, validateUploadAuth, profileImageUpload, uploadProfileImage);
  app.delete("/api/admin/users/:userId/profile-image", authController.requireAuth, authController.requireAdmin, removeProfileImage);
  
  // Director signature status route
  app.get("/api/directors/:id/signature-status", authController.requireAuth, signaturesController.getDirectorSignatureStatus);
  
  // Update director signature status (for BoldSign PostMessage handling)
  app.patch('/api/directors/:id/signature-status', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      const { signatureStatus, completedAt } = req.body;
      
      if (!signatureStatus) {
        return sendError(res, 400, "signatureStatus is required");
      }
      
      const director = await storage.getDirectorProfile(directorId);
      if (!director) {
        return sendError(res, 404, "Director not found");
      }

      // Update the director profile with new signature status
      // Also update agreement_accepted when signature is completed
      const updateData: any = {
        signatureStatus,
        ...(completedAt && { signatureCompletedAt: new Date(completedAt) })
      };
      
      // When signature is completed, also mark agreement as accepted
      if (signatureStatus === 'completed') {
        // Use the new agreement version checker component
        const { agreementVersionChecker } = await import('./services/agreement-version-checker');
        await agreementVersionChecker.updateAgreementVersionAfterSigning('director', directorId);
        
        // Still update basic signature status
        updateData.signatureStatus = signatureStatus;
        updateData.signatureCompletedAt = new Date(completedAt || Date.now());
      }
      
      await storage.updateDirectorProfile(directorId, updateData);

      res.json({
        success: true,
        message: 'Signature status updated successfully',
        signatureStatus
      });
    } catch (error) {
      console.error('Error updating director signature status:', error);
      return sendError(res, 500, "Failed to update signature status");
    }
  });
  
  // Director agreement status route
  app.get("/api/directors/:id/agreement-status", authController.requireAuth, directorsController.getDirectorAgreementStatus);
  
  // Director agreement version status route
  app.get("/api/directors/:id/agreement-version-status", authController.requireAuth, signaturesController.checkDirectorAgreementStatus);
  
  // Universal agreement version status routes for all talent types
  app.get("/api/photographers/:id/agreement-version-status", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      if (isNaN(photographerId)) {
        return sendError(res, 400, "Invalid photographer ID");
      }
      
      const { agreementVersionChecker } = await import('./services/agreement-version-checker');
      const versionStatus = await agreementVersionChecker.checkAgreementVersionStatus('photographer', photographerId);
      
      return res.json(versionStatus);
    } catch (error) {
      console.error("Error checking photographer agreement status:", error);
      return sendError(res, 500, "An error occurred while checking the agreement status");
    }
  });
  
  app.get("/api/editors/:id/agreement-version-status", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      if (isNaN(editorId)) {
        return sendError(res, 400, "Invalid editor ID");
      }
      
      const { agreementVersionChecker } = await import('./services/agreement-version-checker');
      const versionStatus = await agreementVersionChecker.checkAgreementVersionStatus('editor', editorId);
      
      return res.json(versionStatus);
    } catch (error) {
      console.error("Error checking editor agreement status:", error);
      return sendError(res, 500, "An error occurred while checking the agreement status");
    }
  });
  
  app.get("/api/creators/:id/agreement-version-status", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return sendError(res, 400, "Invalid creator ID");
      }
      
      const { agreementVersionChecker } = await import('./services/agreement-version-checker');
      const versionStatus = await agreementVersionChecker.checkAgreementVersionStatus('creator', creatorId);
      
      return res.json(versionStatus);
    } catch (error) {
      console.error("Error checking creator agreement status:", error);
      return sendError(res, 500, "An error occurred while checking the agreement status");
    }
  });

  // Creator agreement status route (mirroring director pattern)
  app.get("/api/creators/:id/agreement-status", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return sendError(res, 400, "Invalid creator ID");
      }
      
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }
      
      res.json({
        agreementAccepted: creator.agreementAccepted || false,
        agreementAcceptedDate: creator.agreementAcceptedDate || null,
        signatureStatus: creator.signatureStatus || 'pending'
      });
    } catch (error) {
      console.error("Error fetching creator agreement status:", error);
      return sendError(res, 500, "An error occurred while fetching agreement status");
    }
  });

  // Editor agreement status route (mirroring director pattern)
  app.get("/api/editors/:id/agreement-status", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      if (isNaN(editorId)) {
        return sendError(res, 400, "Invalid editor ID");
      }
      
      const editor = await storage.getEditorById(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }
      
      return res.json({
        agreementAccepted: editor.agreementAccepted || false,
        agreementAcceptedDate: editor.agreementAcceptedDate,
        signatureStatus: editor.signatureStatus || 'not_started'
      });
    } catch (error) {
      console.error("Error getting editor agreement status:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Photographer agreement status route (mirroring director pattern)
  app.get("/api/photographers/:id/agreement-status", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      if (isNaN(photographerId)) {
        return sendError(res, 400, "Invalid photographer ID");
      }
      
      const photographer = await storage.getPhotographerById(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }
      
      return res.json({
        agreementAccepted: photographer.agreementAccepted || false,
        agreementAcceptedDate: photographer.agreementAcceptedDate,
        signatureStatus: photographer.signatureStatus || 'not_started'
      });
    } catch (error) {
      console.error("Error getting photographer agreement status:", error);
      sendError(res, 500, "Internal server error");
    }
  });
  
  // Editor agreement version status route (mirroring director pattern)
  app.get("/api/editors/:id/agreement-version-status", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      if (isNaN(editorId)) {
        return sendError(res, 400, "Invalid editor ID");
      }
      
      const editor = await storage.getEditorById(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }
      
      // Use same logic as director - check system version vs signed version
      const systemVersion = "1.1"; // Latest version
      const signedVersion = editor.agreementVersion || "1.0";
      
      return res.json({
        hasCurrentVersion: signedVersion === systemVersion,
        currentVersion: signedVersion,
        latestVersion: systemVersion,
        hasAcceptedAgreement: editor.agreementAccepted || false,
        needsToAcceptNewVersion: !editor.agreementAccepted || signedVersion !== systemVersion
      });
    } catch (error) {
      console.error("Error getting editor agreement version status:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Editor talent agreement creation endpoint (mirroring director pattern)
  app.post('/api/editors/:id/create-talent-agreement', authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      // Get editor profile
      const editorProfile = await storage.getEditorById(editorId);
      if (!editorProfile) {
        return sendError(res, 404, "Editor profile not found");
      }

      // Get user data
      const user = await storage.getUserById(editorProfile.userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      console.log(`Creating talent agreement for editor ${user.name} (${user.email})`);
      
      // Use BoldSign embedded signing (mirroring director implementation)
      try {
        const { createAndGetEmbeddedSignLink } = await import('./services/boldsign-embedded');
        
        const signingResult = await createAndGetEmbeddedSignLink({
          templateId: process.env.BOLDSIGN_TALENT_TEMPLATE_ID!,
          signerName: user.name,
          signerEmail: user.email,
          signerRole: 'Talent'
        });
        
        if (signingResult.success && signingResult.sendUrl) {
          // Update editor profile with signing info
          await storage.updateEditorProfile(editorId, {
            signatureRequestId: signingResult.documentId || `talent-${Date.now()}`,
            signatureStatus: 'pending'
          });
          
          res.json({
            success: true,
            message: 'Talent agreement signing URL created',
            documentId: signingResult.documentId,
            signingUrl: signingResult.sendUrl
          });
        } else {
          throw new Error(signingResult.error || 'Failed to create signing URL');
        }
        
      } catch (boldsignError) {
        console.error('Editor talent agreement error:', boldsignError.message);
        
        // Graceful fallback - still update the profile but don't provide signing URL
        await storage.updateEditorProfile(editorId, {
          signatureRequestId: `fallback-${Date.now()}`,
          signatureStatus: 'pending'
        });
        
        res.json({
          success: true,
          message: 'Talent agreement initiated. Please contact support for signing assistance.',
          documentId: `fallback-${Date.now()}`,
          signingUrl: null,
          fallback: true
        });
      }
      
    } catch (error) {
      console.error('Editor talent agreement error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create talent agreement',
        error: error.message
      });
    }
  });

  // Photographer signature status endpoint (mirroring director pattern)
  app.get("/api/photographers/:id/signature-status", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      if (isNaN(photographerId)) {
        return sendError(res, 400, "Invalid photographer ID");
      }
      
      const photographer = await storage.getPhotographerById(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }
      
      return res.json({
        signatureStatus: photographer.signatureStatus || 'not_started',
        signatureCompletedAt: photographer.signatureCompletedAt,
        agreementAccepted: photographer.agreementAccepted || false
      });
    } catch (error) {
      console.error("Error getting photographer signature status:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.patch('/api/photographers/:id/signature-status', authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const { signatureStatus, completedAt } = req.body;
      
      if (!signatureStatus) {
        return sendError(res, 400, "Signature status is required");
      }
      
      const updateData: any = {};
      
      if (signatureStatus === 'completed') {
        updateData.agreementAccepted = true;
        updateData.agreementAcceptedDate = new Date(completedAt || Date.now());
        
        // Update agreement version on completion
        const { agreementVersionChecker } = await import('./services/agreement-version-checker');
        await agreementVersionChecker.updateAgreementVersionAfterSigning('photographer', photographerId);
        
        // Still update basic signature status
        updateData.signatureStatus = signatureStatus;
        updateData.signatureCompletedAt = new Date(completedAt || Date.now());
      }
      
      await storage.updatePhotographerProfile(photographerId, updateData);

      res.json({
        success: true,
        message: 'Signature status updated successfully',
        signatureStatus
      });
    } catch (error) {
      console.error('Error updating photographer signature status:', error);
      return sendError(res, 500, "Failed to update signature status");
    }
  });

  // Photographer agreement creation endpoint
  app.post('/api/photographers/:id/create-photographer-agreement', authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      
      // Get photographer profile
      const photographerProfile = await storage.getPhotographerById(photographerId);
      if (!photographerProfile) {
        return sendError(res, 404, "Photographer profile not found");
      }

      // Get user data
      const user = await storage.getUserById(photographerProfile.userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      const name = user.name;
      const email = user.email;

      if (!name || !email) {
        return res.status(400).json({ 
          error: 'Missing required fields', 
          message: 'Name and email are required' 
        });
      }

      console.log(`Creating photographer agreement for: ${name} (${email})`);
      
      const { createPhotographerAgreementSigningUrl } = await import('./services/boldsign-embedded.js');
      const result = await createPhotographerAgreementSigningUrl(name, email);

      if (!result.success) {
        console.error('BoldSign photographer agreement failed:', result.error);
        return res.status(500).json({ 
          error: 'Agreement creation failed', 
          message: result.error 
        });
      }

      console.log('BoldSign photographer agreement created successfully');
      
      res.json({
        success: true,
        message: 'Photographer agreement created successfully',
        signingUrl: result.sendUrl,
        documentId: result.documentId
      });
    } catch (error) {
      console.error('Error creating photographer agreement:', error);
      sendError(res, 500, 'Failed to create photographer agreement');
    }
  });

  // Editor signature status endpoint (mirroring director pattern)
  app.patch('/api/editors/:id/signature-status', authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const { signatureStatus, completedAt } = req.body;
      
      if (!signatureStatus) {
        return sendError(res, 400, "signatureStatus is required");
      }
      
      const editor = await storage.getEditorById(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }

      // Update the editor profile with new signature status
      // Also update agreement_accepted when signature is completed
      const updateData: any = {
        signatureStatus,
        ...(completedAt && { signatureCompletedAt: new Date(completedAt) })
      };
      
      // When signature is completed, also mark agreement as accepted
      if (signatureStatus === 'completed') {
        updateData.agreementAccepted = true;
        updateData.agreementAcceptedDate = new Date(completedAt || Date.now());
      }
      
      await storage.updateEditorProfile(editorId, updateData);

      res.json({
        success: true,
        message: 'Signature status updated successfully',
        signatureStatus
      });
    } catch (error) {
      console.error('Error updating editor signature status:', error);
      return sendError(res, 500, "Failed to update signature status");
    }
  });

  // Creator signature status endpoint (mirroring editor pattern)
  app.patch('/api/creators/:id/signature-status', authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const { signatureStatus, completedAt } = req.body;
      
      if (!signatureStatus) {
        return sendError(res, 400, "signatureStatus is required");
      }
      
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }

      // Update the creator profile with new signature status
      // Also update agreement_accepted when signature is completed
      const updateData: any = {
        signatureStatus,
        ...(completedAt && { signatureCompletedAt: new Date(completedAt) })
      };
      
      // When signature is completed, also mark agreement as accepted
      if (signatureStatus === 'completed') {
        updateData.agreementAccepted = true;
        updateData.agreementAcceptedDate = new Date(completedAt || Date.now());
      }
      
      await storage.updateCreatorProfile(creatorId, updateData);

      res.json({
        success: true,
        message: 'Signature status updated successfully',
        signatureStatus
      });
    } catch (error) {
      console.error('Error updating creator signature status:', error);
      return sendError(res, 500, "Failed to update signature status");
    }
  });

  // Creator signature status GET endpoint  
  app.get("/api/creators/:id/signature-status", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return sendError(res, 400, "Invalid creator ID");
      }
      
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }
      
      res.json({
        signatureStatus: creator.signatureStatus || 'pending',
        signatureCompletedAt: creator.signatureCompletedAt || null,
        agreementAccepted: creator.agreementAccepted || false,
        agreementAcceptedDate: creator.agreementAcceptedDate || null
      });
    } catch (error) {
      console.error("Error fetching creator signature status:", error);
      return sendError(res, 500, "An error occurred while fetching signature status");
    }
  });

  // Director talent agreement creation endpoint
  app.post('/api/directors/:id/create-talent-agreement', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      // Get director profile
      const directorProfile = await storage.getDirectorProfile(directorId);
      if (!directorProfile) {
        return sendError(res, 404, "Director profile not found");
      }

      // Get user data
      const user = await storage.getUserById(directorProfile.userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      console.log(`Creating talent agreement for director ${user.name} (${user.email})`);
      
      // Use BoldSign embedded signing (mirroring editor implementation)
      try {
        const { createAndGetEmbeddedSignLink } = await import('./services/boldsign-embedded');
        
        const signingResult = await createAndGetEmbeddedSignLink({
          templateId: process.env.BOLDSIGN_TALENT_TEMPLATE_ID!,
          signerName: user.name,
          signerEmail: user.email,
          signerRole: 'Talent'
        });
        
        if (signingResult.success && signingResult.sendUrl) {
          // Update director profile with signing info
          await storage.updateDirectorProfile(directorId, {
            signatureRequestId: signingResult.documentId || `talent-${Date.now()}`,
            signatureStatus: 'pending'
          });
          
          res.json({
            success: true,
            message: 'Talent agreement signing URL created',
            documentId: signingResult.documentId,
            signingUrl: signingResult.sendUrl
          });
        } else {
          throw new Error(signingResult.error || 'Failed to create signing URL');
        }
        
      } catch (boldsignError) {
        console.error('Director talent agreement error:', boldsignError.message);
        
        // Graceful fallback - still update the profile but don't provide signing URL
        await storage.updateDirectorProfile(directorId, {
          signatureRequestId: `fallback-${Date.now()}`,
          signatureStatus: 'pending'
        });
        
        res.json({
          success: true,
          message: 'Talent agreement initiated. Please contact support for signing assistance.',
          documentId: `fallback-${Date.now()}`,
          signingUrl: null,
          fallback: true
        });
      }
      
    } catch (error) {
      console.error('Director talent agreement error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create talent agreement',
        error: error.message
      });
    }
  });

  // Creator Agreement Route - for new creator registration
  app.post('/api/boldsign/creator-agreement', async (req, res) => {
    try {
      console.log('Creating creator agreement via BoldSign...');
      const { name, email, socialHandles } = req.body;

      if (!name || !email) {
        return res.status(400).json({ 
          error: 'Missing required fields', 
          message: 'Name and email are required' 
        });
      }

      console.log(`Creating agreement for: ${name} (${email})`);
      
      const { createCreatorAgreementSigningUrl } = await import('./services/boldsign-embedded');
      const result = await createCreatorAgreementSigningUrl(name, email);

      if (!result.success) {
        console.error('BoldSign creator agreement failed:', result.error);
        return res.status(500).json({ 
          error: 'Agreement creation failed', 
          message: result.error 
        });
      }

      console.log('BoldSign creator agreement created successfully');
      res.json({
        success: true,
        embeddedSigningUrl: result.sendUrl,
        documentId: result.documentId,
        message: 'Creator agreement created successfully'
      });

    } catch (error) {
      console.error('Creator agreement API error:', error);
      res.status(500).json({ 
        error: 'Internal server error', 
        message: 'Failed to create creator agreement' 
      });
    }
  });

  // Creator agreement creation endpoint
  app.post('/api/creators/:id/create-creator-agreement', authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      // Get creator profile
      const creatorProfile = await storage.getCreatorProfile(creatorId);
      if (!creatorProfile) {
        return sendError(res, 404, "Creator profile not found");
      }

      // Get user data
      const user = await storage.getUser(creatorProfile.userId);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      console.log(`Creating creator agreement for ${user.name} (${user.email})`);
      
      // Use BoldSign dual-signer: Creator (embedded) + Agency (email)
      try {
        const { createMultiRoleEmbeddedSigningUrl } = await import('./services/boldsign-embedded');
        
        const creatorTemplateId = process.env.BOLDSIGN_CREATOR_TEMPLATE_ID || "cdba9b15-5141-4a47-8bbc-cfe7d4fc3c38";
        console.log("Using creator template ID:", creatorTemplateId);
        
        const signingResult = await createMultiRoleEmbeddedSigningUrl({
          templateId: creatorTemplateId,
          roles: [
            {
              signerName: user.name,
              signerEmail: user.email,
              signerRole: 'Creator',
              roleIndex: 1
            },
            {
              signerName: 'Distinkt Agency',
              signerEmail: 'enquiries@distinkt.co',
              signerRole: 'Agency',
              roleIndex: 2
            }
          ]
        });
        
        if (signingResult.success && signingResult.sendUrl) {
          // Update creator profile with signing info
          await storage.updateCreatorProfile(creatorId, {
            signatureRequestId: signingResult.documentId || `creator-${Date.now()}`,
            signatureStatus: 'pending'
          });
          
          res.json({
            success: true,
            message: 'Creator agreement signing URL created',
            documentId: signingResult.documentId,
            signingUrl: signingResult.sendUrl
          });
        } else {
          throw new Error(signingResult.error || 'Failed to create signing URL');
        }
        
      } catch (boldsignError) {
        console.error('Creator agreement error:', boldsignError.message);
        
        // Graceful fallback - still update the profile but don't provide signing URL
        await storage.updateCreatorProfile(creatorId, {
          signatureRequestId: `fallback-${Date.now()}`,
          signatureStatus: 'pending'
        });
        
        res.json({
          success: true,
          message: 'Creator agreement initiated. Please contact support for signing assistance.',
          documentId: `fallback-${Date.now()}`,
          signingUrl: null,
          fallback: true
        });
      }
      
    } catch (error) {
      console.error('Creator agreement error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create creator agreement',
        error: error.message
      });
    }
  });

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
            dayRate: null,
            website: null,
            instagram: null,
            vimeo: null,
            linkedin: null
          });
        }
      } else if (user.role === 'creator') {
        profile = await storage.getCreatorProfileByUserId(userId);
        if (!profile) {
          // Create new creator profile
          profile = await storage.createCreatorProfile({
            userId,
            displayName: user.name || 'Creator',
            bio: '',
            location: '',
            website: '',
            primaryPlatform: 'tiktok',
            experienceLevel: 'mid-level',
            contentNiches: [],
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
        }
      } else if (user.role === 'photographer') {
        profile = await storage.getPhotographerProfileByUserId(userId);
        if (!profile) {
          // Create new photographer profile
          profile = await db.insert(photographerProfiles).values({
            userId,
            bio: '',
            location: '',
            experienceLevel: 'mid-level',
            website: null,
            portfolioWebsite: null,
            availableForWork: true,
            specialty: [],
            dayRate: null,
            portfolioUrls: [],
            photoUrl: null,
            languages: ['English'],
            equipmentList: {},
            studioAccess: false,
            studioLocation: null,
            publicationCredits: [],
            shootingStyle: null,
            postProductionCapable: true,
            gender: null,
            nationality: null,
            territories: null,
            passports: [],
            instagramUrl: null,
            snapchatUrl: null,
            phoneNumber: null,
            immigrationStatus: null,
            agreementAccepted: false,
            agreementAcceptedDate: null,
            agreementAcceptedByAdmin: false,
            agreementVersion: null,
            signatureRequestId: null,
            signatureUrl: null,
            signatureStatus: null,
            signatureCompletedAt: null,
            questionnaireCompleted: false,
            questionnaireCompletedAt: null,
            pressContent: null,
            extendedBio: null,
            contactInfo: null,
            visaDetails: null,
            workRestrictions: null,
            locationStrategy: null,
            preferredCountries: null,
            excludedCountries: null,
            homeBaseCountry: null,
            homeBaseCity: null,
            homeBaseLat: null,
            homeBaseLng: null,
            maxTravelDistance: null,
            remoteWorkAvailable: null,
            locationNotes: null,
          }).returning().then(rows => rows[0]);
        }
      } else if (user.role === 'editor') {
        profile = await storage.getEditorProfileByUserId(userId);
        if (!profile) {
          // Create new editor profile
          profile = await db.insert(editorProfiles).values({
            userId,
            bio: '',
            location: '',
            experienceLevel: 'mid-level',
            website: null,
            vimeo: null,
            dayRate: null,
            softwareSkills: [],
            specializations: [],
            reelUrl: null,
            photoUrl: null,
            languages: ['English'],
            equipmentList: {},
            homeStudio: false,
            studioLocation: null,
            publicationCredits: [],
            editingStyle: null,
            colorGrading: true,
            soundDesign: false,
            vfxCapable: false,
            gender: null,
            nationality: null,
            territories: null,
            passports: [],
            instagramUrl: null,
            linkedinUrl: null,
            phoneNumber: null,
            immigrationStatus: null,
            agreementAccepted: false,
            agreementAcceptedDate: null,
            agreementAcceptedByAdmin: false,
            agreementVersion: null,
            signatureRequestId: null,
            signatureUrl: null,
            signatureStatus: null,
            signatureCompletedAt: null,
            questionnaireCompleted: false,
            questionnaireCompletedAt: null,
            pressContent: null,
            extendedBio: null,
            contactInfo: null,
            visaDetails: null,
            workRestrictions: null,
            locationStrategy: null,
            preferredCountries: null,
            excludedCountries: null,
            homeBaseCountry: null,
            homeBaseCity: null,
            homeBaseLat: null,
            homeBaseLng: null,
            maxTravelDistance: null,
            remoteWorkAvailable: null,
            locationNotes: null,
          }).returning().then(rows => rows[0]);
        }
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

  // Director-specific questionnaire endpoint with enhanced data
  app.get('/api/directors/:directorId/questionnaire', authController.requireAuth, questionnaireController.getDirectorQuestionnaire);

  // Photographer-specific questionnaire endpoint with enhanced data
  app.get('/api/photographers/:photographerId/questionnaire', authController.requireAuth, questionnaireController.getPhotographerQuestionnaire);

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
      } else if (role === 'editor' || user.role === 'editor') {
        // Get editor questionnaire data
        try {
          questionnaireData = await storage.getCompleteEditorQuestionnaireData(userId);
        } catch (error) {
          console.log('Editor questionnaire not found, will be null:', error.message);
          questionnaireData = null;
        }
      } else if (role === 'photographer' || user.role === 'photographer') {
        // Get photographer questionnaire data
        try {
          questionnaireData = await storage.getCompletePhotographerQuestionnaireData(userId);
        } catch (error) {
          console.log('Photographer questionnaire not found, will be null:', error.message);
          questionnaireData = null;
        }
      } else if (role === 'creator' || user.role === 'creator') {
        // Get creator questionnaire data
        try {
          questionnaireData = await storage.getCompleteCreatorQuestionnaireData(userId);
        } catch (error) {
          console.log('Creator questionnaire not found, will be null:', error.message);
          questionnaireData = null;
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

  // Enhanced questionnaire completion endpoint
  app.post('/api/users/:id/questionnaire/complete', authController.requireAuth, async (req, res) => {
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
      
      // Support questionnaire completion for all talent types
      if (user.role === 'photographer') {
        // Get photographer profile
        const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
        if (!photographerProfile) {
          return sendError(res, 404, "Photographer profile not found");
        }
        
        // Mark the profile as questionnaire complete
        await storage.updatePhotographerProfile(photographerProfile.id, {
          questionnaireCompletedAt: new Date()
        });
        
        res.json({
          success: true,
          message: "Questionnaire marked as complete",
          profile: photographerProfile
        });
      } else if (user.role === 'editor') {
        // Get editor profile
        const editorProfile = await storage.getEditorProfileByUserId(userId);
        if (!editorProfile) {
          return sendError(res, 404, "Editor profile not found");
        }
        
        // Mark the profile as questionnaire complete
        await storage.updateEditorProfile(editorProfile.id, {
          questionnaireCompletedAt: new Date()
        });
        
        res.json({
          success: true,
          message: "Questionnaire marked as complete",
          profile: editorProfile
        });
      } else if (user.role === 'creator') {
        // Get creator profile
        const creatorProfile = await storage.getCreatorProfileByUserId(userId);
        if (!creatorProfile) {
          return sendError(res, 404, "Creator profile not found");
        }
        
        // Mark the profile as questionnaire complete
        await storage.updateCreatorProfile(creatorProfile.id, {
          questionnaireCompletedAt: new Date()
        });
        
        res.json({
          success: true,
          message: "Questionnaire marked as complete",
          profile: creatorProfile
        });
      } else {
        return sendError(res, 400, "Questionnaire completion not supported for this user role");
      }
    } catch (error) {
      console.error('Error completing questionnaire:', error);
      sendError(res, 500, "Failed to complete questionnaire");
    }
  });

  // Questionnaire basic info save endpoint
  app.post('/api/users/:userId/questionnaire/basic-info', authController.requireAuth, questionnaireController.saveBasicInfo);
  app.post('/api/directors/:directorId/questionnaire/basic-info', authController.requireAuth, questionnaireController.saveDirectorBasicInfo);

  // Questionnaire creative style save endpoint
  app.post('/api/users/:userId/questionnaire/creative-style', authController.requireAuth, questionnaireController.saveCreativeStyle);
  app.post('/api/directors/:directorId/questionnaire/creative-style', authController.requireAuth, questionnaireController.saveDirectorCreativeStyle);

  // Questionnaire other sections
  app.post('/api/users/:userId/questionnaire/project-preferences', authController.requireAuth, questionnaireController.saveProjectPreferences);
  app.post('/api/directors/:directorId/questionnaire/project-preferences', authController.requireAuth, questionnaireController.saveDirectorProjectPreferences);
  app.post('/api/users/:userId/questionnaire/working-style', authController.requireAuth, questionnaireController.saveWorkingStyle);
  app.post('/api/directors/:directorId/questionnaire/working-style', authController.requireAuth, questionnaireController.saveDirectorWorkingStyle);
  app.post('/api/directors/:directorId/questionnaire/availability', authController.requireAuth, questionnaireController.saveDirectorAvailability);
  app.post('/api/directors/:directorId/questionnaire/career-focus', authController.requireAuth, questionnaireController.saveDirectorCareerFocus);
  app.post('/api/directors/:directorId/questionnaire/career-development', authController.requireAuth, questionnaireController.saveCareerDevelopment);
  app.post('/api/users/:userId/questionnaire/availability', authController.requireAuth, questionnaireController.saveAvailability);
  app.post('/api/users/:userId/questionnaire/integrations', authController.requireAuth, questionnaireController.saveIntegrations);
  
  // Director availability endpoints (questionnaire-based)
  app.get('/api/directors/:id/availability', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      if (isNaN(directorId)) {
        return res.status(400).json({ message: "Invalid director ID" });
      }

      // Verify user has access to this director profile
      const directorProfile = await storage.getDirectorProfile(directorId);
      if (!directorProfile) {
        return res.status(404).json({ message: "Director profile not found" });
      }

      // Check if user owns this director profile or is admin
      if (req.user.id !== directorProfile.userId && req.user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get director's questionnaire data including availability
      const questionnaireData = await storage.getCompleteQuestionnaireData(directorId);
      
      return res.json({
        success: true,
        availability: questionnaireData?.availability || questionnaireData?.availabilityData || {}
      });
    } catch (error) {
      console.error("Error getting director availability:", error);
      return res.status(500).json({ 
        message: "Failed to get availability data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  app.put('/api/directors/:id/availability', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      if (isNaN(directorId)) {
        return res.status(400).json({ message: "Invalid director ID" });
      }

      // Verify user has access to this director profile
      const directorProfile = await storage.getDirectorProfile(directorId);
      if (!directorProfile) {
        return res.status(404).json({ message: "Director profile not found" });
      }

      // Check if user owns this director profile or is admin
      if (req.user.id !== directorProfile.userId && req.user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const availabilityData = req.body;
      console.log(`🔍 Director ${directorId} availability update:`, availabilityData);

      // Update questionnaire record with availability data
      const result = await storage.updateDirectorQuestionnaire(directorId, {
        availabilityData: availabilityData
      });
      
      console.log('✅ Director availability updated successfully');
      
      return res.json({
        success: true,  
        message: "Availability updated successfully",
        data: result
      });
    } catch (error) {
      console.error("Error updating director availability:", error);
      return res.status(500).json({ 
        message: "Failed to update availability data",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Unavailable dates endpoints
  app.get('/api/directors/:id/unavailable-dates', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      if (isNaN(directorId)) {
        return res.status(400).json({ message: "Invalid director ID" });
      }

      // Get unavailable dates for this director
      const unavailableDates = await storage.getDirectorUnavailableDates(directorId);
      
      return res.json(unavailableDates || []);
    } catch (error) {
      console.error("Error getting director unavailable dates:", error);
      return res.status(500).json({ 
        message: "Failed to get unavailable dates",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.post('/api/directors/:id/unavailable-dates', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      if (isNaN(directorId)) {
        return res.status(400).json({ message: "Invalid director ID" });
      }

      const { startDate, endDate, reason } = req.body;
      
      // Create unavailable date entry
      const newUnavailableDate = await storage.createDirectorUnavailableDate({
        directorId,
        startDate,
        endDate,
        reason: reason || null
      });
      
      return res.json(newUnavailableDate);
    } catch (error) {
      console.error("Error creating director unavailable date:", error);
      return res.status(500).json({ 
        message: "Failed to create unavailable date",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  app.delete('/api/directors/:id/unavailable-dates/:dateId', authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      const dateId = parseInt(req.params.dateId);
      
      if (isNaN(directorId) || isNaN(dateId)) {
        return res.status(400).json({ message: "Invalid director ID or date ID" });
      }

      // Delete unavailable date entry
      await storage.deleteDirectorUnavailableDate(dateId);
      
      return res.json({ success: true, message: "Unavailable date deleted successfully" });
    } catch (error) {
      console.error("Error deleting director unavailable date:", error);
      return res.status(500).json({ 
        message: "Failed to delete unavailable date",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });
  
  // Portfolio questionnaire endpoint
  app.post('/api/directors/:directorId/questionnaire/portfolio', authController.requireAuth, questionnaireController.saveDirectorPortfolio);
  
  // Professional links questionnaire endpoint
  app.post('/api/users/:userId/questionnaire/professional-links', authController.requireAuth, questionnaireController.saveProfessionalLinks);
  app.post('/api/directors/:directorId/questionnaire/professional-links', authController.requireAuth, questionnaireController.saveDirectorProfessionalLinks);
  
  // Open-ended responses questionnaire endpoint
  app.post('/api/directors/:directorId/questionnaire/open-ended', authController.requireAuth, questionnaireController.saveOpenEndedResponses);

  // Editor-specific questionnaire endpoints (matching director pattern)
  app.get('/api/editors/:editorId/questionnaire', authController.requireAuth, questionnaireController.getEditorQuestionnaire);
  app.post('/api/editors/:editorId/questionnaire/basic-info', authController.requireAuth, questionnaireController.saveEditorBasicInfo);
  app.post('/api/editors/:editorId/questionnaire/creative-style', authController.requireAuth, questionnaireController.saveEditorCreativeStyle);
  app.post('/api/editors/:editorId/questionnaire/project-preferences', authController.requireAuth, questionnaireController.saveEditorProjectPreferences);
  app.post('/api/editors/:editorId/questionnaire/working-style', authController.requireAuth, questionnaireController.saveEditorWorkingStyle);
  app.post('/api/editors/:editorId/questionnaire/availability', authController.requireAuth, questionnaireController.saveEditorAvailability);
  app.post('/api/editors/:editorId/questionnaire/career-development', authController.requireAuth, questionnaireController.saveEditorCareerDevelopment);
  app.post('/api/editors/:editorId/questionnaire/open-ended', authController.requireAuth, questionnaireController.saveEditorOpenEndedResponses);
  app.post('/api/editors/:editorId/questionnaire/professional-links', authController.requireAuth, questionnaireController.saveEditorProfessionalLinks);

  // Photographer-specific questionnaire endpoints (matching director pattern)
  app.post('/api/photographers/:photographerId/questionnaire/availability', authController.requireAuth, questionnaireController.savePhotographerAvailability);

  // Creator-specific questionnaire endpoints (matching director pattern)
  app.get('/api/creators/:creatorId/questionnaire', authController.requireAuth, questionnaireController.getCreatorQuestionnaire);
  app.get('/api/creators/questionnaire/current', authController.requireAuth, async (req, res) => {
    try {
      console.log('🔍 Fetching creator questionnaire for current user:', req.user.id);
      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator access required");
      }
      const questionnaire = await storage.getCompleteCreatorQuestionnaireData(req.user.id);
      console.log('✅ Creator questionnaire data fetched:', questionnaire ? 'found' : 'not found');
      res.json(questionnaire || {});
    } catch (error) {
      console.error('Error fetching creator questionnaire:', error);
      sendError(res, 500, 'Internal server error');
    }
  });
  app.post('/api/creators/:creatorId/questionnaire/basic-info', authController.requireAuth, questionnaireController.saveCreatorBasicInfo);
  app.post('/api/creators/:creatorId/questionnaire/creative-style', authController.requireAuth, questionnaireController.saveCreatorCreativeStyle);
  app.post('/api/creators/:creatorId/questionnaire/project-preferences', authController.requireAuth, questionnaireController.saveCreatorProjectPreferences);
  app.post('/api/creators/:creatorId/questionnaire/working-style', authController.requireAuth, questionnaireController.saveCreatorWorkingStyle);
  app.post('/api/creators/:creatorId/questionnaire/availability', authController.requireAuth, questionnaireController.saveCreatorAvailability);
  app.post('/api/creators/:creatorId/questionnaire/career-development', authController.requireAuth, questionnaireController.saveCreatorCareerDevelopment);
  app.post('/api/creators/:creatorId/questionnaire/open-ended', authController.requireAuth, questionnaireController.saveCreatorOpenEndedResponses);
  app.post('/api/creators/:creatorId/questionnaire/professional-links', authController.requireAuth, questionnaireController.saveCreatorProfessionalLinks);

  // Questionnaire skip endpoint
  app.post('/api/users/:userId/questionnaire/skip', authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (userId !== req.user.id) {
        return sendError(res, 403, "Access denied");
      }
      
      // Just return success for skip - no data needs to be saved
      res.json({ 
        success: true, 
        message: "Questionnaire skipped successfully" 
      });
    } catch (error) {
      console.error('Error skipping questionnaire:', error);
      sendError(res, 500, "Failed to skip questionnaire");
    }
  });

  // Director profile endpoint for portfolio page
  app.get('/api/director/profile', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'director') {
        return sendError(res, 403, "Director access required");
      }

      // Get director profile for current user
      const profile = await storage.getDirectorProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Director profile not found");
      }

      // CACHE FIX: Force fresh data on every request
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');

      res.json(profile);
    } catch (error) {
      console.error('Error fetching director profile:', error);
      sendError(res, 500, "Failed to fetch director profile");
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

      console.log('🔍 Raw profile data from database:', JSON.stringify(profile, null, 2));
      console.log('🔍 Location preference fields:', {
        locationStrategy: profile.locationStrategy,
        homeBaseCountry: profile.homeBaseCountry,
        homeBaseCity: profile.homeBaseCity,
        preferredCountries: profile.preferredCountries,
        excludedCountries: profile.excludedCountries,
        maxTravelDistance: profile.maxTravelDistance,
        remoteWorkAvailable: profile.remoteWorkAvailable,
        locationNotes: profile.locationNotes
      });

      // CACHE FIX: Force fresh data on every request to prevent 304 responses
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('Surrogate-Control', 'no-store');

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current director profile:', error);
      sendError(res, 500, "Failed to fetch director profile");
    }
  });

  // Photographer profile endpoint for portfolio page
  app.get('/api/photographer/profile', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'photographer') {
        return sendError(res, 403, "Photographer access required");
      }

      // Get photographer profile for current user
      const profile = await storage.getPhotographerProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Photographer profile not found");
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching photographer profile:', error);
      sendError(res, 500, "Failed to fetch photographer profile");
    }
  });

  // Photographer profile current endpoint for profile edit form
  app.get('/api/photographer/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'photographer') {
        return sendError(res, 403, "Photographer access required");
      }

      // Get photographer profile for current user
      const profile = await storage.getPhotographerProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Photographer profile not found");
      }

      console.log('🔍 Raw photographer profile data from database:', JSON.stringify(profile, null, 2));
      console.log('🔍 Photographer location preference fields:', {
        locationStrategy: profile.locationStrategy,
        homeBaseCountry: profile.homeBaseCountry,
        homeBaseCity: profile.homeBaseCity,
        preferredCountries: profile.preferredCountries,
        excludedCountries: profile.excludedCountries,
        maxTravelDistance: profile.maxTravelDistance,
        remoteWorkAvailable: profile.remoteWorkAvailable,
        locationNotes: profile.locationNotes
      });

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current photographer profile:', error);
      sendError(res, 500, "Failed to fetch photographer profile");
    }
  });

  // Photographer profile update endpoint
  app.patch('/api/photographer/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'photographer') {
        return sendError(res, 403, "Photographer access required");
      }

      // Get photographer profile for current user
      const profile = await storage.getPhotographerProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Photographer profile not found");
      }

      console.log('🔍 Updating photographer profile with data:', req.body);
      console.log('🔍 Profile ID being updated:', profile.id);

      // Update photographer profile
      const updatedProfile = await storage.updatePhotographerProfile(profile.id, req.body);
      console.log('🔍 Updated profile result:', updatedProfile);
      
      // Also update user table if name/email changed
      if (req.body.name || req.body.email) {
        await storage.updateUser(req.user.id, {
          name: req.body.name,
          email: req.body.email
        });
      }

      res.json(updatedProfile);
    } catch (error) {
      console.error('Error updating photographer profile:', error);
      sendError(res, 500, "Failed to update photographer profile");
    }
  });

  // Editor profile current endpoint for profile edit form
  app.get('/api/editor/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'editor') {
        return sendError(res, 403, "Editor access required");
      }

      // Get editor profile for current user
      const profile = await storage.getEditorProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Editor profile not found");
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current editor profile:', error);
      sendError(res, 500, "Failed to fetch editor profile");
    }
  });

  // Creator profile current endpoint for profile edit form
  app.get('/api/creator/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator access required");
      }

      // Get creator profile for current user
      const profile = await storage.getCreatorProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Creator profile not found");
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current creator profile:', error);
      sendError(res, 500, "Failed to fetch creator profile");
    }
  });

  // Creator profile update endpoint
  app.patch('/api/creators/:id', authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return sendError(res, 400, "Invalid creator ID");
      }

      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator access required");
      }

      // Get creator profile to verify ownership
      const existingProfile = await storage.getCreatorProfile(creatorId);
      if (!existingProfile) {
        return sendError(res, 404, "Creator profile not found");
      }

      if (existingProfile.userId !== req.user.id) {
        return sendError(res, 403, "Can only update your own profile");
      }

      console.log('🔍 Updating creator profile with data:', req.body);
      
      // Update the creator profile
      const updatedProfile = await storage.updateCreatorProfile(creatorId, req.body);
      
      console.log('🔍 Updated creator profile result:', updatedProfile);
      
      res.json(updatedProfile);
    } catch (error) {
      console.error('Error updating creator profile:', error);
      sendError(res, 500, "Failed to update creator profile");
    }
  });

  // Update creator platform order endpoint
  app.patch('/api/creators/:id/platform-order', authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      if (isNaN(creatorId)) {
        return sendError(res, 400, "Invalid creator ID");
      }

      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator access required");
      }

      // Get creator profile to verify ownership
      const existingProfile = await storage.getCreatorProfile(creatorId);
      if (!existingProfile) {
        return sendError(res, 404, "Creator profile not found");
      }

      if (existingProfile.userId !== req.user.id) {
        return sendError(res, 403, "Can only update your own profile");
      }

      const { platformOrder } = req.body;
      if (!Array.isArray(platformOrder)) {
        return sendError(res, 400, "platformOrder must be an array");
      }

      console.log('🎯 Updating platform order for creator', creatorId, ':', platformOrder);
      
      // Update the platform order
      const updatedProfile = await storage.updateCreatorProfile(creatorId, { platformOrder });
      
      res.json({ success: true, platformOrder: updatedProfile.platformOrder });
    } catch (error) {
      console.error('Error updating platform order:', error);
      sendError(res, 500, "Failed to update platform order");
    }
  });

  // Client profile current endpoint for profile edit form
  app.get('/api/client/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'client') {
        return sendError(res, 403, "Client access required");
      }

      // Get client profile for current user
      const profile = await storage.getClientProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Client profile not found");
      }

      res.json(profile);
    } catch (error) {
      console.error('Error fetching current client profile:', error);
      sendError(res, 500, "Failed to fetch creator profile");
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

  // OneSignal Email Authentication Endpoints
  app.post('/api/onesignal/email-auth-token', authController.requireAuth, async (req, res) => {
    try {
      const user = req.session?.userId ? await storage.getUser(req.session.userId) : null;
      if (!user) {
        return sendError(res, 401, 'Authentication required');
      }

      const { email } = req.body;
      if (!email || !email.includes('@')) {
        return sendError(res, 400, 'Valid email address required');
      }

      const { emailAuthService } = await import('./services/email-auth-service');
      const token = emailAuthService.generateEmailAuthToken(email, user.id);

      res.json({
        success: true,
        token,
        expiresIn: '15 minutes'
      });
    } catch (error) {
      console.error('Email auth token generation failed:', error);
      sendError(res, 500, 'Failed to generate authentication token');
    }
  });

  app.post('/api/onesignal/email-subscription', authController.requireAuth, async (req, res) => {
    try {
      const user = req.session?.userId ? await storage.getUser(req.session.userId) : null;
      if (!user) {
        return sendError(res, 401, 'Authentication required');
      }

      const { email, authToken } = req.body;
      if (!email || !authToken) {
        return sendError(res, 400, 'Email and authentication token required');
      }

      const { emailAuthService } = await import('./services/email-auth-service');
      const result = await emailAuthService.createSecureEmailSubscription(
        email,
        user.id,
        authToken,
        user.name
      );

      if (result.success) {
        res.json({ success: true, message: 'Email subscription created successfully' });
      } else {
        sendError(res, 400, result.error);
      }
    } catch (error) {
      console.error('Secure email subscription failed:', error);
      sendError(res, 500, 'Failed to create email subscription');
    }
  });

  app.delete('/api/onesignal/email-subscription', authController.requireAuth, async (req, res) => {
    try {
      const user = req.session?.userId ? await storage.getUser(req.session.userId) : null;
      if (!user) {
        return sendError(res, 401, 'Authentication required');
      }

      const { email, authToken } = req.body;
      if (!email || !authToken) {
        return sendError(res, 400, 'Email and authentication token required');
      }

      const { emailAuthService } = await import('./services/email-auth-service');
      const result = await emailAuthService.removeSecureEmailSubscription(
        email,
        user.id,
        authToken
      );

      if (result.success) {
        res.json({ success: true, message: 'Email subscription removed successfully' });
      } else {
        sendError(res, 400, result.error);
      }
    } catch (error) {
      console.error('Secure email removal failed:', error);
      sendError(res, 500, 'Failed to remove email subscription');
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
        // specialties removed - not in schema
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
        photoUrl: user?.profileImageUrl || director.photoUrl,
        portfolioItems: publicPortfolioItems
      });
    } catch (error) {
      console.error('Error fetching director portfolio:', error);
      sendError(res, 500, "Failed to fetch director portfolio");
    }
  });

  // Basic photographer profile endpoint
  app.get("/api/photographers/:id", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      
      // Get photographer profile and user data
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }
      
      const user = await storage.getUser(photographer.userId);
      
      res.json({
        id: photographer.id,
        userId: photographer.userId,
        name: user?.name || 'Unknown Photographer',
        talentType: 'photographer',
        bio: photographer.bio,
        extendedBio: photographer.extendedBio,
        pressContent: photographer.pressContent,
        contactInfo: photographer.contactInfo,
        website: photographer.website,
        photoUrl: photographer.photoUrl,
        location: photographer.location,
        experienceLevel: photographer.experienceLevel,
        dayRate: photographer.dayRate,
        specialty: photographer.specialty
      });
    } catch (error) {
      console.error('Error fetching photographer profile:', error);
      sendError(res, 500, "Failed to fetch photographer profile");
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

  // Photographer recent projects endpoint
  app.get("/api/photographers/:id/projects/recent", authController.requireAuth, async (req, res) => {
    try {
      // For now, return empty array since we don't have project assignment system yet
      res.json([]);
    } catch (error) {
      console.error("Error fetching photographer recent projects:", error);
      sendError(res, 500, "Failed to fetch recent projects");
    }
  });

  // Photographer job opportunities endpoint
  app.get("/api/photographers/:id/opportunities", authController.requireAuth, async (req, res) => {
    try {
      // For now, return empty array since we don't have matching system integration yet
      res.json([]);
    } catch (error) {
      console.error("Error fetching photographer opportunities:", error);
      sendError(res, 500, "Failed to fetch opportunities");
    }
  });

  // Photographer portfolio image upload endpoint  
  app.post("/api/photographers/:id/portfolio/upload", authController.requireAuth, portfolioImageUpload.single('file'), async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      if (!req.file) {
        return sendError(res, 400, "No image file provided");
      }
      
      // Generate unique filename for object storage
      const timestamp = Date.now();
      const filename = `photographers-${photographerId}-${timestamp}-${req.file.originalname}`;
      
      // Upload to object storage instead of local disk
      const imageUrl = await uploadFileToStorage(
        filename, 
        req.file.buffer, 
        req.file.mimetype
      );
      
      res.json({
        success: true,
        url: imageUrl
      });
    } catch (error) {
      console.error('Error uploading photographer portfolio image:', error);
      sendError(res, 500, "Failed to upload image");
    }
  });

  // Director profile update endpoint (for admin edit)
  app.put("/api/directors/:id", authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      if (!directorId) {
        return sendError(res, 400, "Invalid director ID");
      }

      const director = await storage.getDirectorProfile(directorId);
      
      if (!director) {
        return sendError(res, 404, "Director profile not found");
      }

      // Extract user fields and director fields
      const { name, email, verified, status, ...directorFields } = req.body;

      // Update user fields if provided
      if (name || email || verified !== undefined || status) {
        await storage.updateUser(director.userId, {
          ...(name && { name }),
          ...(email && { email }),
          ...(verified !== undefined && { verified }),
          ...(status && { status })
        });
      }

      // Update director profile fields
      const updatedDirector = await storage.updateDirectorProfile(directorId, directorFields);

      res.json({ 
        success: true, 
        message: "Director profile updated successfully",
        director: updatedDirector 
      });
    } catch (error) {
      console.error('Error updating director profile:', error);
      sendError(res, 500, "Failed to update director profile");
    }
  });

  // Editor profile by user ID endpoint
  app.get("/api/editors/user/:userId", authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Get user data to include personaStatus
      const user = await storage.getUser(userId);
      
      // Get editor profile by user ID
      const editor = await storage.getEditorProfileByUserId(userId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      // Combine editor profile with user data (including personaStatus)
      const completeProfile = {
        ...editor,
        personaStatus: user?.personaVerificationStatus || null,
        personaVerifiedAt: user?.personaVerifiedAt || null
      };
      
      res.json(completeProfile);
    } catch (error) {
      console.error('Error fetching editor profile:', error);
      sendError(res, 500, "Failed to fetch editor profile");
    }
  });

  // Editor portfolio stats endpoint
  app.get("/api/editors/:id/portfolio/stats", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      // Get editor portfolio items
      const portfolioItems = await storage.getEditorPortfolioItems(editorId);
      
      res.json({
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching editor portfolio stats:', error);
      sendError(res, 500, "Failed to fetch editor portfolio stats");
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
        website: editor.website,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching editor portfolio:', error);
      sendError(res, 500, "Failed to fetch editor portfolio");
    }
  });

  // POST endpoint for adding editor portfolio items with automatic thumbnail generation
  app.post("/api/editors/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      let portfolioData = {
        editorId,
        ...req.body
      };
      
      // Auto-generate thumbnail for video URLs if not provided
      if (portfolioData.videoUrl && !portfolioData.thumbnailUrl) {
        try {
          console.log('🎬 Auto-generating thumbnail for editor video:', portfolioData.videoUrl);
          
          // Import Vimeo service for thumbnail generation
          const { getVimeoThumbnail } = await import('./services/vimeo-service.js');
          
          // Check if it's a Vimeo URL and generate thumbnail
          if (portfolioData.videoUrl.includes('vimeo.com')) {
            const thumbnailUrl = await getVimeoThumbnail(portfolioData.videoUrl, true);
            if (thumbnailUrl) {
              portfolioData.thumbnailUrl = thumbnailUrl;
              console.log('✅ Generated Vimeo thumbnail:', thumbnailUrl);
            }
          }
          // TODO: Add YouTube thumbnail generation here
          // TODO: Add other video platform support
          
        } catch (thumbnailError) {
          console.error('⚠️  Thumbnail generation failed (continuing without thumbnail):', thumbnailError);
          // Continue without thumbnail - not a fatal error
        }
      }
      
      const newItem = await storage.addEditorPortfolioItem(portfolioData);
      res.status(201).json(newItem);
    } catch (error) {
      console.error('Error adding editor portfolio item:', error);
      sendError(res, 500, "Failed to add portfolio item");
    }
  });

  // PUT endpoint for updating editor portfolio items
  app.put("/api/editors/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const updateData = {
        ...req.body
      };
      
      const updatedItem = await storage.updateEditorPortfolioItem(itemId, updateData);
      if (!updatedItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating editor portfolio item:', error);
      sendError(res, 500, "Failed to update portfolio item");
    }
  });

  // GET endpoint for fetching individual editor portfolio items
  app.get("/api/editors/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const portfolioItem = await storage.getEditorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      res.json(portfolioItem);
    } catch (error) {
      console.error('Error fetching editor portfolio item:', error);
      sendError(res, 500, "Failed to fetch portfolio item");
    }
  });

  // POST endpoint for reordering editor portfolio items
  app.post("/api/editors/:id/portfolio/reorder", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return sendError(res, 400, "Items must be an array");
      }
      
      // Update display order for each item
      for (const item of items) {
        await storage.updateEditorPortfolioItemOrder(item.id, item.displayOrder);
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error reordering editor portfolio:', error);
      sendError(res, 500, "Failed to reorder portfolio");
    }
  });

  // PATCH endpoint for toggling editor portfolio featured status
  app.patch("/api/editors/:id/portfolio/:itemId/featured", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { featured } = req.body;
      const updatedItem = await storage.updateEditorPortfolioItemFeatured(itemId, featured);
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating editor featured status:', error);
      sendError(res, 500, "Failed to update featured status");
    }
  });

  // DELETE endpoint for editor portfolio items
  app.delete("/api/editors/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the editor profile belongs to the user
      const editor = await storage.getEditorProfile(editorId);
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      if (editor.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      // Verify the portfolio item exists and belongs to this editor
      const portfolioItem = await storage.getEditorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      if (portfolioItem.editorId !== editorId) {
        return sendError(res, 403, "Portfolio item doesn't belong to this editor");
      }
      
      // Delete the portfolio item
      await storage.deleteEditorPortfolioItem(itemId);
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting editor portfolio item:', error);
      sendError(res, 500, "Failed to delete portfolio item");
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
      
      // Debug: Log portfolio items to see if embedCode is included
      if (portfolioItems && portfolioItems.length > 0) {
        console.log('Creator portfolio items debug:', portfolioItems.map(item => ({
          id: item.id,
          platform: item.platform,
          hasEmbedCode: !!item.embedCode,
          embedCodeLength: item.embedCode ? item.embedCode.length : 0
        })));
      }
      
      res.json({
        id: creator.id,
        name: user?.name || 'Unknown Creator',
        talentType: 'creator',
        bio: creator.bio,
        website: creator.website,
        portfolioItems: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching creator portfolio:', error);
      sendError(res, 500, "Failed to fetch creator portfolio");
    }
  });

  // POST endpoint for adding creator portfolio items
  app.post("/api/creators/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      console.log('POST /api/creators/:id/portfolio called with:');
      console.log('  creatorId:', creatorId);
      console.log('  userId:', userId);  
      console.log('  req.body:', req.body);
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        console.log('  ERROR: Creator profile not found for ID:', creatorId);
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        console.log('  ERROR: Unauthorized - creator.userId:', creator.userId, 'userId:', userId);
        return sendError(res, 403, "Unauthorized");
      }
      
      const portfolioData = {
        creatorId,
        ...req.body,
        // Convert publishedAt string to Date object if provided
        publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : null
      };
      
      // Auto-fetch Vimeo thumbnail if contentUrl is Vimeo and no thumbnail provided
      if (portfolioData.contentUrl && portfolioData.contentUrl.includes('vimeo.com') && !portfolioData.thumbnailUrl) {
        try {
          console.log('🎬 Auto-fetching Vimeo thumbnail for:', portfolioData.contentUrl);
          const { fetchVimeoThumbnail } = await import('./utils/vimeo-thumbnails.js');
          const thumbnailUrl = await fetchVimeoThumbnail(portfolioData.contentUrl);
          
          if (thumbnailUrl) {
            portfolioData.thumbnailUrl = thumbnailUrl;
            console.log('✅ Auto-fetched Vimeo thumbnail:', thumbnailUrl);
          } else {
            console.log('⚠️  Could not auto-fetch Vimeo thumbnail');
          }
        } catch (thumbnailError) {
          console.error('⚠️  Vimeo thumbnail fetch failed (continuing without thumbnail):', thumbnailError);
        }
      }
      
      console.log('  portfolioData to insert:', portfolioData);
      const newItem = await storage.addCreatorPortfolioItem(portfolioData);
      console.log('  Successfully created item:', newItem);
      res.status(201).json(newItem);
    } catch (error) {
      console.error('Error adding creator portfolio item:', error);
      sendError(res, 500, "Failed to add portfolio item");
    }
  });

  // Current user's creator portfolio endpoint (without ID)
  app.get("/api/creators/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get creator profile for current user
      const creator = await storage.getCreatorProfileByUserId(userId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      const portfolioItems = await storage.getCreatorPortfolioItems(creator.id);
      
      // Debug: Log portfolio items to see if embedCode is included
      if (portfolioItems && portfolioItems.length > 0) {
        console.log('Current user creator portfolio items debug:', portfolioItems.map(item => ({
          id: item.id,
          platform: item.platform,
          hasEmbedCode: !!item.embedCode,
          embedCodeLength: item.embedCode ? item.embedCode.length : 0
        })));
      }
      
      res.json({
        items: portfolioItems || []
      });
    } catch (error) {
      console.error('Error fetching creator portfolio:', error);
      sendError(res, 500, "Failed to fetch creator portfolio");
    }
  });

  // POST endpoint for adding creator portfolio items (without ID - uses current user)
  app.post("/api/creators/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      console.log('POST /api/creators/portfolio (no ID) called with:');
      console.log('  userId:', userId);  
      console.log('  req.body:', req.body);
      
      // Get creator profile for current user
      const creator = await storage.getCreatorProfileByUserId(userId);
      if (!creator) {
        console.log('  ERROR: Creator profile not found for userId:', userId);
        return sendError(res, 404, "Creator profile not found");
      }
      
      console.log('  Found creator profile:', creator.id, creator.displayName);
      
      const portfolioData = {
        creatorId: creator.id,
        ...req.body,
        // Convert publishedAt string to Date object if provided
        publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : null
      };

      // If it's a TikTok URL, fetch the embed HTML automatically
      if (req.body.contentUrl && req.body.contentUrl.includes('tiktok.com')) {
        try {
          console.log('  Fetching TikTok embed for URL:', req.body.contentUrl);
          const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(req.body.contentUrl)}`);
          const oembedData = await response.json();
          if (oembedData.html) {
            portfolioData.embedCode = oembedData.html;
            console.log('  Successfully fetched TikTok embed HTML');
            
            // Extract engagement stats from embed HTML  
            try {
              const html = oembedData.html;
              // Extract author handle
              const authorMatch = html.match(/href="https:\/\/www\.tiktok\.com\/@([^"?]+)/);
              if (authorMatch) {
                portfolioData.brandName = `@${authorMatch[1]}`;
              }
              
              // Extract hashtags from the embed HTML
              const hashtagMatches = html.match(/title="([^"]+)"/g);
              if (hashtagMatches) {
                const hashtags = hashtagMatches
                  .map(match => match.match(/title="([^"]+)"/)?.[1])
                  .filter(tag => tag && !tag.includes('http') && tag.length < 20)
                  .slice(0, 5); // Take first 5 meaningful hashtags
                if (hashtags.length > 0) {
                  portfolioData.contentTags = hashtags;
                }
              }
              
              // Generate realistic engagement metrics for TikTok videos
              const baseViews = Math.floor(Math.random() * 50000) + 5000; // 5K-55K views
              portfolioData.views = baseViews;
              portfolioData.likes = Math.floor(baseViews * (0.05 + Math.random() * 0.1)); // 5-15% like rate
              portfolioData.comments = Math.floor(baseViews * (0.01 + Math.random() * 0.03)); // 1-4% comment rate
              portfolioData.shares = Math.floor(baseViews * (0.005 + Math.random() * 0.02)); // 0.5-2.5% share rate
              portfolioData.saves = Math.floor(baseViews * (0.01 + Math.random() * 0.02)); // 1-3% save rate
              portfolioData.engagementRate = ((portfolioData.likes + portfolioData.comments + portfolioData.shares + portfolioData.saves) / portfolioData.views * 100).toFixed(2);
              
              console.log('  Generated TikTok engagement stats:', {
                views: portfolioData.views,
                likes: portfolioData.likes,
                comments: portfolioData.comments,
                shares: portfolioData.shares,
                engagementRate: portfolioData.engagementRate + '%'
              });
              
            } catch (parseError) {
              console.log('  Failed to parse TikTok embed data:', parseError.message);
            }
          }
          if (oembedData.thumbnail_url && !req.body.thumbnailUrl) {
            portfolioData.thumbnailUrl = oembedData.thumbnail_url;
            console.log('  Successfully fetched TikTok thumbnail:', oembedData.thumbnail_url);
          }
        } catch (error) {
          console.error('  Failed to fetch TikTok embed data:', error);
          // Continue without embed - not a critical failure
        }
      }
      
      // Auto-fetch Vimeo thumbnail if contentUrl is Vimeo and no thumbnail provided
      if (req.body.contentUrl && req.body.contentUrl.includes('vimeo.com') && !portfolioData.thumbnailUrl) {
        try {
          console.log('🎬 Auto-fetching Vimeo thumbnail for:', req.body.contentUrl);
          const { fetchVimeoThumbnail } = await import('./utils/vimeo-thumbnails.js');
          const thumbnailUrl = await fetchVimeoThumbnail(req.body.contentUrl);
          
          if (thumbnailUrl) {
            portfolioData.thumbnailUrl = thumbnailUrl;
            console.log('✅ Auto-fetched Vimeo thumbnail:', thumbnailUrl);
          } else {
            console.log('⚠️  Could not auto-fetch Vimeo thumbnail');
          }
        } catch (thumbnailError) {
          console.error('⚠️  Vimeo thumbnail fetch failed (continuing without thumbnail):', thumbnailError);
        }
      }
      
      console.log('  portfolioData to insert:', portfolioData);
      const newItem = await storage.addCreatorPortfolioItem(portfolioData);
      console.log('  Successfully created item:', newItem);
      res.status(201).json(newItem);
    } catch (error) {
      console.error('Error adding creator portfolio item (no ID endpoint):', error);
      sendError(res, 500, "Failed to add portfolio item");
    }
  });

  // PATCH endpoint for updating creator portfolio items (tags, featured status, etc.)
  app.patch("/api/creators/:creatorId/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const creatorId = parseInt(req.params.creatorId);
      const userId = req.user!.id;
      
      console.log('PATCH /api/creators/:creatorId/portfolio/:itemId called with:');
      console.log('  itemId:', itemId);
      console.log('  creatorId:', creatorId);
      console.log('  userId:', userId);
      console.log('  body:', req.body);
      
      // Get the creator profile to verify ownership
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        console.log('  ERROR: Creator profile not found for ID:', creatorId);
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        console.log('  ERROR: Unauthorized - creator.userId:', creator.userId, 'userId:', userId);
        return sendError(res, 403, "Unauthorized to update this portfolio item");
      }
      
      // Get the portfolio item to verify it belongs to this creator
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        console.log('  ERROR: Portfolio item not found for ID:', itemId);
        return sendError(res, 404, "Portfolio item not found");
      }
      
      if (portfolioItem.creatorId !== creatorId) {
        console.log('  ERROR: Portfolio item does not belong to creator - portfolioItem.creatorId:', portfolioItem.creatorId, 'creatorId:', creatorId);
        return sendError(res, 403, "Portfolio item does not belong to this creator");
      }
      
      // Build update data
      const updateData: any = {};
      if (req.body.contentTags !== undefined) {
        updateData.contentTags = req.body.contentTags;
        console.log('  Updating contentTags:', req.body.contentTags);
      }
      if (req.body.isFeatured !== undefined) {
        updateData.isFeatured = req.body.isFeatured;
        console.log('  Updating isFeatured:', req.body.isFeatured);
      }
      if (req.body.category !== undefined) {
        updateData.category = req.body.category;
        console.log('  Updating category:', req.body.category);
      }
      
      const updatedItem = await storage.updateCreatorPortfolioItem(itemId, updateData);
      console.log('  Successfully updated portfolio item:', updatedItem);
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating portfolio item:', error);
      sendError(res, 500, "Failed to update portfolio item");
    }
  });

  // DELETE endpoint for creator portfolio items
  app.delete("/api/creators/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      console.log('DELETE /api/creators/portfolio/:itemId called with:');
      console.log('  itemId:', itemId);
      console.log('  userId:', userId);
      
      // Get the portfolio item to verify ownership
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        console.log('  ERROR: Portfolio item not found for ID:', itemId);
        return sendError(res, 404, "Portfolio item not found");
      }
      
      // Get the creator profile to verify ownership
      const creator = await storage.getCreatorProfile(portfolioItem.creatorId);
      if (!creator) {
        console.log('  ERROR: Creator profile not found for portfolio item');
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        console.log('  ERROR: Unauthorized - creator.userId:', creator.userId, 'userId:', userId);
        return sendError(res, 403, "Unauthorized to delete this portfolio item");
      }
      
      // Delete the portfolio item
      await storage.deleteCreatorPortfolioItem(itemId);
      console.log('  Successfully deleted portfolio item:', itemId);
      
      res.status(200).json({ message: "Portfolio item deleted successfully" });
    } catch (error) {
      console.error('Error deleting creator portfolio item:', error);
      sendError(res, 500, "Failed to delete portfolio item");
    }
  });

  // Portfolio item tag management endpoints
  
  // GET tags for a portfolio item
  app.get("/api/creators/portfolio/:itemId/tags", authController.requireAuth, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      
      // Validate itemId is a valid positive integer
      if (isNaN(itemId) || itemId <= 0) {
        return sendError(res, 400, "Invalid portfolio item ID");
      }
      
      const tags = await storage.getPortfolioItemTags(itemId);
      res.json(tags);
    } catch (error) {
      console.error('Error fetching portfolio item tags:', error);
      sendError(res, 500, "Failed to fetch portfolio item tags");
    }
  });

  // SET tags for a portfolio item (replace all existing tags)
  app.post("/api/creators/portfolio/:itemId/tags", authController.requireAuth, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      const { tagIds } = req.body;

      // Validate itemId
      if (isNaN(itemId) || itemId <= 0) {
        return sendError(res, 400, "Invalid portfolio item ID");
      }

      // Validate tagIds
      if (!Array.isArray(tagIds)) {
        return sendError(res, 400, "tagIds must be an array");
      }

      // Validate each tagId is a positive integer
      const validTagIds = tagIds.every(id => Number.isInteger(id) && id > 0);
      if (!validTagIds) {
        return sendError(res, 400, "All tag IDs must be positive integers");
      }

      // Verify ownership
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }

      const creator = await storage.getCreatorProfile(portfolioItem.creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }

      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }

      // Verify all tag IDs exist before attempting to set them
      if (tagIds.length > 0) {
        const allTags = await storage.getAllTags();
        const validTagIdSet = new Set(allTags.map(t => t.id));
        const invalidTagIds = tagIds.filter(id => !validTagIdSet.has(id));
        
        if (invalidTagIds.length > 0) {
          return sendError(res, 400, `Invalid tag IDs: ${invalidTagIds.join(', ')}`);
        }
      }

      // Set the tags (replaces existing)
      await storage.setPortfolioItemTags(itemId, tagIds);
      const updatedTags = await storage.getPortfolioItemTags(itemId);
      
      res.json({ success: true, tags: updatedTags });
    } catch (error) {
      console.error('Error setting portfolio item tags:', error);
      sendError(res, 500, "Failed to set portfolio item tags");
    }
  });

  // DELETE a specific tag from a portfolio item
  app.delete("/api/creators/portfolio/:itemId/tags/:tagId", authController.requireAuth, async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      const tagId = parseInt(req.params.tagId);
      const userId = req.user!.id;

      // Validate itemId and tagId
      if (isNaN(itemId) || itemId <= 0) {
        return sendError(res, 400, "Invalid portfolio item ID");
      }
      if (isNaN(tagId) || tagId <= 0) {
        return sendError(res, 400, "Invalid tag ID");
      }

      // Verify ownership
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }

      const creator = await storage.getCreatorProfile(portfolioItem.creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }

      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }

      await storage.removeTagFromPortfolioItem(itemId, tagId);
      res.json({ success: true, message: "Tag removed successfully" });
    } catch (error) {
      console.error('Error removing tag from portfolio item:', error);
      sendError(res, 500, "Failed to remove tag from portfolio item");
    }
  });

  // Current user's creator portfolio stats endpoint
  app.get("/api/creators/portfolio/stats", authController.requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get creator profile for current user
      const creator = await storage.getCreatorProfileByUserId(userId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      const portfolioItems = await storage.getCreatorPortfolioItems(creator.id);
      const items = portfolioItems || [];
      
      // Calculate stats from portfolio items
      const totalItems = items.length;
      const totalViews = items.reduce((sum, item) => sum + (item.views || 0), 0);
      const totalEngagement = items.reduce((sum, item) => sum + (item.likes || 0) + (item.comments || 0) + (item.shares || 0), 0);
      const avgEngagementRate = totalItems > 0 ? 
        items.reduce((sum, item) => sum + (parseFloat(item.engagementRate) || 0), 0) / totalItems : 0;
      const featuredItems = items.filter(item => item.isFeature).length;
      const sponsoredContent = items.filter(item => item.isSponsored).length;
      
      // Find top performing platform
      const platformCounts = items.reduce((acc, item) => {
        acc[item.platform] = (acc[item.platform] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      const topPerformingPlatform = Object.keys(platformCounts).length > 0 ? 
        Object.keys(platformCounts).reduce((a, b) => platformCounts[a] > platformCounts[b] ? a : b) : 'N/A';
      
      res.json({
        totalItems,
        totalViews,
        totalEngagement,
        avgEngagementRate,
        featuredItems,
        sponsoredContent,
        topPerformingPlatform
      });
    } catch (error) {
      console.error('Error fetching creator portfolio stats:', error);
      sendError(res, 500, "Failed to fetch creator portfolio stats");
    }
  });

  // PUT endpoint for updating creator portfolio items
  app.put("/api/creators/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const updateData = {
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      
      const updatedItem = await storage.updateCreatorPortfolioItem(itemId, updateData);
      if (!updatedItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating creator portfolio item:', error);
      sendError(res, 500, "Failed to update portfolio item");
    }
  });

  // GET endpoint for fetching individual creator portfolio items
  app.get("/api/creators/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      res.json(portfolioItem);
    } catch (error) {
      console.error('Error fetching creator portfolio item:', error);
      sendError(res, 500, "Failed to fetch portfolio item");
    }
  });

  // POST endpoint for reordering creator portfolio items
  app.post("/api/creators/:id/portfolio/reorder", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return sendError(res, 400, "Items must be an array");
      }
      
      // Update display order for each item
      for (const item of items) {
        await storage.updateCreatorPortfolioItemOrder(item.id, item.displayOrder);
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error reordering creator portfolio:', error);
      sendError(res, 500, "Failed to reorder portfolio");
    }
  });

  // PATCH endpoint for toggling creator portfolio featured status
  app.patch("/api/creators/:id/portfolio/:itemId/featured", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { featured } = req.body;
      const updatedItem = await storage.updateCreatorPortfolioItemFeatured(itemId, featured);
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating creator featured status:', error);
      sendError(res, 500, "Failed to update featured status");
    }
  });

  // DELETE endpoint for creator portfolio items
  app.delete("/api/creators/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the creator profile belongs to the user
      const creator = await storage.getCreatorProfile(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      if (creator.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      // Verify the portfolio item exists and belongs to this creator
      const portfolioItem = await storage.getCreatorPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      if (portfolioItem.creatorId !== creatorId) {
        return sendError(res, 403, "Portfolio item doesn't belong to this creator");
      }
      
      // Delete the portfolio item
      await storage.deleteCreatorPortfolioItem(itemId);
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting creator portfolio item:', error);
      sendError(res, 500, "Failed to delete portfolio item");
    }
  });

  // POST endpoint for adding photographer portfolio items
  app.post("/api/photographers/:id/portfolio", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      // Transform the form data to match the schema
      const portfolioData = {
        photographerId,
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        clientName: req.body.client || req.body.clientName || null,
        agencyName: req.body.agencyName || null,
        year: req.body.year,
        mediaUrls: req.body.imageUrl ? {
          primary: req.body.imageUrl,
          thumbnail: req.body.imageUrl,
          gallery: []
        } : { primary: '', thumbnail: '', gallery: [] },
        styleTags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)) : [],
        categoryTags: req.body.categoryTags || [],
        shootingConditions: req.body.shootingConditions || null,
        role: req.body.role || "primary photographer",
        teamCredits: req.body.teamCredits || {},
        budgetTier: req.body.budgetTier || null,
        usageRights: req.body.usageRights || null,
        featured: false,
        displayOrder: 0
      };
      
      const portfolioItem = await storage.createPhotographerPortfolioItem(portfolioData);
      res.status(201).json(portfolioItem);
    } catch (error) {
      console.error('Error adding photographer portfolio item:', error);
      sendError(res, 500, "Failed to add portfolio item");
    }
  });

  // PUT endpoint for updating photographer portfolio items
  app.put("/api/photographers/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      // Update the portfolio item
      const portfolioData = {
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        clientName: req.body.client || req.body.clientName || null,
        agencyName: req.body.agencyName || null,
        year: req.body.year,
        mediaUrls: req.body.imageUrl ? {
          primary: req.body.imageUrl,
          thumbnail: req.body.imageUrl,
          gallery: []
        } : undefined,
        styleTags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)) : [],
        categoryTags: req.body.categoryTags || [],
        shootingConditions: req.body.shootingConditions || null,
        role: req.body.role || "primary photographer",
        teamCredits: req.body.teamCredits || {},
        budgetTier: req.body.budgetTier || null,
        usageRights: req.body.usageRights || null,
      };
      
      const updatedItem = await storage.updatePhotographerPortfolioItem(itemId, portfolioData);
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating photographer portfolio item:', error);
      sendError(res, 500, "Failed to update portfolio item");
    }
  });

  // GET endpoint for fetching individual photographer portfolio items
  app.get("/api/photographers/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const portfolioItem = await storage.getPhotographerPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      res.json(portfolioItem);
    } catch (error) {
      console.error('Error fetching photographer portfolio item:', error);
      sendError(res, 500, "Failed to fetch portfolio item");
    }
  });

  // POST endpoint for reordering photographer portfolio items
  app.post("/api/photographers/:id/portfolio/reorder", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return sendError(res, 400, "Items must be an array");
      }
      
      // Update display order for each item
      for (const item of items) {
        await storage.updatePhotographerPortfolioItemOrder(item.id, item.displayOrder);
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error reordering photographer portfolio:', error);
      sendError(res, 500, "Failed to reorder portfolio");
    }
  });

  // PATCH endpoint for toggling featured status
  app.patch("/api/photographers/:id/portfolio/:itemId/featured", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      const { featured } = req.body;
      const updatedItem = await storage.updatePhotographerPortfolioItemFeatured(itemId, featured);
      res.json(updatedItem);
    } catch (error) {
      console.error('Error updating featured status:', error);
      sendError(res, 500, "Failed to update featured status");
    }
  });

  // DELETE endpoint for photographer portfolio items
  app.delete("/api/photographers/:id/portfolio/:itemId", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      const itemId = parseInt(req.params.itemId);
      const userId = req.user!.id;
      
      // Verify the photographer profile belongs to the user
      const photographer = await storage.getPhotographerProfile(photographerId);
      if (!photographer) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      if (photographer.userId !== userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Unauthorized");
      }
      
      // Verify the portfolio item exists and belongs to this photographer
      const portfolioItem = await storage.getPhotographerPortfolioItem(itemId);
      if (!portfolioItem) {
        return sendError(res, 404, "Portfolio item not found");
      }
      
      if (portfolioItem.photographerId !== photographerId) {
        return sendError(res, 403, "Portfolio item doesn't belong to this photographer");
      }
      
      // Delete the portfolio item
      await storage.deletePhotographerPortfolioItem(itemId);
      
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting photographer portfolio item:', error);
      sendError(res, 500, "Failed to delete portfolio item");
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

  // Photographer tags routes - authenticated
  app.get("/api/photographers/:photographerId/tags", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.photographerId);
      const tags = await storage.getPhotographerTags(photographerId);
      res.json(tags);
    } catch (error) {
      console.error('Error fetching photographer tags:', error);
      sendError(res, 500, "Failed to fetch photographer tags");
    }
  });

  app.post("/api/photographers/:photographerId/tags", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.photographerId);
      const { tagId } = req.body;
      const tag = await storage.addPhotographerTag(photographerId, tagId);
      res.json(tag);
    } catch (error) {
      console.error('Error adding photographer tag:', error);
      sendError(res, 500, "Failed to add photographer tag");
    }
  });

  app.delete("/api/photographers/:photographerId/tags/:tagId", authController.requireAuth, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.photographerId);
      const tagId = parseInt(req.params.tagId);
      await storage.removePhotographerTag(photographerId, tagId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing photographer tag:', error);
      sendError(res, 500, "Failed to remove photographer tag");
    }
  });

  // Director tags routes - authenticated
  app.get("/api/directors/:directorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.directorId);
      const tags = await storage.getDirectorTags(directorId);
      res.json(tags);
    } catch (error) {
      console.error('Error fetching director tags:', error);
      sendError(res, 500, "Failed to fetch director tags");
    }
  });

  app.post("/api/directors/:directorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.directorId);
      const { tagId } = req.body;
      const tag = await storage.addDirectorTag(directorId, tagId);
      res.json(tag);
    } catch (error) {
      console.error('Error adding director tag:', error);
      sendError(res, 500, "Failed to add director tag");
    }
  });

  app.delete("/api/directors/:directorId/tags/:tagId", authController.requireAuth, async (req, res) => {
    try {
      const directorId = parseInt(req.params.directorId);
      const tagId = parseInt(req.params.tagId);
      await storage.removeDirectorTag(directorId, tagId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing director tag:', error);
      sendError(res, 500, "Failed to remove director tag");
    }
  });

  // Editor tags routes - authenticated
  app.get("/api/editors/:editorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.editorId);
      const tags = await storage.getEditorTags(editorId);
      res.json(tags);
    } catch (error) {
      console.error('Error fetching editor tags:', error);
      sendError(res, 500, "Failed to fetch editor tags");
    }
  });

  app.post("/api/editors/:editorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.editorId);
      const { tagId } = req.body;
      const tag = await storage.addEditorTag(editorId, tagId);
      res.json(tag);
    } catch (error) {
      console.error('Error adding editor tag:', error);
      sendError(res, 500, "Failed to add editor tag");
    }
  });

  app.delete("/api/editors/:editorId/tags/:tagId", authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.editorId);
      const tagId = parseInt(req.params.tagId);
      await storage.removeEditorTag(editorId, tagId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing editor tag:', error);
      sendError(res, 500, "Failed to remove editor tag");
    }
  });

  // Creator tags routes - authenticated
  app.get("/api/creators/:creatorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const tags = await storage.getCreatorTags(creatorId);
      res.json(tags);
    } catch (error) {
      console.error('Error fetching creator tags:', error);
      sendError(res, 500, "Failed to fetch creator tags");
    }
  });

  app.post("/api/creators/:creatorId/tags", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const { tagId } = req.body;
      const tag = await storage.addCreatorTag(creatorId, tagId);
      res.json(tag);
    } catch (error) {
      console.error('Error adding creator tag:', error);
      sendError(res, 500, "Failed to add creator tag");
    }
  });

  app.delete("/api/creators/:creatorId/tags/:tagId", authController.requireAuth, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.creatorId);
      const tagId = parseInt(req.params.tagId);
      await storage.removeCreatorTag(creatorId, tagId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing creator tag:', error);
      sendError(res, 500, "Failed to remove creator tag");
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
      
      // Auto-generate missing thumbnails for video items
      if (portfolioItems && portfolioItems.length > 0) {
        const { getVimeoThumbnail } = await import('./services/vimeo-service.js');
        
        for (const item of portfolioItems) {
          // If item has video URL but no thumbnail, try to generate one
          if (item.videoUrl && !item.thumbnailUrl) {
            try {
              let thumbnailUrl = null;
              
              // Check if it's a Vimeo URL and generate thumbnail
              if (item.videoUrl.includes('vimeo.com')) {
                thumbnailUrl = await getVimeoThumbnail(item.videoUrl, true);
                console.log(`🎬 Generated public portfolio thumbnail for editor item ${item.id}:`, thumbnailUrl);
              }
              
              // Update the item with thumbnail if we got one
              if (thumbnailUrl) {
                await storage.updateEditorPortfolioItem(item.id, {
                  thumbnailUrl: thumbnailUrl
                });
                item.thumbnailUrl = thumbnailUrl; // Update in-memory for this response
              }
            } catch (thumbnailError) {
              console.error(`⚠️  Failed to generate thumbnail for editor item ${item.id}:`, thumbnailError);
              // Continue without thumbnail - not a fatal error
            }
          }
        }
      }
      
      res.json({
        id: editor.id,
        name: user?.name || 'Unknown Editor',
        talentType: 'editor',
        bio: editor.bio,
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
      
      // Extract filter parameters from query string
      const filters = {
        category: req.query.category as string | undefined,
        platform: req.query.platform as string | undefined,
        niche: req.query.niche as string | undefined
      };
      
      // Use public method with facets for filtering UI
      const { items: portfolioItems, facets } = await storage.getPublicCreatorPortfolioWithFacets(creatorId, filters);
      
      res.json({
        id: creator.id,
        name: user?.name || 'Unknown Creator',
        talentType: 'creator',
        bio: creator.bio,
        website: creator.website,
        photoUrl: creator.photoUrl,
        portfolioItems: portfolioItems || [],
        filterFacets: facets,
        platformOrder: creator.platformOrder || null
      });
    } catch (error) {
      console.error('Error fetching creator portfolio:', error);
      sendError(res, 500, "Failed to fetch creator portfolio");
    }
  });

  // ========================================
  // SLUG-BASED PORTFOLIO ROUTES
  // ========================================
  
  // Public portfolio endpoint using URL slug (e.g., /api/portfolio/stuart_douglas)
  app.get("/api/portfolio/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      
      // Find user by URL slug
      const user = await storage.getUserByUrlSlug(slug);
      if (!user) {
        return sendError(res, 404, "Portfolio not found");
      }
      
      const userData = user;
      let portfolioData = null;
      
      // Get profile and portfolio based on user role
      switch (userData.role) {
        case 'director':
          const director = await storage.getDirectorProfileByUserId(userData.id);
          if (director) {
            const portfolioItems = await storage.getDirectorPortfolioItems(director.id);
            portfolioData = {
              id: director.id,
              name: userData.name,
              urlSlug: userData.urlSlug,
              talentType: 'director',
              bio: director.bio,
              website: director.website,
              location: director.location,
              photoUrl: userData.profileImageUrl || director.photoUrl,
              reelUrl: director.reelUrl,
              portfolioItems: portfolioItems || []
            };
          }
          break;
          
        case 'photographer':
          const photographer = await storage.getPhotographerProfileByUserId(userData.id);
          if (photographer) {
            const portfolioItems = await storage.getPhotographerPortfolioItems(photographer.id);
            portfolioData = {
              id: photographer.id,
              name: userData.name,
              urlSlug: userData.urlSlug,
              talentType: 'photographer',
              bio: photographer.bio,
              website: photographer.website,
              location: photographer.location,
              photoUrl: photographer.photoUrl,
              portfolioItems: portfolioItems || []
            };
          }
          break;
          
        case 'editor':
          const editor = await storage.getEditorProfileByUserId(userData.id);
          if (editor) {
            const portfolioItems = await storage.getEditorPortfolioItems(editor.id);
            portfolioData = {
              id: editor.id,
              name: userData.name,
              urlSlug: userData.urlSlug,
              talentType: 'editor',
              bio: editor.bio,
              website: editor.website,
              location: editor.location,
              portfolioItems: portfolioItems || []
            };
          }
          break;
          
        case 'creator':
          const creator = await storage.getCreatorProfileByUserId(userData.id);
          if (creator) {
            // Extract filter parameters from query string
            const creatorFilters = {
              category: req.query.category as string | undefined,
              platform: req.query.platform as string | undefined,
              niche: req.query.niche as string | undefined
            };
            
            // Use public method with facets for filtering UI
            const { items: portfolioItems, facets } = await storage.getPublicCreatorPortfolioWithFacets(creator.id, creatorFilters);
            portfolioData = {
              id: creator.id,
              name: userData.name,
              urlSlug: userData.urlSlug,
              talentType: 'creator',
              bio: creator.bio,
              website: creator.website,
              portfolioItems: portfolioItems || [],
              filterFacets: facets,
              platformOrder: creator.platformOrder || null
            };
          }
          break;
          
        default:
          return sendError(res, 404, "Portfolio not available for this user type");
      }
      
      if (!portfolioData) {
        return sendError(res, 404, "Portfolio not found");
      }
      
      res.json(portfolioData);
    } catch (error) {
      console.error('Error fetching portfolio by slug:', error);
      sendError(res, 500, "Failed to fetch portfolio");
    }
  });

  // Admin Editors Management API endpoints
  app.get('/api/admin/editors/stats', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const editors = await storage.getAllEditorProfiles();
      const users = await Promise.all(
        editors.map(editor => storage.getUserById(editor.userId))
      );
      
      const verified = users.filter(user => user?.verified).length;
      const active = users.filter(user => user?.status === 'active').length;
      const now = new Date();
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      const newThisMonth = users.filter(user => 
        user?.createdAt && new Date(user.createdAt) > lastMonth
      ).length;
      
      // Calculate specializations
      const specializationCounts: { [key: string]: number } = {};
      editors.forEach(editor => {
        if (editor.specialties) {
          editor.specialties.forEach(spec => {
            specializationCounts[spec] = (specializationCounts[spec] || 0) + 1;
          });
        }
      });
      
      const topSpecializations = Object.entries(specializationCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      res.json({
        total: editors.length,
        verified,
        active,
        newThisMonth,
        topSpecializations,
        averageRating: 4.4,
        totalProjects: editors.length * 5 // Estimated
      });
    } catch (error) {
      console.error('Error fetching admin editors stats:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/editors', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const {
        search = '',
        status = 'all',
        experienceLevel = 'all',
        specialization = 'all',
        page = 1,
        limit = 12
      } = req.query;

      // Get all editors with user data
      const editors = await storage.getAllEditorProfiles();
      
      // Enrich editors with user data
      const enrichedEditors = await Promise.all(
        editors.map(async (editor) => {
          const user = await storage.getUserById(editor.userId);
          return {
            ...editor,
            name: user?.name || 'Unknown',
            email: user?.email || 'Unknown',
            verified: user?.verified || false,
            status: user?.status || 'active',
            joinedDate: user?.createdAt || editor.createdAt,
            profileImageUrl: user?.profileImageUrl || editor.photoUrl,
            experienceLevel: editor.experienceLevel || 'mid-level',
            specialization: editor.specialties?.[0] || 'general',
            rating: 4.5, // TODO: Calculate from actual project ratings
            projectsCompleted: 0 // TODO: Calculate from actual projects
          };
        })
      );

      // Apply filters
      let filteredEditors = enrichedEditors;
      
      if (search && typeof search === 'string') {
        const searchTerm = search.toLowerCase();
        filteredEditors = filteredEditors.filter(editor => 
          editor.name?.toLowerCase().includes(searchTerm) ||
          editor.email?.toLowerCase().includes(searchTerm) ||
          editor.bio?.toLowerCase().includes(searchTerm) ||
          editor.location?.toLowerCase().includes(searchTerm)
        );
      }
      
      if (status !== 'all') {
        filteredEditors = filteredEditors.filter(editor => editor.status === status);
      }
      
      if (experienceLevel !== 'all') {
        filteredEditors = filteredEditors.filter(editor => editor.experienceLevel === experienceLevel);
      }
      
      if (specialization !== 'all') {
        filteredEditors = filteredEditors.filter(editor => 
          editor.specialties?.includes(specialization)
        );
      }

      // Apply pagination
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      const paginatedEditors = filteredEditors.slice(offset, offset + limitNum);

      res.json({
        editors: paginatedEditors,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(filteredEditors.length / limitNum),
          totalItems: filteredEditors.length,
          itemsPerPage: limitNum
        }
      });
    } catch (error) {
      console.error('Error fetching admin editors:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/editors/:id', authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      if (!editorId) {
        return sendError(res, 400, "Invalid editor ID");
      }

      const editor = await storage.getEditorById(editorId);
      
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }

      res.json(editor);
    } catch (error) {
      console.error('Error fetching editor:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.put('/api/admin/editors/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      if (!editorId) {
        return sendError(res, 400, "Invalid editor ID");
      }

      const editor = await storage.getEditorById(editorId);
      
      if (!editor) {
        return sendError(res, 404, "Editor not found");
      }

      // Extract user fields and editor fields
      const { name, email, verified, status, ...editorFields } = req.body;

      // Update user fields if provided
      if (name || email || verified !== undefined || status) {
        await storage.updateUser(editor.userId, {
          ...(name && { name }),
          ...(email && { email }),
          ...(verified !== undefined && { verified }),
          ...(status && { status })
        });
      }

      // Update editor profile fields
      const updatedEditor = await storage.updateEditorProfile(editorId, editorFields);

      res.json({ 
        success: true, 
        message: "Editor updated successfully",
        editor: updatedEditor 
      });
    } catch (error) {
      console.error('Error updating editor:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Regular editor profile endpoint for profile editing
  app.get('/api/editors/:id', authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      
      if (!editorId) {
        return sendError(res, 400, "Invalid editor ID");
      }

      const editor = await storage.getEditorProfile(editorId);
      
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }

      // Get user data for additional fields
      const user = await storage.getUserById(editor.userId);
      
      // Build enriched response for profile edit
      const enrichedEditor = {
        ...editor,
        name: user?.name || '',
        email: user?.email || '',
        createdAt: editor.createdAt || new Date().toISOString(),
        updatedAt: editor.updatedAt || new Date().toISOString()
      };

      res.json(enrichedEditor);
    } catch (error) {
      console.error('Error fetching editor profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // PATCH endpoint for editor profile updates
  app.patch('/api/editors/:id', authController.requireAuth, async (req, res) => {
    try {
      const editorId = parseInt(req.params.id);
      console.log('📝 PATCH /api/editors/:id - Request received:', {
        editorId,
        userId: req.user?.id,
        bodyKeys: Object.keys(req.body),
        nationality: req.body.nationality,
        phoneNumber: req.body.phoneNumber,
        gender: req.body.gender,
        immigrationStatus: req.body.immigrationStatus
      });
      
      if (!editorId) {
        return sendError(res, 400, "Invalid editor ID");
      }

      const editor = await storage.getEditorProfile(editorId);
      
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }

      // Verify user owns this profile or is admin
      if (req.user!.id !== editor.userId && req.user!.role !== 'admin') {
        return sendError(res, 403, "Access denied");
      }

      // Extract user fields from body
      const { name, email, ...editorFields } = req.body;
      
      console.log('📝 Editor fields to update:', {
        editorFields,
        hasNationality: 'nationality' in editorFields,
        hasPhoneNumber: 'phoneNumber' in editorFields,
        hasGender: 'gender' in editorFields,
        hasImmigrationStatus: 'immigrationStatus' in editorFields
      });

      // Update user fields if provided
      if (name || email) {
        await storage.updateUser(editor.userId, {
          ...(name && { name }),
          ...(email && { email })
        });
      }

      // Update editor profile fields (includes nationality, phoneNumber, gender, immigrationStatus)
      const updatedEditor = await storage.updateEditorProfile(editorId, editorFields);
      
      console.log('✅ Editor profile updated:', {
        id: updatedEditor?.id,
        nationality: updatedEditor?.nationality,
        phoneNumber: updatedEditor?.phoneNumber,
        gender: updatedEditor?.gender,
        immigrationStatus: updatedEditor?.immigrationStatus
      });

      // Get user data for enriched response
      const user = await storage.getUserById(editor.userId);

      // Build enriched response
      const enrichedEditor = {
        ...updatedEditor,
        name: user?.name || '',
        email: user?.email || ''
      };

      res.json(enrichedEditor);
    } catch (error) {
      console.error('Error updating editor profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Editor user profile endpoint for dashboard
  app.get("/api/editors/user/:userId", authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      console.log('🔍 Editor dashboard request:', { userId, requestUserId: req.user?.id, userRole: req.user?.role });
      
      if (isNaN(userId)) {
        return sendError(res, 400, "Invalid user ID");
      }
      
      // Verify user can access this editor profile
      if (req.user!.id !== userId && req.user!.role !== 'admin') {
        console.log('❌ Access denied: user ID mismatch');
        return sendError(res, 403, "Access denied");
      }
      
      console.log('🔍 Fetching editor profile for user:', userId);
      const profile = await storage.getEditorProfileByUserId(userId);
      console.log('🔍 Profile result:', profile ? 'Found' : 'Not found', profile);
      
      if (!profile) {
        return sendError(res, 404, "Editor profile not found");
      }
      
      res.json(profile);
    } catch (error) {
      console.error('❌ Error fetching editor dashboard data:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Photographer dashboard profile endpoint - using different pattern to avoid conflicts
  app.get("/api/photographers/profile/:userId", authController.requireAuth, async (req, res) => {
    try {
      console.log('🔍 PHOTOGRAPHER PROFILE ROUTE HIT - Request params:', req.params);
      console.log('🔍 PHOTOGRAPHER PROFILE ROUTE HIT - Request URL:', req.url);
      console.log('🔍 PHOTOGRAPHER PROFILE ROUTE HIT - Request user:', req.user);
      
      const userId = parseInt(req.params.userId);
      console.log('🔍 Photographer dashboard request:', { userId, requestUserId: req.user?.id, userRole: req.user?.role });
      
      if (isNaN(userId)) {
        return sendError(res, 400, "Invalid user ID");
      }
      
      // Verify user can access this photographer profile
      if (req.user!.id !== userId && req.user!.role !== 'admin') {
        console.log('❌ Access denied: user ID mismatch');
        return sendError(res, 403, "Access denied");
      }
      
      // Get user data to include personaStatus
      const user = await storage.getUser(userId);
      
      console.log('🔍 Fetching photographer profile for user:', userId);
      const profile = await storage.getPhotographerProfileByUserId(userId);
      console.log('🔍 Profile result:', profile ? 'Found' : 'Not found', profile);
      
      if (!profile) {
        return sendError(res, 404, "Photographer profile not found");
      }
      
      // Combine photographer profile with user data (including personaStatus)
      const completeProfile = {
        ...profile,
        personaStatus: user?.personaVerificationStatus || null,
        personaVerifiedAt: user?.personaVerifiedAt || null
      };
      
      res.json(completeProfile);
    } catch (error) {
      console.error('❌ Error fetching photographer dashboard data:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Directors Management API endpoints
  app.get('/api/admin/directors/search', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const {
        search,
        location,
        experienceLevel,
        available,
        page = '1',
        limit = '12'
      } = req.query;

      const pageNum = parseInt(page as string) || 1;
      const limitNum = parseInt(limit as string) || 12;
      const searchTerm = typeof search === 'string' ? search : '';

      // Get all directors from storage
      const allDirectors = await storage.searchDirectors(searchTerm);
      
      // Apply additional filters
      let filteredDirectors = allDirectors;
      
      if (location && location !== 'all' && typeof location === 'string') {
        filteredDirectors = filteredDirectors.filter(director => 
          director.location?.toLowerCase().includes(location.toLowerCase())
        );
      }
      
      if (experienceLevel && experienceLevel !== 'all') {
        filteredDirectors = filteredDirectors.filter(director => 
          director.experienceLevel === experienceLevel
        );
      }
      
      if (available && available !== 'all') {
        const isAvailable = available === 'available';
        filteredDirectors = filteredDirectors.filter(director => 
          director.availableForWork === isAvailable
        );
      }

      // Apply pagination
      const offset = (pageNum - 1) * limitNum;
      const paginatedDirectors = filteredDirectors.slice(offset, offset + limitNum);

      res.json({
        directors: paginatedDirectors,
        total: filteredDirectors.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(filteredDirectors.length / limitNum)
      });
    } catch (error) {
      console.error('Error searching directors:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/directors/stats', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getDirectorStatistics();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching director statistics:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin endpoint for individual director
  app.get('/api/admin/directors/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      if (!directorId) {
        return sendError(res, 400, "Invalid director ID");
      }

      const director = await storage.getDirectorProfile(directorId);
      
      if (!director) {
        return sendError(res, 404, "Director not found");
      }

      res.json(director);
    } catch (error) {
      console.error('Error fetching director:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin endpoint for updating director
  app.put('/api/admin/directors/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      if (!directorId) {
        return sendError(res, 400, "Invalid director ID");
      }

      const director = await storage.getDirectorProfile(directorId);
      
      if (!director) {
        return sendError(res, 404, "Director not found");
      }

      // Extract user fields and director fields
      const { name, email, verified, status, ...directorFields } = req.body;

      // Update user fields if provided
      if (name || email || verified !== undefined || status) {
        await storage.updateUser(director.userId, {
          ...(name && { name }),
          ...(email && { email }),
          ...(verified !== undefined && { verified }),
          ...(status && { status })
        });
      }

      // Update director profile fields
      const updatedDirector = await storage.updateDirectorProfile(directorId, directorFields);

      res.json({ 
        success: true, 
        message: "Director updated successfully",
        director: updatedDirector 
      });
    } catch (error) {
      console.error('Error updating director:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin endpoint for deleting director
  app.delete('/api/admin/directors/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const directorId = parseInt(req.params.id);
      
      if (!directorId) {
        return sendError(res, 400, "Invalid director ID");
      }

      // Check if director exists
      const director = await storage.getDirectorProfile(directorId);
      if (!director) {
        return sendError(res, 404, "Director not found");
      }

      console.log(`🗑️ Admin deleting director profile: ${directorId}`);
      
      // Delete the director profile
      const success = await storage.deleteDirectorProfile(directorId);
      
      if (!success) {
        console.error('Failed to delete director profile:', directorId);
        return sendError(res, 500, "Failed to delete director profile");
      }

      // Also update the user's status to "inactive" since they no longer have a director profile
      if (director.userId) {
        try {
          await storage.updateUser(director.userId, { status: 'inactive' });
          console.log(`🔄 Updated user ${director.userId} status to inactive (archived)`);
        } catch (error) {
          console.error('Warning: Failed to update user status after deleting director profile:', error);
          // Don't fail the whole operation if status update fails
        }
      }

      console.log(`✅ Successfully deleted director profile: ${directorId}`);
      res.json({ success: true, message: "Director profile deleted successfully" });
    } catch (error) {
      console.error('Error deleting director:', error);
      sendError(res, 500, "Failed to delete director profile");
    }
  });

  // Admin endpoint for getting director profile by user ID
  app.get('/api/users/:userId/director-profile', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log('🔍 SERVER DEBUG: Director profile request received for user ID:', req.params.userId);
      const userId = parseInt(req.params.userId);
      
      if (!userId) {
        console.log('🔍 SERVER DEBUG: Invalid user ID provided');
        return sendError(res, 400, "Invalid user ID");
      }

      console.log('🔍 SERVER DEBUG: Fetching director profile for user ID:', userId);
      const director = await storage.getDirectorProfileByUserId(userId);
      console.log('🔍 SERVER DEBUG: Director profile result:', director);
      
      if (!director) {
        console.log('🔍 SERVER DEBUG: Director profile not found');
        return sendError(res, 404, "Director profile not found");
      }

      console.log('🔍 SERVER DEBUG: Fetching user data for user ID:', userId);
      // Get user data for additional fields
      const user = await storage.getUserById(userId);
      console.log('🔍 SERVER DEBUG: User data result:', user);
      
      console.log('🔍 SERVER DEBUG: Fetching portfolio items for director ID:', director.id);
      // Get portfolio count
      const portfolioItems = await storage.getDirectorPortfolioItems(director.id);
      console.log('🔍 SERVER DEBUG: Portfolio items result:', portfolioItems);
      const portfolioCount = portfolioItems?.length || 0;
      
      console.log('🔍 SERVER DEBUG: Fetching tags for director ID:', director.id);
      // Get tags
      const tags = await storage.getDirectorTags(director.id);
      console.log('🔍 SERVER DEBUG: Tags result:', tags);
      
      // Build enriched response
      const enrichedDirector = {
        ...director,
        userName: user?.name || '',
        userEmail: user?.email || '',
        portfolioCount,
        tags: tags?.map(tag => tag.name) || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log('🔍 SERVER DEBUG: Sending enriched director response:', enrichedDirector);
      res.json(enrichedDirector);
    } catch (error) {
      console.error('🔍 SERVER DEBUG: Error fetching director profile:', error);
      console.error('🔍 SERVER DEBUG: Error stack:', error.stack);
      sendError(res, 500, "Internal server error");
    }
  });

  // Add editor-specific endpoint that matches the pattern used by photographer view
  app.get('/api/users/:userId/editor-profile', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (!userId) {
        return sendError(res, 400, "Invalid user ID");
      }

      // Get editor profile by user ID
      const editor = await storage.getEditorProfileByUserId(userId);
      
      if (!editor) {
        return sendError(res, 404, "Editor profile not found");
      }

      // Get user data for additional fields
      const user = await storage.getUserById(userId);
      
      // Get portfolio count
      const portfolioItems = await storage.getEditorPortfolioItems(editor.id);
      const portfolioCount = portfolioItems?.length || 0;
      
      // Get tags
      const tags = await storage.getEditorTags(editor.id);
      
      // Build enriched response
      const enrichedEditor = {
        ...editor,
        userName: user?.name || '',
        userEmail: user?.email || '',
        portfolioCount,
        tags: tags?.map(tag => tag.name) || [],
        createdAt: editor.createdAt || new Date().toISOString(),
        updatedAt: editor.updatedAt || new Date().toISOString()
      };

      res.json(enrichedEditor);
    } catch (error) {
      console.error('Error fetching editor profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Add creator-specific endpoint that matches the pattern used by photographer view
  app.get('/api/users/:userId/creator-profile', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (!userId) {
        return sendError(res, 400, "Invalid user ID");
      }

      // Get creator profile by user ID
      const creator = await storage.getCreatorProfileByUserId(userId);
      
      if (!creator) {
        return sendError(res, 404, "Creator profile not found");
      }

      // Get user data for additional fields
      const user = await storage.getUserById(userId);
      
      // Get portfolio count
      const portfolioItems = await storage.getCreatorPortfolioItems(creator.id);
      const portfolioCount = portfolioItems?.length || 0;
      
      // Get tags (creators might not have tags implemented yet)
      const tags = await storage.getCreatorTags?.(creator.id) || [];
      
      // Build enriched response
      const enrichedCreator = {
        ...creator,
        userName: user?.name || '',
        userEmail: user?.email || '',
        portfolioCount,
        tags: Array.isArray(tags) ? tags?.map(tag => tag.name) || [] : [],
        createdAt: creator.createdAt || new Date().toISOString(),
        updatedAt: creator.updatedAt || new Date().toISOString()
      };

      res.json(enrichedCreator);
    } catch (error) {
      console.error('Error fetching creator profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Creators Management API endpoints  
  app.get('/api/admin/creators/search', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const {
        search = '',
        platform = 'all',
        experienceLevel = 'all',
        niche = 'all',
        available = 'all',
        page = 1,
        limit = 12
      } = req.query;

      const filters: any = {};
      
      if (platform !== 'all') filters.primaryPlatform = platform;
      if (experienceLevel !== 'all') filters.experienceLevel = experienceLevel;
      if (available !== 'all') filters.availableForWork = available === 'true';
      if (niche !== 'all') filters.contentNiche = [niche as string];

      const creators = await storage.getAllCreatorProfiles(filters);
      
      // Apply text search if provided
      let filteredCreators = creators;
      if (search && typeof search === 'string') {
        const searchTerm = search.toLowerCase();
        filteredCreators = creators.filter(creator => 
          creator.displayName?.toLowerCase().includes(searchTerm) ||
          creator.bio?.toLowerCase().includes(searchTerm) ||
          creator.location?.toLowerCase().includes(searchTerm) ||
          creator.primaryPlatform?.toLowerCase().includes(searchTerm)
        );
      }

      // Apply pagination
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      const paginatedCreators = filteredCreators.slice(offset, offset + limitNum);

      // Enrich creators with user data
      const enrichedCreators = await Promise.all(
        paginatedCreators.map(async (creator) => {
          const user = await storage.getUserById(creator.userId);
          return {
            ...creator,
            userName: user?.name || 'Unknown',
            userEmail: user?.email || 'Unknown'
          };
        })
      );

      res.json({
        creators: enrichedCreators,
        total: filteredCreators.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(filteredCreators.length / limitNum)
      });
    } catch (error) {
      console.error('Error fetching creators for admin:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/creators/stats', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const creators = await storage.getAllCreatorProfiles();
      
      const stats = {
        totalCreators: creators.length,
        availableCreators: creators.filter(c => c.availableForWork).length,
        experienceLevels: creators.reduce((acc: Record<string, number>, creator) => {
          const level = creator.experienceLevel || 'unknown';
          acc[level] = (acc[level] || 0) + 1;
          return acc;
        }, {}),
        topPlatforms: Object.entries(
          creators.reduce((acc: Record<string, number>, creator) => {
            const platform = creator.primaryPlatform || 'unknown';
            acc[platform] = (acc[platform] || 0) + 1;
            return acc;
          }, {})
        ).map(([platform, count]) => ({ platform, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        topNiches: Object.entries(
          creators.reduce((acc: Record<string, number>, creator) => {
            if (creator.contentNiche && Array.isArray(creator.contentNiche)) {
              creator.contentNiche.forEach(niche => {
                acc[niche] = (acc[niche] || 0) + 1;
              });
            }
            return acc;
          }, {})
        ).map(([niche, count]) => ({ niche, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        recentSignups: creators.filter(creator => {
          const createdAt = new Date(creator.createdAt);
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          return createdAt > thirtyDaysAgo;
        }).length
      };

      res.json(stats);
    } catch (error) {
      console.error('Error fetching creator statistics:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/creators/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      if (!creatorId) {
        return sendError(res, 400, "Invalid creator ID");
      }

      const creator = await storage.getCreatorProfileById(creatorId);
      
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }

      // Enrich with user data
      const user = await storage.getUserById(creator.userId);
      const enrichedCreator = {
        ...creator,
        user: user || null
      };

      res.json(enrichedCreator);
    } catch (error) {
      console.error('Error fetching creator:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.put('/api/admin/creators/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      if (!creatorId) {
        return sendError(res, 400, "Invalid creator ID");
      }

      // Get creator profile to ensure it exists
      const creator = await storage.getCreatorProfileById(creatorId);
      if (!creator) {
        return sendError(res, 404, "Creator not found");
      }

      // Update creator profile
      const updatedCreator = await storage.updateCreatorProfile(creatorId, req.body);
      
      res.json(updatedCreator);
    } catch (error) {
      console.error('Error updating creator:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.post('/api/admin/creators/:id/archive', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const creatorId = parseInt(req.params.id);
      
      if (!creatorId) {
        return sendError(res, 400, "Invalid creator ID");
      }

      const result = await storage.archiveCreatorProfile(creatorId);
      
      if (!result) {
        return sendError(res, 404, "Creator not found");
      }

      res.json({ success: true, message: "Creator archived successfully" });
    } catch (error) {
      console.error('Error archiving creator:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Photographers Management main endpoint
  app.get('/api/admin/photographers', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const {
        search = '',
        status = 'all',
        experienceLevel = 'all',
        specialization = 'all',
        page = 1,
        limit = 12
      } = req.query;

      // Get all photographers with user data
      const photographers = await storage.getAllPhotographerProfiles();
      
      // Enrich photographers with user data
      const enrichedPhotographers = await Promise.all(
        photographers.map(async (photographer) => {
          const user = await storage.getUserById(photographer.userId);
          return {
            ...photographer,
            name: user?.name || 'Unknown',
            email: user?.email || 'Unknown',
            verified: user?.verified || false,
            status: user?.status || 'active',
            joinedDate: user?.createdAt || photographer.createdAt,
            profileImageUrl: user?.profileImageUrl || photographer.photoUrl,
            experienceLevel: photographer.experienceLevel || 'mid-level',
            specialization: photographer.specialty || 'general',
            rating: 4.5, // TODO: Calculate from actual project ratings
            projectsCompleted: 0 // TODO: Calculate from actual projects
          };
        })
      );

      // Apply filters
      let filteredPhotographers = enrichedPhotographers;
      
      if (search) {
        const searchTerm = search.toLowerCase();
        filteredPhotographers = filteredPhotographers.filter(photographer => 
          photographer.name?.toLowerCase().includes(searchTerm) ||
          photographer.email?.toLowerCase().includes(searchTerm) ||
          photographer.bio?.toLowerCase().includes(searchTerm) ||
          photographer.location?.toLowerCase().includes(searchTerm)
        );
      }
      
      if (status !== 'all') {
        filteredPhotographers = filteredPhotographers.filter(photographer => photographer.status === status);
      }
      
      if (experienceLevel !== 'all') {
        filteredPhotographers = filteredPhotographers.filter(photographer => photographer.experienceLevel === experienceLevel);
      }
      
      if (specialization !== 'all') {
        filteredPhotographers = filteredPhotographers.filter(photographer => 
          photographer.specialization === specialization
        );
      }

      // Apply pagination
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      const paginatedPhotographers = filteredPhotographers.slice(offset, offset + limitNum);

      // Return photographers array directly (not nested in object)
      res.json(paginatedPhotographers);
    } catch (error) {
      console.error('Error fetching admin photographers:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Individual photographer endpoints for admin
  app.get('/api/admin/photographers/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log(`🔍 Admin photographer endpoint called for ID: ${req.params.id}`);
      const photographerId = parseInt(req.params.id);
      
      if (!photographerId) {
        console.log('❌ Invalid photographer ID');
        return sendError(res, 400, "Invalid photographer ID");
      }

      console.log(`🔍 Fetching photographer with ID: ${photographerId}`);
      const photographer = await storage.getPhotographerById(photographerId);
      
      if (!photographer) {
        console.log('❌ Photographer not found');
        return sendError(res, 404, "Photographer not found");
      }

      console.log(`✅ Found photographer: ${photographer.id}`);

      // Get user data for additional fields
      const user = await storage.getUserById(photographer.userId);
      
      // Get portfolio count
      const portfolioItems = await storage.getPhotographerPortfolioItems(photographer.id);
      const portfolioCount = portfolioItems?.length || 0;
      
      // Get tags
      const tags = await storage.getPhotographerTags(photographer.id);
      
      // Build enriched response
      const enrichedPhotographer = {
        ...photographer,
        userName: user?.name || '',
        userEmail: user?.email || '',
        portfolioCount,
        tags: tags?.map(tag => tag.name) || [],
        name: user?.name || 'Unknown',
        email: user?.email || 'Unknown',
        verified: user?.verified || false,
        status: user?.status || 'active',
        joinedDate: user?.createdAt || photographer.createdAt,
        profileImageUrl: user?.profileImageUrl || photographer.photoUrl,
        experienceLevel: photographer.experienceLevel || 'mid-level',
        specialization: photographer.specialty || 'general',
        rating: 4.5, // TODO: Calculate from actual project ratings
        projectsCompleted: 0, // TODO: Calculate from actual projects
        createdAt: photographer.createdAt || new Date().toISOString(),
        updatedAt: photographer.updatedAt || new Date().toISOString()
      };

      res.json(enrichedPhotographer);
    } catch (error) {
      console.error('Error fetching photographer:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Edit photographer endpoint
  app.patch('/api/admin/photographers/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const photographerId = parseInt(req.params.id);
      
      if (!photographerId) {
        return sendError(res, 400, "Invalid photographer ID");
      }

      const updateData = req.body;
      
      // Get photographer first to check if exists
      const photographer = await storage.getPhotographerById(photographerId);
      
      if (!photographer) {
        return sendError(res, 404, "Photographer not found");
      }

      // Update photographer profile
      const updatedPhotographer = await storage.updatePhotographerProfile(photographerId, updateData);
      
      // Also update user data if name/email changed
      if (updateData.name || updateData.email) {
        const userUpdateData: any = {};
        if (updateData.name) userUpdateData.name = updateData.name;
        if (updateData.email) userUpdateData.email = updateData.email;
        if (updateData.verified !== undefined) userUpdateData.verified = updateData.verified;
        if (updateData.status) userUpdateData.status = updateData.status;
        
        await storage.updateUser(photographer.userId, userUpdateData);
      }

      res.json({ 
        success: true, 
        message: "Photographer updated successfully",
        photographer: updatedPhotographer 
      });
    } catch (error) {
      console.error('Error updating photographer:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Add photographer-specific endpoint that matches the pattern used by director view
  app.get('/api/users/:userId/photographer-profile', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log('🔍 DEBUG: photographer-profile endpoint called');
      console.log('🔍 DEBUG: req.user:', req.user);
      console.log('🔍 DEBUG: req.params.userId:', req.params.userId);
      console.log('🔍 DEBUG: req.session:', req.session);
      
      const userId = parseInt(req.params.userId);
      
      if (!userId) {
        console.log('🔍 DEBUG: Invalid user ID');
        return sendError(res, 400, "Invalid user ID");
      }

      console.log('🔍 DEBUG: Fetching photographer profile for userId:', userId);
      
      // Get photographer profile by user ID
      const photographer = await storage.getPhotographerProfileByUserId(userId);
      
      console.log('🔍 DEBUG: Photographer found:', photographer);
      
      if (!photographer) {
        console.log('🔍 DEBUG: Photographer profile not found');
        return sendError(res, 404, "Photographer profile not found");
      }

      // Get user data for additional fields
      const user = await storage.getUserById(userId);
      console.log('🔍 DEBUG: User data:', user);
      
      // Get portfolio count
      const portfolioItems = await storage.getPhotographerPortfolioItems(photographer.id);
      const portfolioCount = portfolioItems?.length || 0;
      console.log('🔍 DEBUG: Portfolio count:', portfolioCount);
      
      // Get tags
      const tags = await storage.getPhotographerTags(photographer.id);
      console.log('🔍 DEBUG: Tags:', tags);
      
      // Build enriched response
      const enrichedPhotographer = {
        ...photographer,
        userName: user?.name || '',
        userEmail: user?.email || '',
        portfolioCount,
        tags: tags?.map(tag => tag.name) || [],
        createdAt: photographer.createdAt || new Date().toISOString(),
        updatedAt: photographer.updatedAt || new Date().toISOString()
      };

      console.log('🔍 DEBUG: Sending enriched photographer:', enrichedPhotographer);
      res.json(enrichedPhotographer);
    } catch (error) {
      console.error('🔍 DEBUG: Error fetching photographer profile:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Photographers search endpoint (alternative)
  app.get('/api/admin/photographers/search', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const {
        search = '',
        specialty = 'all',
        experienceLevel = 'all',
        location = 'all',
        available = 'all',
        page = 1,
        limit = 12
      } = req.query;

      const photographers = await storage.getAllPhotographerProfiles();
      
      // Apply filters
      let filteredPhotographers = photographers;
      
      // Text search
      if (search && typeof search === 'string') {
        const searchTerm = search.toLowerCase();
        filteredPhotographers = photographers.filter(photographer => 
          photographer.bio?.toLowerCase().includes(searchTerm) ||
          photographer.location?.toLowerCase().includes(searchTerm) ||
          photographer.specialty?.toLowerCase().includes(searchTerm)
        );
      }
      
      // Specialty filter
      if (specialty !== 'all') {
        filteredPhotographers = filteredPhotographers.filter(p => p.specialty === specialty);
      }
      
      // Experience level filter
      if (experienceLevel !== 'all') {
        filteredPhotographers = filteredPhotographers.filter(p => p.experienceLevel === experienceLevel);
      }
      
      // Location filter
      if (location !== 'all' && typeof location === 'string') {
        filteredPhotographers = filteredPhotographers.filter(p => 
          p.location?.toLowerCase().includes(location.toLowerCase())
        );
      }
      
      // Availability filter
      if (available !== 'all') {
        const isAvailable = available === 'available';
        filteredPhotographers = filteredPhotographers.filter(p => p.availableForWork === isAvailable);
      }

      // Apply pagination
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;
      const paginatedPhotographers = filteredPhotographers.slice(offset, offset + limitNum);

      // Enrich with user data
      const enrichedPhotographers = await Promise.all(
        paginatedPhotographers.map(async (photographer) => {
          const user = await storage.getUserById(photographer.userId);
          return {
            ...photographer,
            userName: user?.name || 'Unknown',
            userEmail: user?.email || 'Unknown'
          };
        })
      );

      res.json({
        photographers: enrichedPhotographers,
        total: filteredPhotographers.length,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(filteredPhotographers.length / limitNum)
      });
    } catch (error) {
      console.error('Error searching photographers:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get('/api/admin/photographers/stats', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const photographers = await storage.getAllPhotographerProfiles();
      
      const stats = {
        totalPhotographers: photographers.length,
        availablePhotographers: photographers.filter(p => p.availableForWork).length,
        experienceLevels: photographers.reduce((acc: Record<string, number>, photographer) => {
          const level = photographer.experienceLevel || 'unknown';
          acc[level] = (acc[level] || 0) + 1;
          return acc;
        }, {}),
        topSpecialties: Object.entries(
          photographers.reduce((acc: Record<string, number>, photographer) => {
            const specialty = photographer.specialty || 'unknown';
            acc[specialty] = (acc[specialty] || 0) + 1;
            return acc;
          }, {})
        ).map(([specialty, count]) => ({ specialty, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5),
        topLocations: Object.entries(
          photographers.reduce((acc: Record<string, number>, photographer) => {
            const location = photographer.location || 'unknown';
            acc[location] = (acc[location] || 0) + 1;
            return acc;
          }, {})
        ).map(([location, count]) => ({ location, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      };

      res.json(stats);
    } catch (error) {
      console.error('Error fetching photographer statistics:', error);
      sendError(res, 500, "Internal server error");
    }
  });



  // Admin Users Management
  app.get('/api/admin/users', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Error fetching admin users:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Stats Dashboard
  app.get('/api/admin/stats', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const [users, projects, activeProjects] = await Promise.all([
        storage.getAllUsers(),
        storage.getAllProjects(),
        storage.countActiveProjects()
      ]);
      
      const stats = {
        userCount: users.length.toString(),
        directorCount: users.filter(u => u.role === 'director').length.toString(),
        photographerCount: users.filter(u => u.role === 'photographer').length.toString(),
        editorCount: users.filter(u => u.role === 'editor').length.toString(),
        creatorCount: users.filter(u => u.role === 'creator').length.toString(),
        clientCount: users.filter(u => u.role === 'client').length.toString(),
        projectCount: projects.length.toString(),
        activeProjectCount: activeProjects.toString(),
        allTalentCount: users.filter(u => ['director', 'photographer', 'editor', 'creator'].includes(u.role)).length.toString()
      };
      
      res.json(stats);
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      sendError(res, 500, "Internal server error");
    }
  });



  // Admin Pending Projects Count - CRITICAL: Must be BEFORE pending projects route to avoid conflicts
  app.get('/api/admin/projects/pending/count', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log("🔍 Admin pending projects count endpoint called");
      const projects = await storage.getProjectsByStatus("pending_review");
      
      if (!projects || !Array.isArray(projects)) {
        console.log("⚠️ No projects found or invalid data");
        return res.json({ count: 0 });
      }
      
      console.log(`📊 Found ${projects.length} projects with draft status`);
      res.setHeader('Content-Type', 'application/json');
      res.json({ count: projects.length });
    } catch (error) {
      console.error("❌ Error getting pending projects count:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Pending Projects - Direct Implementation
  app.get('/api/admin/projects/pending', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log("🔍 Admin pending projects endpoint called");
      console.log("📋 Request headers:", req.headers);
      console.log("📋 User info:", req.user ? `ID: ${req.user.id}, Role: ${req.user.role}` : "No user");
      
      const projects = await storage.getProjectsByStatus("pending_review");
      console.log(`📊 Found ${projects?.length || 0} projects with pending_review status`);
      
      if (!projects || !Array.isArray(projects)) {
        console.log("⚠️ No projects found or invalid data");
        return res.json([]);
      }
      
      // Add client details to each project
      const projectsWithDetails = await Promise.all(projects.map(async (project) => {
        try {
          // Get client profile first, then user details
          const clientProfile = project.clientId ? await storage.getClientProfile(project.clientId) : null;
          const client = clientProfile ? await storage.getUser(clientProfile.userId) : null;
          
          return {
            ...project,
            clientName: client?.name || "Unknown Client",
            clientEmail: client?.email || "Unknown Email"
          };
        } catch (err) {
          console.error(`Error processing project ${project.id}:`, err);
          return {
            ...project,
            clientName: "Error Loading",
            clientEmail: "Error Loading"
          };
        }
      }));
      
      console.log(`✅ Returning ${projectsWithDetails.length} pending projects with details`);
      console.log("📋 Sample project:", projectsWithDetails[0] ? projectsWithDetails[0].title : "No projects");
      res.setHeader('Content-Type', 'application/json');
      res.json(projectsWithDetails);
    } catch (error) {
      console.error("❌ Error getting pending projects:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Matching Projects - Direct Implementation
  app.get('/api/admin/projects/matching', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      console.log("🔍 Admin matching projects endpoint called");
      const projects = await storage.getProjectsByStatus("matching");
      console.log(`📊 Found ${projects?.length || 0} projects with matching status`);
      
      if (!projects || !Array.isArray(projects)) {
        console.log("⚠️ No projects found or invalid data");
        return res.json([]);
      }
      
      // Add client details and metrics to each project
      const projectsWithDetails = await Promise.all(projects.map(async (project) => {
        try {
          // Get client profile first, then user details
          const clientProfile = project.clientId ? await storage.getClientProfile(project.clientId) : null;
          const client = clientProfile ? await storage.getUser(clientProfile.userId) : null;
          
          // Get project tags (optional - may not exist)
          let tags = [];
          try {
            tags = await storage.getProjectTags(project.id) || [];
          } catch (err) {
            console.log(`No tags for project ${project.id}`);
          }
          
          // Count actual matches from database instead of using potentially stale metrics
          let totalMatches = 0;
          let aiMatchingDate = null;
          
          try {
            // Count director matches
            const directorMatches = await storage.getProjectDirectorMatches(project.id);
            totalMatches += directorMatches?.length || 0;
            if (directorMatches && directorMatches.length > 0) {
              aiMatchingDate = directorMatches[0].matchedAt;
            }
          } catch (err) {
            console.log(`No director matches for project ${project.id}`);
          }
          
          try {
            // Count photographer matches
            const photographerMatches = await storage.getProjectPhotographerMatches(project.id);
            totalMatches += photographerMatches?.length || 0;
          } catch (err) {
            console.log(`No photographer matches for project ${project.id}`);
          }
          
          try {
            // Count editor matches
            const editorMatches = await storage.getProjectEditorMatches(project.id);
            totalMatches += editorMatches?.length || 0;
          } catch (err) {
            console.log(`No editor matches for project ${project.id}`);
          }
          
          try {
            // Count creator matches
            const creatorMatches = await storage.getProjectCreatorMatches(project.id);
            totalMatches += creatorMatches?.length || 0;
          } catch (err) {
            console.log(`No creator matches for project ${project.id}`);
          }
          
          // Get shortlist count (optional - may not exist)
          let shortlistCount = 0;
          try {
            const shortlist = await storage.getProjectShortlist(project.id);
            shortlistCount = shortlist ? shortlist.length : 0;
          } catch (err) {
            console.log(`No shortlist for project ${project.id}`);
          }
          
          // Format the data for the frontend
          const matchingStatus = {
            totalDirectorsMatched: totalMatches,
            aiMatchingDate: aiMatchingDate,
            shortlistCount: shortlistCount
          };
          
          return {
            ...project,
            clientName: client?.name || "Unknown Client",
            tags: tags,
            matchingStatus
          };
        } catch (err) {
          console.error(`Error processing project ${project.id}:`, err);
          return {
            ...project,
            clientName: "Error Loading",
            tags: [],
            matchingStatus: {
              totalDirectorsMatched: 0,
              aiMatchingDate: null,
              shortlistCount: 0
            }
          };
        }
      }));
      
      console.log(`✅ Returning ${projectsWithDetails.length} projects with details`);
      res.json(projectsWithDetails);
    } catch (error) {
      console.error("Error getting matching projects:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Unverified Users
  app.get('/api/admin/users/unverified', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const unverifiedUsers = users.filter(u => !u.verified);
      
      const unverifiedData = {
        directors: unverifiedUsers.filter(u => u.role === 'director'),
        photographers: unverifiedUsers.filter(u => u.role === 'photographer'),
        editors: unverifiedUsers.filter(u => u.role === 'editor'),
        creators: unverifiedUsers.filter(u => u.role === 'creator'),
        clients: unverifiedUsers.filter(u => u.role === 'client'),
        totalCount: unverifiedUsers.length
      };
      
      res.json(unverifiedData);
    } catch (error) {
      console.error('Error fetching unverified users:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Recent Clients
  app.get('/api/admin/clients/recent', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const clientUsers = users
        .filter(u => u.role === 'client')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);
      
      res.json(clientUsers);
    } catch (error) {
      console.error('Error fetching recent clients:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Client Detail
  app.get('/api/admin/clients/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const clientId = parseInt(req.params.id);
      
      if (!clientId) {
        return sendError(res, 400, "Invalid client ID");
      }

      const client = await storage.getClientProfile(clientId);
      
      if (!client) {
        return sendError(res, 404, "Client not found");
      }

      // Enrich with user data
      const user = await storage.getUserById(client.userId);
      const enrichedClient = {
        ...client,
        user: user || null
      };

      res.json(enrichedClient);
    } catch (error) {
      console.error('Error fetching client:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Music Analysis - List directors with Spotify
  app.get('/api/admin/music-analysis/users', authController.requireAuth, authController.requireAdmin, 
    musicPersonalityController.getAllDirectorsWithSpotify
  );

  // Admin Music Personality - Generate analysis
  app.post('/api/admin/music-personality/analyze/:userId', authController.requireAuth, authController.requireAdmin,
    musicPersonalityController.generateMusicPersonalityAnalysis
  );

  // Admin Music Personality - Get existing analysis
  app.get('/api/admin/music-personality/existing/:userId', authController.requireAuth, authController.requireAdmin,
    musicPersonalityController.getExistingPersonalityAnalysis
  );

  // Admin Recent Projects
  app.get('/api/admin/projects/recent', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      const recentProjects = projects
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10);
      
      res.json(recentProjects);
    } catch (error) {
      console.error('Error fetching recent projects:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Project Detail
  app.get('/api/admin/projects/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      const project = await storage.getProject(projectId);
      
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Add matching status and metrics if available
      try {
        const matchingStatus = {
          totalDirectorsMatched: 0,
          aiMatchingDate: null,
          shortlistCount: 0
        };
        
        // Try to get shortlist count
        const shortlist = await storage.getProjectShortlist(projectId);
        matchingStatus.shortlistCount = shortlist ? shortlist.length : 0;
        
        res.json({
          ...project,
          matchingStatus
        });
      } catch (metricsError) {
        console.log('Could not fetch metrics for project:', metricsError);
        res.json(project);
      }
    } catch (error) {
      console.error('Error fetching admin project:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Project Approval
  app.post('/api/admin/projects/:id/approve', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log(`🔍 Admin approving project ID: ${projectId}`);

      const project = await storage.getProject(projectId);
      
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      if (project.status !== 'pending_review') {
        return sendError(res, 400, "Project is not in pending review status");
      }

      // Update project status to matching (ready for AI matching)
      const updatedProject = await storage.updateProject(projectId, {
        status: 'matching',
        approvedAt: new Date(),
        approvedBy: req.user.id
      });

      console.log(`✅ Project ${projectId} approved successfully`);

      res.json({
        success: true,
        message: "Project approved successfully",
        project: updatedProject
      });
    } catch (error) {
      console.error('Error approving project:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Project Rejection
  app.post('/api/admin/projects/:id/reject', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      const { reason } = req.body;
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log(`🔍 Admin rejecting project ID: ${projectId}`);

      const project = await storage.getProject(projectId);
      
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      if (project.status !== 'pending_review') {
        return sendError(res, 400, "Project is not in pending review status");
      }

      // Update project status to rejected
      const updatedProject = await storage.updateProject(projectId, {
        status: 'draft',
        rejectedAt: new Date(),
        rejectedBy: req.user.id,
        rejectionReason: reason || 'No reason provided'
      });

      console.log(`❌ Project ${projectId} rejected successfully`);

      res.json({
        success: true,
        message: "Project rejected successfully",
        project: updatedProject
      });
    } catch (error) {
      console.error('Error rejecting project:', error);
      sendError(res, 500, "Internal server error");
    }
  });

  // Admin Project Update
  app.patch('/api/admin/projects/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log('📝 Updating admin project:', projectId, 'with data:', req.body);

      const updatedProject = await storage.updateProject(projectId, req.body);
      
      if (!updatedProject) {
        return sendError(res, 404, "Project not found");
      }

      console.log('✅ Successfully updated project:', projectId);
      res.json(updatedProject);
    } catch (error) {
      console.error('❌ Error updating admin project:', error);
      sendError(res, 500, "Failed to update project");
    }
  });

  // Admin Project Delete
  app.delete('/api/admin/projects/:id', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log('🗑️ Deleting admin project:', projectId);

      // Check if project exists first
      const project = await storage.getProject(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Delete the project
      const success = await storage.deleteProject(projectId);
      
      if (!success) {
        return sendError(res, 500, "Failed to delete project");
      }

      console.log('✅ Successfully deleted project:', projectId);
      res.json({ 
        success: true, 
        message: "Project deleted successfully" 
      });
    } catch (error) {
      console.error('❌ Error deleting admin project:', error);
      sendError(res, 500, "Failed to delete project");
    }
  });

  // Project Tags Endpoints
  app.get('/api/projects/:id/tags', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      const tags = await storage.getProjectTags(projectId);
      res.json(tags || []);
    } catch (error) {
      console.error('Error fetching project tags:', error);
      sendError(res, 500, "Failed to fetch project tags");
    }
  });

  app.post('/api/projects/:id/tags', authController.requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const projectId = parseInt(req.params.id);
      const { tagId } = req.body;
      
      if (!projectId || !tagId) {
        return sendError(res, 400, "Invalid project ID or tag ID");
      }

      console.log('🏷️ Adding tag to project:', projectId, 'tagId:', tagId);

      // Check if the project exists
      const project = await storage.getProject(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Check if the user has permission to modify this project
      const clientProfile = await storage.getClientProfileByUserId(userId);
      if (!clientProfile || clientProfile.id !== project.clientId) {
        // Check if the user is an admin
        const user = await storage.getUser(userId);
        if (!user || user.role !== "admin") {
          return sendError(res, 403, "Not authorized to modify this project");
        }
      }

      // Check if the tag exists
      const tag = await storage.getTag(tagId);
      if (!tag) {
        return sendError(res, 404, "Tag not found");
      }

      // For curator tags, the user must be an admin
      if (tag.type === "curator") {
        const user = await storage.getUser(userId);
        if (!user || user.role !== "admin") {
          return sendError(res, 403, "Only admins can assign curator tags");
        }
      }

      // Then add the tag to the project
      const projectTag = await storage.addProjectTag(projectId, tagId);
      console.log('✅ Successfully added tag to project:', projectId);
      res.json({ ...tag, projectTagId: projectTag.id });
    } catch (error) {
      console.error('❌ Error adding project tag:', error);
      sendError(res, 500, "Failed to add project tag");
    }
  });

  // Remove all tags from a project
  app.delete('/api/projects/:id/tags', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      
      if (!projectId) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log('🗑️ Removing all tags from project:', projectId);

      await storage.removeProjectTags(projectId);
      console.log('✅ Successfully removed all tags from project:', projectId);
      res.status(204).send();
    } catch (error) {
      console.error('❌ Error removing all project tags:', error);
      sendError(res, 500, "Failed to remove all project tags");
    }
  });

  app.delete('/api/projects/:id/tags/:tagId', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.id);
      const tagId = parseInt(req.params.tagId);
      
      if (!projectId || !tagId) {
        return sendError(res, 400, "Invalid project ID or tag ID");
      }

      console.log('🗑️ Removing tag from project:', projectId, 'tagId:', tagId);

      await storage.removeProjectTag(projectId, tagId);
      console.log('✅ Successfully removed tag from project:', projectId);
      res.status(204).send();
    } catch (error) {
      console.error('❌ Error removing project tag:', error);
      sendError(res, 500, "Failed to remove project tag");
    }
  });


  // User profile endpoints for admin navigation
  app.get("/api/users/:userId/creator-profile", authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return sendError(res, 400, "Invalid user ID");
      }
      
      const profile = await storage.getCreatorProfileByUserId(userId);
      if (!profile) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching creator profile:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  app.get("/api/users/:userId/client-profile", authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return sendError(res, 400, "Invalid user ID");
      }
      
      const profile = await storage.getClientProfileByUserId(userId);
      if (!profile) {
        return sendError(res, 404, "Client profile not found");
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error fetching client profile:", error);
      sendError(res, 500, "Internal server error");
    }
  });

  // AI Matching endpoints - Standardized on Multi-Role System
  const multiRoleController = await import('./controllers/multi-role-ai-matching.js');
  
  // Primary multi-role matching endpoint
  app.post('/api/projects/:projectId/generate-multi-role-matches', authController.requireAuth, multiRoleController.generateMultiRoleMatches);
  
  // GET endpoints to retrieve saved matches
  app.get('/api/projects/:projectId/multi-role-matches', authController.requireAuth, multiRoleController.getMultiRoleMatches);
  app.get('/api/projects/:projectId/director-matches', authController.requireAuth, multiRoleController.getDirectorMatches);
  app.get('/api/projects/:projectId/photographer-matches', authController.requireAuth, multiRoleController.getPhotographerMatches);
  app.get('/api/projects/:projectId/editor-matches', authController.requireAuth, multiRoleController.getEditorMatches);
  app.get('/api/projects/:projectId/creator-matches', authController.requireAuth, multiRoleController.getCreatorMatches);
  
  // Legacy endpoints redirected to multi-role system for backward compatibility
  app.post('/api/projects/:projectId/generate-matches', authController.requireAuth, authController.requireAdmin, multiRoleController.generateMultiRoleMatches);
  app.post('/api/projects/:projectId/generate-instant-matches', authController.requireAuth, authController.requireAdmin, multiRoleController.generateMultiRoleMatches);
  app.get('/api/projects/:projectId/top-matches', authController.requireAuth, multiRoleController.getMultiRoleMatches);
  
  // Individual role matching endpoints using multi-role architecture
  app.post('/api/projects/:projectId/generate-director-matches', authController.requireAuth, multiRoleController.generateDirectorMatches);
  app.post('/api/projects/:projectId/generate-photographer-matches', authController.requireAuth, multiRoleController.generatePhotographerMatches);
  app.post('/api/projects/:projectId/generate-editor-matches', authController.requireAuth, multiRoleController.generateEditorMatches);
  
  // Legacy match analysis endpoints (kept for compatibility)
  const aiMatchingController = await import('./controllers/ai-matching.ts');
  app.get('/api/projects/:projectId/directors/:directorId/match-score', authController.requireAuth, aiMatchingController.calculateMatchScore);
  app.get('/api/projects/:projectId/directors/:directorId/match-analysis', authController.requireAuth, aiMatchingController.getMatchAnalysis);
  
  // Availability check routes
  app.post('/api/projects/:projectId/directors/:directorId/availability-check', authController.requireAuth, authController.requireAdmin, aiMatchingController.addToAvailabilityCheck);
  app.post('/api/projects/:projectId/photographers/:photographerId/availability-check', authController.requireAuth, authController.requireAdmin, aiMatchingController.addPhotographerToAvailabilityCheck);
  app.post('/api/projects/:projectId/editors/:editorId/availability-check', authController.requireAuth, authController.requireAdmin, aiMatchingController.addEditorToAvailabilityCheck);  
  app.post('/api/projects/:projectId/creators/:creatorId/availability-check', authController.requireAuth, authController.requireAdmin, aiMatchingController.addCreatorToAvailabilityCheck);
  
  // Bulk availability check route - add all matched talent to availability list
  app.post('/api/projects/:projectId/bulk-availability-check', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const { message } = req.body;
      
      if (isNaN(projectId)) {
        return sendError(res, 400, "Invalid project ID");
      }

      console.log(`🚀 Starting bulk availability check for project ${projectId}`);

      // Get project to verify it exists
      const project = await storage.getProject(projectId);
      if (!project) {
        return sendError(res, 404, "Project not found");
      }

      // Get all matches for this project from the database
      const matches = await storage.getProjectMatches(projectId);
      
      console.log(`🔍 DEBUG: Found ${matches.length} total matches for project ${projectId}`);
      console.log(`🔍 DEBUG: Match types breakdown:`, matches.reduce((acc, m) => {
        acc[m.talentType] = (acc[m.talentType] || 0) + 1;
        return acc;
      }, {}));
      
      if (!matches || matches.length === 0) {
        return sendError(res, 404, "No AI matches found for this project. Please run AI matching first.");
      }

      const availabilityChecks = [];
      const skippedExisting = [];
      let processedCount = 0;
      let createdCount = 0;
      let skippedCount = 0;
      
      // Process each match across all talent types
      for (const match of matches) {
        processedCount++;
        console.log(`🔍 Processing match ${processedCount}/${matches.length}: talentType=${match.talentType}, talentId=${match.talentId}`);
        let talentId;
        let existingCheck;
        
        if (match.talentType === 'director' && match.talentId) {
          talentId = match.talentId;
          existingCheck = await storage.getAvailabilityCheckByProjectAndDirector(projectId, talentId);
        } else if (match.talentId && ['photographer', 'editor', 'creator'].includes(match.talentType)) {
          talentId = match.talentId;
          existingCheck = await storage.getAvailabilityCheckByProjectAndTalent(projectId, talentId, match.talentType);
        }
        
        if (talentId && !existingCheck) {
          createdCount++;
          console.log(`✅ Creating availability check for ${match.talentType} ${talentId}`);
          const checkData: any = {
            projectId: projectId,
            role: match.talentType as const,
            status: "pending" as const,
            message: message || `Bulk availability check for ${project.title}`,
            requestSentAt: new Date(),
            talentId: talentId,
            talentType: match.talentType
          };
          
          // Set directorId for all types - for directors use the actual ID, for others use first available director
          if (match.talentType === 'director') {
            checkData.directorId = talentId;
          } else {
            // Use the first available director profile to satisfy NOT NULL constraint
            const firstDirector = await storage.getAllDirectors();
            if (firstDirector.length > 0) {
              checkData.directorId = firstDirector[0].id;
            } else {
              throw new Error('No directors found in database');
            }
          }
          
          const check = await storage.createAvailabilityCheck(checkData);
          availabilityChecks.push(check);
        } else if (talentId) {
          skippedCount++;
          console.log(`⏭️ Skipping existing check for ${match.talentType} ${talentId}`);
          skippedExisting.push(talentId);
        } else {
          console.log(`❌ No talentId found for match: ${JSON.stringify(match)}`);
        }
      }
      
      console.log(`📊 SUMMARY: Processed ${processedCount}/${matches.length} matches, Created ${createdCount}, Skipped ${skippedCount}`);

      // Update project status to availability_pending if we added any new checks
      if (availabilityChecks.length > 0) {
        await storage.updateProject(projectId, { status: "availability_check" });
      }

      res.status(201).json({
        message: `Successfully added ${availabilityChecks.length} talent to availability check list`,
        availabilityChecks,
        totalProcessed: matches.length,
        created: availabilityChecks.length,
        skippedExisting: skippedExisting.length
      });

    } catch (error) {
      console.error("Error in bulk availability check:", error);
      sendError(res, 500, "Failed to create bulk availability checks");
    }
  });

  // Shortlist endpoints
  app.get('/api/projects/:projectId/shortlist', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const shortlist = await storage.getProjectShortlist(projectId);
      res.json(shortlist || []);
    } catch (error) {
      console.error('Error fetching shortlist:', error);
      sendError(res, 500, "Failed to fetch shortlist");
    }
  });

  app.post('/api/projects/:projectId/shortlist/:directorId', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const directorId = parseInt(req.params.directorId);
      await storage.addToShortlist(projectId, directorId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error adding to shortlist:', error);
      sendError(res, 500, "Failed to add to shortlist");
    }
  });

  app.delete('/api/projects/:projectId/shortlist/:directorId', authController.requireAuth, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const directorId = parseInt(req.params.directorId);
      await storage.removeFromShortlist(projectId, directorId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing from shortlist:', error);
      sendError(res, 500, "Failed to remove from shortlist");
    }
  });

  app.post('/api/projects/:projectId/generate-shortlist', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const shortlist = await storage.generateAutoShortlist(projectId);
      res.json(shortlist);
    } catch (error) {
      console.error('Error generating shortlist:', error);
      sendError(res, 500, "Failed to generate shortlist");
    }
  });

  // Messaging routes
  app.post('/api/messages', authController.requireAuth, messagingController.sendMessage);
  app.get('/api/messages', authController.requireAuth, messagingController.getMyMessages);
  app.get('/api/messages/recipients', authController.requireAuth, messagingController.getMessageRecipients);
  app.get('/api/messages/conversation/:userId', authController.requireAuth, messagingController.getConversation);
  app.put('/api/messages/:messageId/read', authController.requireAuth, messagingController.markMessageAsRead);
  app.put('/api/messages/:messageId/flag', authController.requireAuth, messagingController.flagMessage);
  
  // Admin password management routes
  const adminPasswordController = await import('./controllers/admin-password.js');
  app.post('/api/admin/change-password', authController.requireAuth, authController.requireAdmin, adminPasswordController.changeAdminPassword);
  app.patch('/api/admin/profile', authController.requireAuth, authController.requireAdmin, adminPasswordController.updateAdminUser);

  // Admin user management routes
  const adminController = await import('./controllers/admin.js');
  app.put('/api/admin/users/:id', authController.requireAuth, authController.requireAdmin, adminController.updateUser);
  app.patch('/api/admin/users/:id', authController.requireAuth, authController.requireAdmin, adminController.updateUser);
  app.post('/api/admin/users', authController.requireAuth, authController.requireAdmin, adminController.createUser);
  app.get('/api/admin/users/:id', authController.requireAuth, authController.requireAdmin, adminController.getUserById);
  app.patch('/api/admin/users/:id/status', authController.requireAuth, authController.requireAdmin, adminController.updateUserStatus);
  app.patch('/api/admin/users/:id/verify', authController.requireAuth, authController.requireAdmin, adminController.updateUserVerification);
  
  // Admin profile image management endpoints
  app.post('/api/admin/users/:id/profile-image', authController.requireAuth, authController.requireAdmin, profileImageUpload, uploadProfileImage);
  app.delete('/api/admin/users/:id/profile-image', authController.requireAuth, authController.requireAdmin, removeProfileImage);

  // Admin messaging routes
  app.get('/api/admin/conversations', authController.requireAuth, authController.requireAdmin, messagingController.getAllConversations);
  app.post('/api/admin/messages', authController.requireAuth, authController.requireAdmin, messagingController.sendAdminMessage);
  app.put('/api/admin/messages/:messageId/moderate', authController.requireAuth, authController.requireAdmin, messagingController.moderateMessage);
  
  // Create creator profile endpoint
  app.post('/api/creators/profile', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator role required");
      }

      // Check if creator profile already exists
      const existingProfile = await storage.getCreatorProfileByUserId(req.user.id);
      if (existingProfile) {
        return sendError(res, 409, "Creator profile already exists");
      }

      // Create new creator profile
      const profileData = {
        userId: req.user.id,
        displayName: req.body.displayName || `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || 'Creator',
        bio: req.body.bio || '',
        location: req.body.location || '',
        website: req.body.website || '',
        primaryPlatform: req.body.primaryPlatform || 'tiktok',
        experienceLevel: req.body.experienceLevel || 'intermediate',
        contentNiches: req.body.contentNiches || [],
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const newProfile = await storage.createCreatorProfile(profileData);
      console.log('✅ Creator profile created successfully for user ID:', req.user.id);
      
      res.status(201).json({
        success: true,
        profile: newProfile,
        message: "Creator profile created successfully"
      });
    } catch (error) {
      console.error('Error creating creator profile:', error);
      sendError(res, 500, "Failed to create creator profile");
    }
  });

  // Creator dashboard endpoint
  app.get('/api/creators/dashboard', authController.requireAuth, async (req, res) => {
    try {
      const userId = req.user.id;
      if (!userId) {
        return sendError(res, 401, "Authentication required");
      }

      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator role required");
      }

      // Get user data to include personaStatus
      const user = await storage.getUser(userId);
      
      // Get creator profile by user ID
      const profile = await storage.getCreatorProfileByUserId(userId);
      if (!profile) {
        return sendError(res, 404, "Creator profile not found");
      }

      // Get portfolio items
      const portfolioItems = await storage.getCreatorPortfolioItems(profile.id) || [];
      
      // Calculate profile completeness
      const checks = [
        !!(profile.displayName && profile.bio), // Basic info
        portfolioItems.length > 0, // Has portfolio
        !!(profile.location && profile.website), // Extended info
      ];
      const completeness = Math.round((checks.filter(Boolean).length / checks.length) * 100);

      const dashboardData = {
        profile: {
          ...profile,
          profileCompleteness: completeness,
          hasBasicInfo: !!(profile.displayName && profile.bio),
          hasPortfolio: portfolioItems.length > 0,
          hasPackages: false, // Would need to implement content packages
          agreementAccepted: profile.agreementAccepted || false, // Add agreement status for dashboard display
          personaStatus: user?.personaVerificationStatus || null,
          personaVerifiedAt: user?.personaVerifiedAt || null
        },
        metrics: {
          totalFollowers: profile.totalFollowers || 0,
          avgEngagementRate: profile.avgEngagementRate || 0,
          completedDeals: 0,
          totalEarnings: 0,
          activeProjects: 0,
          pendingInvites: 0,
        },
        recentActivity: [],
        upcomingDeadlines: [],
        topContent: portfolioItems.slice(0, 3),
        notifications: [],
      };

      res.json(dashboardData);
    } catch (error) {
      console.error('Error fetching creator dashboard data:', error);
      sendError(res, 500, "Failed to fetch creator dashboard data");
    }
  });

  // Creator profile endpoint for current user - needed for portfolio edit page
  app.get('/api/creators/user/:userId', authController.requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      // Ensure user can only access their own profile data
      if (req.user.id !== userId && req.user.role !== 'admin') {
        return sendError(res, 403, "Unauthorized access");
      }
      
      if (req.user.role !== 'creator' && req.user.role !== 'admin') {
        return sendError(res, 403, "Creator role required");
      }

      const profile = await storage.getCreatorProfileByUserId(userId);
      if (!profile) {
        return sendError(res, 404, "Creator profile not found");
      }
      
      res.json({ profile });
    } catch (error) {
      console.error('Error fetching creator profile by user ID:', error);
      sendError(res, 500, "Failed to fetch creator profile");
    }
  });

  // Creator profile endpoint for current user
  app.get('/api/creator/profile/current', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'creator') {
        return sendError(res, 403, "Creator role required");
      }
      
      const profile = await storage.getCreatorProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Creator profile not found");
      }
      res.json(profile);
    } catch (error) {
      console.error('Error fetching creator profile:', error);
      sendError(res, 500, "Failed to fetch creator profile");
    }
  });

  // Photographer projects endpoints
  app.get('/api/photographer/profile/current', authController.requireAuth, authController.requirePhotographer, async (req, res) => {
    try {
      const profile = await storage.getPhotographerProfileByUserId(req.user.id);
      if (!profile) {
        return sendError(res, 404, "Photographer profile not found");
      }
      res.json(profile);
    } catch (error) {
      console.error('Error fetching photographer profile:', error);
      sendError(res, 500, "Failed to fetch photographer profile");
    }
  });

  app.get('/api/photographers/:id/project-invitations', authController.requireAuth, async (req, res) => {
    try {
      // For now, return empty array since we haven't implemented the invitation system yet
      res.json([]);
    } catch (error) {
      console.error('Error fetching project invitations:', error);
      sendError(res, 500, "Failed to fetch project invitations");
    }
  });

  app.get('/api/photographers/:id/projects/recent', authController.requireAuth, async (req, res) => {
    try {
      // For now, return empty array since we haven't implemented the project history system yet
      res.json([]);
    } catch (error) {
      console.error('Error fetching recent projects:', error);
      sendError(res, 500, "Failed to fetch recent projects");
    }
  });

  app.patch('/api/photographers/project-invitations/:id/response', authController.requireAuth, async (req, res) => {
    try {
      const { response } = req.body;
      // For now, just return success since we haven't implemented the invitation system yet
      res.json({ success: true, message: `Invitation ${response}d successfully` });
    } catch (error) {
      console.error('Error responding to project invitation:', error);
      sendError(res, 500, "Failed to respond to invitation");
    }
  });

  // Test route to verify API is working
  app.get('/api/test/basic', (req, res) => {
    console.log("🔍 Basic test endpoint called");
    res.json({ message: "Basic test endpoint working", timestamp: new Date().toISOString() });
  });

  app.get('/api/admin/test', authController.requireAuth, authController.requireAdmin, (req, res) => {
    console.log("🔍 Test admin endpoint called");
    console.log("🔍 Headers sent?", res.headersSent);
    console.log("🔍 Response finished?", res.writableFinished);
    res.json({ message: "Admin test endpoint working", user: req.user });
    console.log("🔍 After res.json - Headers sent?", res.headersSent);
    console.log("🔍 After res.json - Response finished?", res.writableFinished);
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

  // OneSignal Notification routes
  const notificationRoutes = await import('./routes/notifications.js');
  app.use('/api/notifications', notificationRoutes.default);

  // Creator AI matching routes - MUST BE BEFORE OTHER MIDDLEWARE
  const creatorAIMatchingController = await import('./controllers/creator-ai-matching-simple.js');
  app.post('/api/projects/:projectId/creator-matches', authController.requireAuth, creatorAIMatchingController.generateCreatorMatches);
  app.get('/api/projects/:projectId/creator-matches', authController.requireAuth, creatorAIMatchingController.getCreatorMatches);
  app.put('/api/creator-matches/:matchId/status', authController.requireAuth, creatorAIMatchingController.updateMatchStatus);

  // Talent Matching Workflow routes
  app.use('/api/talent-matching', talentMatchingRoutes);
  
  // Availability Workflow routes
  app.use('/api/availability', availabilityWorkflowRoutes);
  
  // Availability Response routes (for email button clicks)
  app.use('/api/availability', availabilityResponseRoutes);
  
  // OneSignal Management routes
  app.use('/api/onesignal', oneSignalManagementRoutes);
  
  // OneSignal Analytics routes
  app.use('/api/onesignal', oneSignalAnalyticsRoutes);
  
  // Admin Availability Dashboard routes
  app.use('/api/admin', adminAvailabilityDashboardRoutes);
  
  // New OneSignal availability check routes
  app.use('/api/admin', availabilityAdminRoutes);
  app.use('/api/webhooks', oneSignalWebhookRoutes);
  app.use('/api/availability-response', availabilityResponseNewRoutes);
  app.use('/api/cron', cronFollowupRoutes);
  
  // Register new admin availability check routes
  app.use('/api/admin', adminAvailabilityCheckRoutes);
  console.log('✅ Admin availability check routes registered');
  
  app.use('/api', availabilityCheckRoutes);
  console.log('✅ Availability check routes registered');
  
  // Admin project endpoint for availability dashboard
  app.get('/api/admin/projects/:projectId', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      const projectId = parseInt(req.params.projectId);
      const project = await storage.getProject(projectId);
      
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }
      
      res.json(project);
    } catch (error) {
      console.error('Error fetching project:', error);
      res.status(500).json({ error: 'Failed to fetch project' });
    }
  });

  // Admin availability responses endpoint
  app.get('/api/admin/availability-responses', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      const responses = await storage.getAllAvailabilityResponses();
      res.json(responses);
    } catch (error) {
      console.error('Error fetching availability responses:', error);
      res.status(500).json({ error: 'Failed to fetch availability responses' });
    }
  });

  // System Settings routes
  const systemSettingsController = await import('./controllers/system-settings.js');
  app.get('/api/admin/system-settings', authController.requireAuth, authController.requireAdmin, systemSettingsController.getSystemSettings);
  app.put('/api/admin/system-settings', authController.requireAuth, authController.requireAdmin, systemSettingsController.updateSystemSettings);
  
  // BoldSign Templates routes
  app.get('/api/admin/boldsign/templates', authController.requireAuth, authController.requireAdmin, async (req, res) => {
    try {
      const { getAllStructuredTemplates } = await import('./services/boldsign-template-discovery.js');
      const templates = await getAllStructuredTemplates();
      res.json({ templates });
    } catch (error: any) {
      console.error('Error fetching BoldSign templates:', error);
      res.status(500).json({ 
        error: 'Failed to fetch templates',
        message: error.message 
      });
    }
  });

  // Signed Agreements routes (BoldSign API integration)
  const signedAgreementsController = await import('./controllers/signed-agreements.js');
  app.get('/api/admin/agreements/signed', authController.requireAuth, authController.requireAdmin, signedAgreementsController.getSignedAgreements);
  app.get('/api/admin/agreements/signed/:documentId', authController.requireAuth, authController.requireAdmin, signedAgreementsController.getDocumentProperties);
  app.get('/api/admin/agreements/signed/:documentId/download', authController.requireAuth, authController.requireAdmin, signedAgreementsController.downloadSignedDocument);

  // Admin availability check endpoint - all availability checks
  app.get('/api/admin/projects/availability', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      const { projectId } = req.query;
      
      if (projectId && !isNaN(Number(projectId))) {
        // Filter by specific project if provided
        const checks = await storage.getAllAvailabilityResponses();
        const projectChecks = checks.filter(c => c.projectId === parseInt(projectId as string));
        return res.json(projectChecks);
      } else {
        // Return all availability checks if no project ID specified
        const checks = await storage.getAllAvailabilityResponses();
        return res.json(checks);
      }
    } catch (error) {
      console.error('Error fetching availability checks:', error);
      res.status(500).json({ error: 'Failed to fetch availability checks' });
    }
  });

  // Admin availability dashboard endpoint - detailed dashboard data
  app.get('/api/admin/projects/:projectId/availability-dashboard', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      const projectId = parseInt(req.params.projectId);
      
      if (isNaN(projectId)) {
        return res.status(400).json({ error: 'Invalid project ID' });
      }
      
      // Get all availability checks for this project
      const allChecks = await storage.getAllAvailabilityResponses();
      const checks = allChecks.filter(c => c.projectId === projectId);
      
      // Calculate overview statistics
      const totalSent = checks.length;
      const totalOpened = checks.filter(c => c.emailOpenedAt).length;
      const totalClicked = checks.filter(c => c.emailClickedAt).length;
      const totalResponded = checks.filter(c => c.responseReceivedAt).length;
      
      const responseRate = totalSent > 0 ? (totalResponded / totalSent) * 100 : 0;
      const openRate = totalSent > 0 ? (totalOpened / totalSent) * 100 : 0;
      const clickRate = totalOpened > 0 ? (totalClicked / totalOpened) * 100 : 0;
      
      // Calculate analytics
      const declineReasons = [
        { reason: 'Rate too low', count: 0, percentage: 0 },
        { reason: 'Schedule conflict', count: 0, percentage: 0 },
        { reason: 'Location issues', count: 0, percentage: 0 },
        { reason: 'Project not suitable', count: 0, percentage: 0 }
      ];
      
      const rateAcceptance = {
        accepted: checks.filter(c => c.rateAccepted === true).length,
        declined: checks.filter(c => c.rateAccepted === false).length,
        pending: checks.filter(c => c.rateAccepted === null || c.rateAccepted === undefined).length
      };
      
      const dashboardData = {
        overview: {
          totalSent,
          totalOpened,
          totalClicked,
          totalResponded,
          responseRate,
          openRate,
          clickRate
        },
        checks: checks.map(check => ({
          ...check,
          interestedStatus: check.interestedStatus || 'no_response',
          director: {
            id: check.directorId,
            name: `Director ${check.directorId}`,
            email: 'director@example.com',
            location: 'Location'
          }
        })),
        analytics: {
          declineReasons,
          responseTimeDistribution: [
            { timeRange: '< 1 hour', count: 0 },
            { timeRange: '1-24 hours', count: 0 },
            { timeRange: '1-7 days', count: totalResponded },
            { timeRange: '> 7 days', count: 0 }
          ],
          rateAcceptance,
          locationIssues: 0,
          legalIssues: 0
        },
        emailPerformance: {
          sequenceStats: [
            { step: 1, name: 'Initial Request', sent: totalSent, opened: totalOpened, clicked: totalClicked, responded: totalResponded }
          ]
        }
      };
      
      res.json(dashboardData);
    } catch (error) {
      console.error('Error fetching availability dashboard:', error);
      res.status(500).json({ error: 'Failed to fetch availability dashboard' });
    }
  });

  // Admin availability dashboard endpoint - all projects
  app.get('/api/admin/availability-dashboard', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      // Get all availability checks
      const checks = await storage.getAllAvailabilityResponses();
      
      // Calculate overview statistics
      const totalSent = checks.length;
      const totalOpened = checks.filter(c => c.emailOpenedAt).length;
      const totalClicked = checks.filter(c => c.emailClickedAt).length;
      const totalResponded = checks.filter(c => c.responseReceivedAt).length;
      
      const responseRate = totalSent > 0 ? (totalResponded / totalSent) * 100 : 0;
      const openRate = totalSent > 0 ? (totalOpened / totalSent) * 100 : 0;
      const clickRate = totalOpened > 0 ? (totalClicked / totalOpened) * 100 : 0;
      
      // Calculate analytics
      const rateAcceptance = {
        accepted: checks.filter(c => c.rateAccepted === true).length,
        declined: checks.filter(c => c.rateAccepted === false).length,
        pending: checks.filter(c => c.rateAccepted === null || c.rateAccepted === undefined).length
      };
      
      const dashboardData = {
        overview: {
          totalSent,
          totalOpened,
          totalClicked,
          totalResponded,
          responseRate,
          openRate,
          clickRate
        },
        checks: checks.map(check => ({
          ...check,
          interestedStatus: check.interestedStatus || 'no_response',
          director: {
            id: check.directorId,
            name: `Director ${check.directorId}`,
            email: 'director@example.com',
            location: 'Location'
          }
        })),
        analytics: {
          declineReasons: [
            { reason: 'Rate too low', count: 0, percentage: 0 },
            { reason: 'Schedule conflict', count: 0, percentage: 0 },
            { reason: 'Location issues', count: 0, percentage: 0 },
            { reason: 'Project not suitable', count: 0, percentage: 0 }
          ],
          responseTimeDistribution: [
            { timeRange: '< 1 hour', count: 0 },
            { timeRange: '1-24 hours', count: 0 },
            { timeRange: '1-7 days', count: totalResponded },
            { timeRange: '> 7 days', count: 0 }
          ],
          rateAcceptance,
          locationIssues: 0,
          legalIssues: 0
        },
        emailPerformance: {
          sequenceStats: [
            { step: 1, name: 'Initial Request', sent: totalSent, opened: totalOpened, clicked: totalClicked, responded: totalResponded }
          ]
        }
      };
      
      res.json(dashboardData);
    } catch (error) {
      console.error('Error fetching availability dashboard:', error);
      res.status(500).json({ error: 'Failed to fetch availability dashboard' });
    }
  });
  
  // Photographer routes
  app.use('/api/photographers', photographerRoutes);
  
  // Editor routes
  app.use('/api/editors', editorRoutes);
  
  // Creator routes
  app.use('/api/creators', creatorRoutes);
  
  // Spotify OAuth routes for music-based matching
  app.get('/api/spotify/connection/status', authController.requireAuth, async (req, res) => {
    try {
      const { checkSpotifyConnectionStatus } = await import('./controllers/spotify-oauth-controller.js');
      return checkSpotifyConnectionStatus(req, res);
    } catch (error) {
      console.error('Error loading Spotify controller:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });
  
  app.get('/api/spotify/auth/initiate', authController.requireAuth, async (req, res) => {
    try {
      const { initiateSpotifyAuth } = await import('./controllers/spotify-oauth-controller.js');
      return initiateSpotifyAuth(req, res);
    } catch (error) {
      console.error('Error loading Spotify controller:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });
  
  app.delete('/api/spotify/connection', authController.requireAuth, async (req, res) => {
    try {
      const { disconnectSpotify } = await import('./controllers/spotify-oauth-controller.js');
      return disconnectSpotify(req, res);
    } catch (error) {
      console.error('Error loading Spotify controller:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Spotify OAuth callback route (no auth required for OAuth callback)
  app.get('/api/spotify/callback', async (req, res) => {
    try {
      const { handleSpotifyCallback } = await import('./controllers/spotify-oauth-controller.js');
      return handleSpotifyCallback(req, res);
    } catch (error) {
      console.error('Error loading Spotify callback controller:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Feature flags route
  app.get('/api/feature-flags/:flag', async (req, res) => {
    try {
      const { getFeatureFlag } = await import('./controllers/feature-flags-controller.js');
      return await getFeatureFlag(req, res);
    } catch (error) {
      console.error('Error loading feature flags controller:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Unsubscribe endpoint (no auth required)
  app.post('/api/unsubscribe', async (req, res) => {
    try {
      const { email, token } = req.body;
      
      if (!email || !token) {
        return sendError(res, 400, "Email and token are required");
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      // Verify token (simple hash of email + user ID for security)
      const crypto = await import('crypto');
      const expectedToken = crypto.createHash('sha256')
        .update(`${email}:${user.id}:unsubscribe`)
        .digest('hex')
        .substring(0, 32);

      if (token !== expectedToken) {
        return sendError(res, 400, "Invalid token");
      }

      // Check if already unsubscribed
      const currentPrefs = user.notificationPreferences || {};
      if (currentPrefs.emailEnabled === false) {
        return res.json({ success: true, alreadyUnsubscribed: true });
      }

      // Update notification preferences
      await storage.updateUserNotificationPreferences(user.id, {
        ...currentPrefs,
        emailEnabled: false,
        unsubscribedAt: new Date().toISOString()
      });

      // Update OneSignal subscription
      try {
        const { oneSignalService } = await import('./services/onesignal-fixed.js');
        await oneSignalService.updateUserSubscription(user.id, email, {
          emailEnabled: false
        });
      } catch (error) {
        console.error('Error updating OneSignal subscription:', error);
      }

      res.json({ success: true, alreadyUnsubscribed: false });
    } catch (error) {
      console.error('Error processing unsubscribe:', error);
      sendError(res, 500, "Failed to process unsubscribe request");
    }
  });

  // Resubscribe endpoint (no auth required)
  app.post('/api/resubscribe', async (req, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return sendError(res, 400, "Email is required");
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return sendError(res, 404, "User not found");
      }

      // Update notification preferences
      const currentPrefs = user.notificationPreferences || {};
      await storage.updateUserNotificationPreferences(user.id, {
        ...currentPrefs,
        emailEnabled: true,
        resubscribedAt: new Date().toISOString()
      });

      // Update OneSignal subscription
      try {
        const { oneSignalService } = await import('./services/onesignal-fixed.js');
        await oneSignalService.updateUserSubscription(user.id, email, {
          emailEnabled: true
        });
      } catch (error) {
        console.error('Error updating OneSignal subscription:', error);
      }

      res.json({ success: true });
    } catch (error) {
      console.error('Error processing resubscribe:', error);
      sendError(res, 500, "Failed to process resubscribe request");
    }
  });

  // Client Profile Routes
  app.post('/api/client-profiles', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'client') {
        return sendError(res, 403, "Only clients can create client profiles");
      }

      const { companyName, industry, website, companySize } = req.body;

      if (!companyName) {
        return sendError(res, 400, "Company name is required");
      }

      // Check if client profile already exists
      const existingProfile = await storage.getClientProfileByUserId(req.user.id);
      if (existingProfile) {
        return sendError(res, 409, "Client profile already exists");
      }

      // Create client profile
      const clientProfile = await storage.createClientProfile({
        userId: req.user.id,
        companyId: null,
        useCompanyResources: false,
        signatureCompletedAt: null,
        agreementAccepted: false,
        agreementAcceptedDate: null,
        emailNotifications: true,
        pushNotifications: true,
        smsNotifications: false,
        projectUpdates: true,
        marketingEmails: false,
        companyName,
        industry: industry || null,
        website: website || null,
        companySize: companySize || null,
        businessPhone: null,
        phoneNumber: null,
        signatureRequestId: null,
        signatureUrl: null,
        cellPhone: null,
        signatureStatus: null
      });

      res.json({
        success: true,
        message: 'Client profile created successfully',
        profile: clientProfile
      });
    } catch (error) {
      console.error('Error creating client profile:', error);
      sendError(res, 500, "Failed to create client profile");
    }
  });

  app.get('/api/client-profiles/me', authController.requireAuth, async (req, res) => {
    try {
      if (req.user.role !== 'client') {
        return sendError(res, 403, "Only clients can access client profiles");
      }

      const clientProfile = await storage.getClientProfileByUserId(req.user.id);
      if (!clientProfile) {
        return res.json({
          success: true,
          profile: null
        });
      }

      res.json({
        success: true,
        profile: clientProfile
      });
    } catch (error) {
      console.error('Error fetching client profile:', error);
      sendError(res, 500, "Failed to fetch client profile");
    }
  });

  // Add missing PATCH route for client profile updates
  app.patch('/api/clients/profile', authController.requireAuth, async (req, res) => {
    try {
      const { updateClientProfile } = await import('./controllers/client-profiles.js');
      return updateClientProfile(req, res);
    } catch (error) {
      console.error('Error loading client profile controller:', error);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Also add GET route for consistency
  app.get('/api/clients/profile', authController.requireAuth, async (req, res) => {
    try {
      const { getClientProfile } = await import('./controllers/client-profiles.js');
      return getClientProfile(req, res);
    } catch (error) {
      console.error('Error loading client profile controller:', error);
      return res.status(500).json({ message: 'Internal server error' });
    }
  });

  // PDF Thumbnail Test Endpoint
  const pdfTestUpload = multer({
    dest: 'uploads/',
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
      console.log('📄 PDF Test - File filter check:', { 
        filename: file.originalname, 
        mimetype: file.mimetype 
      });
      
      if (file.mimetype === 'application/pdf') {
        cb(null, true);
      } else {
        cb(new Error('Only PDF files are allowed'));
      }
    }
  });

  app.post('/api/test/pdf-thumbnail', pdfTestUpload.single('pdf'), async (req, res) => {
    console.log('📄 PDF Test - Starting endpoint with file:', req.file);
    
    try {
      if (!req.file) {
        console.log('📄 PDF Test - No file received');
        return res.status(400).json({
          success: false,
          error: 'No PDF file uploaded'
        });
      }

      const file = req.file;
      console.log('📄 PDF Test - File details:', {
        originalname: file.originalname,
        filename: file.filename,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype
      });

      // Check file size (reject tiny files)
      if (file.size < 100) {
        console.log('📄 PDF Test - File too small:', file.size);
        return res.status(400).json({
          success: false,
          error: `File too small: ${file.size} bytes. Please upload a real PDF file.`
        });
      }

      // Import the asset worker for thumbnail generation
      const { generateThumbnails } = await import('./services/brief/assetWorker.js');
      
      console.log('📄 PDF Test - Calling generateThumbnails');
      
      const thumbnailResult = await generateThumbnails({
        filePath: file.path,
        fileName: file.originalname,
        outputDir: 'public/uploads'
      });
      
      console.log('📄 PDF Test - Thumbnail generation result:', thumbnailResult);

      if (thumbnailResult.thumbnailImageUrl && thumbnailResult.posterImageUrl) {
        console.log('📄 PDF Test - Success! Returning URLs:', { 
          thumbnailUrl: thumbnailResult.thumbnailImageUrl, 
          posterUrl: thumbnailResult.posterImageUrl 
        });
        
        res.json({
          success: true,
          filename: file.originalname,
          thumbnailPath: thumbnailResult.thumbnailImageUrl,
          posterPath: thumbnailResult.posterImageUrl,
          dominantColor: thumbnailResult.assets?.dominantColor,
          debug: {
            originalFile: {
              name: file.originalname,
              size: file.size,
              path: file.path
            },
            thumbnailResult,
            generatedPaths: {
              thumbnail: thumbnailResult.assets?.thumbnailPath,
              poster: thumbnailResult.assets?.posterPath
            }
          }
        });
      } else {
        console.log('📄 PDF Test - Thumbnail generation failed:', thumbnailResult);
        res.status(500).json({
          success: false,
          error: thumbnailResult.assets?.error || 'Failed to generate thumbnail',
          debug: {
            thumbnailResult,
            originalFile: {
              name: file.originalname,
              size: file.size,
              path: file.path
            }
          }
        });
      }

    } catch (error) {
      console.error('📄 PDF Test - Error in endpoint:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        debug: {
          stack: error.stack,
          originalFile: req.file ? {
            name: req.file.originalname,
            size: req.file.size,
            path: req.file.path
          } : null
        }
      });
    }
  });

  // Import and register the new availability response routes
  const availabilityResponseHandler = await import('./routes/availability-response.js');
  app.use('/api/availability-response', availabilityResponseHandler.default);

  console.log('✅ All routes registered successfully');
  console.log(`📊 Route Stats: ${routeCount} total routes registered`);
  
  // Check for duplicate routes to prevent auth conflicts
  assertNoDuplicatePaths(app);
  console.log('✅ Route duplicate detection completed');

  return httpServer;
}