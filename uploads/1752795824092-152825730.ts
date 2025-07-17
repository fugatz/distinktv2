import { Request, Response } from 'express';
import { db } from './db';
import { eq, and } from 'drizzle-orm';
import { projects, availabilityChecks, creatorProjectMatches, treatments } from './schema';
import { WorkflowHelpers } from './workflow-state-machine';

/**
 * Initiate the AI matching process for a project
 * This starts the workflow state machine
 */
export async function initiateAIMatching(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { adminId } = req.body;

    if (!projectId || !adminId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and adminId" 
      });
    }

    // Check if project exists
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, parseInt(projectId)));

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    // Initiate workflow
    const newState = await WorkflowHelpers.initiateMatching(parseInt(projectId), adminId);

    res.status(200).json({
      message: "AI matching initiated successfully",
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error initiating AI matching:", error);
    res.status(500).json({ 
      error: "An error occurred while initiating AI matching",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Complete the matching phase and move to admin review
 */
export async function completeMatchingPhase(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { matchCount } = req.body;

    if (!projectId || matchCount === undefined) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and matchCount" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.completeMatching(parseInt(projectId), matchCount);

    res.status(200).json({
      message: "Matching phase completed successfully",
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error completing matching phase:", error);
    res.status(500).json({ 
      error: "An error occurred while completing matching phase",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Complete admin review and move to curation
 */
export async function completeAdminReview(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { approvedMatches } = req.body;

    if (!projectId || !Array.isArray(approvedMatches)) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and approvedMatches (array)" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.completeAdminReview(parseInt(projectId), approvedMatches);

    res.status(200).json({
      message: "Admin review completed successfully",
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error completing admin review:", error);
    res.status(500).json({ 
      error: "An error occurred while completing admin review",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Create availability checks for approved matches
 */
export async function createAvailabilityChecks(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { talentIds, responseDeadline } = req.body;

    if (!projectId || !Array.isArray(talentIds)) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and talentIds (array)" 
      });
    }

    // Create availability check records
    const availabilityCheckData = talentIds.map(talentId => ({
      projectId: parseInt(projectId),
      directorId: talentId, // Note: This field handles all talent types in the schema
      status: 'pending',
      message: 'We have an exciting project opportunity for you',
      responseDeadline: responseDeadline ? new Date(responseDeadline) : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      emailSentAt: new Date(),
      createdAt: new Date()
    }));

    await db.insert(availabilityChecks).values(availabilityCheckData);

    // Complete the availability check creation in workflow
    const newState = await WorkflowHelpers.completeAvailabilityCheck(parseInt(projectId), talentIds.length);

    res.status(200).json({
      message: "Availability checks created successfully",
      checksCreated: talentIds.length,
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error creating availability checks:", error);
    res.status(500).json({ 
      error: "An error occurred while creating availability checks",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Complete client review and create shortlist
 */
export async function completeClientReview(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { shortlistedIds } = req.body;

    if (!projectId || !Array.isArray(shortlistedIds)) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and shortlistedIds (array)" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.completeClientReview(parseInt(projectId), shortlistedIds);

    res.status(200).json({
      message: "Client review completed successfully",
      shortlistedCount: shortlistedIds.length,
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error completing client review:", error);
    res.status(500).json({ 
      error: "An error occurred while completing client review",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Notify shortlisted talent
 */
export async function notifyShortlistedTalent(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.notifyShortlist(parseInt(projectId));

    res.status(200).json({
      message: "Shortlisted talent notified successfully",
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error notifying shortlisted talent:", error);
    res.status(500).json({ 
      error: "An error occurred while notifying shortlisted talent",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Mark treatments as ready for review
 */
export async function markTreatmentsReady(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Check if all treatments are submitted
    const submittedTreatments = await db
      .select()
      .from(treatments)
      .where(
        and(
          eq(treatments.projectId, parseInt(projectId)),
          eq(treatments.status, 'submitted')
        )
      );

    // Execute workflow transition
    const newState = await WorkflowHelpers.markTreatmentsReady(parseInt(projectId));

    res.status(200).json({
      message: "Treatments marked as ready for review",
      submittedCount: submittedTreatments.length,
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error marking treatments as ready:", error);
    res.status(500).json({ 
      error: "An error occurred while marking treatments as ready",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Start the selection process
 */
export async function startSelectionProcess(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.startSelection(parseInt(projectId));

    res.status(200).json({
      message: "Selection process started successfully",
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error starting selection process:", error);
    res.status(500).json({ 
      error: "An error occurred while starting selection process",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Select winning talent
 */
export async function selectWinningTalent(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { winnerId } = req.body;

    if (!projectId || !winnerId) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and winnerId" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.selectWinner(parseInt(projectId), winnerId);

    res.status(200).json({
      message: "Winner selected successfully",
      winnerId,
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error selecting winner:", error);
    res.status(500).json({ 
      error: "An error occurred while selecting winner",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Award project to selected talent
 */
export async function awardProject(req: Request, res: Response) {
  try {
    const { projectId } = req.params;
    const { awardedTo } = req.body;

    if (!projectId || !awardedTo) {
      return res.status(400).json({ 
        error: "Missing required parameters: projectId and awardedTo" 
      });
    }

    // Execute workflow transition
    const newState = await WorkflowHelpers.awardProject(parseInt(projectId), awardedTo);

    res.status(200).json({
      message: "Project awarded successfully",
      awardedTo,
      workflowState: newState.value,
      context: newState.context
    });
  } catch (error) {
    console.error("Error awarding project:", error);
    res.status(500).json({ 
      error: "An error occurred while awarding project",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}

/**
 * Get current workflow state for a project
 */
export async function getWorkflowState(req: Request, res: Response) {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({ 
        error: "Missing required parameter: projectId" 
      });
    }

    const currentState = WorkflowHelpers.getCurrentState(parseInt(projectId));

    res.status(200).json({
      projectId: parseInt(projectId),
      currentState: currentState.value,
      context: currentState.context,
      canTransition: {
        initiateMatching: currentState.can({ type: 'INITIATE_MATCHING', projectId: parseInt(projectId), adminId: 1 }),
        completeMatching: currentState.can({ type: 'MATCHING_COMPLETE', projectId: parseInt(projectId), matchCount: 0 }),
        completeAdminReview: currentState.can({ type: 'ADMIN_REVIEW_COMPLETE', projectId: parseInt(projectId), approvedMatches: [] }),
        startAvailabilityCheck: currentState.can({ type: 'START_AVAILABILITY_CHECK', projectId: parseInt(projectId) }),
        completeAvailabilityCheck: currentState.can({ type: 'AVAILABILITY_CHECK_COMPLETE', projectId: parseInt(projectId), responseCount: 0 }),
        completeClientReview: currentState.can({ type: 'CLIENT_REVIEW_COMPLETE', projectId: parseInt(projectId), shortlistedIds: [] }),
        notifyShortlist: currentState.can({ type: 'SHORTLIST_NOTIFIED', projectId: parseInt(projectId) }),
        markTreatmentsReady: currentState.can({ type: 'TREATMENTS_READY', projectId: parseInt(projectId) }),
        startSelection: currentState.can({ type: 'START_SELECTION', projectId: parseInt(projectId) }),
        selectWinner: currentState.can({ type: 'WINNER_SELECTED', projectId: parseInt(projectId), winnerId: 1 }),
        awardProject: currentState.can({ type: 'PROJECT_AWARDED', projectId: parseInt(projectId), awardedTo: 1 })
      }
    });
  } catch (error) {
    console.error("Error getting workflow state:", error);
    res.status(500).json({ 
      error: "An error occurred while getting workflow state",
      details: error instanceof Error ? error.message : String(error)
    });
  }
}