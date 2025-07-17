import { createMachine, interpret, assign, State } from 'xstate';
import { db } from './db';
import { eq } from 'drizzle-orm';
import { projects, projectMetrics, matchingAnalytics } from './schema';

// Define the project workflow states
export type ProjectWorkflowState = 
  | 'idle'
  | 'matching_initiated'
  | 'admin_review'
  | 'admin_curation'
  | 'availability_pending'
  | 'availability_check_sent'
  | 'availability_complete'
  | 'client_review'
  | 'shortlist_notified'
  | 'treatments_ready'
  | 'selection_in_progress'
  | 'winner_selected'
  | 'awarded'
  | 'error';

// Define the events that trigger state transitions
export type ProjectWorkflowEvent = 
  | { type: 'INITIATE_MATCHING'; projectId: number; adminId: number }
  | { type: 'MATCHING_COMPLETE'; projectId: number; matchCount: number }
  | { type: 'ADMIN_REVIEW_COMPLETE'; projectId: number; approvedMatches: number[] }
  | { type: 'START_AVAILABILITY_CHECK'; projectId: number }
  | { type: 'AVAILABILITY_CHECK_COMPLETE'; projectId: number; responseCount: number }
  | { type: 'CLIENT_REVIEW_COMPLETE'; projectId: number; shortlistedIds: number[] }
  | { type: 'SHORTLIST_NOTIFIED'; projectId: number }
  | { type: 'TREATMENTS_READY'; projectId: number }
  | { type: 'START_SELECTION'; projectId: number }
  | { type: 'WINNER_SELECTED'; projectId: number; winnerId: number }
  | { type: 'PROJECT_AWARDED'; projectId: number; awardedTo: number }
  | { type: 'ERROR'; error: string };

// Define the context that holds project data
export interface ProjectWorkflowContext {
  projectId: number;
  adminId?: number;
  matchCount?: number;
  approvedMatches?: number[];
  responseCount?: number;
  shortlistedIds?: number[];
  winnerId?: number;
  awardedTo?: number;
  error?: string;
  timestamps: {
    matchingInitiated?: Date;
    adminReviewComplete?: Date;
    availabilityCheckSent?: Date;
    availabilityComplete?: Date;
    clientReviewComplete?: Date;
    shortlistNotified?: Date;
    treatmentsReady?: Date;
    selectionStarted?: Date;
    winnerSelected?: Date;
    awarded?: Date;
  };
}

// Database update functions
const updateProjectStatus = async (projectId: number, status: string, additionalData?: any) => {
  try {
    const updateData = {
      status,
      updatedAt: new Date(),
      ...additionalData
    };
    
    await db.update(projects)
      .set(updateData)
      .where(eq(projects.id, projectId));
      
    console.log(`Project ${projectId} status updated to: ${status}`);
  } catch (error) {
    console.error(`Failed to update project ${projectId} status:`, error);
    throw error;
  }
};

const updateProjectMetrics = async (projectId: number, metricData: any) => {
  try {
    const [existingMetrics] = await db
      .select()
      .from(projectMetrics)
      .where(eq(projectMetrics.projectId, projectId));

    if (existingMetrics) {
      await db.update(projectMetrics)
        .set({ ...metricData, updatedAt: new Date() })
        .where(eq(projectMetrics.id, existingMetrics.id));
    } else {
      await db.insert(projectMetrics)
        .values({ projectId, ...metricData, createdAt: new Date() });
    }
  } catch (error) {
    console.error(`Failed to update metrics for project ${projectId}:`, error);
    // Don't throw - metrics are non-critical
  }
};

// Define the state machine
export const projectWorkflowMachine = createMachine<ProjectWorkflowContext, ProjectWorkflowEvent>({
  id: 'projectWorkflow',
  initial: 'idle',
  context: {
    projectId: 0,
    timestamps: {}
  },
  states: {
    idle: {
      on: {
        INITIATE_MATCHING: {
          target: 'matching_initiated',
          actions: assign({
            projectId: (_, event) => event.projectId,
            adminId: (_, event) => event.adminId,
            timestamps: (context) => ({
              ...context.timestamps,
              matchingInitiated: new Date()
            })
          })
        }
      }
    },
    
    matching_initiated: {
      entry: [
        // Update database status
        async (context) => {
          await updateProjectStatus(context.projectId, 'matching_initiated', {
            matchingStartedAt: context.timestamps.matchingInitiated
          });
        }
      ],
      on: {
        MATCHING_COMPLETE: {
          target: 'admin_review',
          actions: assign({
            matchCount: (_, event) => event.matchCount
          })
        },
        ERROR: {
          target: 'error',
          actions: assign({
            error: (_, event) => event.error
          })
        }
      }
    },
    
    admin_review: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'admin_review');
          await updateProjectMetrics(context.projectId, {
            aiMatchingDate: new Date(),
            totalDirectorsMatched: context.matchCount
          });
        }
      ],
      on: {
        ADMIN_REVIEW_COMPLETE: {
          target: 'admin_curation',
          actions: assign({
            approvedMatches: (_, event) => event.approvedMatches,
            timestamps: (context) => ({
              ...context.timestamps,
              adminReviewComplete: new Date()
            })
          })
        }
      }
    },
    
    admin_curation: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'admin_curation');
        }
      ],
      on: {
        START_AVAILABILITY_CHECK: {
          target: 'availability_pending',
          guards: 'hasApprovedMatches'
        }
      }
    },
    
    availability_pending: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'availability_pending');
        }
      ],
      on: {
        AVAILABILITY_CHECK_COMPLETE: {
          target: 'availability_check_sent',
          actions: assign({
            timestamps: (context) => ({
              ...context.timestamps,
              availabilityCheckSent: new Date()
            })
          })
        }
      }
    },
    
    availability_check_sent: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'availability_check_sent', {
            availabilityCheckSentAt: context.timestamps.availabilityCheckSent
          });
        }
      ],
      on: {
        AVAILABILITY_CHECK_COMPLETE: {
          target: 'availability_complete',
          actions: assign({
            responseCount: (_, event) => event.responseCount,
            timestamps: (context) => ({
              ...context.timestamps,
              availabilityComplete: new Date()
            })
          })
        }
      }
    },
    
    availability_complete: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'availability_complete');
          await updateProjectMetrics(context.projectId, {
            totalDirectorsInterested: context.responseCount
          });
        }
      ],
      on: {
        CLIENT_REVIEW_COMPLETE: {
          target: 'client_review',
          actions: assign({
            shortlistedIds: (_, event) => event.shortlistedIds,
            timestamps: (context) => ({
              ...context.timestamps,
              clientReviewComplete: new Date()
            })
          })
        }
      }
    },
    
    client_review: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'client_review');
        }
      ],
      on: {
        SHORTLIST_NOTIFIED: {
          target: 'shortlist_notified',
          actions: assign({
            timestamps: (context) => ({
              ...context.timestamps,
              shortlistNotified: new Date()
            })
          })
        }
      }
    },
    
    shortlist_notified: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'shortlist_notified');
          await updateProjectMetrics(context.projectId, {
            clientShortlistDate: context.timestamps.clientReviewComplete,
            totalDirectorsShortlisted: context.shortlistedIds?.length || 0
          });
        }
      ],
      on: {
        TREATMENTS_READY: {
          target: 'treatments_ready',
          actions: assign({
            timestamps: (context) => ({
              ...context.timestamps,
              treatmentsReady: new Date()
            })
          })
        }
      }
    },
    
    treatments_ready: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'treatments_ready');
        }
      ],
      on: {
        START_SELECTION: {
          target: 'selection_in_progress',
          actions: assign({
            timestamps: (context) => ({
              ...context.timestamps,
              selectionStarted: new Date()
            })
          })
        }
      }
    },
    
    selection_in_progress: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'selection_in_progress');
        }
      ],
      on: {
        WINNER_SELECTED: {
          target: 'winner_selected',
          actions: assign({
            winnerId: (_, event) => event.winnerId,
            timestamps: (context) => ({
              ...context.timestamps,
              winnerSelected: new Date()
            })
          })
        }
      }
    },
    
    winner_selected: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'winner_selected');
        }
      ],
      on: {
        PROJECT_AWARDED: {
          target: 'awarded',
          actions: assign({
            awardedTo: (_, event) => event.awardedTo,
            timestamps: (context) => ({
              ...context.timestamps,
              awarded: new Date()
            })
          })
        }
      }
    },
    
    awarded: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'awarded', {
            awardedTo: context.awardedTo,
            awardDate: context.timestamps.awarded
          });
        }
      ],
      type: 'final'
    },
    
    error: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'error');
          console.error(`Project ${context.projectId} entered error state:`, context.error);
        }
      ],
      on: {
        INITIATE_MATCHING: {
          target: 'matching_initiated',
          actions: assign({
            error: undefined
          })
        }
      }
    }
  }
}, {
  guards: {
    hasApprovedMatches: (context) => {
      return context.approvedMatches && context.approvedMatches.length > 0;
    }
  }
});

// Singleton service for the workflow
class ProjectWorkflowService {
  private static instance: ProjectWorkflowService;
  private services: Map<number, any> = new Map();

  private constructor() {}

  static getInstance(): ProjectWorkflowService {
    if (!ProjectWorkflowService.instance) {
      ProjectWorkflowService.instance = new ProjectWorkflowService();
    }
    return ProjectWorkflowService.instance;
  }

  // Get or create service for a project
  getService(projectId: number) {
    if (!this.services.has(projectId)) {
      const service = interpret(projectWorkflowMachine.withContext({
        projectId,
        timestamps: {}
      }));
      service.start();
      this.services.set(projectId, service);
    }
    return this.services.get(projectId);
  }

  // Send event to project workflow
  async sendEvent(projectId: number, event: ProjectWorkflowEvent) {
    const service = this.getService(projectId);
    service.send(event);
    
    // Wait for state to stabilize
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return service.getSnapshot();
  }

  // Get current state of project workflow
  getState(projectId: number) {
    const service = this.getService(projectId);
    return service.getSnapshot();
  }

  // Clean up service for completed projects
  cleanup(projectId: number) {
    const service = this.services.get(projectId);
    if (service) {
      service.stop();
      this.services.delete(projectId);
    }
  }
}

// Export singleton instance
export const workflowService = ProjectWorkflowService.getInstance();

// Helper functions for common workflow operations
export const WorkflowHelpers = {
  // Initiate matching for a project
  async initiateMatching(projectId: number, adminId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'INITIATE_MATCHING',
      projectId,
      adminId
    });
  },

  // Complete matching phase
  async completeMatching(projectId: number, matchCount: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'MATCHING_COMPLETE',
      projectId,
      matchCount
    });
  },

  // Complete admin review
  async completeAdminReview(projectId: number, approvedMatches: number[]) {
    return await workflowService.sendEvent(projectId, {
      type: 'ADMIN_REVIEW_COMPLETE',
      projectId,
      approvedMatches
    });
  },

  // Start availability check
  async startAvailabilityCheck(projectId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'START_AVAILABILITY_CHECK',
      projectId
    });
  },

  // Complete availability check
  async completeAvailabilityCheck(projectId: number, responseCount: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'AVAILABILITY_CHECK_COMPLETE',
      projectId,
      responseCount
    });
  },

  // Complete client review
  async completeClientReview(projectId: number, shortlistedIds: number[]) {
    return await workflowService.sendEvent(projectId, {
      type: 'CLIENT_REVIEW_COMPLETE',
      projectId,
      shortlistedIds
    });
  },

  // Notify shortlisted talent
  async notifyShortlist(projectId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'SHORTLIST_NOTIFIED',
      projectId
    });
  },

  // Mark treatments as ready
  async markTreatmentsReady(projectId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'TREATMENTS_READY',
      projectId
    });
  },

  // Start selection process
  async startSelection(projectId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'START_SELECTION',
      projectId
    });
  },

  // Select winner
  async selectWinner(projectId: number, winnerId: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'WINNER_SELECTED',
      projectId,
      winnerId
    });
  },

  // Award project
  async awardProject(projectId: number, awardedTo: number) {
    return await workflowService.sendEvent(projectId, {
      type: 'PROJECT_AWARDED',
      projectId,
      awardedTo
    });
  },

  // Get current workflow state
  getCurrentState(projectId: number) {
    return workflowService.getState(projectId);
  },

  // Check if transition is valid
  canTransition(projectId: number, event: ProjectWorkflowEvent) {
    const currentState = workflowService.getState(projectId);
    return currentState.can(event);
  }
};