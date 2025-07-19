import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertCircle, Target, Users, MessageSquare, Award, Trophy } from "lucide-react";

interface WorkflowPhaseAuditProps {
  projectId: number;
  currentPhase: string;
  matchCount: number;
  shortlistCount: number;
  availabilityCount: number;
}

export function WorkflowPhaseAudit({ 
  projectId, 
  currentPhase, 
  matchCount, 
  shortlistCount, 
  availabilityCount 
}: WorkflowPhaseAuditProps) {
  const phases = [
    {
      id: 'draft',
      name: '1. Draft',
      description: 'Project created, awaiting AI matching initiation',
      icon: Clock,
      uiComponents: ['Project creation form', 'Brief upload', 'Team member selection checkboxes'],
      dataSource: 'projects table',
      status: currentPhase === 'draft' ? 'active' : 'completed'
    },
    {
      id: 'ai_matching',
      name: '2. AI Matching',
      description: `AI analysis complete with ${matchCount} talent matches found`,
      icon: Target,
      uiComponents: ['Consolidated Talent tab', 'AI rationale display with Eye/Brain icons'],
      dataSource: 'directorProjectMatches, creatorProjectMatches, photographerProjectMatches, editorProjectMatches',
      status: matchCount > 0 ? 'completed' : (currentPhase === 'ai_matching' ? 'active' : 'pending'),
      aiRationaleDisplayed: true
    },
    {
      id: 'admin_review',
      name: '3. Admin Review',
      description: 'Admin curating matches and creating shortlist',
      icon: Users,
      uiComponents: ['Admin matching interface', 'Shortlist management', 'Match quality review'],
      dataSource: 'shortlists table',
      status: shortlistCount > 0 ? 'completed' : (currentPhase === 'admin_review' ? 'active' : 'pending')
    },
    {
      id: 'availability',
      name: '4. Availability',
      description: `Talent availability requests sent (${availabilityCount} responses)`,
      icon: MessageSquare,
      uiComponents: ['Availability request forms', 'Response tracking', 'Communication timeline'],
      dataSource: 'availabilityChecks table',
      status: availabilityCount > 0 ? 'completed' : (currentPhase === 'availability' ? 'active' : 'pending')
    },
    {
      id: 'client_review',
      name: '5. Client Review',
      description: 'Client reviewing available talent and making selections',
      icon: Award,
      uiComponents: ['Client selection interface', 'Talent profiles', 'Decision tracking'],
      dataSource: 'clientSelections table',
      status: currentPhase === 'client_review' ? 'active' : 'pending'
    },
    {
      id: 'treatments',
      name: '6. Treatments',
      description: 'Creative treatments being prepared by selected talent',
      icon: Target,
      uiComponents: ['Treatment upload interface', 'Review workflow', 'Feedback system'],
      dataSource: 'treatments table',
      status: currentPhase === 'treatments' ? 'active' : 'pending'
    },
    {
      id: 'awarded',
      name: '7. Awarded',
      description: 'Final talent selection made, project awarded',
      icon: Trophy,
      uiComponents: ['Award notification system', 'Contract generation', 'Project kickoff'],
      dataSource: 'awards table',
      status: currentPhase === 'awarded' ? 'active' : 'pending'
    },
    {
      id: 'completed',
      name: '8. Completed',
      description: 'Project successfully completed',
      icon: CheckCircle,
      uiComponents: ['Project summary', 'Performance metrics', 'Archive system'],
      dataSource: 'project completion tracking',
      status: currentPhase === 'completed' ? 'active' : 'pending'
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'active':
        return <Clock className="h-4 w-4 text-blue-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-100 text-green-800">Complete</Badge>;
      case 'active':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Active</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          8-Phase Workflow Audit - Project {projectId}
        </CardTitle>
        <CardDescription>
          Complete workflow mapping and UI component integration status
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {phases.map((phase) => {
            const Icon = phase.icon;
            return (
              <div key={phase.id} className="flex items-start gap-4 p-4 border rounded-lg">
                <div className="flex items-center gap-2">
                  {getStatusIcon(phase.status)}
                  <Icon className="h-5 w-5 text-gray-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold">{phase.name}</h4>
                    {getStatusBadge(phase.status)}
                    {phase.aiRationaleDisplayed && (
                      <Badge variant="outline" className="bg-purple-50 text-purple-700">
                        AI Rationale ✓
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{phase.description}</p>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="font-medium">UI Components:</span>
                      <ul className="list-disc list-inside text-gray-500 mt-1">
                        {phase.uiComponents.map((component, idx) => (
                          <li key={idx}>{component}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <span className="font-medium">Data Source:</span>
                      <p className="text-gray-500 mt-1">{phase.dataSource}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}