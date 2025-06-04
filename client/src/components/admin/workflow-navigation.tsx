import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Users,
  UserCheck,
  MessageSquare,
  Star,
  Trophy,
  Target
} from "lucide-react";

interface WorkflowStep {
  id: string;
  title: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  status: "completed" | "current" | "pending" | "blocked";
  description: string;
}

interface WorkflowNavigationProps {
  projectId: string;
  currentStep: string;
  projectStatus: string;
  onNavigate?: (step: string) => void;
}

export function WorkflowNavigation({ 
  projectId, 
  currentStep, 
  projectStatus,
  onNavigate 
}: WorkflowNavigationProps) {
  const [, setLocation] = useLocation();

  const workflowSteps: WorkflowStep[] = [
    {
      id: "matching",
      title: "AI Matching",
      path: `/admin/projects/${projectId}/matching`,
      icon: Target,
      status: getStepStatus("matching", projectStatus, currentStep),
      description: "AI analyzes and matches directors"
    },
    {
      id: "curation",
      title: "Curation",
      path: `/admin/projects/${projectId}/curation`,
      icon: Users,
      status: getStepStatus("curation", projectStatus, currentStep),
      description: "Review and curate director list"
    },
    {
      id: "availability",
      title: "Availability",
      path: `/admin/projects/${projectId}/availability`,
      icon: Clock,
      status: getStepStatus("availability", projectStatus, currentStep),
      description: "Check director availability"
    },
    {
      id: "prospects",
      title: "Prospects",
      path: `/admin/projects/${projectId}/prospects`,
      icon: MessageSquare,
      status: getStepStatus("prospects", projectStatus, currentStep),
      description: "Manage prospect communications"
    },
    {
      id: "client-selection",
      title: "Client Selection",
      path: `/admin/projects/${projectId}/client-selection`,
      icon: UserCheck,
      status: getStepStatus("client-selection", projectStatus, currentStep),
      description: "Client reviews and selects directors"
    },
    {
      id: "shortlist",
      title: "Shortlist",
      path: `/admin/projects/${projectId}/shortlist`,
      icon: Star,
      status: getStepStatus("shortlist", projectStatus, currentStep),
      description: "Manage final shortlist"
    },
    {
      id: "final-selection",
      title: "Final Selection",
      path: `/admin/projects/${projectId}/final-selection`,
      icon: Trophy,
      status: getStepStatus("final-selection", projectStatus, currentStep),
      description: "Make final director selection"
    }
  ];

  const currentStepIndex = workflowSteps.findIndex(step => step.id === currentStep);
  const completedSteps = workflowSteps.filter(step => step.status === "completed").length;
  const progressPercentage = Math.round((completedSteps / workflowSteps.length) * 100);

  const handleNavigate = (stepId: string, stepPath: string) => {
    if (onNavigate) {
      onNavigate(stepId);
    }
    setLocation(stepPath);
  };

  const canNavigateToStep = (stepStatus: string) => {
    return stepStatus === "completed" || stepStatus === "current" || stepStatus === "pending";
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-6">
        {/* Progress Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold">Creative Assignment Workflow</h3>
            <Badge variant={progressPercentage === 100 ? "default" : "secondary"}>
              {completedSteps}/{workflowSteps.length} Complete
            </Badge>
          </div>
          <Progress value={progressPercentage} className="h-2" />
          <p className="text-sm text-muted-foreground mt-2">
            {progressPercentage}% complete - Step {currentStepIndex + 1} of {workflowSteps.length}
          </p>
        </div>

        {/* Step Navigation */}
        <div className="grid grid-cols-7 gap-2 mb-6">
          {workflowSteps.map((step, index) => {
            const Icon = step.icon;
            const isActive = step.id === currentStep;
            const canNavigate = canNavigateToStep(step.status);

            return (
              <div key={step.id} className="text-center">
                <Button
                  variant={isActive ? "default" : step.status === "completed" ? "secondary" : "outline"}
                  size="sm"
                  className={`w-full h-16 flex flex-col items-center justify-center p-2 ${
                    !canNavigate ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  onClick={() => canNavigate && handleNavigate(step.id, step.path)}
                  disabled={!canNavigate}
                >
                  <div className="flex items-center justify-center mb-1">
                    <Icon className="h-4 w-4" />
                    {step.status === "completed" && (
                      <CheckCircle className="h-3 w-3 ml-1 text-green-500" />
                    )}
                    {step.status === "blocked" && (
                      <AlertCircle className="h-3 w-3 ml-1 text-red-500" />
                    )}
                  </div>
                  <span className="text-xs font-medium leading-tight">{step.title}</span>
                </Button>
                <p className="text-xs text-muted-foreground mt-1 px-1">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              const prevStep = workflowSteps[currentStepIndex - 1];
              if (prevStep && canNavigateToStep(prevStep.status)) {
                handleNavigate(prevStep.id, prevStep.path);
              }
            }}
            disabled={currentStepIndex === 0 || !workflowSteps[currentStepIndex - 1]}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous Step
          </Button>

          <Button
            variant="default"
            size="sm"
            onClick={() => {
              const nextStep = workflowSteps[currentStepIndex + 1];
              if (nextStep && canNavigateToStep(nextStep.status)) {
                handleNavigate(nextStep.id, nextStep.path);
              }
            }}
            disabled={currentStepIndex === workflowSteps.length - 1 || !workflowSteps[currentStepIndex + 1]}
          >
            Next Step
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Helper function to determine step status based on project status and current step
function getStepStatus(
  stepId: string, 
  projectStatus: string, 
  currentStep: string
): "completed" | "current" | "pending" | "blocked" {
  const stepOrder = [
    "matching",
    "curation", 
    "availability",
    "prospects",
    "client-selection",
    "shortlist",
    "final-selection"
  ];

  const currentStepIndex = stepOrder.indexOf(currentStep);
  const stepIndex = stepOrder.indexOf(stepId);

  // Current step
  if (stepId === currentStep) {
    return "current";
  }

  // Completed steps (before current)
  if (stepIndex < currentStepIndex) {
    return "completed";
  }

  // Future steps
  if (stepIndex > currentStepIndex) {
    // Allow navigation to next step if current step can progress
    if (stepIndex === currentStepIndex + 1) {
      return "pending";
    }
    return "blocked";
  }

  return "pending";
}