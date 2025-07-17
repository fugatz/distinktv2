import { Request, Response } from 'express';
import { db } from './db';
import { eq, and, inArray, sql } from 'drizzle-orm';
import { 
  projects, 
  creatorProjectMatches,
  creativeAvailabilityChecks,
  treatments,
  shortlists,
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
const selectWinnerSchema = z.object({
  treatmentId: z.number(),
  clientFeedback: z.string().max(2000).optional(),
  agreedRate: z.number().min(0).optional(), // In cents
  projectDeadline: z.string().optional(), // ISO date string
  contractTerms: z.string().max(5000).optional(),
  reasonForSelection: z.string().max(1000).optional()
});

const awardProjectSchema = z.object({
  winnerId: z.number(),
  clientFeedback: z.string().max(2000).optional(),
  agreedRate: z.number().min(0).optional(), // In cents
  projectDeadline: z.string().optional(), // ISO date string
  contractTerms: z.string().max(5000).optional(),
  reasonForSelection: z.string().max(1000).optional()
});

const getSelectionStatusSchema = z.object({
  includeAnalytics: z.boolean().default(false),
  includeRejectedTalent: z.boolean().default(false)
});

interface SelectionData {
  treatmentId: number;
  projectId: number;
  winnerId: number;
  winnerRole: UserRole;
  winnerName: string;
  winnerEmail: string;
  treatmentContent: string;
  clientFeedback?: string;
  agreedRate?: number;
  selectionDate: Date;
  rejectedTalent: {
    userId: number;
    name: string;
    email: string;
    role: UserRole;
    treatmentId?: number;
  }[];
}

/**
 * Select winning talent and treatment
 * PUT /api/treatments/:id/select
 */
export async function selectWinner(req: Request, res: Response) {
  try {
    const { id: treatmentId } = req.params;
    const validationResult = selectWinnerSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { 
      clientFeedback, 
      agreedRate, 
      projectDeadline, 
      contractTerms, 
      reasonForSelection 
    } = validationResult.data;

    // Get treatment with project and user information
    const [treatmentData] = await db
      .select({
        treatment: treatments,
        match: creatorProjectMatches,
        user: users,
        project: projects
      })
      .from(treatments)
      .innerJoin(creatorProjectMatches, eq(treatments.shortlistId, creatorProjectMatches.id))
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .innerJoin(projects, eq(creatorProjectMatches.projectId, projects.id))
      .where(eq(treatments.id, parseInt(treatmentId)));

    if (!treatmentData) {
      return res.status(404).json({ error: 'Treatment not found' });
    }

    // Verify user has client access to this project
    if (req.user!.role !== 'client' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Only clients can select winners' });
    }

    // Check if treatment is in a selectable state
    if (treatmentData.treatment.status !== 'submitted' && treatmentData.treatment.status !== 'approved') {
      return res.status(400).json({ 
        error: 'Treatment is not in a selectable state',
        currentStatus: treatmentData.treatment.status
      });
    }

    // Check if project already has a winner
    const [existingWinner] = await db
      .select()
      .from(creatorProjectMatches)
      .where(
        and(
          eq(creatorProjectMatches.projectId, treatmentData.project.id),
          eq(creatorProjectMatches.clientResponse, 'selected')
        )
      );

    if (existingWinner) {
      return res.status(400).json({ 
        error: 'Project already has a selected winner',
        winnerId: existingWinner.creatorId
      });
    }

    // Get all shortlisted talent for notifications
    const shortlistedTalent = await db
      .select({
        match: creatorProjectMatches,
        user: users,
        treatment: treatments
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .leftJoin(treatments, eq(creatorProjectMatches.id, treatments.shortlistId))
      .where(
        and(
          eq(creatorProjectMatches.projectId, treatmentData.project.id),
          eq(creatorProjectMatches.clientResponse, 'shortlisted')
        )
      );

    // Perform selection within transaction
    const selectionResult = await db.transaction(async (tx) => {
      // Mark the selected treatment as winner
      const [selectedTreatment] = await tx
        .update(treatments)
        .set({
          status: 'selected',
          feedback: clientFeedback,
          reviewedByClient: true,
          reviewDate: new Date(),
          updatedAt: new Date()
        })
        .where(eq(treatments.id, parseInt(treatmentId)))
        .returning();

      // Update the winning creator's match status
      const [winnerMatch] = await tx
        .update(creatorProjectMatches)
        .set({
          clientResponse: 'selected',
          matchStatus: 'selected',
          agreedRate: agreedRate || null,
          finalOutcome: 'hired',
          clientFeedback: clientFeedback || null,
          selectionDate: new Date(),
          updatedAt: new Date()
        })
        .where(eq(creatorProjectMatches.id, treatmentData.match.id))
        .returning();

      // Update shortlists table if using legacy structure
      await tx
        .update(shortlists)
        .set({
          selected: true,
          isWinner: true,
          selectionDate: new Date(),
          notifiedOfSelection: false // Will be set to true after notification
        })
        .where(
          and(
            eq(shortlists.projectId, treatmentData.project.id),
            eq(shortlists.directorId, treatmentData.match.creatorId)
          )
        );

      // Update rejected talent
      const rejectedTalentIds = shortlistedTalent
        .filter(item => item.match.creatorId !== treatmentData.match.creatorId)
        .map(item => item.match.id);

      if (rejectedTalentIds.length > 0) {
        await tx
          .update(creatorProjectMatches)
          .set({
            finalOutcome: 'not_selected',
            clientFeedback: 'Thank you for your submission. We have selected another candidate.',
            selectionDate: new Date(),
            updatedAt: new Date()
          })
          .where(inArray(creatorProjectMatches.id, rejectedTalentIds));

        // Update rejected treatments
        const rejectedTreatmentIds = shortlistedTalent
          .filter(item => item.match.creatorId !== treatmentData.match.creatorId && item.treatment)
          .map(item => item.treatment!.id);

        if (rejectedTreatmentIds.length > 0) {
          await tx
            .update(treatments)
            .set({
              status: 'not_selected',
              feedback: 'Thank you for your submission. We have selected another candidate.',
              reviewedByClient: true,
              reviewDate: new Date(),
              updatedAt: new Date()
            })
            .where(inArray(treatments.id, rejectedTreatmentIds));
        }
      }

      // Update project with winner information
      await tx
        .update(projects)
        .set({
          status: 'winner_selected',
          winnerSelectedDate: new Date(),
          awardDate: new Date(),
          finalOutcome: 'awarded',
          clientFeedback: clientFeedback || null,
          updatedAt: new Date()
        })
        .where(eq(projects.id, treatmentData.project.id));

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(treatmentData.project.id);
      if (workflowState.value === 'treatments_received' || workflowState.value === 'client_review') {
        await WorkflowHelpers.transitionTo(treatmentData.project.id, 'winner_selected');
      }

      return {
        selectedTreatment,
        winnerMatch,
        rejectedCount: rejectedTalentIds.length
      };
    });

    // Prepare selection data for notifications
    const selectionData: SelectionData = {
      treatmentId: parseInt(treatmentId),
      projectId: treatmentData.project.id,
      winnerId: treatmentData.match.creatorId,
      winnerRole: treatmentData.match.role,
      winnerName: treatmentData.user.name,
      winnerEmail: treatmentData.user.email,
      treatmentContent: treatmentData.treatment.content,
      clientFeedback,
      agreedRate,
      selectionDate: new Date(),
      rejectedTalent: shortlistedTalent
        .filter(item => item.match.creatorId !== treatmentData.match.creatorId)
        .map(item => ({
          userId: item.match.creatorId,
          name: item.user.name,
          email: item.user.email,
          role: item.match.role,
          treatmentId: item.treatment?.id
        }))
    };

    // Send notifications (async to not block response)
    await notifySelectionOutcome(selectionData, treatmentData.project);

    res.status(200).json({
      message: 'Winner selected successfully',
      selection: {
        treatmentId: parseInt(treatmentId),
        projectId: treatmentData.project.id,
        winnerId: treatmentData.match.creatorId,
        winnerName: treatmentData.user.name,
        winnerRole: treatmentData.match.role,
        agreedRate: agreedRate,
        selectionDate: selectionResult.selectedTreatment.reviewDate,
        clientFeedback: clientFeedback
      },
      projectStatus: 'winner_selected',
      rejectedCount: selectionResult.rejectedCount
    });

  } catch (error) {
    console.error('Error selecting winner:', error);
    res.status(500).json({
      error: 'Failed to select winner',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Award project to selected talent (final step)
 * POST /api/projects/:id/award
 */
export async function awardProject(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = awardProjectSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.flatten()
      });
    }

    const { 
      winnerId, 
      clientFeedback, 
      agreedRate, 
      projectDeadline, 
      contractTerms, 
      reasonForSelection 
    } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Verify user has client access to this project
    if (req.user!.role !== 'client' && req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Only clients can award projects' });
    }

    // Get winner information
    const [winnerMatch] = await db
      .select({
        match: creatorProjectMatches,
        user: users
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .where(
        and(
          eq(creatorProjectMatches.projectId, parseInt(projectId)),
          eq(creatorProjectMatches.creatorId, winnerId),
          eq(creatorProjectMatches.clientResponse, 'selected')
        )
      );

    if (!winnerMatch) {
      return res.status(404).json({ 
        error: 'Winner not found or not selected for this project',
        winnerId
      });
    }

    // Award project within transaction
    const awardResult = await db.transaction(async (tx) => {
      // Update the winner's match status to contracted
      const [updatedMatch] = await tx
        .update(creatorProjectMatches)
        .set({
          matchStatus: 'contracted',
          agreedRate: agreedRate || winnerMatch.match.agreedRate,
          finalOutcome: 'contracted',
          clientFeedback: clientFeedback || winnerMatch.match.clientFeedback,
          contractTerms: contractTerms || null,
          awardDate: new Date(),
          updatedAt: new Date()
        })
        .where(
          and(
            eq(creatorProjectMatches.projectId, parseInt(projectId)),
            eq(creatorProjectMatches.creatorId, winnerId)
          )
        )
        .returning();

      // Update availability check
      await tx
        .update(creativeAvailabilityChecks)
        .set({
          finalOutcome: 'hired',
          agreedRate: agreedRate || null,
          updatedAt: new Date()
        })
        .where(
          and(
            eq(creativeAvailabilityChecks.projectId, parseInt(projectId)),
            eq(creativeAvailabilityChecks.userId, winnerId)
          )
        );

      // Update shortlists table
      await tx
        .update(shortlists)
        .set({
          notifiedOfSelection: true,
          commitmentConfirmed: true,
          commitmentDate: new Date()
        })
        .where(
          and(
            eq(shortlists.projectId, parseInt(projectId)),
            eq(shortlists.directorId, winnerId)
          )
        );

      // Update project to awarded status
      await tx
        .update(projects)
        .set({
          status: 'awarded',
          awardDate: new Date(),
          finalOutcome: 'completed',
          projectCompletedDate: new Date(),
          clientFeedback: clientFeedback || project.clientFeedback,
          updatedAt: new Date()
        })
        .where(eq(projects.id, parseInt(projectId)));

      // Update workflow state
      const workflowState = WorkflowHelpers.getCurrentState(parseInt(projectId));
      if (workflowState.value === 'winner_selected') {
        await WorkflowHelpers.transitionTo(parseInt(projectId), 'project_awarded');
      }

      return updatedMatch;
    });

    // Send award notification
    await notifyProjectAward(awardResult, winnerMatch.user, project, {
      agreedRate: agreedRate || winnerMatch.match.agreedRate,
      projectDeadline: projectDeadline ? new Date(projectDeadline) : null,
      contractTerms,
      reasonForSelection
    });

    res.status(200).json({
      message: 'Project awarded successfully',
      award: {
        projectId: parseInt(projectId),
        projectTitle: project.title,
        winnerId: winnerId,
        winnerName: winnerMatch.user.name,
        winnerRole: winnerMatch.match.role,
        agreedRate: agreedRate || winnerMatch.match.agreedRate,
        awardDate: awardResult.awardDate,
        contractTerms: contractTerms,
        clientFeedback: clientFeedback
      },
      projectStatus: 'awarded'
    });

  } catch (error) {
    console.error('Error awarding project:', error);
    res.status(500).json({
      error: 'Failed to award project',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get selection status for a project
 * GET /api/projects/:id/selection
 */
export async function getSelectionStatus(req: Request, res: Response) {
  try {
    const { id: projectId } = req.params;
    const validationResult = getSelectionStatusSchema.safeParse(req.query);

    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid query parameters',
        details: validationResult.error.flatten()
      });
    }

    const { includeAnalytics, includeRejectedTalent } = validationResult.data;

    // Verify project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get selection information
    const selectionData = await db
      .select({
        match: creatorProjectMatches,
        user: users,
        treatment: treatments
      })
      .from(creatorProjectMatches)
      .innerJoin(users, eq(creatorProjectMatches.creatorId, users.id))
      .leftJoin(treatments, eq(creatorProjectMatches.id, treatments.shortlistId))
      .where(eq(creatorProjectMatches.projectId, parseInt(projectId)))
      .orderBy(sql`CASE WHEN ${creatorProjectMatches.clientResponse} = 'selected' THEN 0 ELSE 1 END`);

    // Find the winner
    const winner = selectionData.find(item => item.match.clientResponse === 'selected');
    
    // Get shortlisted talent
    const shortlistedTalent = selectionData.filter(item => 
      item.match.clientResponse === 'shortlisted' || item.match.clientResponse === 'selected'
    );

    // Calculate analytics if requested
    let analytics = null;
    if (includeAnalytics) {
      const totalShortlisted = shortlistedTalent.length;
      const treatmentsSubmitted = selectionData.filter(item => item.treatment?.status).length;
      const avgMatchScore = shortlistedTalent.length > 0 ? 
        shortlistedTalent.reduce((sum, item) => sum + item.match.matchScore, 0) / shortlistedTalent.length : 0;

      analytics = {
        totalShortlisted,
        treatmentsSubmitted,
        selectionRate: totalShortlisted > 0 ? (winner ? 1 : 0) / totalShortlisted : 0,
        avgMatchScore,
        timeToSelection: winner && project.clientShortlistDate ? 
          new Date().getTime() - project.clientShortlistDate.getTime() : null,
        roleDistribution: shortlistedTalent.reduce((dist, item) => {
          dist[item.match.role] = (dist[item.match.role] || 0) + 1;
          return dist;
        }, {} as Record<string, number>)
      };
    }

    const response: any = {
      projectId: parseInt(projectId),
      projectTitle: project.title,
      projectStatus: project.status,
      hasWinner: !!winner,
      selection: winner ? {
        winnerId: winner.match.creatorId,
        winnerName: winner.user.name,
        winnerRole: winner.match.role,
        winnerEmail: winner.user.email,
        treatmentId: winner.treatment?.id,
        agreedRate: winner.match.agreedRate,
        selectionDate: winner.match.selectionDate,
        awardDate: winner.match.awardDate,
        clientFeedback: winner.match.clientFeedback,
        contractTerms: winner.match.contractTerms,
        finalOutcome: winner.match.finalOutcome
      } : null,
      shortlistedCount: shortlistedTalent.length,
      treatmentsSubmitted: selectionData.filter(item => item.treatment?.status).length
    };

    if (includeRejectedTalent) {
      response.rejectedTalent = selectionData
        .filter(item => item.match.finalOutcome === 'not_selected')
        .map(item => ({
          userId: item.match.creatorId,
          name: item.user.name,
          role: item.match.role,
          treatmentId: item.treatment?.id,
          rejectionDate: item.match.selectionDate
        }));
    }

    if (analytics) {
      response.analytics = analytics;
    }

    res.status(200).json(response);

  } catch (error) {
    console.error('Error getting selection status:', error);
    res.status(500).json({
      error: 'Failed to get selection status',
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Notify about selection outcome
 */
async function notifySelectionOutcome(
  selectionData: SelectionData,
  project: any
): Promise<void> {
  console.log('📧 Notifying about selection outcome:', {
    projectId: selectionData.projectId,
    projectTitle: project.title,
    winnerId: selectionData.winnerId,
    winnerName: selectionData.winnerName,
    winnerRole: selectionData.winnerRole,
    rejectedCount: selectionData.rejectedTalent.length,
    selectionDate: selectionData.selectionDate
  });

  // TODO: Implement selection notifications
  // - Email winner with congratulations and next steps
  // - Email rejected talent with appreciation message
  // - Include project details and timeline
  // - Set up contract/agreement process for winner
  // - Update dashboard notifications
}

/**
 * Notify about project award
 */
async function notifyProjectAward(
  awardData: any,
  winner: any,
  project: any,
  details: any
): Promise<void> {
  console.log('📧 Notifying about project award:', {
    projectId: project.id,
    projectTitle: project.title,
    winnerId: winner.id,
    winnerName: winner.name,
    agreedRate: details.agreedRate,
    awardDate: awardData.awardDate,
    contractTerms: details.contractTerms
  });

  // TODO: Implement award notifications
  // - Email winner with contract details
  // - Include project timeline and deliverables
  // - Set up project management/tracking
  // - Client confirmation notification
  // - Legal/contract team notification
}

// Export middleware-wrapped endpoints
export const selectionAwardEndpoints = {
  // Select winner (client only)
  selectWinner: [
    requireAuth,
    requireRole('client', 'admin'),
    selectWinner
  ],

  // Award project (client only)
  awardProject: [
    requireAuth,
    requireRole('client', 'admin'),
    awardProject
  ],

  // Get selection status (client and admin)
  getSelectionStatus: [
    requireAuth,
    requireRole('client', 'admin'),
    getSelectionStatus
  ]
};