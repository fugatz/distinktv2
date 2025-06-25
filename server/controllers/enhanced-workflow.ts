/**
 * Enhanced Workflow Controllers
 * 
 * API controllers for the improved talent matching workflow.
 * Integrates with existing email service for notifications.
 */

import { Request, Response } from 'express';
import { enhancedWorkflowService, WORKFLOW_PHASES } from '../services/enhanced-workflow';
import { storage } from '../storage';
import { z } from 'zod';

// Request validation schemas
const progressPhaseSchema = z.object({
  currentPhase: z.string(),
  notes: z.string().optional(),
  adminId: z.number().optional()
});

const talentResponseSchema = z.object({
  interestStatus: z.enum(['interested', 'not_interested', 'maybe']),
  availabilityStatus: z.enum(['available', 'unavailable', 'partial']),
  availableFrom: z.string().optional().transform(val => val ? new Date(val) : undefined),
  availableTo: z.string().optional().transform(val => val ? new Date(val) : undefined),
  rateQuote: z.number().optional(),
  additionalNotes: z.string().optional()
});

const clientSelectionSchema = z.object({
  talentId: z.number(),
  talentRole: z.string(),
  status: z.enum(['selected', 'rejected', 'winner']),
  clientRating: z.number().min(1).max(5).optional(),
  clientFeedback: z.string().optional(),
  selectionReason: z.string().optional(),
  rejectionReason: z.string().optional()
});

/**
 * Initialize workflow for a new project
 */
export async function initializeProjectWorkflow(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    // Check if project exists
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    // Check if workflow already initialized
    const existingWorkflow = await enhancedWorkflowService.getProjectWorkflowStatus(projectId);
    if (existingWorkflow.phases.length > 0) {
      return res.status(400).json({ error: 'Workflow already initialized for this project' });
    }
    
    // Initialize workflow phases
    const phases = await enhancedWorkflowService.initializeProjectWorkflow(
      projectId, 
      req.user?.id // Current admin user
    );
    
    res.json({ 
      message: 'Workflow initialized successfully',
      phases,
      currentPhase: phases.find(p => p.status === 'in_progress')
    });
    
  } catch (error) {
    console.error('Error initializing workflow:', error);
    res.status(500).json({ error: 'Failed to initialize workflow' });
  }
}

/**
 * Get workflow status for a project
 */
export async function getWorkflowStatus(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    const workflowStatus = await enhancedWorkflowService.getProjectWorkflowStatus(projectId);
    
    res.json(workflowStatus);
    
  } catch (error) {
    console.error('Error getting workflow status:', error);
    res.status(500).json({ error: 'Failed to get workflow status' });
  }
}

/**
 * Progress to next workflow phase
 */
export async function progressToNextPhase(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    const validatedData = progressPhaseSchema.parse(req.body);
    
    // Progress to next phase
    const nextPhase = await enhancedWorkflowService.progressToNextPhase(
      projectId, 
      validatedData.currentPhase,
      validatedData.adminId || req.user?.id
    );
    
    if (!nextPhase) {
      return res.json({ message: 'Workflow completed - no next phase' });
    }
    
    // Send notifications based on the new phase
    await sendPhaseNotifications(projectId, nextPhase.phase);
    
    res.json({ 
      message: `Progressed to ${nextPhase.phase}`,
      nextPhase,
      workflowStatus: await enhancedWorkflowService.getProjectWorkflowStatus(projectId)
    });
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    console.error('Error progressing workflow:', error);
    res.status(500).json({ error: 'Failed to progress workflow' });
  }
}

/**
 * Send talent interest invitations (enhanced availability check)
 */
export async function sendTalentInvitations(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    const { talentIds, responseDeadlineHours = 72 } = req.body;
    
    if (!Array.isArray(talentIds)) {
      return res.status(400).json({ error: 'talentIds must be an array' });
    }
    
    const project = await storage.getProject(projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }
    
    const responseDeadline = new Date();
    responseDeadline.setHours(responseDeadline.getHours() + responseDeadlineHours);
    
    const interests = [];
    
    for (const talentId of talentIds) {
      // Create talent interest record
      const interest = await enhancedWorkflowService.createTalentInterest({
        projectId,
        talentId,
        talentRole: 'director', // Default, could be expanded
        responseDeadline
      });
      
      // Create notification record
      await enhancedWorkflowService.createProcessNotification({
        projectId,
        recipientId: talentId,
        recipientType: 'talent',
        notificationType: 'availability_request',
        subject: `New Project Opportunity: ${project.title}`,
        content: `You've been invited to participate in "${project.title}". Please confirm your interest and availability.`,
        emailTemplate: 'project-invitation',
        responseDeadline
      });
      
      interests.push(interest);
    }
    
    // TODO: Integrate with existing email service to send actual emails
    // This would use the enhanced email service that's already in place
    
    res.json({
      message: `Sent invitations to ${talentIds.length} talent`,
      interests,
      responseDeadline
    });
    
  } catch (error) {
    console.error('Error sending talent invitations:', error);
    res.status(500).json({ error: 'Failed to send talent invitations' });
  }
}

/**
 * Record talent response to invitation
 */
export async function recordTalentResponse(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    const talentId = parseInt(req.params.talentId);
    
    if (isNaN(projectId) || isNaN(talentId)) {
      return res.status(400).json({ error: 'Invalid project or talent ID' });
    }
    
    const responseData = talentResponseSchema.parse(req.body);
    
    // Update talent interest
    const updatedInterest = await enhancedWorkflowService.updateTalentResponse(
      projectId, 
      talentId, 
      responseData
    );
    
    if (!updatedInterest) {
      return res.status(404).json({ error: 'Talent invitation not found' });
    }
    
    // Create notification for admin
    const project = await storage.getProject(projectId);
    const talent = await storage.getUserById(talentId);
    
    if (project && talent) {
      await enhancedWorkflowService.createProcessNotification({
        projectId,
        recipientId: project.clientId, // Notify client
        recipientType: 'client',
        notificationType: 'talent_response',
        subject: `Talent Response: ${project.title}`,
        content: `${talent.name} has responded to your project invitation with status: ${responseData.interestStatus}`,
        emailTemplate: 'project-update'
      });
    }
    
    res.json({
      message: 'Response recorded successfully',
      updatedInterest
    });
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid response data', details: error.errors });
    }
    console.error('Error recording talent response:', error);
    res.status(500).json({ error: 'Failed to record talent response' });
  }
}

/**
 * Record client selection/feedback
 */
export async function recordClientSelection(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    const selectionData = clientSelectionSchema.parse(req.body);
    
    // Create or update client selection
    const selection = await enhancedWorkflowService.createClientSelection({
      projectId,
      talentId: selectionData.talentId,
      talentRole: selectionData.talentRole,
      selectionPhase: 'shortlist' // Could be expanded to 'pitch', 'final'
    });
    
    // Update with client feedback
    await enhancedWorkflowService.updateClientSelection(
      projectId,
      selectionData.talentId,
      {
        status: selectionData.status,
        clientRating: selectionData.clientRating,
        clientFeedback: selectionData.clientFeedback,
        selectionReason: selectionData.selectionReason,
        rejectionReason: selectionData.rejectionReason
      }
    );
    
    // Send notification to talent
    const talent = await storage.getUserById(selectionData.talentId);
    const project = await storage.getProject(projectId);
    
    if (talent && project) {
      await enhancedWorkflowService.createProcessNotification({
        projectId,
        recipientId: selectionData.talentId,
        recipientType: 'talent',
        notificationType: selectionData.status === 'winner' ? 'project_awarded' : 'selection_update',
        subject: `Project Update: ${project.title}`,
        content: selectionData.status === 'winner' 
          ? `Congratulations! You've been selected for "${project.title}"`
          : `Thank you for your interest in "${project.title}". ${selectionData.rejectionReason || 'The client has made their selection.'}`,
        emailTemplate: 'project-update'
      });
    }
    
    res.json({
      message: 'Client selection recorded successfully',
      selection
    });
    
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid selection data', details: error.errors });
    }
    console.error('Error recording client selection:', error);
    res.status(500).json({ error: 'Failed to record client selection' });
  }
}

/**
 * Get process analytics for a project
 */
export async function getProcessAnalytics(req: Request, res: Response) {
  try {
    const projectId = parseInt(req.params.projectId);
    
    if (isNaN(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }
    
    const analytics = await enhancedWorkflowService.getProcessAnalytics(projectId);
    const workflowStatus = await enhancedWorkflowService.getProjectWorkflowStatus(projectId);
    const talentInterests = await enhancedWorkflowService.getTalentInterests(projectId);
    const clientSelections = await enhancedWorkflowService.getClientSelections(projectId);
    
    res.json({
      workflowStatus,
      processMetrics: analytics,
      talentInterests,
      clientSelections,
      summary: {
        totalTalentInvited: talentInterests.length,
        talentResponseRate: talentInterests.filter(t => t.responseDate).length / talentInterests.length * 100,
        averageResponseTime: calculateAverageResponseTime(talentInterests),
        clientSelectionsCount: clientSelections.length
      }
    });
    
  } catch (error) {
    console.error('Error getting process analytics:', error);
    res.status(500).json({ error: 'Failed to get process analytics' });
  }
}

/**
 * Helper function to send notifications based on workflow phase
 */
async function sendPhaseNotifications(projectId: number, phase: string) {
  const project = await storage.getProject(projectId);
  if (!project) return;
  
  switch (phase) {
    case WORKFLOW_PHASES.AI_MATCHING:
      // Notify admin that AI matching is ready
      await enhancedWorkflowService.createProcessNotification({
        projectId,
        recipientId: project.clientId,
        recipientType: 'admin',
        notificationType: 'phase_started',
        subject: `AI Matching Started: ${project.title}`,
        content: 'AI matching has begun for your project. You will be notified when matches are ready for review.',
        emailTemplate: 'project-update'
      });
      break;
      
    case WORKFLOW_PHASES.CLIENT_REVIEW:
      // Notify client that shortlist is ready
      await enhancedWorkflowService.createProcessNotification({
        projectId,
        recipientId: project.clientId,
        recipientType: 'client',
        notificationType: 'shortlist_ready',
        subject: `Talent Shortlist Ready: ${project.title}`,
        content: 'Your talent shortlist is ready for review. Please log in to view and select your preferred candidates.',
        emailTemplate: 'project-update'
      });
      break;
  }
}

/**
 * Helper function to calculate average response time
 */
function calculateAverageResponseTime(interests: any[]): number {
  const responded = interests.filter(i => i.invitationSentAt && i.responseDate);
  if (responded.length === 0) return 0;
  
  const totalHours = responded.reduce((sum, interest) => {
    const sent = new Date(interest.invitationSentAt);
    const responded = new Date(interest.responseDate);
    const hours = (responded.getTime() - sent.getTime()) / (1000 * 60 * 60);
    return sum + hours;
  }, 0);
  
  return totalHours / responded.length;
}