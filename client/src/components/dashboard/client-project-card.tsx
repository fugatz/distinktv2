import { formatDate, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { type Project, type ProjectStatus } from "@shared/schema";
import { useLocation } from "wouter";
import { CalendarIcon, MapPinIcon, DollarSignIcon, Tags } from "lucide-react";

interface ClientProjectCardProps {
  project: Project & {
    tags?: { id: number; name: string }[];
    shortlistedDirectors?: { id: number; name: string; profileImageUrl?: string }[];
    matchingProgress?: number;
  };
  onViewShortlist?: (projectId: number) => void;
}

export function ClientProjectCard({ project, onViewShortlist }: ClientProjectCardProps) {
  const [, navigate] = useLocation();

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

  // Get badge variant based on status
  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case "draft": return "secondary";
      case "pending_review": return "blue";
      case "matching": return "blue";
      case "shortlisting": return "amber";
      case "selection": return "indigo";
      case "completed": return "emerald";
      case "cancelled": return "red";
      default: return "secondary";
    }
  };

  const getStatusText = (status: ProjectStatus) => {
    switch (status) {
      case "draft": return "Draft";
      case "pending_review": return "Pending Review";
      case "matching": return "Director Matching";
      case "shortlisting": return "Shortlisting";
      case "selection": return "Director Selection";
      case "completed": return "Completed";
      case "cancelled": return "Cancelled";
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  return (
    <div className="bg-white shadow overflow-hidden rounded-lg mb-6">
      <div className="p-5">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h3 className="text-lg font-medium text-gray-900">{project.title}</h3>
            <p className="text-sm text-gray-500 mt-1">
              Created {formatDate(project.createdAt)}
              {project.deadline && ` · Due by ${formatDate(project.deadline)}`}
            </p>
          </div>
          <Badge variant={getStatusBadge(project.status)}>
            {getStatusText(project.status)}
          </Badge>
        </div>

        {/* Horizontal progress bar */}
        <div className="relative w-full h-6 mt-4 mb-6">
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
          
          {/* Debug info */}
          <div className="text-xs text-gray-500 mt-2 text-right">
            Status: {project.status} | Progress: {getProgressPercentage(project.status)}% | Color: {getProgressColor(project.status)}
          </div>
        </div>

        {/* Project brief summary */}
        {project.description && (
          <p className="text-gray-600 mb-4 line-clamp-2">{project.description}</p>
        )}

        {/* Project key details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start">
            <DollarSignIcon className="h-5 w-5 text-gray-400 mr-2 mt-0.5" />
            <div>
              <p className="font-medium text-gray-500">Budget</p>
              <p className="text-gray-800">
                {project.budgetMin && project.budgetMax
                  ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
                  : "Not specified"}
              </p>
            </div>
          </div>
          
          <div className="flex items-start">
            <CalendarIcon className="h-5 w-5 text-gray-400 mr-2 mt-0.5" />
            <div>
              <p className="font-medium text-gray-500">Deadline</p>
              <p className="text-gray-800">
                {project.deadline ? formatDate(project.deadline) : "Not specified"}
              </p>
            </div>
          </div>
          
          <div className="flex items-start">
            <MapPinIcon className="h-5 w-5 text-gray-400 mr-2 mt-0.5" />
            <div>
              <p className="font-medium text-gray-500">Location</p>
              <p className="text-gray-800">
                {project.location || "Not specified"}
              </p>
            </div>
          </div>
        </div>

        {/* Project tags */}
        {project.tags && project.tags.length > 0 && (
          <div className="mt-4 flex items-start">
            <Tags className="h-5 w-5 text-gray-400 mr-2 mt-0.5" />
            <div>
              <p className="font-medium text-gray-500 mb-1">Project Tags</p>
              <div className="flex flex-wrap gap-1">
                {project.tags.map((tag) => (
                  <Badge key={tag.id} variant="outline" className="text-xs">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Matching progress or shortlisted directors */}
        {project.status === "matching" && project.matchingProgress !== undefined ? (
          <div className="mt-4 bg-blue-50 p-3 rounded-md">
            <h4 className="font-medium text-blue-700 mb-2">AI Matching in Progress</h4>
            <div className="flex items-center">
              <span className="mr-3 text-blue-700 font-medium">{project.matchingProgress}%</span>
              <div className="w-full bg-blue-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{ width: `${project.matchingProgress}%` }}
                ></div>
              </div>
            </div>
            <p className="mt-2 text-xs text-blue-600">
              Our AI is identifying the best directors for your project. You'll receive
              recommendations within 24 hours.
            </p>
          </div>
        ) : project.status === "shortlisting" && project.shortlistedDirectors?.length ? (
          <div className="mt-4 bg-amber-50 p-3 rounded-md">
            <h4 className="font-medium text-amber-700 mb-2">
              {project.shortlistedDirectors.length} Directors Shortlisted
            </h4>
            <p className="text-xs text-amber-600">
              Review your shortlisted directors and select the ones you'd like to work with.
            </p>
          </div>
        ) : project.status === "selection" && project.shortlistedDirectors?.length ? (
          <div className="mt-4 bg-indigo-50 p-3 rounded-md">
            <h4 className="font-medium text-indigo-700 mb-2">
              Final Director Selection
            </h4>
            <p className="text-xs text-indigo-600">
              Review the treatments and choose your director to award the project.
            </p>
          </div>
        ) : null}

        {/* Action buttons */}
        <div className="flex justify-end mt-5 space-x-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(`/projects/${project.id}`)}
          >
            View Details
          </Button>
          
          {project.status === "draft" ? (
            <Button 
              size="sm"
              className="bg-blue-500 hover:bg-blue-600" 
              onClick={() => navigate(`/projects/${project.id}/edit`)}
            >
              Continue Editing
            </Button>
          ) : null}
          
          {project.status === "shortlisting" || project.status === "selection" ? (
            <Button 
              size="sm" 
              onClick={() => onViewShortlist && onViewShortlist(project.id)}
            >
              Review Shortlist
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}