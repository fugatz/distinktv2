import { useState } from "react";
import { formatDate, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";
import { PROJECT_STATUS_COLORS } from "@/lib/constants";
import { ProjectModal } from "@/components/modals/project-modal";
import { type Project, type ProjectStatus } from "@shared/schema";

interface ProjectCardProps {
  project: Project & {
    tags?: { id: number; name: string }[];
    shortlistedDirectors?: { id: number; name: string; profileImageUrl?: string }[];
    matchingProgress?: number;
  };
  onViewShortlist?: (projectId: number) => void;
}

export function ProjectCard({ project, onViewShortlist }: ProjectCardProps) {
  const [showModal, setShowModal] = useState(false);

  const getStatusVariant = (status: ProjectStatus) => {
    return PROJECT_STATUS_COLORS[status] as
      | "blue"
      | "amber"
      | "emerald"
      | "gray"
      | "indigo"
      | "red"
      | undefined;
  };

  const renderProjectDetails = () => {
    return (
      <dl>
        <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
          <dt className="text-sm font-medium text-gray-500">Budget Range</dt>
          <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
            {(project.extractedBudgetMin && project.extractedBudgetMax) || (project.budgetMin && project.budgetMax)
              ? `${formatCurrency((project.extractedBudgetMin || project.budgetMin)!)} - ${formatCurrency((project.extractedBudgetMax || project.budgetMax)!)}`
              : "Not specified"}
          </dd>
        </div>
        <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
          <dt className="text-sm font-medium text-gray-500">Project Type</dt>
          <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
            {project.projectType || "Not specified"}
          </dd>
        </div>
        {project.tags && project.tags.length > 0 && (
          <div className="bg-gray-50 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Required Tags</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <Badge key={tag.id} variant="blue" size="sm">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            </dd>
          </div>
        )}

        {project.status === "matching" && project.matchingProgress !== undefined ? (
          <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">AI Matching Progress</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <div className="flex items-center">
                <span className="mr-3 text-amber-500 font-medium">{project.matchingProgress}%</span>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-amber-500 h-2 rounded-full"
                    style={{ width: `${project.matchingProgress}%` }}
                  ></div>
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Our AI is identifying the best directors for your project. You'll receive
                recommendations within 24 hours.
              </p>
            </dd>
          </div>
        ) : project.shortlistedDirectors && project.shortlistedDirectors.length > 0 ? (
          <div className="bg-white px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
            <dt className="text-sm font-medium text-gray-500">Shortlisted Directors</dt>
            <dd className="mt-1 text-sm text-gray-900 sm:mt-0 sm:col-span-2">
              <div className="flex -space-x-2 overflow-hidden">
                {project.shortlistedDirectors.slice(0, 4).map((director) => (
                  <Avatar key={director.id} className="h-8 w-8 ring-2 ring-white">
                    <AvatarImage src={director.profileImageUrl} alt={director.name} />
                    <AvatarFallback>{getInitials(director.name)}</AvatarFallback>
                  </Avatar>
                ))}
                {project.shortlistedDirectors.length > 4 && (
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 ring-2 ring-white">
                    <span className="text-xs font-medium text-gray-500">
                      +{project.shortlistedDirectors.length - 4}
                    </span>
                  </div>
                )}
              </div>
            </dd>
          </div>
        ) : null}
      </dl>
    );
  };

  const renderActions = () => {
    return (
      <div className="border-t border-gray-200 bg-gray-50 px-4 py-4 sm:px-6 flex justify-end gap-4">
        <Button variant="outline" size="sm" onClick={() => setShowModal(true)}>
          View Brief
        </Button>
        {project.status === "shortlisting" || project.status === "selection" ? (
          <Button size="sm" onClick={() => onViewShortlist && onViewShortlist(project.id)}>
            Review Shortlist
          </Button>
        ) : project.status === "matching" ? (
          <Button size="sm" variant="outline" disabled className="text-gray-400 bg-gray-100 cursor-not-allowed">
            AI Matching in Progress
          </Button>
        ) : null}
      </div>
    );
  };

  // Calculate progress percentage based on project status
  const getProgressPercentage = (status: ProjectStatus) => {
    switch (status) {
      case "draft": return 10;
      case "pending_review": return 20;
      case "matching": return 40;
      case "shortlisting": return 60;
      case "selection": return 80;
      case "completed": return 100;
      case "cancelled": return 0;
      default: return 0;
    }
  };

  // Get color for progress bar based on status
  const getProgressColor = (status: ProjectStatus) => {
    switch (status) {
      case "draft": return "bg-gray-500";
      case "pending_review": return "bg-blue-500";
      case "matching": return "bg-blue-500";
      case "shortlisting": return "bg-amber-500";
      case "selection": return "bg-indigo-500";
      case "completed": return "bg-emerald-500";
      case "cancelled": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  return (
    <>
      <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
        <div className="px-4 py-5 sm:px-6">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="text-lg leading-6 font-medium text-gray-900">{project.title}</h3>
              <p className="mt-1 max-w-2xl text-sm text-gray-500">
                Created on {formatDate(project.createdAt)}
                {project.deadline && ` • Due by ${formatDate(project.deadline)}`}
              </p>
            </div>
            <Badge variant={getStatusVariant(project.status)} size="lg">
              {project.status === "matching"
                ? "Director Matching"
                : project.status === "shortlisting"
                ? "Shortlisting"
                : project.status === "selection"
                ? "Director Selection"
                : project.status === "completed"
                ? "Completed"
                : project.status === "cancelled"
                ? "Cancelled"
                : project.status === "pending_review"
                ? "Pending Review"
                : "Draft"}
            </Badge>
          </div>
          
          {/* Horizontal progress bar */}
          <div className="relative w-full h-6 mt-2">
            <div className="flex items-center relative z-10">
              {/* Draft stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "draft" ? "bg-gray-500" : getProgressPercentage(project.status) >= 10 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Draft</span>
              </div>
              <div className="flex-grow mx-1 h-1 bg-gray-200"></div>
              
              {/* Review stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "pending_review" ? "bg-blue-500" : getProgressPercentage(project.status) >= 20 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Review</span>
              </div>
              <div className="flex-grow mx-1 h-1 bg-gray-200"></div>
              
              {/* Matching stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "matching" ? "bg-blue-500" : getProgressPercentage(project.status) >= 40 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Matching</span>
              </div>
              <div className="flex-grow mx-1 h-1 bg-gray-200"></div>
              
              {/* Shortlisting stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "shortlisting" ? "bg-amber-500" : getProgressPercentage(project.status) >= 60 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Shortlist</span>
              </div>
              <div className="flex-grow mx-1 h-1 bg-gray-200"></div>
              
              {/* Selection stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "selection" ? "bg-indigo-500" : getProgressPercentage(project.status) >= 80 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Selection</span>
              </div>
              <div className="flex-grow mx-1 h-1 bg-gray-200"></div>
              
              {/* Completed stage */}
              <div className="flex flex-col items-center">
                <div className={`w-5 h-5 rounded-full border-2 border-white ${project.status === "completed" ? "bg-emerald-500" : getProgressPercentage(project.status) >= 100 ? getProgressColor(project.status) : "bg-gray-200"}`}></div>
                <span className="text-xs text-gray-500 mt-1">Complete</span>
              </div>
            </div>
            
            {/* Colored progress line */}
            <div 
              className={`absolute top-[9px] left-[10px] h-1 ${getProgressColor(project.status)} rounded z-0`}
              style={{ width: `${Math.min(getProgressPercentage(project.status), 100) * 0.982}%` }}
            ></div>
          </div>
        </div>
        <div className="border-t border-gray-200">{renderProjectDetails()}</div>
        {renderActions()}
      </div>
      
      <ProjectModal
        project={project}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      />
    </>
  );
}
