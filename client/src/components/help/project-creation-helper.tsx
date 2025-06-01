import { ContextualHelp } from "@/components/ui/contextual-help";

interface ProjectCreationHelperProps {
  projectData?: {
    title?: string;
    description?: string;
    budget?: { min?: number; max?: number };
    deadline?: string;
    deliverables?: string[];
    location?: string;
  };
  variant?: "icon" | "inline" | "floating";
  className?: string;
}

export function ProjectCreationHelper({ 
  projectData, 
  variant = "icon",
  className 
}: ProjectCreationHelperProps) {
  return (
    <ContextualHelp
      context="project-creation"
      data={projectData}
      variant={variant}
      position="bottom"
      className={className}
    />
  );
}

export function BudgetPlanningHelper({ 
  budgetData,
  variant = "inline"
}: {
  budgetData?: any;
  variant?: "icon" | "inline" | "floating";
}) {
  return (
    <ContextualHelp
      context="budget-planning"
      data={budgetData}
      variant={variant}
      position="right"
    />
  );
}

export function ProjectEditingHelper({ 
  projectData,
  variant = "icon"
}: {
  projectData?: any;
  variant?: "icon" | "inline" | "floating";
}) {
  return (
    <ContextualHelp
      context="project-editing"
      data={projectData}
      variant={variant}
      position="bottom"
    />
  );
}