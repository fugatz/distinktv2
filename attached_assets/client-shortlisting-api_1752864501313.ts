import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  creatorProjectMatches,
  users,
  creatorProfiles,
  directorProfiles,
  photographerProfiles,
  editorProfiles,
  UserRole
} from './schema';
import { requireAuth, requireRole, requireProjectAccess } from './auth-middleware';
import { WorkflowHelpers } from './workflow-state-machine';
import { z } from 'zod';

// Validation schemas
const createShortlistSchema = z.object({
  talentIds: z.array(z.number()).min(1).max(50),
  roles: z.array(z.enum(['director', 'photographer', 'editor', 'creator'])).optional(),
  notes: z.string().max(1000).optional(),
  deadline: z.string().optional(), // ISO date string
  notifyTalent: z.boolean().default(false)
});

const updateShortlistSchema = z.object({
  talentIds: z.array(z.number()).min(1).max(50),
  notes: z.string().max(1000).optional(),
  deadline: z.string().optional(), // ISO date string
  notifyTalent: z.boolean().default(false)
});

const shortlistResponseSchema = z.object({
  action: z.enum(['approve', 'reject', 'request_changes']),
  feedback: z.string().max(1000).optional(),
  selectedTalentIds: z.array(z.number()).optional() // For partial approval
});

interface ShortlistItem {
  id: number;
  userId: number;
  role: UserRole;
  matchScore: number;
  tier?: string;
  confidence?: number;
  aiAnalysis?: any;
  user: {
    id: number;
    name: string;
    email: string;
  };
  profile?: any;
  availability?: any;
}

/**
 * Create a new shortlist for a project
 * POST /api/projects/:id/shortlist
 */
export async function createShortlist(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = createShortlistSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { talentIds, roles, notes, deadline, notifyTalent } = validationResult.data;

    // Verify project exists and user has access
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Verify user has client access to this project
    // This would typically check if user is the client or has permission
    if (req.user!.role !== 'client' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Only clients can create shortlists' });
    }

    // Get existing matches for validation
    const conditions = [
      eq(creatorProjectMatches.projectId, parseInt(projectId)),
      inArray(creatorProjectMatches.creatorId, talentIds)
    ];

    if (roles && roles.length > 0) {
      conditions.push(inArray(creatorProjectMatches.role, roles));
    }

    const existingMatches = await db
      .select({
        match: creatorProjectMatches,
        user: users
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(and(...conditions));

    if (existingMatches.length !== talentIds.length) {
      const foundIds = existingMatches.map(m => m.match.creatorId);
      const missingIds = talentIds.filter(id => !foundIds.includes(id));
      return res.status(404).json({
        error: 'Some talent not found in project matches',
        missingIds
      });
    }

    // Check if any talent is already shortlisted
    const alreadyShortlisted = existingMatches.filter(m => 
      m.match.clientResponse === 'shortlisted'
    );

    if (alreadyShortlisted.length > 0) {
      return res.status(400).json({
        error: 'Some talent are already shortlisted',
        shortlistedIds: alreadyShortlisted.map(m => m.match.creatorId)
      });
    }

    // Create shortlist within transaction
    const result = await db.transaction(async (tx) => {
      // Update matches to shortlisted status
      const updatedMatches = await tx
        .update(creatorProjectMatches)
        .set({
          clientResponse: 'shortlisted',
          selectedForShortlist: true,
          clientShortlistDate: new Date(),
          clientFeedback: notes || null,
          updatedAt: new Date()
        })
        .where(
          and(
            eq(creatorProjectMatches.projectId, parseInt(projectId)),
            inArray(creatorProjectMatches.creatorId, talentIds)
          )
        )
        .returning();

      // Update project status and workflow state
      await tx
        .update(projects)
        .set({
          status: 'shortlisting',
          clientShortlistDate: new Date(),
          totalDirectorsShortlisted: talentIds.length, // Generic field for all roles
          updatedAt: new Date()
        })
        .where(eq(projects.id, parseInt(projectId)));

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
      if (workflowState.value === 'availability_check_completed') {
        await WorkflowHelpers.transitionTo(parseInt(projectId), 'client_shortlisting');
      }

      return updatedMatches;
    });

    // Get detailed shortlist data
    const shortlistData = await getShortlistData(parseInt(projectId), talentIds);

    // Schedule notifications if requested
    if (notifyTalent) {
      await scheduleShortlistNotifications(shortlistData, project, deadline);
    }

    res.status(201).json({
      message: 'Shortlist created successfully',
      projectId: parseInt(projectId),
      shortlistedCount: result.length,
      deadline: deadline ? new Date(deadline) : null,
      shortlist: shortlistData,
      notifyTalent
    });

  } catch (error) {
    console.error('Error creating shortlist:', error);
    res.status(500).json({
      error: 'Failed to create shortlist',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Update an existing shortlist
 * PUT /api/projects/:id/shortlist
 */
export async function updateShortlist(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = updateShortlistSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { talentIds, notes, deadline, notifyTalent } = validationResult.data;

    // Verify project exists and user has access
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Verify user has client access to this project
    if (req.user!.role !== 'client' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Only clients can update shortlists' });
    }

    // Get current shortlisted talent
    const currentShortlist = await db
      .select()
      .from(creatorProjectMatches)
      .where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId)),
          eq(creatorProjectMatches.clientResponse, 'shortlisted')
        )
      );

    const currentTalentIds = currentShortlist.map(m => m.creatorId);

    // Update shortlist within transaction
    const result = await db.transaction(async (tx) => {
      // Remove talent no longer in shortlist
      const toRemove = currentTalentIds.filter(id => !talentIds.includes(id));
      if (toRemove.length > 0) {
        await tx
          .update(creatorProjectMatches)
          .set({
            clientResponse: 'not_interested',
            selectedForShortlist: false,
            clientFeedback: 'Removed from shortlist',
            updatedAt: new Date()
          })
          .where(
            and(
              eq(creatorProjectMatches.projectId, parseInt(projectId)),
              inArray(creatorProjectMatches.creatorId, toRemove)
            )
          );
      }

      // Add new talent to shortlist
      const toAdd = talentIds.filter(id => !currentTalentIds.includes(id));
      if (toAdd.length > 0) {
        // Verify new talent exist in matches
        const existingMatches = await tx
          .select()
          .from(creatorProjectMatches)
          .where(
            and(
              eq(creatorProjectMatches.projectId, parseInt(projectId)),
              inArray(creatorProjectMatches.creatorId, toAdd)
            )
          );

        if (existingMatches.length !== toAdd.length) {
          throw new Error('Some talent not found in project matches');
        }

        await tx
          .update(creatorProjectMatches)
          .set({
            clientResponse: 'shortlisted',
            selectedForShortlist: true,
            clientShortlistDate: new Date(),
            clientFeedback: notes || null,
            updatedAt: new Date()
          })
          .where(
            and(
              eq(creatorProjectMatches.projectId, parseInt(projectId)),
              inArray(creatorProjectMatches.creatorId, toAdd)
            )
          );
      }

      // Update existing shortlisted talent notes if provided
      if (notes) {
        await tx
          .update(creatorProjectMatches)
          .set({
            clientFeedback: notes,
            updatedAt: new Date()
          })
          .where(
            and(
              eq(creatorProjectMatches.projectId, parseInt(projectId)),
              inArray(creatorProjectMatches.creatorId, talentIds),
              eq(creatorProjectMatches.clientResponse, 'shortlisted')
            )
          );
      }

      // Update project metrics
      await tx
        .update(projects)
        .set({
          totalDirectorsShortlisted: talentIds.length,
          updatedAt: new Date()
        })
        .where(eq(projects.id, parseInt(projectId)));

      return { added: toAdd.length, removed: toRemove.length };
    });

    // Get updated shortlist data
    const shortlistData = await getShortlistData(parseInt(projectId), talentIds);

    // Schedule notifications for new talent if requested
    if (notifyTalent && result.added > 0) {
      const newTalentData = shortlistData.filter(item => 
        talentIds.filter(id => !currentTalentIds.includes(id)).includes(item.userId)
      );
      await scheduleShortlistNotifications(newTalentData, project, deadline);
    }

    res.status(200).json({
      message: 'Shortlist updated successfully',
      projectId: parseInt(projectId),
      changes: result,
      shortlistedCount: talentIds.length,
      deadline: deadline ? new Date(deadline) : null,
      shortlist: shortlistData
    });

  } catch (error) {
    console.error('Error updating shortlist:', error);
    res.status(500).json({
      error: 'Failed to update shortlist',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get current shortlist for a project
 * GET /api/projects/:id/shortlist
 */
export async function getShortlist(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const { includeAvailability = 'true' } = req.query;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get shortlisted talent
    const shortlistedMatches = await db
      .select({
        match: creatorProjectMatches,
        user: users
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId)),
          eq(creatorProjectMatches.clientResponse, 'shortlisted')
        )
      )
      .orderBy(sql`${creatorProjectMatches.matchScore} DESC`);

    if (shortlistedMatches.length === 0) {
      return res.status(200).json({
        projectId: parseInt(projectId),
        shortlist: [],
        summary: {
          totalShortlisted: 0,
          averageMatchScore: 0,
          roleDistribution: {}
        }
      });
    }

    const talentIds = shortlistedMatches.map(m => m.match.creatorId);
    
    // Get detailed shortlist data with profiles
    const shortlistData = await getShortlistData(
      parseInt(projectId), 
      talentIds, 
      includeAvailability === 'true'
    );

    // Calculate summary statistics
    const summary = {
      totalShortlisted: shortlistData.length,
      averageMatchScore: shortlistData.length > 0 ? 
        shortlistData.reduce((sum, item) => sum + item.matchScore, 0) / shortlistData.length : 0,
      roleDistribution: shortlistData.reduce((dist, item) => {
        dist[item.role] = (dist[item.role] || 0) + 1;
        return dist;
      }, {} as Record<string, number>),
      shortlistedDate: project.clientShortlistDate,
      deadline: project.treatmentDeadline
    };

    res.status(200).json({
      projectId: parseInt(projectId),
      shortlist: shortlistData,
      summary
    });

  } catch (error) {
    console.error('Error getting shortlist:', error);
    res.status(500).json({
      error: 'Failed to get shortlist',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get detailed shortlist data with profiles and availability
 */
async function getShortlistData(
  projectId: number, 
  talentIds: number[], 
  includeAvailability: boolean = true
): Promise<ShortlistItem[]> {
  const shortlistData: ShortlistItem[] = [];

  // Get matches and user data
  const matches = await db
    .select({
      match: creatorProjectMatches,
      user: users
    })
    .from(creatorProjectMatches)
    .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
    .where(
      and(
        eq(creatorProjectMatches.projectId, projectId),
        inArray(creatorProjectMatches.creatorId, talentIds)
      )
    );

  // Get profiles for each role
  for (const { match, user } of matches) {
    const profile = await getTalentProfileByRole(match.creatorId, match.role);
    
    let availability = null;
    if (includeAvailability) {
      availability = await getAvailabilityData(match.creatorId, projectId);
    }

    shortlistData.push({
      id: match.id,
      userId: match.creatorId,
      role: match.role,
      matchScore: match.matchScore,
      tier: match.tier,
      confidence: match.confidence,
      aiAnalysis: match.aiAnalysis,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      profile,
      availability
    });
  }

  return shortlistData.sort((a, b) => b.matchScore - a.matchScore);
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
 * Get availability data for talent
 */
async function getAvailabilityData(userId: number, projectId: number): Promise<any> {
  try {
    // This would query the availability checks table
    // Implementation depends on availability check structure
    return null; // Placeholder
  } catch (error) {
    console.error(`Error getting availability for user ${userId}, project ${projectId}:`, error);
    return null;
  }
}

/**
 * Schedule notifications for shortlisted talent
 */
async function scheduleShortlistNotifications(
  shortlistData: ShortlistItem[], 
  project: any, 
  deadline?: string
): Promise<void> {
  console.log('📧 Scheduling shortlist notifications:', {
    projectId: project.id,
    projectTitle: project.title,
    talentCount: shortlistData.length,
    deadline,
    talentEmails: shortlistData.map(item => item.user.email)
  });

  // TODO: Implement actual notification system
  // - Email notifications to shortlisted talent
  // - Include project details and deadline
  // - Set up reminder notifications
  // - Integrate with notification service
}

// Export middleware-wrapped endpoints
export const clientShortlistingEndpoints = {
  // Create shortlist (client only)
  createShortlist: [
    requireAuth,
    requireRole('client', 'admin'),
    createShortlist
  ],

  // Update shortlist (client only)
  updateShortlist: [
    requireAuth,
    requireRole('client', 'admin'),
    updateShortlist
  ],

  // Get shortlist (client and admin access)
  getShortlist: [
    requireAuth,
    requireRole('client', 'admin'),
    getShortlist
  ]
};