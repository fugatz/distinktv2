import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  creativeAvailabilityChecks,
  users,
  creatorProfiles,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  creatorProjectMatches,
  UserRole
} from './schema';
import { requireAuth, requireRole, rateLimit } from './auth-middleware';
import { WorkflowHelpers } from './workflow-state-machine';
import { z } from 'zod';
import { addDays, addHours, format } from 'date-fns';

// Validation schemas
const batchCreateAvailabilityCheckSchema = z.object({
  projectId: z.number(),
  talentIds: z.array(z.number()).min(1).max(100),
  message: z.string().max(1000).optional(),
  responseDeadlineHours: z.number().min(24).max(168).default(72), // 24 hours to 1 week
  roles: z.array(z.enum(['director', 'photographer', 'editor', 'creator'])).optional(),
  notificationPreferences: z.object({
    sendEmail: z.boolean().default(true),
    sendSMS: z.boolean().default(false),
    urgency: z.enum(['normal', 'urgent']).default('normal')
  }).optional()
});

const updateAvailabilityResponseSchema = z.object({
  availabilityCheckId: z.number(),
  status: z.enum(['available', 'unavailable', 'no_response']),
  response: z.string().max(1000).optional(),
  hasCalendarConflict: z.boolean().default(false),
  conflictDates: z.array(z.string()).optional(),
  workLocationPreference: z.enum(['on_location', 'remote', 'hybrid', 'flexible']).optional(),
  workLocationCountry: z.string().optional(),
  workLocationCity: z.string().optional()
});

const talentResponseSchema = z.object({
  interestLevel: z.number().min(1).max(5), // 1-5 scale as specified in task
  availabilityNotes: z.string().max(1000).optional(),
  quotedRate: z.number().min(0), // in cents
  hasCalendarConflict: z.boolean().default(false),
  conflictDates: z.array(z.string()).optional(),
  workLocationPreference: z.enum(['on_location', 'remote', 'hybrid', 'flexible']).optional(),
  workLocationCountry: z.string().optional(),
  workLocationCity: z.string().optional()
});

const queryAvailabilityChecksSchema = z.object({
  projectId: z.number().optional(),
  userId: z.number().optional(),
  status: z.enum(['pending', 'available', 'unavailable', 'no_response']).optional(),
  role: z.enum(['director', 'photographer', 'editor', 'creator']).optional(),
  overdue: z.boolean().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0)
});

const queryAvailableTalentSchema = z.object({
  role: z.enum(['director', 'photographer', 'editor', 'creator']).optional(),
  minInterestLevel: z.number().min(1).max(5).default(3),
  sortBy: z.enum(['interest_level', 'match_score', 'quoted_rate', 'response_received_at']).default('interest_level'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0)
});

interface TalentProfile {
  id: number;
  userId: number;
  role: UserRole;
  name: string;
  email: string;
  location?: string;
  bio?: string;
}

/**
 * Create availability checks for multiple talents in batch
 * POST /api/availability-checks/batch-create
 */
export async function batchCreateAvailabilityChecks(req: Request, res: Response) {
  try {
    const validationResult = batchCreateAvailabilityCheckSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { 
      projectId, 
      talentIds, 
      message, 
      responseDeadlineHours, 
      roles,
      notificationPreferences 
    } = validationResult.data;

    // Verify project exists and user has access
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get talent profiles with user information
    const talentProfiles = await getTalentProfiles(talentIds, roles);

    if (talentProfiles.length === 0) {
      return res.status(404).json({ 
        error: 'No valid talent found',
        details: 'None of the provided talent IDs correspond to valid talent profiles'
      });
    }

    // Check for existing availability checks to prevent duplicates
    const existingChecks = await db
      .select({ userId: creativeAvailabilityChecks.userId })
      .from(creativeAvailabilityChecks)
      .where(
        and(
          eq(creativeAvailabilityChecks.projectId, projectId),
          inArray(creativeAvailabilityChecks.userId, talentProfiles.map(t => t.userId))
        )
      );

    const existingUserIds = new Set(existingChecks.map(c => c.userId));
    const newTalentProfiles = talentProfiles.filter(t => !existingUserIds.has(t.userId));

    if (newTalentProfiles.length === 0) {
      return res.status(400).json({
        error: 'All talent already have availability checks for this project',
        existingChecks: existingChecks.length
      });
    }

    // Calculate response deadline
    const responseDeadline = addHours(new Date(), responseDeadlineHours);

    // Create availability checks within transaction
    const createdChecks = await db.transaction(async (tx) => {
      // Create availability check records
      const availabilityCheckData = newTalentProfiles.map(talent => ({
        projectId,
        userId: talent.userId,
        role: talent.role,
        status: 'pending' as const,
        message: message || `Availability check for ${project.title}`,
        responseDeadline,
        requestSentAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      const insertedChecks = await tx
        .insert(creativeAvailabilityChecks)
        .values(availabilityCheckData)
        .returning();

      // Update project status to indicate availability checks have been sent
      await tx
        .update(projects)
        .set({ 
          status: 'availability_check_sent',
          updatedAt: new Date()
        })
        .where(eq(projects.id, projectId));

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(projectId);
      if (workflowState.value === 'curation_completed') {
        await WorkflowHelpers.transitionTo(projectId, 'availability_check_initiated');
      }

      return insertedChecks;
    });

    // Trigger notifications (async to not block response)
    if (notificationPreferences?.sendEmail !== false) {
      scheduleNotifications(createdChecks, newTalentProfiles, project, notificationPreferences);
    }

    res.status(201).json({
      message: 'Availability checks created successfully',
      createdCount: createdChecks.length,
      skippedCount: talentProfiles.length - createdChecks.length,
      responseDeadline: responseDeadline.toISOString(),
      checks: createdChecks.map(check => ({
        id: check.id,
        userId: check.userId,
        role: check.role,
        status: check.status,
        responseDeadline: check.responseDeadline,
        talent: newTalentProfiles.find(t => t.userId === check.userId)
      }))
    });

  } catch (error) {
    console.error('Error creating availability checks:', error);
    res.status(500).json({
      error: 'Failed to create availability checks',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Update availability check response from talent
 * PUT /api/availability-checks/:id/response
 */
export async function updateAvailabilityResponse(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const validationResult = updateAvailabilityResponseSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { 
      status, 
      response, 
      hasCalendarConflict, 
      conflictDates,
      workLocationPreference,
      workLocationCountry,
      workLocationCity
    } = validationResult.data;

    // Get existing availability check
    const [existingCheck] = await db
      .select()
      .from(creativeAvailabilityChecks)
      .where(eq(creativeAvailabilityChecks.id, parseInt(id)));

    if (!existingCheck) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    // Verify user has permission to update this check
    if (req.user!.id !== existingCheck.userId && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Update the availability check
    const [updatedCheck] = await db
      .update(creativeAvailabilityChecks)
      .set({
        status,
        creativeResponse: response,
        hasCalendarConflict,
        conflictDates,
        workLocationPreference,
        workLocationCountry,
        workLocationCity,
        responseReceivedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(creativeAvailabilityChecks.id, parseInt(id)))
      .returning();

    // Check if all availability checks are complete
    const [remainingChecks] = await db
      .select({ count: sql<number>`count(*)` })
      .from(creativeAvailabilityChecks)
      .where(
        and(
          eq(creativeAvailabilityChecks.projectId, existingCheck.projectId),
          eq(creativeAvailabilityChecks.status, 'pending')
        )
      );

    // Update workflow state if all checks are complete
    if (remainingChecks.count === 0) {
      const workflowState = WorkflowHelpers.getCurrentState(existingCheck.projectId);
      if (workflowState.value === 'availability_check_in_progress') {
        await WorkflowHelpers.transitionTo(existingCheck.projectId, 'availability_check_completed');
      }
    }

    res.status(200).json({
      message: 'Availability response updated successfully',
      check: updatedCheck,
      remainingChecks: remainingChecks.count
    });

  } catch (error) {
    console.error('Error updating availability response:', error);
    res.status(500).json({
      error: 'Failed to update availability response',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Talent response to availability check with interest level and quoted rate
 * PUT /api/availability-checks/:id/respond
 */
export async function talentAvailabilityRespond(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const validationResult = talentResponseSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { 
      interestLevel, 
      availabilityNotes, 
      quotedRate, 
      hasCalendarConflict,
      conflictDates,
      workLocationPreference,
      workLocationCountry,
      workLocationCity
    } = validationResult.data;

    // Get existing availability check
    const [existingCheck] = await db
      .select()
      .from(creativeAvailabilityChecks)
      .where(eq(creativeAvailabilityChecks.id, parseInt(id)));

    if (!existingCheck) {
      return res.status(404).json({ error: 'Availability check not found' });
    }

    // Verify user has permission to respond to this check
    if (req.user!.id !== existingCheck.userId) {
      return res.status(403).json({ error: 'Access denied. You can only respond to your own availability checks.' });
    }

    // Check if availability check is still pending
    if (existingCheck.status !== 'pending') {
      return res.status(400).json({ 
        error: 'Availability check is not in pending status',
        currentStatus: existingCheck.status
      });
    }

    // Check if response deadline has passed
    if (existingCheck.responseDeadline && new Date() > existingCheck.responseDeadline) {
      return res.status(400).json({ 
        error: 'Response deadline has passed',
        deadline: existingCheck.responseDeadline
      });
    }

    // Update the availability check with talent response
    const [updatedCheck] = await db
      .update(creativeAvailabilityChecks)
      .set({
        status: 'responded',
        interestLevel,
        availabilityNotes,
        quotedRate,
        hasCalendarConflict,
        conflictDates,
        workLocationPreference,
        workLocationCountry,
        workLocationCity,
        responseReceivedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(creativeAvailabilityChecks.id, parseInt(id)))
      .returning();

    // Check if all availability checks for this project are complete
    const [remainingChecks] = await db
      .select({ count: sql<number>`count(*)` })
      .from(creativeAvailabilityChecks)
      .where(
        and(
          eq(creativeAvailabilityChecks.projectId, existingCheck.projectId),
          eq(creativeAvailabilityChecks.status, 'pending')
        )
      );

    // Update workflow state if all checks are complete
    if (remainingChecks.count === 0) {
      const workflowState = WorkflowHelpers.getCurrentState(existingCheck.projectId);
      if (workflowState.value === 'availability_check_initiated' || workflowState.value === 'availability_check_in_progress') {
        await WorkflowHelpers.transitionTo(existingCheck.projectId, 'availability_check_completed');
      }
    }

    // Trigger notification to admin (async to not block response)
    scheduleAdminNotification(updatedCheck, existingCheck.projectId);

    // Update project metrics for response rate tracking
    await updateProjectMetrics(existingCheck.projectId, 'availability_response', {
      responseTime: new Date().getTime() - existingCheck.requestSentAt!.getTime(),
      interestLevel,
      hasResponse: true
    });

    res.status(200).json({
      message: 'Availability response submitted successfully',
      check: {
        id: updatedCheck.id,
        status: updatedCheck.status,
        interestLevel: updatedCheck.interestLevel,
        availabilityNotes: updatedCheck.availabilityNotes,
        quotedRate: updatedCheck.quotedRate,
        responseReceivedAt: updatedCheck.responseReceivedAt
      },
      remainingChecks: remainingChecks.count,
      projectId: existingCheck.projectId
    });

  } catch (error) {
    console.error('Error processing talent availability response:', error);
    res.status(500).json({
      error: 'Failed to process availability response',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Query availability checks with filtering
 * GET /api/availability-checks
 */
export async function queryAvailabilityChecks(req: Request, res: Response) {
  try {
    const validationResult = queryAvailabilityChecksSchema.safeParse({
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

    const { projectId, userId, status, role, overdue, limit, offset } = validationResult.data;

    // Build query conditions
    const conditions = [];

    if (projectId) {
      conditions.push(eq(creativeAvailabilityChecks.projectId, projectId));
    }

    if (userId) {
      conditions.push(eq(creativeAvailabilityChecks.userId, userId));
    }

    if (status) {
      conditions.push(eq(creativeAvailabilityChecks.status, status));
    }

    if (role) {
      conditions.push(eq(creativeAvailabilityChecks.role, role));
    }

    if (overdue) {
      conditions.push(
        and(
          eq(creativeAvailabilityChecks.status, 'pending'),
          sql`${creativeAvailabilityChecks.responseDeadline} < NOW()`
        )
      );
    }

    // Get availability checks with user information
    const checksQuery = db
      .select({
        check: creativeAvailabilityChecks,
        user: {
          id: users.id,
          name: users.name,
          email: users.email
        },
        project: {
          id: projects.id,
          title: projects.title,
          status: projects.status
        }
      })
      .from(creativeAvailabilityChecks)
      .innerJoin(users, eq(creativeAvailabilityChecks.userId, users.id))
      .innerJoin(projects, eq(creativeAvailabilityChecks.projectId, projects.id));

    if (conditions.length > 0) {
      checksQuery.where(and(...conditions));
    }

    const checks = await checksQuery
      .orderBy(sql`${creativeAvailabilityChecks.createdAt} DESC`)
      .limit(limit)
      .offset(offset);

    // Get total count
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(creativeAvailabilityChecks);

    if (conditions.length > 0) {
      countQuery.where(and(...conditions));
    }

    const [countResult] = await countQuery;
    const totalCount = countResult?.count || 0;

    res.status(200).json({
      checks: checks.map(({ check, user, project }) => ({
        ...check,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        },
        project: {
          id: project.id,
          title: project.title,
          status: project.status
        },
        isOverdue: check.status === 'pending' && check.responseDeadline && new Date() > check.responseDeadline
      })),
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      }
    });

  } catch (error) {
    console.error('Error querying availability checks:', error);
    res.status(500).json({
      error: 'Failed to query availability checks',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get available talent who responded positively to availability checks
 * GET /api/projects/:id/available-talent
 */
export async function getAvailableTalent(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = queryAvailableTalentSchema.safeParse({
      ...req.query,
      minInterestLevel: req.query.minInterestLevel ? parseInt(req.query.minInterestLevel as string) : 3,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 50,
      offset: req.query.offset ? parseInt(req.query.offset as string) : 0
    });

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }

    const { role, minInterestLevel, sortBy, sortOrder, limit, offset } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check Redis cache first
    const cacheKey = `available-talent:${projectId}:${role || 'all'}:${minInterestLevel}:${sortBy}:${sortOrder}:${limit}:${offset}`;
    const cachedResult = await getCachedResult(cacheKey);
    
    if (cachedResult) {
      return res.status(200).json(cachedResult);
    }

    // Build query conditions
    const conditions = [
      eq(creativeAvailabilityChecks.projectId, parseInt(projectId)),
      eq(creativeAvailabilityChecks.status, 'responded'),
      sql`${creativeAvailabilityChecks.interestLevel} >= ${minInterestLevel}`
    ];

    if (role) {
      conditions.push(eq(creativeAvailabilityChecks.role, role));
    }

    // Get available talent with their profiles and match data
    const availableTalentQuery = db
      .select({
        check: {
          id: creativeAvailabilityChecks.id,
          userId: creativeAvailabilityChecks.userId,
          role: creativeAvailabilityChecks.role,
          status: creativeAvailabilityChecks.status,
          interestLevel: creativeAvailabilityChecks.interestLevel,
          availabilityNotes: creativeAvailabilityChecks.availabilityNotes,
          quotedRate: creativeAvailabilityChecks.quotedRate,
          hasCalendarConflict: creativeAvailabilityChecks.hasCalendarConflict,
          conflictDates: creativeAvailabilityChecks.conflictDates,
          workLocationPreference: creativeAvailabilityChecks.workLocationPreference,
          workLocationCountry: creativeAvailabilityChecks.workLocationCountry,
          workLocationCity: creativeAvailabilityChecks.workLocationCity,
          responseReceivedAt: creativeAvailabilityChecks.responseReceivedAt
        },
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
          aiAnalysis: creatorProjectMatches.aiAnalysis
        }
      })
      .from(creativeAvailabilityChecks)
      .innerJoin(users, eq(creativeAvailabilityChecks.userId, users.id))
      .innerJoin(creatorProjectMatches, and(
        eq(creatorProjectMatches.projectId, parseInt(projectId)),
        eq(creatorProjectMatches.creatorId, creativeAvailabilityChecks.userId)
      ))
      .where(and(...conditions));

    // Apply sorting
    const sortField = sortBy === 'interest_level' ? creativeAvailabilityChecks.interestLevel :
                     sortBy === 'match_score' ? creatorProjectMatches.matchScore :
                     sortBy === 'quoted_rate' ? creativeAvailabilityChecks.quotedRate :
                     creativeAvailabilityChecks.responseReceivedAt;

    const sortedQuery = sortOrder === 'asc' ? 
      availableTalentQuery.orderBy(sortField) : 
      availableTalentQuery.orderBy(sql`${sortField} DESC`);

    const availableTalent = await sortedQuery
      .limit(limit)
      .offset(offset);

    // Get talent profiles for each role
    const talentProfiles = await Promise.all(
      availableTalent.map(async (item) => {
        const profile = await getTalentProfileByRole(item.check.userId, item.check.role);
        return {
          ...item,
          profile
        };
      })
    );

    // Get total count for pagination
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(creativeAvailabilityChecks)
      .innerJoin(creatorProjectMatches, and(
        eq(creatorProjectMatches.projectId, parseInt(projectId)),
        eq(creatorProjectMatches.creatorId, creativeAvailabilityChecks.userId)
      ))
      .where(and(...conditions));

    const [countResult] = await countQuery;
    const totalCount = countResult?.count || 0;

    // Format response
    const formattedTalent = talentProfiles.map(({ check, user, match, profile }) => ({
      id: check.id,
      userId: check.userId,
      role: check.role,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      profile: profile || null,
      availability: {
        interestLevel: check.interestLevel,
        availabilityNotes: check.availabilityNotes,
        quotedRate: check.quotedRate,
        hasCalendarConflict: check.hasCalendarConflict,
        conflictDates: check.conflictDates,
        workLocationPreference: check.workLocationPreference,
        workLocationCountry: check.workLocationCountry,
        workLocationCity: check.workLocationCity,
        responseReceivedAt: check.responseReceivedAt
      },
      match: {
        id: match.id,
        matchScore: match.matchScore,
        tier: match.tier,
        confidence: match.confidence,
        aiAnalysis: match.aiAnalysis
      }
    }));

    const result = {
      projectId: parseInt(projectId),
      availableTalent: formattedTalent,
      filters: {
        role,
        minInterestLevel,
        sortBy,
        sortOrder
      },
      pagination: {
        total: totalCount,
        limit,
        offset,
        hasMore: offset + limit < totalCount
      },
      summary: {
        totalAvailable: totalCount,
        averageInterestLevel: formattedTalent.length > 0 ? 
          formattedTalent.reduce((sum, t) => sum + t.availability.interestLevel, 0) / formattedTalent.length : 0,
        averageMatchScore: formattedTalent.length > 0 ? 
          formattedTalent.reduce((sum, t) => sum + t.match.matchScore, 0) / formattedTalent.length : 0,
        roleDistribution: formattedTalent.reduce((dist, t) => {
          dist[t.role] = (dist[t.role] || 0) + 1;
          return dist;
        }, {} as Record<string, number>)
      }
    };

    // Cache the result for 5 minutes
    await setCachedResult(cacheKey, result, 300);

    res.status(200).json(result);

  } catch (error) {
    console.error('Error getting available talent:', error);
    res.status(500).json({
      error: 'Failed to get available talent',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get talent profiles by IDs with optional role filtering
 */
async function getTalentProfiles(talentIds: number[], roles?: string[]): Promise<TalentProfile[]> {
  const profiles: TalentProfile[] = [];

  // Query each talent type table
  const talentQueries = [
    {
      table: directorProfiles,
      role: 'director' as UserRole,
      userIdField: 'userId'
    },
    {
      table: photographerProfiles,
      role: 'photographer' as UserRole,
      userIdField: 'userId'
    },
    {
      table: editorProfiles,
      role: 'editor' as UserRole,
      userIdField: 'userId'
    },
    {
      table: creatorProfiles,
      role: 'creator' as UserRole,
      userIdField: 'userId'
    }
  ];

  for (const query of talentQueries) {
    // Skip if role filtering is enabled and this role is not included
    if (roles && !roles.includes(query.role)) {
      continue;
    }

    const results = await db
      .select({
        profile: query.table,
        user: users
      })
      .from(query.table)
      .innerJoin(users, eq((query.table as any).userId, users.id))
      .where(inArray((query.table as any).id, talentIds));

    for (const { profile, user } of results) {
      profiles.push({
        id: (profile as any).id,
        userId: user.id,
        role: query.role,
        name: user.name,
        email: user.email,
        location: (profile as any).location,
        bio: (profile as any).bio
      });
    }
  }

  return profiles;
}

/**
 * Schedule notifications for availability checks
 */
function scheduleNotifications(
  checks: any[],
  talentProfiles: TalentProfile[],
  project: any,
  notificationPreferences?: any
) {
  // This is a placeholder for the notification system
  // In a real implementation, this would integrate with an email service
  console.log('📧 Scheduling notifications for availability checks:', {
    checksCount: checks.length,
    projectTitle: project.title,
    talentEmails: talentProfiles.map(t => t.email),
    preferences: notificationPreferences
  });

  // TODO: Implement actual notification sending
  // - Email notifications with project details
  // - SMS notifications if enabled
  // - Push notifications
  // - Reminder scheduling
}

/**
 * Schedule notification to admin when talent responds
 */
function scheduleAdminNotification(check: any, projectId: number) {
  // This is a placeholder for the admin notification system
  // In a real implementation, this would integrate with an email/notification service
  console.log('📧 Scheduling admin notification for talent response:', {
    checkId: check.id,
    projectId,
    talentUserId: check.userId,
    interestLevel: check.interestLevel,
    quotedRate: check.quotedRate,
    responseTime: check.responseReceivedAt
  });

  // TODO: Implement actual admin notification sending
  // - Email notification to project admin
  // - Dashboard notification
  // - Push notification if enabled
  // - Slack/Teams integration
}

/**
 * Update project metrics for response rate tracking
 */
async function updateProjectMetrics(projectId: number, metricType: string, data: any) {
  // This is a placeholder for the metrics tracking system
  // In a real implementation, this would update analytics/metrics tables
  console.log('📊 Updating project metrics:', {
    projectId,
    metricType,
    data,
    timestamp: new Date()
  });

  // TODO: Implement actual metrics tracking
  // - Update project analytics table
  // - Track response rates
  // - Monitor interest levels
  // - Calculate average response times
  // - Update dashboard metrics
}

/**
 * Get talent profile by role
 */
async function getTalentProfileByRole(userId: number, role: string): Promise<any> {
  try {
    const roleTableMap = {
      'director': directorProfiles,
      'photographer': photographerProfiles,
      'editor': editorProfiles,
      'creator': creatorProfiles
    };

    const table = roleTableMap[role as keyof typeof roleTableMap];
    if (!table) {
      return null;
    }

    const [profile] = await db
      .select()
      .from(table)
      .where(eq((table as any).userId, userId));

    return profile || null;
  } catch (error) {
    console.error(`Error getting ${role} profile for user ${userId}:`, error);
    return null;
  }
}

/**
 * Get cached result from Redis
 */
async function getCachedResult(key: string): Promise<any | null> {
  try {
    // This is a placeholder for Redis caching
    // In a real implementation, this would use Redis client
    console.log('🔍 Checking cache for key:', key);
    
    // TODO: Implement actual Redis caching
    // const redis = getRedisClient();
    // const cached = await redis.get(key);
    // return cached ? JSON.parse(cached) : null;
    
    return null; // No cache for now
  } catch (error) {
    console.error('Cache retrieval error:', error);
    return null;
  }
}

/**
 * Set cached result in Redis
 */
async function setCachedResult(key: string, data: any, ttlSeconds: number): Promise<void> {
  try {
    // This is a placeholder for Redis caching
    // In a real implementation, this would use Redis client
    console.log('💾 Setting cache for key:', key, 'TTL:', ttlSeconds);
    
    // TODO: Implement actual Redis caching
    // const redis = getRedisClient();
    // await redis.setex(key, ttlSeconds, JSON.stringify(data));
  } catch (error) {
    console.error('Cache setting error:', error);
  }
}

// Export middleware-wrapped endpoints
export const availabilityCheckEndpoints = {
  // Batch create availability checks (admin only)
  batchCreateAvailabilityChecks: [
    requireAuth,
    requireRole('admin'),
    rateLimit({ windowMs: 60000, max: 10 }), // 10 requests per minute
    batchCreateAvailabilityChecks
  ],

  // Update availability response (talent or admin)
  updateAvailabilityResponse: [
    requireAuth,
    rateLimit({ windowMs: 60000, max: 20 }), // 20 requests per minute
    updateAvailabilityResponse
  ],

  // Talent response with interest level and quoted rate (talent only)
  talentAvailabilityRespond: [
    requireAuth,
    rateLimit({ windowMs: 60000, max: 15 }), // 15 requests per minute
    talentAvailabilityRespond
  ],

  // Query availability checks (admin only)
  queryAvailabilityChecks: [
    requireAuth,
    requireRole('admin'),
    rateLimit({ windowMs: 60000, max: 30 }), // 30 requests per minute
    queryAvailabilityChecks
  ],

  // Get available talent (admin and client access)
  getAvailableTalent: [
    requireAuth,
    rateLimit({ windowMs: 60000, max: 25 }), // 25 requests per minute
    getAvailableTalent
  ]
};