import { createMachine, interpret, assign, State } from 'xstate';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { projects, projectMetrics, matchingAnalytics } from '../../shared/schema';

// Define the project workflow states
export type ProjectWorkflowState = 
  | 'draft'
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
  | 'completed'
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
  initial: 'draft',
  context: {
    projectId: 0,
    timestamps: {}
  },
  states: {
    draft: {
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
          actions: assign({
            timestamps: (context) => ({
              ...context.timestamps,
              availabilityCheckSent: new Date()
            })
          })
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
          await updateProjectStatus(context.projectId, 'awarded');
          await updateProjectMetrics(context.projectId, {
            completedAt: context.timestamps.awarded,
            finalStatus: 'awarded'
          });
        }
      ],
      type: 'final'
    },
    
    error: {
      entry: [
        async (context) => {
          await updateProjectStatus(context.projectId, 'error', {
            errorMessage: context.error
          });
        }
      ],
      type: 'final'
    }
  }
});

// Workflow Helpers
export class WorkflowHelpers {
  private static services: Map<number, any> = new Map();

  static async getCurrentState(projectId: number): Promise<ProjectWorkflowState> {
    const service = this.services.get(projectId);
    if (service) {
      return service.getSnapshot().value as ProjectWorkflowState;
    }
    
    // Get from database
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId));
    
    return (project?.status as ProjectWorkflowState) || 'draft';
  }

  static async initiateMatching(projectId: number, adminId: number) {
    let service = this.services.get(projectId);
    
    if (!service) {
      service = interpret(projectWorkflowMachine.withContext({
        projectId,
        timestamps: {}
      }));
      service.start();
      this.services.set(projectId, service);
    }

    service.send({ type: 'INITIATE_MATCHING', projectId, adminId });
    return service.getSnapshot();
  }

  static async completeMatching(projectId: number, matchCount: number) {
    const service = this.services.get(projectId);
    if (service) {
      service.send({ type: 'MATCHING_COMPLETE', projectId, matchCount });
      return service.getSnapshot();
    }
    throw new Error(`No workflow service found for project ${projectId}`);
  }

  static async completeAdminReview(projectId: number, approvedMatches: number[]) {
    const service = this.services.get(projectId);
    if (service) {
      service.send({ type: 'ADMIN_REVIEW_COMPLETE', projectId, approvedMatches });
      return service.getSnapshot();
    }
    throw new Error(`No workflow service found for project ${projectId}`);
  }

  static async startAvailabilityCheck(projectId: number) {
    const service = this.services.get(projectId);
    if (service) {
      service.send({ type: 'START_AVAILABILITY_CHECK', projectId });
      return service.getSnapshot();
    }
    throw new Error(`No workflow service found for project ${projectId}`);
  }

  static async completeAvailabilityCheck(projectId: number, responseCount: number) {
    const service = this.services.get(projectId);
    if (service) {
      service.send({ type: 'AVAILABILITY_CHECK_COMPLETE', projectId, responseCount });
      return service.getSnapshot();
    }
    throw new Error(`No workflow service found for project ${projectId}`);
  }

  static async transitionTo(projectId: number, newState: ProjectWorkflowState, data?: any) {
    // This method allows for direct state transitions when needed
    await updateProjectStatus(projectId, newState, data);
    
    const service = this.services.get(projectId);
    if (service) {
      // Update the in-memory state as well
      const currentSnapshot = service.getSnapshot();
      return {
        value: newState,
        context: {
          ...currentSnapshot.context,
          ...data
        }
      };
    }
    
    return {
      value: newState,
      context: { projectId, timestamps: {}, ...data }
    };
  }

  static async resetWorkflowState(projectId: number) {
    const service = this.services.get(projectId);
    if (service) {
      service.stop();
      this.services.delete(projectId);
    }
    
    await updateProjectStatus(projectId, 'draft');
  }
}