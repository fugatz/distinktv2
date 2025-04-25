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
            {project.budgetMin && project.budgetMax
              ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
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

  return (
    <>
      <div className="bg-white shadow overflow-hidden sm:rounded-lg mb-6">
        <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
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
              : "Draft"}
          </Badge>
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
