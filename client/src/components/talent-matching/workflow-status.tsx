import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  CheckCircle, 
  Clock, 
  Users, 
  FileText, 
  Award,
  ArrowRight,
  AlertCircle 
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface WorkflowStatusProps {
  projectId: number;
  onActionClick?: (action: string) => void;
  demoMode?: boolean;
}

export function WorkflowStatus({ projectId, onActionClick, demoMode = false }: WorkflowStatusProps) {
  // Mock data for demo mode
  const mockWorkflowStatus = {
    phase: 'matches_review',
    progress: 35,
    totalMatches: 10,
    availabilityChecks: 0,
    shortlistItems: 0,
    treatments: 0,
    analytics: {
      avgResponseTime: 0,
      matchQuality: 0.89,
      clientSatisfaction: 0
    }
  };

  const { data: workflowStatus, isLoading } = useQuery({
    queryKey: ['workflow-status', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/talent-matching/projects/${projectId}/workflow/status`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch workflow status');
      }
      return response.json();
    },
    enabled: !demoMode
  });

  // Use mock data in demo mode or when real data is unavailable
  const data = demoMode ? mockWorkflowStatus : (workflowStatus || mockWorkflowStatus);

  if (isLoading && !demoMode) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workflow Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'draft':
        return { label: 'Draft', color: 'bg-gray-100 text-gray-800', icon: FileText };
      case 'matching_initiated':
        return { label: 'Matching Initiated', color: 'bg-blue-100 text-blue-800', icon: Clock };
      case 'admin_review':
        return { label: 'Admin Review', color: 'bg-yellow-100 text-yellow-800', icon: Users };
      case 'availability_pending':
        return { label: 'Availability Pending', color: 'bg-purple-100 text-purple-800', icon: Clock };
      case 'client_review':
        return { label: 'Client Review', color: 'bg-orange-100 text-orange-800', icon: Users };
      case 'treatments_ready':
        return { label: 'Treatments Ready', color: 'bg-indigo-100 text-indigo-800', icon: FileText };
      case 'awarded':
        return { label: 'Awarded', color: 'bg-green-100 text-green-800', icon: Award };
      case 'completed':
        return { label: 'Completed', color: 'bg-green-100 text-green-800', icon: CheckCircle };
      default:
        return { label: 'Unknown', color: 'bg-gray-100 text-gray-800', icon: Clock };
    }
  };

  const getWorkflowProgress = (status: string) => {
    const stages = [
      'draft',
      'matching_initiated',
      'admin_review',
      'availability_pending',
      'client_review',
      'treatments_ready',
      'awarded'
    ];
    
    const currentIndex = stages.indexOf(status);
    return currentIndex >= 0 ? ((currentIndex + 1) / stages.length) * 100 : 0;
  };

  const statusInfo = getStatusInfo(data?.currentPhase || data?.phase || 'admin_review');
  const StatusIcon = statusInfo.icon;
  const progress = data?.phaseProgress || data?.progress || getWorkflowProgress(data?.currentPhase || data?.phase || 'admin_review');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StatusIcon className="h-5 w-5" />
          Talent Matching Workflow
        </CardTitle>
        <CardDescription>
          Track the progress of your talent matching process
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Status */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Current Status</p>
            <Badge className={statusInfo.color}>
              {statusInfo.label}
            </Badge>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="w-full" />
        </div>

        {/* Workflow Metrics */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-slate-50 p-3 rounded-lg">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Matches Found</span>
            </div>
            <p className="text-2xl font-bold text-blue-600">
              {data?.matchCount || data?.totalMatches || 0}
            </p>
          </div>
          
          <div className="bg-slate-50 p-3 rounded-lg">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-600" />
              <span className="text-sm font-medium">Availability Checks</span>
            </div>
            <p className="text-2xl font-bold text-orange-600">
              {data?.availabilityCheckCount || data?.availabilityChecks || 0}
            </p>
          </div>
        </div>

        {/* Available Actions */}
        <div className="space-y-3">
          <p className="text-sm font-medium">Available Actions</p>
          
          {(data?.currentPhase === 'draft' || data?.phase === 'draft') && (
            <Button 
              onClick={() => onActionClick?.('initiate-matching')}
              className="w-full"
            >
              <Users className="h-4 w-4 mr-2" />
              Initiate Matching Process
            </Button>
          )}
          
          {(data?.currentPhase === 'matching_initiated' || data?.phase === 'matching_initiated') && (
            <Button 
              onClick={() => onActionClick?.('review-matches')}
              className="w-full"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Review Matches
            </Button>
          )}
          
          {(data?.currentPhase === 'admin_review' || data?.phase === 'admin_review') && (
            <Button 
              onClick={() => onActionClick?.('send-availability-checks')}
              className="w-full"
            >
              <ArrowRight className="h-4 w-4 mr-2" />
              Send Availability Checks
            </Button>
          )}
          
          {(data?.currentPhase === 'availability_pending' || data?.phase === 'availability_pending') && (
            <Button 
              onClick={() => onActionClick?.('view-responses')}
              variant="outline"
              className="w-full"
            >
              <Clock className="h-4 w-4 mr-2" />
              View Responses
            </Button>
          )}
          
          {(data?.currentPhase === 'client_review' || data?.phase === 'client_review') && (
            <Button 
              onClick={() => onActionClick?.('create-shortlist')}
              className="w-full"
            >
              <FileText className="h-4 w-4 mr-2" />
              Create Shortlist
            </Button>
          )}
        </div>

        {/* Workflow Timeline */}
        <div className="space-y-3">
          <p className="text-sm font-medium">Workflow Timeline</p>
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Project Created</span>
            </div>
            
            {data?.phase !== 'draft' && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Matching Initiated</span>
              </div>
            )}
            
            {workflowStatus?.matchesCount > 0 && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Matches Generated</span>
              </div>
            )}
            
            {workflowStatus?.availabilityChecks > 0 && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Availability Checks Sent</span>
              </div>
            )}
            
            {workflowStatus?.status === 'awarded' && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Project Awarded</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}