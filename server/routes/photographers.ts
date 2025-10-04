import { Router } from 'express';
import { db } from '../db';
import { photographerProfiles, photographerPortfolioItems, photographerTags, users, photographerUnavailableDates, insertUserSchema, UserRole } from '@shared/schema';
import { eq, and, ilike, gte, lte, count, desc, sql } from 'drizzle-orm';
import { requireAuth, requireAdmin, requirePhotographer } from '../controllers/auth';
import { storage } from '../storage';
import * as bcrypt from "bcrypt";
import { z, ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { sendEmailVerification } from "../services/emailVerification";
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { uploadFileToStorage } from '../services/object-storage.js';

// Configure multer for portfolio image uploads (using memory storage for object storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [".jpg", ".jpeg", ".png", ".gif", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  }
});

// Helper function for role-based access control
function requireRole(roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    next();
  };
}

const router = Router();

// Photographer registration schema - extends user registration with photographer-specific fields
const photographerRegisterSchema = insertUserSchema.extend({
  bio: z.string().min(10, "Bio must be at least 10 characters").max(500, "Bio cannot exceed 500 characters"),
  location: z.string().min(2, "Location must be at least 2 characters"),
  experienceLevel: z.string().min(1, "Please select your experience level"),
  website: z.string().url("Please enter a valid URL").or(z.string().length(0)),
  portfolioWebsite: z.string().url("Please enter a valid URL for your portfolio").or(z.string().length(0)),
  availableForWork: z.boolean().default(true),
  agreeToTerms: z.boolean().refine(value => value === true, {
    message: "You must agree to the terms of service",
  })
});

// Photographer registration endpoint - atomic registration with profile creation
router.post('/register', async (req, res) => {
  try {
    console.log('📸 Photographer registration request received');
    
    // Validate request data
    const registrationData = photographerRegisterSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await storage.getUserByEmail(registrationData.email);
    if (existingUser && existingUser.status !== "archived") {
      return res.status(400).json({ message: "User with this email already exists" });
    }
    
    // Hash password
    const hashedPassword = bcrypt.hashSync(registrationData.password, 10);
    
    // Create user account
    const user = await storage.createUser({
      name: registrationData.name.trim(),
      email: registrationData.email,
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
    
    // Create photographer profile
    const photographerProfile = await db
      .insert(photographerProfiles)
      .values({
        userId: user.id,
        bio: registrationData.bio,
        location: registrationData.location,
        experienceLevel: registrationData.experienceLevel,
        website: registrationData.website || null,
        portfolioWebsite: registrationData.portfolioWebsite || null,
        availableForWork: registrationData.availableForWork,
        specialty: [],
        dayRate: null,
        portfolioUrls: [],
        photoUrl: null,
        languages: ['English'], // Default language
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
      })
      .returning();
    
    console.log(`✅ Photographer profile created: ${photographerProfile[0].id}`);
    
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
        const { password, ...userWithoutPassword } = user;
        return res.status(201).json({
          user: userWithoutPassword,
          photographerProfile: photographerProfile[0],
          message: "Photographer registration successful",
          redirectTo: "/photographer/dashboard"
        });
      });
    });
    
  } catch (error) {
    console.error('❌ Photographer registration error:', error);
    
    if (error instanceof ZodError) {
      const validationError = fromZodError(error);
      return res.status(400).json({ message: validationError.message });
    }
    
    return res.status(500).json({ 
      message: "Failed to register photographer", 
      error: error instanceof Error ? error.message : String(error) 
    });
  }
});

// Get photographer profile by user ID - for dashboard usage
router.get('/user/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const profile = await db
      .select()
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .where(eq(photographerProfiles.userId, userId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }

    res.json({ profile: profile[0] });
  } catch (error) {
    console.error('Error fetching photographer profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get photographer profile by user ID
router.get('/profile/:userId', async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const profile = await db
      .select()
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .where(eq(photographerProfiles.userId, userId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }

    res.json(profile[0]);
  } catch (error) {
    console.error('Error fetching photographer profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current photographer profile for authenticated user
router.get('/profile/current', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;

    if (req.user!.role !== 'photographer' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied - photographer role required' });
    }

    const profile = await db
      .select()
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .where(eq(photographerProfiles.userId, userId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }

    res.json(profile[0].photographer_profiles);
  } catch (error) {
    console.error('Error fetching current photographer profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create or update photographer profile
router.post('/profile', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const profileData = req.body;
    const userId = req.user!.id;

    // Check if profile exists
    const existingProfile = await db
      .select({ id: photographerProfiles.id })
      .from(photographerProfiles)
      .where(eq(photographerProfiles.userId, userId))
      .limit(1);

    if (existingProfile[0]) {
      // Update existing profile
      const [updatedProfile] = await db
        .update(photographerProfiles)
        .set({
          ...profileData,
          updatedAt: new Date(),
        })
        .where(eq(photographerProfiles.userId, userId))
        .returning();

      res.json(updatedProfile);
    } else {
      // Create new profile
      const [newProfile] = await db
        .insert(photographerProfiles)
        .values({
          userId,
          ...profileData,
        })
        .returning();

      res.status(201).json(newProfile);
    }
  } catch (error) {
    console.error('Error saving photographer profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get photographer portfolio
router.get('/portfolio/:photographerId', async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    const portfolio = await db
      .select()
      .from(photographerPortfolioItems)
      .where(eq(photographerPortfolioItems.photographerId, photographerId))
      .orderBy(desc(photographerPortfolioItems.displayOrder), desc(photographerPortfolioItems.createdAt));

    res.json(portfolio);
  } catch (error) {
    console.error('Error fetching photographer portfolio:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single portfolio item
router.get('/portfolio/:itemId', requireAuth, async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    
    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid portfolio item ID' });
    }

    const item = await db
      .select()
      .from(photographerPortfolioItems)
      .where(eq(photographerPortfolioItems.id, itemId))
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    res.json(item[0]);
  } catch (error) {
    console.error('Error fetching photographer portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload portfolio image
router.post('/:photographerId/portfolio/upload', requireAuth, requireRole(['photographer', 'admin']), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const photographerId = parseInt(req.params.photographerId);
    
    // Generate unique filename for object storage
    const timestamp = Date.now();
    const filename = `photographers-${photographerId}-${timestamp}-${req.file.originalname}`;
    
    // Upload to object storage instead of local disk
    const url = await uploadFileToStorage(
      filename, 
      req.file.buffer, 
      req.file.mimetype
    );

    res.json({ 
      url,
      filename: filename,
      originalName: req.file.originalname,
      size: req.file.size
    });
  } catch (error) {
    console.error('Error uploading portfolio image:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add portfolio item
router.post('/:photographerId/portfolio', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const portfolioData = req.body;
    const photographerId = parseInt(req.params.photographerId);
    const userId = req.user!.id;

    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Verify ownership - photographer can only add to their own portfolio or admin can add to any
    const profile = await db
      .select({ id: photographerProfiles.id, userId: photographerProfiles.userId })
      .from(photographerProfiles)
      .where(eq(photographerProfiles.id, photographerId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [portfolioItem] = await db
      .insert(photographerPortfolioItems)
      .values({
        photographerId: photographerId,
        ...portfolioData,
      })
      .returning();

    res.status(201).json(portfolioItem);
  } catch (error) {
    console.error('Error adding photographer portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update portfolio item
router.put('/portfolio/:itemId', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    const portfolioData = req.body;
    const userId = req.user!.id;

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid portfolio item ID' });
    }

    // Verify ownership
    const item = await db
      .select({
        photographerId: photographerPortfolioItems.photographerId,
        userId: photographerProfiles.userId,
      })
      .from(photographerPortfolioItems)
      .innerJoin(photographerProfiles, eq(photographerPortfolioItems.photographerId, photographerProfiles.id))
      .where(eq(photographerPortfolioItems.id, itemId))
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    if (item[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [updatedItem] = await db
      .update(photographerPortfolioItems)
      .set({
        ...portfolioData,
        updatedAt: new Date(),
      })
      .where(eq(photographerPortfolioItems.id, itemId))
      .returning();

    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating photographer portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete portfolio item
router.delete('/portfolio/:itemId', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);
    const userId = req.user!.id;

    if (isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid portfolio item ID' });
    }

    // Verify ownership
    const item = await db
      .select({
        photographerId: photographerPortfolioItems.photographerId,
        userId: photographerProfiles.userId,
      })
      .from(photographerPortfolioItems)
      .innerJoin(photographerProfiles, eq(photographerPortfolioItems.photographerId, photographerProfiles.id))
      .where(eq(photographerPortfolioItems.id, itemId))
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    if (item[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db
      .delete(photographerPortfolioItems)
      .where(eq(photographerPortfolioItems.id, itemId));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting photographer portfolio item:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Reorder portfolio items
router.post('/:photographerId/portfolio/reorder', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    const { items } = req.body;
    const userId = req.user!.id;

    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Verify ownership
    const profile = await db
      .select({ userId: photographerProfiles.userId })
      .from(photographerProfiles)
      .where(eq(photographerProfiles.id, photographerId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer not found' });
    }

    if (profile[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Update display order for each item
    await db.transaction(async (tx) => {
      for (const item of items) {
        await tx
          .update(photographerPortfolioItems)
          .set({ displayOrder: item.displayOrder })
          .where(
            and(
              eq(photographerPortfolioItems.id, item.id),
              eq(photographerPortfolioItems.photographerId, photographerId)
            )
          );
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error reordering portfolio items:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle featured status
router.patch('/:photographerId/portfolio/:itemId/featured', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    const itemId = parseInt(req.params.itemId);
    const { featured } = req.body;
    const userId = req.user!.id;

    if (isNaN(photographerId) || isNaN(itemId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Verify ownership
    const item = await db
      .select({
        photographerId: photographerPortfolioItems.photographerId,
        userId: photographerProfiles.userId,
      })
      .from(photographerPortfolioItems)
      .innerJoin(photographerProfiles, eq(photographerPortfolioItems.photographerId, photographerProfiles.id))
      .where(
        and(
          eq(photographerPortfolioItems.id, itemId),
          eq(photographerPortfolioItems.photographerId, photographerId)
        )
      )
      .limit(1);

    if (!item[0]) {
      return res.status(404).json({ error: 'Portfolio item not found' });
    }

    if (item[0].userId !== userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const [updatedItem] = await db
      .update(photographerPortfolioItems)
      .set({ 
        featured,
        updatedAt: new Date()
      })
      .where(eq(photographerPortfolioItems.id, itemId))
      .returning();

    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating featured status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search photographers
router.get('/search', async (req, res) => {
  try {
    const {
      location,
      specialty,
      available,
      minRate,
      maxRate,
      experienceLevel,
      tagNames,
      page = '1',
      limit = '20'
    } = req.query;

    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    // Apply filters
    const conditions = [];

    if (location) {
      conditions.push(ilike(photographerProfiles.location, `%${location}%`));
    }

    if (specialty) {
      conditions.push(sql`${specialty} = ANY(${photographerProfiles.specialty})`);
    }

    if (available === 'true') {
      conditions.push(eq(photographerProfiles.availableForWork, true));
    }

    if (minRate) {
      conditions.push(gte(photographerProfiles.dayRate, parseInt(minRate as string)));
    }

    if (maxRate) {
      conditions.push(lte(photographerProfiles.dayRate, parseInt(maxRate as string)));
    }

    if (experienceLevel) {
      conditions.push(eq(photographerProfiles.experienceLevel, experienceLevel as string));
    }

    // Build query with conditions from the start
    const baseQuery = db
      .select({
        id: photographerProfiles.id,
        userId: photographerProfiles.userId,
        bio: photographerProfiles.bio,
        location: photographerProfiles.location,
        website: photographerProfiles.website,
        availableForWork: photographerProfiles.availableForWork,
        experienceLevel: photographerProfiles.experienceLevel,
        portfolioUrls: photographerProfiles.portfolioUrls,
        photoUrl: photographerProfiles.photoUrl,
        specialty: photographerProfiles.specialty,
        dayRate: photographerProfiles.dayRate,
        userName: users.name,
        userEmail: users.email,
        portfolioCount: count(photographerPortfolioItems.id),
      })
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .leftJoin(photographerPortfolioItems, eq(photographerPortfolioItems.photographerId, photographerProfiles.id))
      .$dynamic();

    const query = conditions.length > 0 
      ? baseQuery.where(and(...conditions))
      : baseQuery;

    const results = await query
      .groupBy(photographerProfiles.id, users.id)
      .orderBy(desc(photographerProfiles.createdAt))
      .limit(limitNum)
      .offset(offset);

    // Get total count for pagination
    const baseCountQuery = db
      .select({ count: count() })
      .from(photographerProfiles)
      .innerJoin(users, eq(photographerProfiles.userId, users.id))
      .$dynamic();
    
    const countQuery = conditions.length > 0 
      ? baseCountQuery.where(and(...conditions))
      : baseCountQuery;

    const countResult = await countQuery;
    const totalCount = countResult[0]?.count || 0;

    res.json({
      photographers: results,
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error('Error searching photographers:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add/remove tags for photographer
router.post('/tags/:photographerId', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    const { tagIds } = req.body;

    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Verify ownership
    const profile = await db
      .select({ userId: photographerProfiles.userId })
      .from(photographerProfiles)
      .where(eq(photographerProfiles.id, photographerId))
      .limit(1);

    if (!profile[0]) {
      return res.status(404).json({ error: 'Photographer not found' });
    }

    if (profile[0].userId !== req.user!.id && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Remove existing tags
    await db
      .delete(photographerTags)
      .where(eq(photographerTags.photographerId, photographerId));

    // Add new tags
    if (tagIds && tagIds.length > 0) {
      const tagData = tagIds.map((tagId: number) => ({
        photographerId,
        tagId,
      }));

      await db.insert(photographerTags).values(tagData);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating photographer tags:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Photographer Unavailable Dates endpoints
// Get unavailable dates for a photographer
router.get('/:photographerId/unavailable-dates', async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    const unavailableDates = await db
      .select()
      .from(photographerUnavailableDates)
      .where(eq(photographerUnavailableDates.photographerId, photographerId))
      .orderBy(desc(photographerUnavailableDates.startDate));

    res.json(unavailableDates);
  } catch (error) {
    console.error('Error fetching photographer unavailable dates:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add unavailable date for a photographer
router.post('/:photographerId/unavailable-dates', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    const { startDate, endDate, reason } = req.body;
    const userId = req.user!.id;

    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Verify ownership unless admin
    if (req.user!.role !== 'admin') {
      const profile = await db
        .select({ userId: photographerProfiles.userId })
        .from(photographerProfiles)
        .where(eq(photographerProfiles.id, photographerId))
        .limit(1);

      if (!profile[0]) {
        return res.status(404).json({ error: 'Photographer not found' });
      }

      if (profile[0].userId !== userId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
    }

    const [unavailableDate] = await db
      .insert(photographerUnavailableDates)
      .values({
        photographerId,
        startDate,
        endDate,
        reason,
      })
      .returning();

    res.status(201).json(unavailableDate);
  } catch (error) {
    console.error('Error adding photographer unavailable date:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete unavailable date for a photographer
router.delete('/:photographerId/unavailable-dates/:dateId', requireAuth, requireRole(['photographer', 'admin']), async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    const dateId = parseInt(req.params.dateId);
    const userId = req.user!.id;

    if (isNaN(photographerId) || isNaN(dateId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    // Verify ownership unless admin
    if (req.user!.role !== 'admin') {
      const unavailableDate = await db
        .select({
          photographerId: photographerUnavailableDates.photographerId,
          userId: photographerProfiles.userId,
        })
        .from(photographerUnavailableDates)
        .innerJoin(photographerProfiles, eq(photographerUnavailableDates.photographerId, photographerProfiles.id))
        .where(
          and(
            eq(photographerUnavailableDates.id, dateId),
            eq(photographerUnavailableDates.photographerId, photographerId)
          )
        )
        .limit(1);

      if (!unavailableDate[0]) {
        return res.status(404).json({ error: 'Unavailable date not found' });
      }

      if (unavailableDate[0].userId !== userId) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
    }

    await db
      .delete(photographerUnavailableDates)
      .where(
        and(
          eq(photographerUnavailableDates.id, dateId),
          eq(photographerUnavailableDates.photographerId, photographerId)
        )
      );

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting photographer unavailable date:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// === PHOTOGRAPHER QUESTIONNAIRE ROUTES ===

// Get complete questionnaire data for current photographer (by user ID)
router.get('/questionnaire/current', requireAuth, async (req, res) => {
  try {
    const questionnaire = await storage.getCompletePhotographerQuestionnaireData(req.user!.id);
    res.json(questionnaire);
  } catch (error) {
    console.error('Error fetching photographer questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get complete questionnaire data for photographer
router.get('/:photographerId/questionnaire', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Get the user ID for this photographer profile
    const photographerProfile = await db
      .select({ userId: photographerProfiles.userId })
      .from(photographerProfiles)
      .where(eq(photographerProfiles.id, photographerId))
      .limit(1);

    if (!photographerProfile[0]) {
      return res.status(404).json({ error: 'Photographer not found' });
    }

    const questionnaire = await storage.getCompletePhotographerQuestionnaireData(photographerProfile[0].userId);
    res.json(questionnaire);
  } catch (error) {
    console.error('Error fetching photographer questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save basic info for current photographer
router.post('/questionnaire/basic-info', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    
    // Transform unionAffiliations string to array
    const processedData = { ...req.body };
    if (processedData.unionAffiliations) {
      if (typeof processedData.unionAffiliations === 'string') {
        // Split by comma and trim whitespace, filter out empty strings
        processedData.unionAffiliations = processedData.unionAffiliations
          .split(',')
          .map(item => item.trim())
          .filter(item => item.length > 0);
      }
    } else {
      // Set empty array if field is empty
      processedData.unionAffiliations = [];
    }
    
    const existingBasicInfo = await storage.getPhotographerBasicInfo(photographerId);
    
    if (existingBasicInfo) {
      const updated = await storage.updatePhotographerBasicInfo(existingBasicInfo.id, processedData);
      res.json(updated);
    } else {
      const created = await storage.createPhotographerBasicInfo({ ...processedData, photographerId });
      res.json(created);
    }
  } catch (error) {
    console.error('Error saving photographer basic info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save basic info
router.post('/:photographerId/questionnaire/basic-info', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    // Transform unionAffiliations string to array
    const processedData = { ...req.body };
    if (processedData.unionAffiliations) {
      if (typeof processedData.unionAffiliations === 'string') {
        // Split by comma and trim whitespace, filter out empty strings
        processedData.unionAffiliations = processedData.unionAffiliations
          .split(',')
          .map(item => item.trim())
          .filter(item => item.length > 0);
      }
    } else {
      // Set empty array if field is empty
      processedData.unionAffiliations = [];
    }

    const existingBasicInfo = await storage.getPhotographerBasicInfo(photographerId);
    
    if (existingBasicInfo) {
      const updated = await storage.updatePhotographerBasicInfo(existingBasicInfo.id, processedData);
      res.json(updated);
    } else {
      const created = await storage.createPhotographerBasicInfo({ ...processedData, photographerId });
      res.json(created);
    }
  } catch (error) {
    console.error('Error saving photographer basic info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save creative style for current photographer
router.post('/questionnaire/creative-style', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer creative style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      creativeStyleData: req.body
    });

    console.log('✅ Creative style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Creative style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer creative style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save creative style
router.post('/:photographerId/questionnaire/creative-style', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer creative style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      creativeStyleData: req.body
    });

    console.log('✅ Creative style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Creative style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer creative style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save professional links for current photographer
router.post('/questionnaire/professional-links', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer professional links for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      professionalLinksData: req.body
    });

    console.log('✅ Professional links saved successfully:', updatedQuestionnaire);

    // Sync website to profile for consistency (handles both updates and deliberate clears)
    try {
      const websiteValue = req.body.website?.trim() || null;
      await db.update(photographerProfiles)
        .set({
          website: websiteValue,
          updatedAt: new Date()
        })
        .where(eq(photographerProfiles.id, photographerId));
      console.log(`✅ Synced website to photographer profile: ${websiteValue ? websiteValue : '(cleared)'}`);
    } catch (syncError) {
      console.error("⚠️ Error syncing website to photographer profile:", syncError);
      // Don't fail - professional links were saved successfully
    }

    res.json({
      success: true,
      message: 'Professional links saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer professional links:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save availability for current photographer
router.post('/questionnaire/availability', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer availability for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      availabilityData: req.body
    });

    console.log('✅ Availability saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Availability saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer availability:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save career development for current photographer
router.post('/questionnaire/career-development', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer career development for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      careerFocusData: req.body
    });

    console.log('✅ Career development saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Career development saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer career development:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save open-ended responses for current photographer
router.post('/questionnaire/open-ended', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer open-ended responses for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      openEndedData: req.body
    });

    console.log('✅ Open-ended responses saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Open-ended responses saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer open-ended responses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save project preferences for current photographer
router.post('/questionnaire/project-preferences', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer project preferences for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      projectPreferencesData: req.body
    });

    console.log('✅ Project preferences saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Project preferences saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer project preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save working style for current photographer
router.post('/questionnaire/working-style', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Get photographer profile by user ID
    const photographerProfile = await storage.getPhotographerProfileByUserId(userId);
    if (!photographerProfile) {
      return res.status(404).json({ error: 'Photographer profile not found' });
    }
    
    const photographerId = photographerProfile.id;
    console.log(`🔍 Saving photographer working style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      workingStyleData: req.body
    });

    console.log('✅ Working style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Working style saved successfully',  
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer working style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save professional links
router.post('/:photographerId/questionnaire/professional-links', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer professional links for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      professionalLinksData: req.body
    });

    console.log('✅ Professional links saved successfully:', updatedQuestionnaire);

    // Sync website to profile for consistency (handles both updates and deliberate clears)
    try {
      const websiteValue = req.body.website?.trim() || null;
      await db.update(photographerProfiles)
        .set({
          website: websiteValue,
          updatedAt: new Date()
        })
        .where(eq(photographerProfiles.id, photographerId));
      console.log(`✅ Synced website to photographer profile: ${websiteValue ? websiteValue : '(cleared)'}`);
    } catch (syncError) {
      console.error("⚠️ Error syncing website to photographer profile:", syncError);
      // Don't fail - professional links were saved successfully
    }

    res.json({
      success: true,
      message: 'Professional links saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer professional links:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save creative style (UPDATED TO USE JSONB)
router.post('/:photographerId/questionnaire/creative-style', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer creative style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      creativeStyleData: req.body
    });

    console.log('✅ Creative style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Creative style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer creative style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save project preferences
router.post('/:photographerId/questionnaire/project-preferences', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer project preferences for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      projectPreferencesData: req.body
    });

    console.log('✅ Project preferences saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Project preferences saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer project preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save working style
router.post('/:photographerId/questionnaire/working-style', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer working style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      workingStyleData: req.body
    });

    console.log('✅ Working style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Working style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer working style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update questionnaire with JSONB data
router.put('/:photographerId/questionnaire', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    const updated = await storage.updatePhotographerQuestionnaire(photographerId, req.body);
    res.json(updated);
  } catch (error) {
    console.error('Error updating photographer questionnaire:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save project preferences
router.post('/:photographerId/questionnaire/project-preferences', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer project preferences for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      projectPreferencesData: req.body
    });

    console.log('✅ Project preferences saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Project preferences saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer project preferences:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save working style
router.post('/:photographerId/questionnaire/working-style', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer working style for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      workingStyleData: req.body
    });

    console.log('✅ Working style saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Working style saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer working style:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save availability
router.post('/:photographerId/questionnaire/availability', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer availability for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      availabilityData: req.body
    });

    console.log('✅ Availability saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Availability saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer availability:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save career development
router.post('/:photographerId/questionnaire/career-development', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer career development for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      careerFocusData: req.body
    });

    console.log('✅ Career development saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Career development saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer career development:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Save open-ended responses
router.post('/:photographerId/questionnaire/open-ended', requireAuth, async (req, res) => {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ error: 'Invalid photographer ID' });
    }

    console.log(`🔍 Saving photographer open-ended responses for ID ${photographerId}:`, req.body);

    // Update questionnaire with JSONB data
    const updatedQuestionnaire = await storage.updatePhotographerQuestionnaire(photographerId, {
      openEndedData: req.body
    });

    console.log('✅ Open-ended responses saved successfully:', updatedQuestionnaire);

    res.json({
      success: true,
      message: 'Open-ended responses saved successfully',
      data: req.body
    });
  } catch (error) {
    console.error('Error saving photographer open-ended responses:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;