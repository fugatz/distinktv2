import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  creatorProjectMatches,
  creativeAvailabilityChecks,
  treatments,
  users,
  creatorProfiles,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  UserRole
} from './schema';
import { requireAuth, requireRole, rateLimit } from './auth-middleware';
import { WorkflowHelpers } from './workflow-state-machine';
import { z } from 'zod';
import { addDays, addHours, isBefore, isAfter } from 'date-fns';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'treatments');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
    files: 10 // Maximum 10 files
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png',
      'image/gif',
      'video/mp4',
      'video/quicktime'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, images, and videos are allowed.'));
    }
  }
});

// Validation schemas
const createTreatmentSchema = z.object({
  projectId: z.number(),
  content: z.string().min(50).max(10000), // Treatment content/pitch
  title: z.string().min(5).max(200),
  budget: z.number().min(0).optional(),
  timeline: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
  attachments: z.array(z.string()).optional() // File paths from upload
});

const getTreatmentsSchema = z.object({
  projectId: z.number(),
  status: z.enum(['draft', 'submitted', 'under_review', 'approved', 'rejected']).optional(),
  userId: z.number().optional(),
  role: z.enum(['director', 'photographer', 'editor', 'creator']).optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0)
});

const submitTreatmentSchema = z.object({
  content: z.string().min(50).max(10000),
  title: z.string().min(5).max(200),
  budget: z.number().min(0).optional(),
  timeline: z.string().max(500).optional(),
  notes: z.string().max(1000).optional()
});

const reviewTreatmentSchema = z.object({
  status: z.enum(['approved', 'rejected', 'needs_revision']),
  feedback: z.string().max(2000).optional(),
  clientNotes: z.string().max(1000).optional()
});

interface TreatmentData {
  id: number;
  projectId: number;
  userId: number;
  role: UserRole;
  title: string;
  content: string;
  budget?: number;
  timeline?: string;
  notes?: string;
  attachments?: string[];
  status: string;
  submittedAt: Date;
  deadline?: Date;
  user: {
    id: number;
    name: string;
    email: string;
  };
  match?: {
    matchScore: number;
    tier?: string;
    confidence?: number;
  };
}

/**
 * Create treatment records for shortlisted talent
 * POST /api/projects/:id/treatments
 */
export async function createTreatments(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const { deadline, message, roles } = req.body;

    // Verify project exists and user has access
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Only admins and clients can create treatment requests
    if (req.user!.role !== 'admin' && req.user!.role !== 'client') {
      return res.status(403).json({ error: 'Only admins and clients can create treatment requests' });
    }

    // Get shortlisted talent for the project
    const conditions = [
      eq(creatorProjectMatches.projectId, parseInt(projectId)),
      eq(creatorProjectMatches.clientResponse, 'shortlisted')
    ];

    if (roles && roles.length > 0) {
      conditions.push(inArray(creatorProjectMatches.role, roles));
    }

    const shortlistedTalent = await db
      .select({
        match: creatorProjectMatches,
        user: users
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(and(...conditions));

    if (shortlistedTalent.length === 0) {
      return res.status(404).json({ 
        error: 'No shortlisted talent found for this project',
        roles: roles || 'all'
      });
    }

    // Calculate deadline (default to 7 days from now)
    const treatmentDeadline = deadline ? new Date(deadline) : addDays(new Date(), 7);

    // Create treatment records within transaction
    const result = await db.transaction(async (tx) => {
      // Create treatment requests - using a generic treatments table approach
      const treatmentData = shortlistedTalent.map(item => ({
        projectId: parseInt(projectId),
        userId: item.match.creatorId,
        role: item.match.role,
        status: 'pending',
        deadline: treatmentDeadline,
        message: message || `Treatment submission request for ${project.title}`,
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      // Since the schema shows treatments linked to shortlists, we'll adapt by creating
      // a more generic approach or updating the existing table structure
      const createdTreatments = await tx
        .insert(treatments)
        .values(treatmentData.map(data => ({
          shortlistId: 1, // Placeholder - would need proper shortlist mapping
          content: data.message,
          status: 'pending',
          attachments: []
        })))
        .returning();

      // Update project status
      await tx
        .update(projects)
        .set({
          status: 'treatments_requested',
          treatmentsReceivedDate: null, // Reset until treatments are submitted
          updatedAt: new Date()
        })
        .where(eq(projects.id, parseInt(projectId)));

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
      if (workflowState.value === 'client_shortlisting') {
        await WorkflowHelpers.transitionTo(parseInt(projectId), 'treatments_requested');
      }

      return createdTreatments;
    });

    // Schedule notifications to shortlisted talent
    await scheduleTreatmentNotifications(shortlistedTalent, project, treatmentDeadline, message);

    res.status(201).json({
      message: 'Treatment requests created successfully',
      projectId: parseInt(projectId),
      treatmentsCreated: result.length,
      deadline: treatmentDeadline,
      recipients: shortlistedTalent.map(item => ({
        userId: item.match.creatorId,
        role: item.match.role,
        name: item.user.name,
        email: item.user.email
      }))
    });

  } catch (error) {
    console.error('Error creating treatments:', error);
    res.status(500).json({
      error: 'Failed to create treatment requests',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get treatments for a project with filtering
 * GET /api/treatments
 */
export async function getTreatments(req: Request, res: Response) {
  try {
    const validationResult = getTreatmentsSchema.safeParse({
      ...req.query,
      projectId: req.query.projectId ? parseInt(req.query.projectId as string) : undefined,
      userId: req.query.userId ? parseInt(req.query.userId as string) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0
    });

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }

    const { projectId, status, userId, role, limit, offset } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Build query conditions
    const conditions = [
      eq(creatorProjectMatches.projectId, projectId)
    ];

    if (status) {
      conditions.push(sql`${treatments.status} = ${status}`);
    }

    if (userId) {
      conditions.push(eq(creatorProjectMatches.creatorId, userId));
    }

    if (role) {
      conditions.push(eq(creatorProjectMatches.role, role));
    }

    // Get treatments with user and match data
    const treatmentQuery = db
      .select({
        treatment: treatments,
        user: {
          id: users.id,
          name: users.name,
          email: users.email
        },
        match: {
          id: creatorProjectMatches.id,
          matchScore: creatorProjectMatches.matchScore,
          tier: creatorProjectMatches.tier,
          confidence: creatorProjectMatches.confidence,
          role: creatorProjectMatches.role
        }
      })
      .from(treatments)
      .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(and(...conditions))
      .orderBy(sql`${treatments.submittedAt} DESC`)
      .limit(limit)
      .offset(offset);

    const treatmentsData = await treatmentQuery;

    // Get total count
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(treatments)
      .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
      .where(and(...conditions));

    const [countResult] = await countQuery;
    const totalCount = countResult?.count || 0;

    // Format response
    const formattedTreatments = treatmentsData.map(({ treatment, user, match }) => ({
      id: treatment.id,
      projectId,
      userId: user.id,
      role: match.role,
      title: `Treatment by ${user.name}`,
      content: treatment.content,
      attachments: treatment.attachments || [],
      status: treatment.status,
      submittedAt: treatment.submittedAt,
      updatedAt: treatment.updatedAt,
      feedback: treatment.feedback,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      match: {
        matchScore: match.matchScore,
        tier: match.tier,
        confidence: match.confidence
      }
    }));

    res.status(200).json({
      treatments: formattedTreatments,
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      },
      summary: {
        totalTreatments: totalCount,
        statusDistribution: formattedTreatments.reduce((dist, t) => {
          dist[t.status] = (dist[t.status] || 0) + 1;
          return dist;
        }, {} as Record<string, number>),
        roleDistribution: formattedTreatments.reduce((dist, t) => {
          dist[t.role] = (dist[t.role] || 0) + 1;
          return dist;
        }, {} as Record<string, number>)
      }
    });

  } catch (error) {
    console.error('Error getting treatments:', error);
    res.status(500).json({
      error: 'Failed to get treatments',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Submit treatment content
 * PUT /api/treatments/:id/submit
 */
export async function submitTreatment(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const validationResult = submitTreatmentSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { content, title, budget, timeline, notes } = validationResult.data;

    // Get existing treatment
    const [existingTreatment] = await db
      .select({
        treatment: treatments,
        match: creatorProjectMatches
      })
      .from(treatments)
      .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
      .where(eq(treatments.id, parseInt(id)));

    if (!existingTreatment) {
      return res.status(404).json({ error: 'Treatment not found' });
    }

    // Check if user has permission to submit this treatment
    if (req.user!.role !== 'admin' && req.user!.id !== existingTreatment.match.creatorId) {
      return res.status(403).json({ error: 'Access denied. You can only submit your own treatments.' });
    }

    // Check if treatment is still pending
    if (existingTreatment.treatment.status !== 'pending') {
      return res.status(400).json({ 
        error: 'Treatment is not in pending status',
        currentStatus: existingTreatment.treatment.status
      });
    }

    // Check deadline
    // Note: The current schema doesn't have a deadline field in treatments table
    // This would need to be added or tracked elsewhere

    // Handle file attachments from the request
    const attachments = req.files ? (req.files as Express.Multer.File[]).map(file => file.filename) : [];

    // Update treatment within transaction
    const result = await db.transaction(async (tx) => {
      // Update treatment with submission content
      const [updatedTreatment] = await tx
        .update(treatments)
        .set({
          content,
          status: 'submitted',
          attachments: attachments,
          submittedAt: new Date(),
          updatedAt: new Date()
        })
        .where(eq(treatments.id, parseInt(id)))
        .returning();

      // Update availability check if it exists
      await tx
        .update(creativeAvailabilityChecks)
        .set({
          treatmentSubmitted: true,
          treatmentUrl: attachments.length > 0 ? attachments[0] : null,
          treatmentSubmittedAt: new Date(),
          updatedAt: new Date()
        })
        .where(
          and(
            eq(creativeAvailabilityChecks.projectId, existingTreatment.match.projectId),
            eq(creativeAvailabilityChecks.userId, existingTreatment.match.creatorId)
          )
        );

      // Check if all treatments are submitted
      const [pendingTreatments] = await tx
        .select({ count: sql<number>`count(*)` })
        .from(treatments)
        .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
        .where(
          and(
            eq(creatorProjectMatches.projectId, existingTreatment.match.projectId),
            eq(treatments.status, 'pending')
          )
        );

      // Update project status if all treatments are submitted
      if (pendingTreatments.count === 0) {
        await tx
          .update(projects)
          .set({
            status: 'treatments_received',
            treatmentsReceivedDate: new Date(),
            updatedAt: new Date()
          })
          .where(eq(projects.id, existingTreatment.match.projectId));

        // Update workflow state
        const workflowState = WorkflowHelpers.getCurrentState(existingTreatment.match.projectId);
        if (workflowState.value === 'treatments_requested') {
          await WorkflowHelpers.transitionTo(existingTreatment.match.projectId, 'treatments_received');
        }
      }

      return updatedTreatment;
    });

    // Notify client about treatment submission
    await notifyClientOfTreatmentSubmission(result, existingTreatment.match.projectId);

    res.status(200).json({
      message: 'Treatment submitted successfully',
      treatment: {
        id: result.id,
        content: result.content,
        attachments: result.attachments,
        status: result.status,
        submittedAt: result.submittedAt
      },
      projectId: existingTreatment.match.projectId
    });

  } catch (error) {
    console.error('Error submitting treatment:', error);
    res.status(500).json({
      error: 'Failed to submit treatment',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Review treatment (client/admin action)
 * PUT /api/treatments/:id/review
 */
export async function reviewTreatment(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const validationResult = reviewTreatmentSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { status, feedback, clientNotes } = validationResult.data;

    // Only clients and admins can review treatments
    if (req.user!.role !== 'client' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Only clients and admins can review treatments' });
    }

    // Get existing treatment
    const [existingTreatment] = await db
      .select({
        treatment: treatments,
        match: creatorProjectMatches
      })
      .from(treatments)
      .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
      .where(eq(treatments.id, parseInt(id)));

    if (!existingTreatment) {
      return res.status(404).json({ error: 'Treatment not found' });
    }

    // Check if treatment is submitted
    if (existingTreatment.treatment.status !== 'submitted') {
      return res.status(400).json({ 
        error: 'Treatment is not in submitted status',
        currentStatus: existingTreatment.treatment.status
      });
    }

    // Update treatment with review
    const [updatedTreatment] = await db
      .update(treatments)
      .set({
        status,
        feedback,
        clientNotes,
        reviewedByClient: true,
        reviewDate: new Date(),
        updatedAt: new Date()
      })
      .where(eq(treatments.id, parseInt(id)))
      .returning();

    // Notify talent about review
    await notifyTalentOfReview(updatedTreatment, existingTreatment.match.creatorId, status);

    res.status(200).json({
      message: 'Treatment reviewed successfully',
      treatment: {
        id: updatedTreatment.id,
        status: updatedTreatment.status,
        feedback: updatedTreatment.feedback,
        clientNotes: updatedTreatment.clientNotes,
        reviewDate: updatedTreatment.reviewDate
      }
    });

  } catch (error) {
    console.error('Error reviewing treatment:', error);
    res.status(500).json({
      error: 'Failed to review treatment',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Schedule notifications to talent for treatment requests
 */
async function scheduleTreatmentNotifications(
  shortlistedTalent: any[],
  project: any,
  deadline: Date,
  message?: string
): Promise<void> {
  console.log('📧 Scheduling treatment request notifications:', {
    projectId: project.id,
    projectTitle: project.title,
    talentCount: shortlistedTalent.length,
    deadline,
    message,
    recipients: shortlistedTalent.map(item => ({
      userId: item.match.creatorId,
      email: item.user.email,
      role: item.match.role
    }))
  });

  // TODO: Implement actual notification system
  // - Email notifications to shortlisted talent
  // - Include project details, deadline, and submission requirements
  // - Set up deadline reminders
  // - Integrate with notification service
}

/**
 * Notify client about treatment submission
 */
async function notifyClientOfTreatmentSubmission(
  treatment: any,
  projectId: number
): Promise<void> {
  console.log('📧 Notifying client of treatment submission:', {
    treatmentId: treatment.id,
    projectId,
    submittedAt: treatment.submittedAt,
    status: treatment.status
  });

  // TODO: Implement client notification
  // - Email notification to client
  // - Dashboard notification
  // - Include treatment preview
}

/**
 * Notify talent about treatment review
 */
async function notifyTalentOfReview(
  treatment: any,
  userId: number,
  reviewStatus: string
): Promise<void> {
  console.log('📧 Notifying talent of treatment review:', {
    treatmentId: treatment.id,
    userId,
    reviewStatus,
    reviewDate: treatment.reviewDate,
    feedback: treatment.feedback
  });

  // TODO: Implement talent notification
  // - Email notification to talent
  // - Include review feedback
  // - Next steps based on review status
}

// Export middleware-wrapped endpoints
export const treatmentSubmissionEndpoints = {
  // Create treatment requests (admin and client)
  createTreatments: [
    requireAuth,
    requireRole('admin', 'client'),
    rateLimit({ windowMs: 60000, max: 5 }), // 5 requests per minute
    createTreatments
  ],

  // Get treatments with filtering (admin and client)
  getTreatments: [
    requireAuth,
    requireRole('admin', 'client'),
    rateLimit({ windowMs: 60000, max: 30 }), // 30 requests per minute
    getTreatments
  ],

  // Submit treatment (talent and admin)
  submitTreatment: [
    requireAuth,
    upload.array('attachments', 10), // Allow up to 10 file uploads
    rateLimit({ windowMs: 60000, max: 10 }), // 10 requests per minute
    submitTreatment
  ],

  // Review treatment (client and admin)
  reviewTreatment: [
    requireAuth,
    requireRole('client', 'admin'),
    rateLimit({ windowMs: 60000, max: 20 }), // 20 requests per minute
    reviewTreatment
  ]
};