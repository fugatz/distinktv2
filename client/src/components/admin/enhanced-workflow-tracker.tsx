/**
 * Enhanced Workflow Tracker Component
 * 
 * Displays project workflow progress with phase tracking, SLA monitoring,
 * and admin controls for workflow progression.
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Users, 
  TrendingUp,
  Send,
  Eye,
  Loader2,
  Play,
  ArrowRight
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { formatDate } from '@/lib/utils';

interface WorkflowPhase {
  id: number;
  projectId: number;
  phase: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  startedAt?: string;
  completedAt?: string;
  assignedTo?: number;
  notes?: string;
  metadata: any;
  createdAt: string;
  updatedAt: string;
}

interface WorkflowStatus {
  phases: WorkflowPhase[];
  currentPhase: WorkflowPhase | null;
  nextPhase: WorkflowPhase | null;
  overallProgress: number;
}

interface ProcessMetric {
  phase: string;
  startTime: string;
  endTime?: string;
  durationMinutes?: number;
  slaTarget?: number;
  slaStatus: 'on_track' | 'at_risk' | 'breached';
  participantCount?: number;
  responseRate?: number;
  bottlenecks: string[];
}

interface EnhancedWorkflowTrackerProps {
  projectId: number;
  onPhaseChange?: (newPhase: string) => void;
}

const PHASE_LABELS = {
  brief_review: 'Brief Review',
  ai_matching: 'AI Matching',
  admin_curation: 'Admin Curation', 
  availability_check: 'Availability Check',
  client_review: 'Client Review',
  selection: 'Selection',
  contracting: 'Contracting'
};

const PHASE_DESCRIPTIONS = {
  brief_review: 'Admin reviews and approves project brief',
  ai_matching: 'AI generates talent matches based on requirements',
  admin_curation: 'Admin curates and refines AI-generated matches',
  availability_check: 'Check talent availability and interest',
  client_review: 'Client reviews shortlisted candidates',
  selection: 'Client makes final selection',
  contracting: 'Contract generation and signing'
};

export function EnhancedWorkflowTracker({ projectId, onPhaseChange }: EnhancedWorkflowTrackerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isProgressing, setIsProgressing] = useState(false);

  // Fetch workflow status
  const { data: workflowStatus, isLoading, error } = useQuery<WorkflowStatus>({
    queryKey: [`/api/projects/${projectId}/workflow/status`],
    enabled: !!projectId
  });

  // Fetch process analytics
  const { data: analytics } = useQuery({
    queryKey: [`/api/projects/${projectId}/workflow/analytics`],
    enabled: !!projectId
  });

  // Initialize workflow mutation
  const initializeWorkflow = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/projects/${projectId}/workflow/initialize`);
    },
    onSuccess: () => {
      toast({
        title: 'Workflow Initialized',
        description: 'Enhanced workflow tracking has been enabled for this project.',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/workflow/status`] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to initialize workflow',
        variant: 'destructive',
      });
    },
  });

  // Progress to next phase mutation
  const progressPhase = useMutation({
    mutationFn: async (currentPhase: string) => {
      return await apiRequest('POST', `/api/projects/${projectId}/workflow/progress`, {
        currentPhase
      });
    },
    onSuccess: (data) => {
      toast({
        title: 'Phase Progressed',
        description: data.message || 'Successfully moved to next phase',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/workflow/status`] });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/workflow/analytics`] });
      if (onPhaseChange && data.nextPhase) {
        onPhaseChange(data.nextPhase.phase);
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to progress workflow',
        variant: 'destructive',
      });
    },
  });

  const handleProgressPhase = async () => {
    if (!workflowStatus?.currentPhase) return;
    
    setIsProgressing(true);
    try {
      await progressPhase.mutateAsync(workflowStatus.currentPhase.phase);
    } finally {
      setIsProgressing(false);
    }
  };

  const getPhaseStatusBadge = (status: string, slaStatus?: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">Completed</Badge>;
      case 'in_progress':
        const slaVariant = slaStatus === 'breached' ? 'destructive' : 
                          slaStatus === 'at_risk' ? 'secondary' : 'default';
        return <Badge variant={slaVariant}>In Progress</Badge>;
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      case 'skipped':
        return <Badge variant="secondary">Skipped</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSLAIndicator = (metric?: ProcessMetric) => {
    if (!metric) return null;
    
    const { slaStatus, durationMinutes, slaTarget } = metric;
    const isOverdue = slaTarget && durationMinutes && durationMinutes > slaTarget;
    
    if (slaStatus === 'breached' || isOverdue) {
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    } else if (slaStatus === 'at_risk') {
      return <Clock className="h-4 w-4 text-yellow-500" />;
    } else {
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading workflow status...
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            Failed to load workflow status
          </div>
        </CardContent>
      </Card>
    );
  }

  // If workflow not initialized, show initialization option
  if (!workflowStatus || workflowStatus.phases.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Enhanced Workflow Tracking
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <p className="text-muted-foreground">
              Enhanced workflow tracking is not yet enabled for this project.
            </p>
            <Button 
              onClick={() => initializeWorkflow.mutate()}
              disabled={initializeWorkflow.isPending}
            >
              {initializeWorkflow.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Initializing...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Initialize Enhanced Workflow
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const processMetrics = analytics?.processMetrics?.metrics || [];

  return (
    <div className="space-y-6">
      {/* Overall Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Workflow Progress
            </span>
            <Badge variant="outline">
              {Math.round(workflowStatus.overallProgress)}% Complete
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={workflowStatus.overallProgress} className="mb-4" />
          
          {/* Current Phase Info */}
          {workflowStatus.currentPhase && (
            <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg">
              <div>
                <div className="font-semibold">
                  Current: {PHASE_LABELS[workflowStatus.currentPhase.phase as keyof typeof PHASE_LABELS]}
                </div>
                <div className="text-sm text-muted-foreground">
                  {PHASE_DESCRIPTIONS[workflowStatus.currentPhase.phase as keyof typeof PHASE_DESCRIPTIONS]}
                </div>
                {workflowStatus.currentPhase.startedAt && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Started: {formatDate(workflowStatus.currentPhase.startedAt)}
                  </div>
                )}
              </div>
              
              {workflowStatus.nextPhase && (
                <Button 
                  onClick={handleProgressPhase}
                  disabled={isProgressing || progressPhase.isPending}
                  size="sm"
                >
                  {isProgressing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Progressing...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="mr-2 h-4 w-4" />
                      Progress to {PHASE_LABELS[workflowStatus.nextPhase.phase as keyof typeof PHASE_LABELS]}
                    </>
                  )}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Phase Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Phase Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {workflowStatus.phases.map((phase, index) => {
              const metric = processMetrics.find(m => m.phase === phase.phase);
              const isActive = phase.status === 'in_progress';
              
              return (
                <div 
                  key={phase.id}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    isActive ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-sm text-muted-foreground">
                        {index + 1}.
                      </span>
                      <div>
                        <div className="font-semibold">
                          {PHASE_LABELS[phase.phase as keyof typeof PHASE_LABELS]}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {PHASE_DESCRIPTIONS[phase.phase as keyof typeof PHASE_DESCRIPTIONS]}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    {getSLAIndicator(metric)}
                    
                    {metric?.durationMinutes && (
                      <div className="text-sm text-muted-foreground">
                        {metric.durationMinutes}m
                        {metric.slaTarget && ` / ${metric.slaTarget}m`}
                      </div>
                    )}
                    
                    {getPhaseStatusBadge(phase.status, metric?.slaStatus)}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Summary */}
      {analytics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Process Analytics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {analytics.summary?.totalTalentInvited || 0}
                </div>
                <div className="text-sm text-muted-foreground">Talent Invited</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {Math.round(analytics.summary?.talentResponseRate || 0)}%
                </div>
                <div className="text-sm text-muted-foreground">Response Rate</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {Math.round(analytics.summary?.averageResponseTime || 0)}h
                </div>
                <div className="text-sm text-muted-foreground">Avg Response Time</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {analytics.processMetrics?.overallSLAStatus === 'breached' ? 
                    <AlertTriangle className="h-6 w-6 text-red-500 mx-auto" /> :
                    <CheckCircle className="h-6 w-6 text-green-500 mx-auto" />
                  }
                </div>
                <div className="text-sm text-muted-foreground">SLA Status</div>
              </div>
            </div>
            
            {analytics.processMetrics?.bottlenecks?.length > 0 && (
              <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                <div className="text-sm font-semibold text-yellow-800 mb-1">Identified Bottlenecks:</div>
                <div className="text-sm text-yellow-700">
                  {analytics.processMetrics.bottlenecks.join(', ')}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}