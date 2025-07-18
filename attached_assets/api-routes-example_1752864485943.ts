import { Router } from 'express';
import { 
  initiateAIMatching, 
  getAIMatchingStatus,
  calculateMatchScore,
  getMatchAnalysis,
  findTopMatches,
  generateShortlist,
  generateInstantMatches,
  generateMatches,
  getSemanticTagMatches,
  startAvailabilityCheck,
  executeAIEnhancedMatching,
  getAIMatchAnalysis
} from './ai-matching';

import {
  matchingStatusEndpoints
} from './matching-status-api';

import {
  adminCurationEndpoints
} from './admin-curation-api';

import {
  availabilityCheckEndpoints
} from './availability-check-api';

import {
  clientShortlistingEndpoints
} from './client-shortlisting-api';

import {
  treatmentSubmissionEndpoints
} from './treatment-submission-api';

import {
  selectionAwardEndpoints
} from './selection-award-api';

import {
  analyticsEndpoints
} from './analytics-reporting';

import {
  getBatchQueueStats,
  getBatchJob,
  cancelBatchJob,
  pauseBatchQueue,
  resumeBatchQueue,
  cleanCompletedJobs,
  cleanFailedJobs,
  getSchedulerStats,
  startBatchScheduler,
  stopBatchScheduler,
  triggerSchedulerScan,
  retryFailedConfigurations,
  getBatchConfigurations,
  getBatchConfiguration,
  updateConfigurationStatus,
  getBatchProcessingMetrics,
  getBatchProcessingDashboard,
  batchProcessingHealthCheck
} from './batch-processing-api';

import { 
  initiateAIMatching as workflowInitiateMatching,
  completeMatchingPhase,
  completeAdminReview,
  createAvailabilityChecks,
  completeClientReview,
  notifyShortlistedTalent,
  markTreatmentsReady,
  startSelectionProcess,
  selectWinningTalent,
  awardProject,
  getWorkflowState
} from './workflow-transitions';

const router = Router();

// ========================================
// Matching Status API Endpoints (NEW)
// ========================================

/**
 * @route GET /api/projects/:id/matching/status
 * @desc Get comprehensive matching status with progress tracking
 * @access Authenticated users with project access
 * @response {
 *   projectId: number,
 *   status: string,
 *   workflowState: string,
 *   progress: {
 *     percentage: number,
 *     currentStep: string,
 *     totalSteps: number,
 *     completedSteps: number,
 *     estimatedTimeRemaining?: number
 *   },
 *   configuration?: { ... },
 *   metrics?: { ... },
 *   lastActivity: Date
 * }
 */
router.get('/projects/:id/matching/status', ...matchingStatusEndpoints.getMatchingStatus);

/**
 * @route GET /api/projects/:id/matches
 * @desc Get project matches with filtering and pagination
 * @access Authenticated users with project access
 * @query {
 *   tier?: string,
 *   status?: string,
 *   role?: string,
 *   minScore?: number,
 *   maxScore?: number,
 *   limit?: number (default: 50),
 *   offset?: number (default: 0),
 *   sortBy?: string (default: 'matchScore'),
 *   sortOrder?: string (default: 'desc')
 * }
 */
router.get('/projects/:id/matches', ...matchingStatusEndpoints.getProjectMatches);

/**
 * @route GET /api/creator-project-matches
 * @desc Get creator-project matches with flexible filtering
 * @access Authenticated users
 * @query {
 *   projectId?: number,
 *   creatorId?: number,
 *   tier?: string,
 *   status?: string,
 *   minScore?: number,
 *   maxScore?: number,
 *   limit?: number (default: 50),
 *   offset?: number (default: 0)
 * }
 */
router.get('/creator-project-matches', ...matchingStatusEndpoints.getCreatorProjectMatches);

/**
 * @route POST /api/projects/:id/matching/cache/invalidate
 * @desc Invalidate matching cache for a project
 * @access Authenticated users with project access
 * @response {
 *   message: string,
 *   keysDeleted: number
 * }
 */
router.post('/projects/:id/matching/cache/invalidate', ...matchingStatusEndpoints.invalidateMatchingCache);

/**
 * @route GET /api/projects/:id/matching/statistics
 * @desc Get detailed matching statistics for a project
 * @access Authenticated users with project access
 * @response {
 *   projectId: number,
 *   statistics: {
 *     totalMatches: number,
 *     scores: { average: number, min: number, max: number },
 *     avgConfidence: number,
 *     tierDistribution: object,
 *     statusDistribution: object,
 *     scoreDistribution: object
 *   }
 * }
 */
router.get('/projects/:id/matching/statistics', ...matchingStatusEndpoints.getMatchingStatistics);

// ========================================
// Admin Curation API Endpoints (NEW)
// ========================================

/**
 * @route PUT /api/projects/:id/matches/curate
 * @desc Batch update match tiers and admin notes
 * @access Admin only
 * @body {
 *   matches: [
 *     {
 *       matchId: number,
 *       tier?: 'gold' | 'silver' | 'bronze',
 *       adminNotes?: string,
 *       status?: 'pending' | 'approved' | 'rejected' | 'on-hold',
 *       version?: number
 *     }
 *   ],
 *   reason?: string
 * }
 */
router.put('/projects/:id/matches/curate', ...adminCurationEndpoints.curateMatches);

/**
 * @route POST /api/projects/:id/matches/approve
 * @desc Approve matches for client presentation
 * @access Admin only
 * @body {
 *   matchIds: number[],
 *   notifyTalent?: boolean
 * }
 */
router.post('/projects/:id/matches/approve', ...adminCurationEndpoints.approveMatches);

/**
 * @route GET /api/admin/audit-logs
 * @desc Get audit logs for admin actions
 * @access Admin only
 * @query {
 *   projectId?: number,
 *   userId?: number,
 *   action?: 'curate' | 'approve' | 'reject' | 'bulk_update',
 *   resourceType?: 'match' | 'project',
 *   startDate?: string,
 *   endDate?: string,
 *   limit?: number,
 *   offset?: number
 * }
 */
router.get('/admin/audit-logs', ...adminCurationEndpoints.getAuditLogs);

// ========================================
// Availability Check API Endpoints (NEW)
// ========================================

/**
 * @route POST /api/availability-checks/batch-create
 * @desc Create availability checks for multiple talents in batch
 * @access Admin only
 * @body {
 *   projectId: number,
 *   talentIds: number[],
 *   message?: string,
 *   responseDeadlineHours?: number (default: 72),
 *   roles?: string[],
 *   notificationPreferences?: {
 *     sendEmail?: boolean,
 *     sendSMS?: boolean,
 *     urgency?: 'normal' | 'urgent'
 *   }
 * }
 */
router.post('/availability-checks/batch-create', ...availabilityCheckEndpoints.batchCreateAvailabilityChecks);

/**
 * @route PUT /api/availability-checks/:id/response
 * @desc Update availability check response from talent
 * @access Talent (owner) or Admin
 * @body {
 *   availabilityCheckId: number,
 *   status: 'available' | 'unavailable' | 'no_response',
 *   response?: string,
 *   hasCalendarConflict?: boolean,
 *   conflictDates?: string[],
 *   workLocationPreference?: 'on_location' | 'remote' | 'hybrid' | 'flexible',
 *   workLocationCountry?: string,
 *   workLocationCity?: string
 * }
 */
router.put('/availability-checks/:id/response', ...availabilityCheckEndpoints.updateAvailabilityResponse);

/**
 * @route PUT /api/availability-checks/:id/respond
 * @desc Talent response with interest level and quoted rate
 * @access Talent (owner only)
 * @body {
 *   interestLevel: number (1-5 scale),
 *   availabilityNotes?: string,
 *   quotedRate: number (in cents),
 *   hasCalendarConflict?: boolean,
 *   conflictDates?: string[],
 *   workLocationPreference?: 'on_location' | 'remote' | 'hybrid' | 'flexible',
 *   workLocationCountry?: string,
 *   workLocationCity?: string
 * }
 */
router.put('/availability-checks/:id/respond', ...availabilityCheckEndpoints.talentAvailabilityRespond);

/**
 * @route GET /api/availability-checks
 * @desc Query availability checks with filtering and pagination
 * @access Admin only
 * @query {
 *   projectId?: number,
 *   userId?: number,
 *   status?: 'pending' | 'available' | 'unavailable' | 'no_response',
 *   role?: 'director' | 'photographer' | 'editor' | 'creator',
 *   overdue?: boolean,
 *   limit?: number (default: 50),
 *   offset?: number (default: 0)
 * }
 */
router.get('/availability-checks', ...availabilityCheckEndpoints.queryAvailabilityChecks);

/**
 * @route GET /api/projects/:id/available-talent
 * @desc Get available talent who responded positively to availability checks
 * @access Admin and Client
 * @query {
 *   role?: 'director' | 'photographer' | 'editor' | 'creator',
 *   minInterestLevel?: number (1-5, default: 3),
 *   sortBy?: 'interest_level' | 'match_score' | 'quoted_rate' | 'response_received_at' (default: 'interest_level'),
 *   sortOrder?: 'asc' | 'desc' (default: 'desc'),
 *   limit?: number (default: 50),
 *   offset?: number (default: 0)
 * }
 */
router.get('/projects/:id/available-talent', ...availabilityCheckEndpoints.getAvailableTalent);

// ========================================
// Client Shortlisting API Endpoints (NEW)
// ========================================

/**
 * @route POST /api/projects/:id/shortlist
 * @desc Create a new shortlist for a project
 * @access Client and Admin
 * @body {
 *   talentIds: number[],
 *   roles?: string[],
 *   notes?: string,
 *   deadline?: string (ISO date),
 *   notifyTalent?: boolean
 * }
 */
router.post('/projects/:id/shortlist', ...clientShortlistingEndpoints.createShortlist);

/**
 * @route PUT /api/projects/:id/shortlist
 * @desc Update an existing shortlist
 * @access Client and Admin
 * @body {
 *   talentIds: number[],
 *   notes?: string,
 *   deadline?: string (ISO date),
 *   notifyTalent?: boolean
 * }
 */
router.put('/projects/:id/shortlist', ...clientShortlistingEndpoints.updateShortlist);

/**
 * @route GET /api/projects/:id/shortlist
 * @desc Get current shortlist for a project
 * @access Client and Admin
 * @query {
 *   includeAvailability?: boolean (default: true)
 * }
 */
router.get('/projects/:id/shortlist', ...clientShortlistingEndpoints.getShortlist);

// ========================================
// Treatment/Pitch Submission API Endpoints (NEW)
// ========================================

/**
 * @route POST /api/projects/:id/treatments
 * @desc Create treatment requests for shortlisted talent
 * @access Admin and Client
 * @body {
 *   deadline?: string (ISO date),
 *   message?: string,
 *   roles?: string[]
 * }
 */
router.post('/projects/:id/treatments', ...treatmentSubmissionEndpoints.createTreatments);

/**
 * @route GET /api/treatments
 * @desc Get treatments for a project with filtering
 * @access Admin and Client
 * @query {
 *   projectId: number,
 *   status?: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected',
 *   userId?: number,
 *   role?: 'director' | 'photographer' | 'editor' | 'creator',
 *   limit?: number (default: 50),
 *   offset?: number (default: 0)
 * }
 */
router.get('/treatments', ...treatmentSubmissionEndpoints.getTreatments);

/**
 * @route PUT /api/treatments/:id/submit
 * @desc Submit treatment content with file uploads
 * @access Talent (owner) and Admin
 * @body {
 *   content: string,
 *   title: string,
 *   budget?: number,
 *   timeline?: string,
 *   notes?: string
 * }
 * @files attachments[] - Up to 10 files (PDF, DOC, images, videos)
 */
router.put('/treatments/:id/submit', ...treatmentSubmissionEndpoints.submitTreatment);

/**
 * @route PUT /api/treatments/:id/review
 * @desc Review submitted treatment
 * @access Client and Admin
 * @body {
 *   status: 'approved' | 'rejected' | 'needs_revision',
 *   feedback?: string,
 *   clientNotes?: string
 * }
 */
router.put('/treatments/:id/review', ...treatmentSubmissionEndpoints.reviewTreatment);

// ========================================
// Selection and Award API Endpoints (NEW)
// ========================================

/**
 * @route PUT /api/treatments/:id/select
 * @desc Select winning talent and treatment
 * @access Client and Admin
 * @body {
 *   treatmentId: number,
 *   clientFeedback?: string,
 *   agreedRate?: number (in cents),
 *   projectDeadline?: string (ISO date),
 *   contractTerms?: string,
 *   reasonForSelection?: string
 * }
 */
router.put('/treatments/:id/select', ...selectionAwardEndpoints.selectWinner);

/**
 * @route POST /api/projects/:id/award
 * @desc Award project to selected talent (final step)
 * @access Client and Admin
 * @body {
 *   winnerId: number,
 *   clientFeedback?: string,
 *   agreedRate?: number (in cents),
 *   projectDeadline?: string (ISO date),
 *   contractTerms?: string,
 *   reasonForSelection?: string
 * }
 */
router.post('/projects/:id/award', ...selectionAwardEndpoints.awardProject);

/**
 * @route GET /api/projects/:id/selection
 * @desc Get selection status and analytics for a project
 * @access Client and Admin
 * @query {
 *   includeAnalytics?: boolean (default: false),
 *   includeRejectedTalent?: boolean (default: false)
 * }
 */
router.get('/projects/:id/selection', ...selectionAwardEndpoints.getSelectionStatus);

// ========================================
// Analytics and Reporting API Endpoints (NEW)
// ========================================

/**
 * @route GET /api/analytics/reports/match-accuracy
 * @desc Generate match accuracy report comparing AI scores with final outcomes
 * @access Admin only
 * @query {
 *   startDate?: string (ISO date),
 *   endDate?: string (ISO date), 
 *   projectId?: number,
 *   clientId?: number,
 *   timeRange?: '7d' | '30d' | '90d' | '1y' | 'custom' (default: '30d'),
 *   limit?: number (default: 100),
 *   offset?: number (default: 0)
 * }
 * @response {
 *   reportType: 'match_accuracy',
 *   timeframe: { start: Date, end: Date },
 *   data: MatchAccuracyReport[],
 *   summary: {
 *     totalProjects: number,
 *     avgAccuracy: number,
 *     avgSuccessRate: number
 *   }
 * }
 */
router.get('/analytics/reports/match-accuracy', ...analyticsEndpoints.generateMatchAccuracyReport);

/**
 * @route GET /api/analytics/reports/response-rates
 * @desc Generate response rate report analyzing availability check responses by talent tier
 * @access Admin only
 * @query {
 *   startDate?: string (ISO date),
 *   endDate?: string (ISO date),
 *   timeRange?: '7d' | '30d' | '90d' | '1y' | 'custom' (default: '30d')
 * }
 * @response {
 *   reportType: 'response_rate',
 *   timeframe: { start: Date, end: Date },
 *   data: {
 *     responseMetrics: {
 *       totalInvites: number,
 *       totalResponses: number,
 *       overallResponseRate: number
 *     },
 *     tierAnalysis: {
 *       tier: string,
 *       invites: number,
 *       responses: number,
 *       responseRate: number,
 *       avgResponseTime: number
 *     }[],
 *     trendsOverTime: {
 *       date: string,
 *       responseRate: number,
 *       volume: number
 *     }[]
 *   }
 * }
 */
router.get('/analytics/reports/response-rates', ...analyticsEndpoints.generateResponseRateReport);

/**
 * @route GET /api/analytics/reports/conversion
 * @desc Generate conversion report tracking progression from match to selection
 * @access Admin only
 * @query {
 *   startDate?: string (ISO date),
 *   endDate?: string (ISO date),
 *   timeRange?: '7d' | '30d' | '90d' | '1y' | 'custom' (default: '30d')
 * }
 * @response {
 *   reportType: 'conversion',
 *   timeframe: { start: Date, end: Date },
 *   data: {
 *     conversionFunnel: {
 *       stage: string,
 *       count: number,
 *       percentage: number,
 *       dropoffRate: number
 *     }[],
 *     conversionBySource: {
 *       source: string,
 *       matchToShortlist: number,
 *       shortlistToTreatment: number,
 *       treatmentToSelection: number,
 *       overallConversion: number
 *     }[],
 *     timeToConversion: {
 *       avgTimeToShortlist: number,
 *       avgTimeToTreatment: number,
 *       avgTimeToSelection: number,
 *       avgTimeToAward: number
 *     }
 *   }
 * }
 */
router.get('/analytics/reports/conversion', ...analyticsEndpoints.generateConversionReport);

/**
 * @route GET /api/analytics/reports/satisfaction
 * @desc Generate satisfaction report analyzing client and talent satisfaction scores
 * @access Admin only
 * @query {
 *   startDate?: string (ISO date),
 *   endDate?: string (ISO date),
 *   timeRange?: '7d' | '30d' | '90d' | '1y' | 'custom' (default: '30d')
 * }
 * @response {
 *   reportType: 'satisfaction',
 *   timeframe: { start: Date, end: Date },
 *   data: {
 *     overallSatisfaction: {
 *       clientAvgScore: number,
 *       talentAvgScore: number,
 *       totalResponses: number
 *     },
 *     satisfactionByCategory: {
 *       category: string,
 *       clientScore: number,
 *       talentScore: number,
 *       volume: number
 *     }[],
 *     satisfactionTrends: {
 *       month: string,
 *       clientScore: number,
 *       talentScore: number
 *     }[],
 *     improvementAreas: string[]
 *   }
 * }
 */
router.get('/analytics/reports/satisfaction', ...analyticsEndpoints.generateSatisfactionReport);

/**
 * @route GET /api/analytics/charts/data
 * @desc Get analytics data formatted for Chart.js visualization
 * @access Admin only
 * @query {
 *   type?: 'line' | 'bar' | 'pie' | 'doughnut' | 'scatter' (default: 'line'),
 *   timeframe?: 'daily' | 'weekly' | 'monthly' | 'quarterly' (default: 'daily'),
 *   metric: 'match_accuracy' | 'response_rates' | 'conversion_funnel' | 'satisfaction_trends',
 *   groupBy?: string (optional grouping field)
 * }
 * @response {
 *   chartType: string,
 *   metric: string,
 *   timeframe: string,
 *   data: {
 *     labels: string[],
 *     datasets: {
 *       label: string,
 *       data: number[],
 *       backgroundColor: string | string[],
 *       borderColor: string | string[],
 *       borderWidth: number
 *     }[]
 *   }
 * }
 */
router.get('/analytics/charts/data', ...analyticsEndpoints.getChartData);

/**
 * @route DELETE /api/analytics/cache
 * @desc Clear analytics cache entries
 * @access Admin only
 * @query {
 *   pattern?: string (optional pattern to match cache keys)
 * }
 * @response {
 *   message: string,
 *   clearedKeys?: string[],
 *   clearedCount?: number
 * }
 */
router.delete('/analytics/cache', ...analyticsEndpoints.clearAnalyticsCache);

// ========================================
// AI Matching API Endpoints
// ========================================

/**
 * @route POST /api/projects/:projectId/matching/initiate
 * @desc Initiate AI matching process for a project
 * @access Admin only
 * @body {
 *   batchSize?: number (default: 20),
 *   minMatchScore?: string (default: "0.85"),
 *   dayRateVariance?: string (default: "0.15"),
 *   maxBatches?: number (optional)
 * }
 */
router.post('/projects/:projectId/matching/initiate', initiateAIMatching);

/**
 * @route GET /api/projects/:projectId/matching/status
 * @desc Get AI matching status and progress for a project
 * @access Admin/Client
 */
router.get('/projects/:projectId/matching/status', getAIMatchingStatus);

/**
 * @route POST /api/projects/:projectId/matching/complete
 * @desc Complete the matching phase and move to admin review
 * @access System/Admin
 * @body { matchCount: number }
 */
router.post('/projects/:projectId/matching/complete', completeMatchingPhase);

/**
 * @route POST /api/projects/:projectId/matching/execute
 * @desc Execute AI-enhanced matching for a project
 * @access Admin only
 * @body {
 *   enableParallelProcessing?: boolean (default: true),
 *   maxConcurrentWorkers?: number (default: 4),
 *   forceReprocess?: boolean (default: false)
 * }
 */
router.post('/projects/:projectId/matching/execute', executeAIEnhancedMatching);

/**
 * @route GET /api/projects/:projectId/matches/:talentId/ai-analysis
 * @desc Get AI enhanced match analysis for a specific talent
 * @access Admin/Client
 */
router.get('/projects/:projectId/matches/:talentId/ai-analysis', getAIMatchAnalysis);

// ========================================
// Batch Processing API Endpoints
// ========================================

/**
 * @route GET /api/batch-processing/health
 * @desc Health check for batch processing system
 * @access Admin
 */
router.get('/batch-processing/health', batchProcessingHealthCheck);

/**
 * @route GET /api/batch-processing/dashboard
 * @desc Get batch processing dashboard data
 * @access Admin
 */
router.get('/batch-processing/dashboard', getBatchProcessingDashboard);

/**
 * @route GET /api/batch-processing/metrics
 * @desc Get batch processing metrics
 * @access Admin
 * @query {
 *   timeRange?: string (1h, 24h, 7d, 30d)
 * }
 */
router.get('/batch-processing/metrics', getBatchProcessingMetrics);

/**
 * @route GET /api/batch-processing/queue/stats
 * @desc Get batch processing queue statistics
 * @access Admin
 */
router.get('/batch-processing/queue/stats', getBatchQueueStats);

/**
 * @route GET /api/batch-processing/jobs/:jobId
 * @desc Get batch processing job details
 * @access Admin
 */
router.get('/batch-processing/jobs/:jobId', getBatchJob);

/**
 * @route DELETE /api/batch-processing/jobs/:jobId
 * @desc Cancel a batch processing job
 * @access Admin
 */
router.delete('/batch-processing/jobs/:jobId', cancelBatchJob);

/**
 * @route POST /api/batch-processing/queue/pause
 * @desc Pause batch processing queue
 * @access Admin
 */
router.post('/batch-processing/queue/pause', pauseBatchQueue);

/**
 * @route POST /api/batch-processing/queue/resume
 * @desc Resume batch processing queue
 * @access Admin
 */
router.post('/batch-processing/queue/resume', resumeBatchQueue);

/**
 * @route POST /api/batch-processing/queue/clean/completed
 * @desc Clean completed jobs from queue
 * @access Admin
 * @body {
 *   olderThan?: number (milliseconds, default: 24 hours)
 * }
 */
router.post('/batch-processing/queue/clean/completed', cleanCompletedJobs);

/**
 * @route POST /api/batch-processing/queue/clean/failed
 * @desc Clean failed jobs from queue
 * @access Admin
 * @body {
 *   olderThan?: number (milliseconds, default: 7 days)
 * }
 */
router.post('/batch-processing/queue/clean/failed', cleanFailedJobs);

/**
 * @route GET /api/batch-processing/scheduler/stats
 * @desc Get batch scheduler statistics
 * @access Admin
 */
router.get('/batch-processing/scheduler/stats', getSchedulerStats);

/**
 * @route POST /api/batch-processing/scheduler/start
 * @desc Start batch scheduler
 * @access Admin
 * @body {
 *   options?: SchedulerOptions
 * }
 */
router.post('/batch-processing/scheduler/start', startBatchScheduler);

/**
 * @route POST /api/batch-processing/scheduler/stop
 * @desc Stop batch scheduler
 * @access Admin
 */
router.post('/batch-processing/scheduler/stop', stopBatchScheduler);

/**
 * @route POST /api/batch-processing/scheduler/scan
 * @desc Trigger manual scan of configurations
 * @access Admin
 */
router.post('/batch-processing/scheduler/scan', triggerSchedulerScan);

/**
 * @route POST /api/batch-processing/scheduler/retry-failed
 * @desc Retry failed configurations
 * @access Admin
 * @body {
 *   maxAge?: number (milliseconds, default: 24 hours)
 * }
 */
router.post('/batch-processing/scheduler/retry-failed', retryFailedConfigurations);

/**
 * @route GET /api/batch-processing/configurations
 * @desc Get batch processing configurations
 * @access Admin
 * @query {
 *   status?: string,
 *   projectId?: number,
 *   limit?: number (default: 50),
 *   offset?: number (default: 0)
 * }
 */
router.get('/batch-processing/configurations', getBatchConfigurations);

/**
 * @route GET /api/batch-processing/configurations/:configId
 * @desc Get batch processing configuration details
 * @access Admin
 */
router.get('/batch-processing/configurations/:configId', getBatchConfiguration);

/**
 * @route PUT /api/batch-processing/configurations/:configId/status
 * @desc Update batch processing configuration status
 * @access Admin
 * @body {
 *   status: string (pending, queued, running, completed, failed, cancelled)
 * }
 */
router.put('/batch-processing/configurations/:configId/status', updateConfigurationStatus);

// ========================================
// Workflow Transition API Endpoints
// ========================================

/**
 * @route POST /api/projects/:projectId/admin/review/complete
 * @desc Complete admin review and move to curation
 * @access Admin only
 * @body { approvedMatches: number[] }
 */
router.post('/projects/:projectId/admin/review/complete', completeAdminReview);

/**
 * @route POST /api/projects/:projectId/availability/create
 * @desc Create availability checks for approved matches
 * @access Admin only
 * @body { 
 *   talentIds: number[],
 *   responseDeadline?: string (ISO date)
 * }
 */
router.post('/projects/:projectId/availability/create', createAvailabilityChecks);

/**
 * @route POST /api/projects/:projectId/availability/start
 * @desc Start availability check phase (enhanced existing endpoint)
 * @access Admin only
 */
router.post('/projects/:projectId/availability/start', startAvailabilityCheck);

/**
 * @route POST /api/projects/:projectId/client/review/complete
 * @desc Complete client review and create shortlist
 * @access Client only
 * @body { shortlistedIds: number[] }
 */
router.post('/projects/:projectId/client/review/complete', completeClientReview);

/**
 * @route POST /api/projects/:projectId/shortlist/notify
 * @desc Notify shortlisted talent
 * @access Admin only
 */
router.post('/projects/:projectId/shortlist/notify', notifyShortlistedTalent);

/**
 * @route POST /api/projects/:projectId/treatments/ready
 * @desc Mark treatments as ready for review
 * @access Admin only
 */
router.post('/projects/:projectId/treatments/ready', markTreatmentsReady);

/**
 * @route POST /api/projects/:projectId/selection/start
 * @desc Start the selection process
 * @access Client only
 */
router.post('/projects/:projectId/selection/start', startSelectionProcess);

/**
 * @route POST /api/projects/:projectId/winner/select
 * @desc Select winning talent
 * @access Client only
 * @body { winnerId: number }
 */
router.post('/projects/:projectId/winner/select', selectWinningTalent);

/**
 * @route POST /api/projects/:projectId/award
 * @desc Award project to selected talent
 * @access Admin only
 * @body { awardedTo: number }
 */
router.post('/projects/:projectId/award', awardProject);

/**
 * @route GET /api/projects/:projectId/workflow/state
 * @desc Get current workflow state for a project
 * @access Admin/Client
 */
router.get('/projects/:projectId/workflow/state', getWorkflowState);

// ========================================
// Existing AI Matching Endpoints (Legacy)
// ========================================

/**
 * @route GET /api/projects/:projectId/directors/:directorId/match-score
 * @desc Calculate match score between project and director
 * @access Admin/Client
 */
router.get('/projects/:projectId/directors/:directorId/match-score', calculateMatchScore);

/**
 * @route GET /api/projects/:projectId/directors/:directorId/match-analysis
 * @desc Get detailed match analysis
 * @access Admin/Client
 */
router.get('/projects/:projectId/directors/:directorId/match-analysis', getMatchAnalysis);

/**
 * @route GET /api/projects/:projectId/matches/top
 * @desc Find top matching directors for a project
 * @access Admin/Client
 * @query {
 *   limit?: string (default: "10"),
 *   algorithm?: string (default: "ai")
 * }
 */
router.get('/projects/:projectId/matches/top', findTopMatches);

/**
 * @route POST /api/projects/:projectId/shortlist/generate
 * @desc Generate shortlist based on AI matching
 * @access Admin only
 * @body {
 *   limit?: number (default: 5),
 *   algorithm?: string (default: "ai")
 * }
 */
router.post('/projects/:projectId/shortlist/generate', generateShortlist);

/**
 * @route POST /api/projects/:projectId/matches/instant
 * @desc Generate instant rule-based matches
 * @access Admin only
 */
router.post('/projects/:projectId/matches/instant', generateInstantMatches);

/**
 * @route POST /api/projects/:projectId/matches/generate
 * @desc Generate AI matches (comprehensive)
 * @access Admin only
 * @body {
 *   limit?: number (default: 10),
 *   algorithm?: string (default: "ai")
 * }
 */
router.post('/projects/:projectId/matches/generate', generateMatches);

/**
 * @route GET /api/projects/:projectId/directors/:directorId/semantic-matches
 * @desc Get semantic tag matches
 * @access Admin/Client
 */
router.get('/projects/:projectId/directors/:directorId/semantic-matches', getSemanticTagMatches);

// ========================================
// Error Handling Middleware
// ========================================

router.use((error: any, req: any, res: any, next: any) => {
  console.error('API Error:', error);
  
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: error.message
    });
  }
  
  if (error.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'Authentication required',
      details: error.message
    });
  }
  
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : 'An unexpected error occurred'
  });
});

export default router;

// ========================================
// Usage Example
// ========================================

/*
// In your main app.ts file:
import express from 'express';
import aiMatchingRoutes from './ai-matching-routes';

const app = express();

// Middleware
app.use(express.json());

// Routes
app.use('/api', aiMatchingRoutes);

// Start server
app.listen(3000, () => {
  console.log('AI Matching API server running on port 3000');
});

// Example workflow usage:
// 1. POST /api/projects/123/matching/initiate
// 2. GET /api/projects/123/matching/status (monitor progress)
// 3. POST /api/projects/123/matching/complete
// 4. PUT /api/projects/123/matches/curate (admin curation)
// 5. POST /api/projects/123/matches/approve (admin approval)
// 6. POST /api/availability-checks/batch-create (create availability checks)
// 7. PUT /api/availability-checks/:id/respond (talent responses)
// 8. GET /api/availability-checks (check status)
// 9. GET /api/projects/123/available-talent (get interested talent)
// 10. POST /api/projects/123/shortlist (create shortlist)
// 11. GET /api/projects/123/shortlist (view shortlist)
// 12. PUT /api/projects/123/shortlist (update shortlist)
// 13. POST /api/projects/123/treatments (create treatment requests)
// 14. GET /api/treatments?projectId=123 (view treatment requests)
// 15. PUT /api/treatments/:id/submit (talent submits treatments)
// 16. PUT /api/treatments/:id/review (client reviews treatments)
// 17. PUT /api/treatments/:id/select (select winning treatment)
// 18. POST /api/projects/123/award (award project to selected talent)
// 19. GET /api/projects/123/selection (get selection status)
// 
// Analytics and Reporting Usage:
// 20. GET /api/analytics/reports/match-accuracy?timeRange=30d (analyze AI matching performance)
// 21. GET /api/analytics/reports/response-rates?timeRange=30d (analyze talent response rates)
// 22. GET /api/analytics/reports/conversion?timeRange=30d (analyze conversion funnel)
// 23. GET /api/analytics/reports/satisfaction?timeRange=30d (analyze satisfaction scores)
// 24. GET /api/analytics/charts/data?metric=match_accuracy&type=line (get chart data)
// 25. DELETE /api/analytics/cache (clear analytics cache)
*/