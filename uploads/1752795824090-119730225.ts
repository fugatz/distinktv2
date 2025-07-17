import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, inArray, sql, desc } from 'drizzle-orm';
import { 
  projects, 
  creatorProjectMatches,
  users,
  creatorProfiles,
  adminActionLogs
} from './schema';
import { requireAuth, requireRole } from './auth-middleware';
import { WorkflowHelpers } from './workflow-state-machine';
import { z } from 'zod';

// Extended match type with curation fields (these will be added to DB)
interface CuratedMatch {
  id: number;
  creatorId: number;
  projectId: number;
  matchScore: number;
  tier?: 'gold' | 'silver' | 'bronze';
  adminNotes?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'on-hold';
  version?: number;
  approvalDate?: Date;
}

// Validation schemas
const curateMatchSchema = z.object({
  matchId: z.number(),
  tier: z.enum(['gold', 'silver', 'bronze']).optional(),
  adminNotes: z.string().max(1000).optional(),
  status: z.enum(['pending', 'approved', 'rejected', 'on-hold']).optional(),
  version: z.number().optional() // For optimistic concurrency control
});

const batchCurateSchema = z.object({
  matches: z.array(curateMatchSchema).min(1).max(100),
  reason: z.string().max(500).optional() // Reason for batch update
});

const approveMatchesSchema = z.object({
  matchIds: z.array(z.number()).min(1).max(100),
  notifyTalent: z.boolean().default(false)
});

/**
 * Update match tiers and admin notes in batch
 * PUT /api/projects/:id/matches/curate
 */
export async function curateMatches(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = batchCurateSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { matches, reason } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Extract match IDs
    const matchIds = matches.map(m => m.matchId);

    // Get existing matches for validation
    const existingMatches = await db
      .select()
      .from(creatorProjectMatches)
      .where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId)),
          inArray(creatorProjectMatches.id, matchIds)
        )
      );

    // Validate all matches exist and belong to the project
    if (existingMatches.length !== matchIds.length) {
      const foundIds = existingMatches.map(m => m.id);
      const missingIds = matchIds.filter(id => !foundIds.includes(id));
      return res.status(404).json({
        error: 'Some matches not found',
        missingIds
      });
    }

    // For now, we'll skip version checking since the field doesn't exist yet
    // In production, this would check for concurrent modifications

    // Perform batch update within transaction
    const updatedMatches = await db.transaction(async (tx) => {
      const results = [];
      const auditLogs: any[] = [];

      for (const updateMatch of matches) {
        const existing = existingMatches.find(m => m.id === updateMatch.matchId)!;
        const changes: Record<string, { old: any; new: any }> = {};

        // Build update object dynamically based on provided fields
        const updateData: any = {
          updatedAt: new Date()
        };

        // Track changes for audit log
        if (updateMatch.tier !== undefined) {
          updateData.tier = updateMatch.tier;
          changes.tier = { old: (existing as any).tier || null, new: updateMatch.tier };
        }
        if (updateMatch.adminNotes !== undefined) {
          updateData.adminNotes = updateMatch.adminNotes;
          changes.adminNotes = { old: (existing as any).adminNotes || null, new: updateMatch.adminNotes };
        }
        if (updateMatch.status !== undefined) {
          updateData.status = updateMatch.status;
          changes.status = { old: (existing as any).status || 'pending', new: updateMatch.status };
        }

        // Add version increment when field exists
        updateData.version = sql`COALESCE(version, 0) + 1`;

        // Only update if there are changes
        if (Object.keys(changes).length > 0) {
          // Update the match
          const [updated] = await tx
            .update(creatorProjectMatches)
            .set(updateData)
            .where(eq(creatorProjectMatches.id, updateMatch.matchId))
            .returning();

          results.push(updated);

          // Create audit log entry
          auditLogs.push({
            userId: req.user!.id,
            userEmail: req.user!.email,
            action: 'curate',
            resourceType: 'match',
            resourceId: updateMatch.matchId,
            projectId: parseInt(projectId),
            changes,
            reason,
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.headers['user-agent'] || 'Unknown'
          });
        }
      }

      // Insert audit logs
      if (auditLogs.length > 0) {
        await tx.insert(adminActionLogs).values(auditLogs);
      }

      return results;
    });

    // Update workflow state if needed
    if (updatedMatches.length > 0) {
      const [approvedCount] = await db
        .select({ count: sql<number>`count(*)` })
        .from(creatorProjectMatches)
        .where(
          and(
            eq(creatorProjectMatches.projectId, parseInt(projectId)),
            sql`status = 'approved'`
          )
        );

      // If we have approved matches and workflow is in matching_completed, move to admin_review
      const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
      if (workflowState.value === 'matching_completed' && approvedCount.count > 0) {
        await WorkflowHelpers.transitionTo(parseInt(projectId), 'admin_review');
      }
    }

    res.status(200).json({
      message: 'Matches curated successfully',
      updatedCount: updatedMatches.length,
      matches: updatedMatches
    });

  } catch (error) {
    console.error('Error curating matches:', error);
    res.status(500).json({
      error: 'Failed to curate matches',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Approve matches for client presentation
 * POST /api/projects/:id/matches/approve
 */
export async function approveMatches(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = approveMatchesSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { matchIds, notifyTalent } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get existing matches for validation
    const existingMatches = await db
      .select({
        match: creatorProjectMatches,
        creator: creatorProfiles
      })
      .from(creatorProjectMatches)
      .innerJoin(creatorProfiles, eq(creatorProjectMatches.creatorId, creatorProfiles.id))
      .where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId)),
          inArray(creatorProjectMatches.id, matchIds)
        )
      );

    // Validate all matches exist
    if (existingMatches.length !== matchIds.length) {
      const foundIds = existingMatches.map(m => m.match.id);
      const missingIds = matchIds.filter(id => !foundIds.includes(id));
      return res.status(404).json({
        error: 'Some matches not found',
        missingIds
      });
    }

    // Check if any matches are already approved
    const alreadyApproved = existingMatches.filter(m => 
      (m.match as any).status === 'approved'
    );

    if (alreadyApproved.length > 0) {
      return res.status(400).json({
        error: 'Some matches are already approved',
        approvedIds: alreadyApproved.map(m => m.match.id)
      });
    }

    // Perform approval within transaction
    const result = await db.transaction(async (tx) => {
      // Update matches to approved status
      const updated = await tx
        .update(creatorProjectMatches)
        .set({
          status: 'approved',
          approvalDate: new Date(),
          version: sql`COALESCE(version, 0) + 1`,
          updatedAt: new Date()
        })
        .where(
          and(
            eq(creatorProjectMatches.projectId, parseInt(projectId)),
            inArray(creatorProjectMatches.id, matchIds)
          )
        )
        .returning();

      // Create audit log entries
      const auditLogs = matchIds.map(matchId => ({
        userId: req.user!.id,
        userEmail: req.user!.email,
        action: 'approve' as const,
        resourceType: 'match' as const,
        resourceId: matchId,
        projectId: parseInt(projectId),
        changes: {
          status: { old: 'pending', new: 'approved' },
          approvalDate: { old: null, new: new Date() }
        },
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'] || 'Unknown'
      }));

      await tx.insert(adminActionLogs).values(auditLogs);

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
      if (workflowState.value === 'admin_review') {
        await WorkflowHelpers.transitionTo(parseInt(projectId), 'curation_completed');
      }

      // If notifyTalent is true, create notification tasks (to be implemented)
      if (notifyTalent) {
        // TODO: Implement talent notification system
        console.log('Talent notification requested for matches:', matchIds);
      }

      return updated;
    });

    res.status(200).json({
      message: 'Matches approved successfully',
      approvedCount: result.length,
      notifyTalent,
      matches: result
    });

  } catch (error) {
    console.error('Error approving matches:', error);
    res.status(500).json({
      error: 'Failed to approve matches',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get audit logs for admin actions
 * GET /api/admin/audit-logs
 */
export async function getAuditLogs(req: Request, res: Response) {
  try {
    const {
      projectId,
      userId,
      action,
      resourceType,
      startDate,
      endDate,
      limit = '50',
      offset = '0'
    } = req.query;

    // Build query conditions
    const conditions = [];

    if (projectId) {
      conditions.push(eq(adminActionLogs.projectId, parseInt(projectId as string)));
    }

    if (userId) {
      conditions.push(eq(adminActionLogs.userId, parseInt(userId as string)));
    }

    if (action) {
      conditions.push(eq(adminActionLogs.action, action as any));
    }

    if (resourceType) {
      conditions.push(eq(adminActionLogs.resourceType, resourceType as any));
    }

    if (startDate) {
      conditions.push(sql`${adminActionLogs.createdAt} >= ${new Date(startDate as string)}`);
    }

    if (endDate) {
      conditions.push(sql`${adminActionLogs.createdAt} <= ${new Date(endDate as string)}`);
    }

    // Build query
    let query = db
      .select({
        log: adminActionLogs,
        user: {
          id: users.id,
          email: users.email,
          name: users.name
        }
      })
      .from(adminActionLogs)
      .innerJoin(users, eq(adminActionLogs.userId, users.id));

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Get logs with pagination
    const logs = await query
      .orderBy(desc(adminActionLogs.createdAt))
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string));

    // Get total count
    const countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(adminActionLogs);
    
    if (conditions.length > 0) {
      countQuery.where(and(...conditions));
    }

    const [countResult] = await countQuery;
    const totalCount = countResult?.count || 0;

    res.status(200).json({
      logs: logs.map(({ log, user }) => ({
        ...log,
        userName: user.name,
        userEmail: user.email
      })),
      pagination: {
        total: totalCount,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        hasMore: parseInt(offset as string) + parseInt(limit as string) < totalCount
      }
    });

  } catch (error) {
    console.error('Error getting audit logs:', error);
    res.status(500).json({
      error: 'Failed to get audit logs',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

// Export middleware-wrapped endpoints
export const adminCurationEndpoints = {
  // Curate matches endpoint (admin only)
  curateMatches: [
    requireAuth,
    requireRole('admin'),
    curateMatches
  ],

  // Approve matches endpoint (admin only)
  approveMatches: [
    requireAuth,
    requireRole('admin'),
    approveMatches
  ],

  // Get audit logs endpoint (admin only)
  getAuditLogs: [
    requireAuth,
    requireRole('admin'),
    getAuditLogs
  ]
};