/**
 * Enhanced Workflow Management Service
 * 
 * Implements the improved talent matching workflow while preserving existing functionality.
 * Works alongside existing availability_checks and shortlists tables.
 */

import { db } from '../storage';
import { eq, and, gte, lte, isNull, desc, asc } from 'drizzle-orm';
import { 
  workflowPhases, 
  processNotifications, 
  talentInterests, 
  clientSelections, 
  processMetrics,
  projects,
  users,
  type WorkflowPhase,
  type ProcessNotification,
  type TalentInterest,
  type ClientSelection,
  type ProcessMetric
} from '../../shared/schema';

// Workflow phase definitions matching the proposed enhancement
export const WORKFLOW_PHASES = {
  BRIEF_REVIEW: 'brief_review',
  AI_MATCHING: 'ai_matching', 
  ADMIN_CURATION: 'admin_curation',
  AVAILABILITY_CHECK: 'availability_check',
  CLIENT_REVIEW: 'client_review',
  SELECTION: 'selection',
  CONTRACTING: 'contracting'
} as const;

export const PHASE_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  SKIPPED: 'skipped'
} as const;

// SLA targets in minutes for each phase
export const PHASE_SLA_TARGETS = {
  [WORKFLOW_PHASES.BRIEF_REVIEW]: 1440, // 24 hours
  [WORKFLOW_PHASES.AI_MATCHING]: 60,    // 1 hour
  [WORKFLOW_PHASES.ADMIN_CURATION]: 480, // 8 hours
  [WORKFLOW_PHASES.AVAILABILITY_CHECK]: 4320, // 72 hours
  [WORKFLOW_PHASES.CLIENT_REVIEW]: 2880, // 48 hours
  [WORKFLOW_PHASES.SELECTION]: 1440,    // 24 hours
  [WORKFLOW_PHASES.CONTRACTING]: 2880   // 48 hours
};

export class EnhancedWorkflowService {
  
  /**
   * Initialize workflow phases for a new project
   */
  async initializeProjectWorkflow(projectId: number, assignedAdminId?: number): Promise<WorkflowPhase[]> {
    const phases = Object.values(WORKFLOW_PHASES);
    const workflowPhases: WorkflowPhase[] = [];
    
    for (const phase of phases) {
      const workflowPhase = await db.insert(workflowPhases).values({
        projectId,
        phase,
        status: phase === WORKFLOW_PHASES.BRIEF_REVIEW ? PHASE_STATUS.IN_PROGRESS : PHASE_STATUS.PENDING,
        startedAt: phase === WORKFLOW_PHASES.BRIEF_REVIEW ? new Date() : null,
        assignedTo: assignedAdminId || null,
        metadata: {}
      }).returning().then(rows => rows[0]);
      
      workflowPhases.push(workflowPhase);
    }
    
    // Create initial process metric tracking
    await this.startPhaseTracking(projectId, WORKFLOW_PHASES.BRIEF_REVIEW);
    
    return workflowPhases;
  }
  
  /**
   * Progress to the next workflow phase
   */
  async progressToNextPhase(projectId: number, currentPhase: string, adminId?: number): Promise<WorkflowPhase | null> {
    // Mark current phase as completed
    await this.completePhase(projectId, currentPhase);
    
    // Get next phase
    const phaseOrder = Object.values(WORKFLOW_PHASES);
    const currentIndex = phaseOrder.indexOf(currentPhase as any);
    
    if (currentIndex === -1 || currentIndex === phaseOrder.length - 1) {
      return null; // No next phase
    }
    
    const nextPhase = phaseOrder[currentIndex + 1];
    
    // Start next phase
    const [updatedPhase] = await db.update(workflowPhases)
      .set({
        status: PHASE_STATUS.IN_PROGRESS,
        startedAt: new Date(),
        assignedTo: adminId || null,
        updatedAt: new Date()
      })
      .where(and(
        eq(workflowPhases.projectId, projectId),
        eq(workflowPhases.phase, nextPhase)
      ))
      .returning();
    
    // Start tracking for new phase
    await this.startPhaseTracking(projectId, nextPhase);
    
    return updatedPhase;
  }
  
  /**
   * Complete a workflow phase
   */
  async completePhase(projectId: number, phase: string, notes?: string): Promise<void> {
    await db.update(workflowPhases)
      .set({
        status: PHASE_STATUS.COMPLETED,
        completedAt: new Date(),
        notes: notes || null,
        updatedAt: new Date()
      })
      .where(and(
        eq(workflowPhases.projectId, projectId),
        eq(workflowPhases.phase, phase)
      ));
    
    // End phase tracking
    await this.endPhaseTracking(projectId, phase);
  }
  
  /**
   * Get workflow status for a project
   */
  async getProjectWorkflowStatus(projectId: number): Promise<{
    phases: WorkflowPhase[],
    currentPhase: WorkflowPhase | null,
    nextPhase: WorkflowPhase | null,
    overallProgress: number
  }> {
    const phases = await db.select()
      .from(workflowPhases)
      .where(eq(workflowPhases.projectId, projectId))
      .orderBy(asc(workflowPhases.id));
    
    const currentPhase = phases.find(p => p.status === PHASE_STATUS.IN_PROGRESS) || null;
    const completedCount = phases.filter(p => p.status === PHASE_STATUS.COMPLETED).length;
    const overallProgress = (completedCount / phases.length) * 100;
    
    let nextPhase = null;
    if (currentPhase) {
      const phaseOrder = Object.values(WORKFLOW_PHASES);
      const currentIndex = phaseOrder.indexOf(currentPhase.phase as any);
      if (currentIndex < phaseOrder.length - 1) {
        const nextPhaseName = phaseOrder[currentIndex + 1];
        nextPhase = phases.find(p => p.phase === nextPhaseName) || null;
      }
    }
    
    return { phases, currentPhase, nextPhase, overallProgress };
  }
  
  /**
   * Enhanced talent interest tracking (complements existing availability_checks)
   */
  async createTalentInterest(data: {
    projectId: number,
    talentId: number,
    talentRole: string,
    responseDeadline?: Date
  }): Promise<TalentInterest> {
    const [interest] = await db.insert(talentInterests).values({
      ...data,
      interestStatus: 'pending',
      availabilityStatus: 'pending',
      invitationSentAt: new Date(),
      metadata: { responseDeadline: data.responseDeadline?.toISOString() }
    }).returning();
    
    return interest;
  }
  
  /**
   * Update talent response
   */
  async updateTalentResponse(
    projectId: number, 
    talentId: number, 
    response: {
      interestStatus: string,
      availabilityStatus: string,
      availableFrom?: Date,
      availableTo?: Date,
      rateQuote?: number,
      additionalNotes?: string
    }
  ): Promise<TalentInterest | null> {
    const [updated] = await db.update(talentInterests)
      .set({
        ...response,
        responseDate: new Date(),
        updatedAt: new Date()
      })
      .where(and(
        eq(talentInterests.projectId, projectId),
        eq(talentInterests.talentId, talentId)
      ))
      .returning();
    
    return updated || null;
  }
  
  /**
   * Create process notification for enhanced communication tracking
   */
  async createProcessNotification(data: {
    projectId: number,
    recipientId: number,
    recipientType: string,
    notificationType: string,
    subject: string,
    content: string,
    emailTemplate?: string,
    responseDeadline?: Date
  }): Promise<ProcessNotification> {
    const [notification] = await db.insert(processNotifications).values({
      ...data,
      status: 'pending',
      metadata: {}
    }).returning();
    
    return notification;
  }
  
  /**
   * Mark notification as sent/delivered
   */
  async updateNotificationStatus(
    notificationId: number, 
    status: string, 
    timestamp?: Date
  ): Promise<void> {
    const updates: any = { status };
    
    if (status === 'sent') updates.sentAt = timestamp || new Date();
    if (status === 'delivered') updates.deliveredAt = timestamp || new Date();
    if (status === 'opened') updates.openedAt = timestamp || new Date();
    
    await db.update(processNotifications)
      .set(updates)
      .where(eq(processNotifications.id, notificationId));
  }
  
  /**
   * Track client selections through the process
   */
  async createClientSelection(data: {
    projectId: number,
    talentId: number,
    talentRole: string,
    selectionPhase: string
  }): Promise<ClientSelection> {
    const [selection] = await db.insert(clientSelections).values({
      ...data,
      status: 'pending',
      metadata: {}
    }).returning();
    
    return selection;
  }
  
  /**
   * Update client selection with feedback
   */
  async updateClientSelection(
    projectId: number,
    talentId: number,
    updates: {
      status?: string,
      clientRating?: number,
      clientFeedback?: string,
      selectionReason?: string,
      rejectionReason?: string
    }
  ): Promise<ClientSelection | null> {
    const [updated] = await db.update(clientSelections)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(and(
        eq(clientSelections.projectId, projectId),
        eq(clientSelections.talentId, talentId)
      ))
      .returning();
    
    return updated || null;
  }
  
  /**
   * Start phase tracking for analytics
   */
  private async startPhaseTracking(projectId: number, phase: string): Promise<void> {
    await db.insert(processMetrics).values({
      projectId,
      phase,
      startTime: new Date(),
      slaTarget: PHASE_SLA_TARGETS[phase as keyof typeof PHASE_SLA_TARGETS] || null,
      slaStatus: 'on_track',
      participantCount: 0,
      bottlenecks: []
    });
  }
  
  /**
   * End phase tracking
   */
  private async endPhaseTracking(projectId: number, phase: string): Promise<void> {
    const [metric] = await db.select()
      .from(processMetrics)
      .where(and(
        eq(processMetrics.projectId, projectId),
        eq(processMetrics.phase, phase),
        isNull(processMetrics.endTime)
      ))
      .orderBy(desc(processMetrics.startTime))
      .limit(1);
    
    if (metric) {
      const endTime = new Date();
      const durationMinutes = Math.floor((endTime.getTime() - metric.startTime.getTime()) / (1000 * 60));
      const slaStatus = metric.slaTarget && durationMinutes > metric.slaTarget ? 'breached' : 'completed';
      
      await db.update(processMetrics)
        .set({
          endTime,
          durationMinutes,
          slaStatus
        })
        .where(eq(processMetrics.id, metric.id));
    }
  }
  
  /**
   * Get process analytics for a project
   */
  async getProcessAnalytics(projectId: number): Promise<{
    metrics: ProcessMetric[],
    overallSLAStatus: string,
    bottlenecks: string[],
    averageResponseRate: number
  }> {
    const metrics = await db.select()
      .from(processMetrics)
      .where(eq(processMetrics.projectId, projectId))
      .orderBy(asc(processMetrics.startTime));
    
    const breachedPhases = metrics.filter(m => m.slaStatus === 'breached');
    const overallSLAStatus = breachedPhases.length > 0 ? 'breached' : 'on_track';
    
    const allBottlenecks = metrics.flatMap(m => m.bottlenecks || []);
    const uniqueBottlenecks = [...new Set(allBottlenecks)];
    
    const responsesWithRate = metrics.filter(m => m.responseRate !== null);
    const averageResponseRate = responsesWithRate.length > 0 
      ? responsesWithRate.reduce((sum, m) => sum + (m.responseRate || 0), 0) / responsesWithRate.length
      : 0;
    
    return {
      metrics,
      overallSLAStatus,
      bottlenecks: uniqueBottlenecks,
      averageResponseRate
    };
  }
  
  /**
   * Get talent interests for a project (enhanced availability tracking)
   */
  async getTalentInterests(projectId: number): Promise<TalentInterest[]> {
    return await db.select()
      .from(talentInterests)
      .where(eq(talentInterests.projectId, projectId))
      .orderBy(desc(talentInterests.invitationSentAt));
  }
  
  /**
   * Get client selections for a project
   */
  async getClientSelections(projectId: number): Promise<ClientSelection[]> {
    return await db.select()
      .from(clientSelections)
      .where(eq(clientSelections.projectId, projectId))
      .orderBy(desc(clientSelections.createdAt));
  }
  
  /**
   * Get process notifications for a project
   */
  async getProcessNotifications(projectId: number): Promise<ProcessNotification[]> {
    return await db.select()
      .from(processNotifications)
      .where(eq(processNotifications.projectId, projectId))
      .orderBy(desc(processNotifications.createdAt));
  }
}

export const enhancedWorkflowService = new EnhancedWorkflowService();