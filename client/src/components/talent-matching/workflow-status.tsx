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
    phase: 'draft',
    progress: 10,
    totalMatches: 0,
    availabilityChecks: 0,
    shortlistItems: 0,
    treatments: 0,
    analytics: {
      avgResponseTime: 0,
      matchQuality: 0,
      clientSatisfaction: 0
    }
  };

  const { data: workflowStatus, isLoading } = useQuery({
    queryKey: [`/api/talent-matching/projects/${projectId}/workflow/status`],
    enabled: !demoMode,
    staleTime: 0, // Always fetch fresh data
    cacheTime: 0  // Don't cache the results
  });

  // Fetch match data to get accurate counts
  const { data: matchData } = useQuery({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    enabled: !demoMode,
    staleTime: 0,
  });

  // Calculate total matches from the match data
  const totalMatches = matchData ? 
    (matchData.directors?.length || 0) +
    (matchData.photographers?.length || 0) + 
    (matchData.editors?.length || 0) +
    (matchData.creators?.length || 0) : 0;
  
  // Use mock data in demo mode or when real data is unavailable
  let data = demoMode ? mockWorkflowStatus : (workflowStatus || mockWorkflowStatus);
  
  // Override match count with accurate data from the matches endpoint
  if (!demoMode && matchData) {
    data = {
      ...data,
      matchCount: totalMatches,
      totalMatches: totalMatches
    };
  }

  // Debug logging to see what data we're getting
  console.log("🔧 WorkflowStatus Debug:", {
    projectId,
    demoMode,
    isLoading,
    workflowStatus,
    matchData,
    totalMatches,
    data,
    currentPhase: data?.currentPhase,
    phase: data?.phase,
    matchCount: data?.matchCount || data?.totalMatches,
    finalDisplayValue: data?.matchCount || data?.totalMatches || totalMatches || 0
  });

  // Add specific logging for match counts
  console.log("🎯 Match Count Analysis:", {
    "data.matchCount": data?.matchCount,
    "data.totalMatches": data?.totalMatches,  
    "calculated totalMatches": totalMatches,
    "matchData exists": !!matchData,
    "matchData structure": matchData ? {
      directors: matchData.directors?.length,
      photographers: matchData.photographers?.length,
      editors: matchData.editors?.length,
      creators: matchData.creators?.length
    } : null
  });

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
      case 'admin_curation':
        return { label: 'Admin Curation', color: 'bg-yellow-100 text-yellow-800', icon: Users };
      case 'availability_pending':
        return { label: 'Availability Pending', color: 'bg-purple-100 text-purple-800', icon: Clock };
      case 'availability_check_sent':
        return { label: 'Availability Check Sent', color: 'bg-purple-100 text-purple-800', icon: Clock };
      case 'availability_complete':
        return { label: 'Availability Complete', color: 'bg-purple-100 text-purple-800', icon: CheckCircle };
      case 'client_review':
        return { label: 'Client Review', color: 'bg-orange-100 text-orange-800', icon: Users };
      case 'shortlist_notified':
        return { label: 'Shortlist Notified', color: 'bg-orange-100 text-orange-800', icon: Users };
      case 'treatments_ready':
        return { label: 'Treatments Ready', color: 'bg-indigo-100 text-indigo-800', icon: FileText };
      case 'selection_in_progress':
        return { label: 'Selection In Progress', color: 'bg-indigo-100 text-indigo-800', icon: FileText };
      case 'winner_selected':
        return { label: 'Winner Selected', color: 'bg-green-100 text-green-800', icon: Award };
      case 'awarded':
        return { label: 'Awarded', color: 'bg-green-100 text-green-800', icon: Award };
      case 'completed':
        return { label: 'Completed', color: 'bg-green-100 text-green-800', icon: CheckCircle };
      case 'error':
        return { label: 'Error', color: 'bg-red-100 text-red-800', icon: AlertCircle };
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
              {data?.matchCount || data?.totalMatches || totalMatches || 0}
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
          
          {/* Phase 1: Draft - Ready to start matching */}
          {(data?.currentPhase === 'draft' || data?.phase === 'draft') && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500 mb-2">
                DEBUG: Phase={data?.currentPhase || data?.phase} | Status showing Draft
              </div>
              <Button 
                onClick={() => onActionClick?.('initiate-matching')}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Users className="h-4 w-4 mr-2" />
                Initiate AI Matching
              </Button>
            </div>
          )}
          
          {/* Phase 2: Matching Initiated - In progress */}
          {(data?.currentPhase === 'matching_initiated' || data?.phase === 'matching_initiated') && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500 mb-2">
                DEBUG: Phase={data?.currentPhase || data?.phase} | Status showing Matching Initiated ✓
              </div>
              <div className="text-sm text-gray-600 text-center py-2">
                AI Matching process has been initiated. You can view existing matches or regenerate enhanced AI matches.
              </div>
              <Button 
                onClick={() => onActionClick?.('initiate-matching')}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                <Users className="h-4 w-4 mr-2" />
                Generate Enhanced AI Matches
              </Button>
              <Button 
                onClick={() => onActionClick?.('view-matches')}
                variant="outline"
                className="w-full"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                View Current Matches
              </Button>
            </div>
          )}
          
          {/* Phase 3: Admin Review - Review AI matches */}
          {(data?.currentPhase === 'admin_review' || data?.phase === 'admin_review') && (
            <div className="space-y-2">
              <Button 
                onClick={() => onActionClick?.('review-matches')}
                className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Review AI Matches
              </Button>
              <Button 
                onClick={() => onActionClick?.('approve-curation')}
                variant="outline"
                className="w-full"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Approve for Availability Check
              </Button>
            </div>
          )}
          
          {/* Phase 4: Admin Curation - Finalize match selection */}
          {(data?.currentPhase === 'admin_curation' || data?.phase === 'admin_curation') && (
            <Button 
              onClick={() => onActionClick?.('send-availability-checks')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Clock className="h-4 w-4 mr-2" />
              Send Availability Checks
            </Button>
          )}
          
          {/* Phase 5: Availability Pending - Waiting for talent responses */}
          {(data?.currentPhase === 'availability_pending' || data?.phase === 'availability_pending') && (
            <div className="space-y-2">
              <Button 
                onClick={() => onActionClick?.('view-responses')}
                variant="outline"
                className="w-full"
              >
                <Clock className="h-4 w-4 mr-2" />
                View Responses ({data?.availabilityCheckCount || 0})
              </Button>
              <Button 
                onClick={() => onActionClick?.('complete-availability')}
                className="w-full"
                disabled={!data?.availabilityCheckCount}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Availability Phase
              </Button>
            </div>
          )}
          
          {/* Phase 6: Availability Complete - Ready for client review */}
          {(data?.currentPhase === 'availability_complete' || data?.phase === 'availability_complete') && (
            <Button 
              onClick={() => onActionClick?.('present-to-client')}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white"
            >
              <Users className="h-4 w-4 mr-2" />
              Present to Client
            </Button>
          )}
          
          {/* Phase 7: Client Review - Client making selections */}
          {(data?.currentPhase === 'client_review' || data?.phase === 'client_review') && (
            <div className="space-y-2">
              <Button 
                onClick={() => onActionClick?.('create-shortlist')}
                className="w-full"
              >
                <FileText className="h-4 w-4 mr-2" />
                Create Shortlist
              </Button>
              <Button 
                onClick={() => onActionClick?.('notify-shortlist')}
                variant="outline"
                className="w-full"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Notify Shortlisted Talent
              </Button>
            </div>
          )}
          
          {/* Phase 8: Treatments Ready - Final selection phase */}
          {(data?.currentPhase === 'treatments_ready' || data?.phase === 'treatments_ready') && (
            <div className="space-y-2">
              <Button 
                onClick={() => onActionClick?.('review-treatments')}
                className="w-full"
              >
                <FileText className="h-4 w-4 mr-2" />
                Review Treatments
              </Button>
              <Button 
                onClick={() => onActionClick?.('select-winner')}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                <Award className="h-4 w-4 mr-2" />
                Select Winner
              </Button>
            </div>
          )}
          
          {/* Final Phases: Awarded/Completed */}
          {((data?.currentPhase === 'awarded' || data?.phase === 'awarded') || 
            (data?.currentPhase === 'completed' || data?.phase === 'completed')) && (
            <div className="text-center py-4">
              <div className="text-sm text-green-600 font-medium">
                🎉 Project Successfully Completed!
              </div>
            </div>
          )}
          
          {/* Error State */}
          {(data?.currentPhase === 'error' || data?.phase === 'error') && (
            <div className="space-y-2">
              <div className="text-sm text-red-600 text-center py-2">
                ⚠️ Workflow Error Detected
              </div>
              <Button 
                onClick={() => onActionClick?.('restart-workflow')}
                variant="outline"
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
              >
                <ArrowRight className="h-4 w-4 mr-2" />
                Restart Workflow
              </Button>
            </div>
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