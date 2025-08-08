import { formatDate, formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { type Project, type ProjectStatus } from "@shared/schema";
import { useLocation } from "wouter";
import { CalendarIcon, MapPinIcon, DollarSignIcon, Tags, FileText } from "lucide-react";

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
      case "matching": return 35;
      case "availability_check": return 50;
      case "shortlisting": return 65;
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
      case "availability_check": return "bg-purple-500";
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
      case "availability_check": return "purple"; // Using purple for availability check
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
      case "availability_check": return "Checking Availability";
      case "shortlisting": return "Shortlisting";
      case "selection": return "Director Selection";
      case "completed": return "Completed";
      case "cancelled": return "Cancelled";
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  // Helper function to get initials from project title for placeholder
  const getProjectInitials = (title: string) => {
    return title
      .split(' ')
      .map(word => word.charAt(0))
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="bg-white shadow overflow-hidden rounded-lg mb-6">
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-start space-x-3 flex-1">
            {/* Project Thumbnail */}
            <Avatar className="h-12 w-12 flex-shrink-0">
              <AvatarImage 
                src={project.thumbnailImageUrl} 
                alt={`${project.title} thumbnail`} 
              />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-sm">
                {project.thumbnailImageUrl ? (
                  <FileText className="h-6 w-6" />
                ) : (
                  getProjectInitials(project.title)
                )}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-medium text-gray-900 truncate">{project.title}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Created {formatDate(project.createdAt)}
                {project.deadline && ` · Due by ${formatDate(project.deadline)}`}
              </p>
            </div>
          </div>
          <Badge variant={getStatusBadge(project.status)}>
            {getStatusText(project.status)}
          </Badge>
        </div>

        {/* Super simplified progress bar with inline styles */}
        <div style={{
          margin: '16px 0 24px 0',
          width: '100%',
          position: 'relative'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: '#6b7280',
            marginBottom: '4px'
          }}>
            <span>Draft</span>
            <span>Review</span>
            <span>Matching</span>
            <span>Shortlist</span>
            <span>Selection</span>
            <span>Complete</span>
          </div>
          
          {/* Base bar */}
          <div style={{
            width: '100%',
            height: '8px',
            backgroundColor: '#e5e7eb',
            borderRadius: '9999px',
            overflow: 'hidden'
          }}>
            {/* Progress indicator */}
            <div 
              style={{
                height: '8px',
                borderRadius: '9999px',
                width: `${getProgressPercentage(project.status)}%`,
                backgroundColor: 
                  project.status === 'draft' ? '#6b7280' :
                  project.status === 'pending_review' ? '#3b82f6' :
                  project.status === 'matching' ? '#3b82f6' :
                  project.status === 'availability_check' ? '#8b5cf6' :
                  project.status === 'shortlisting' ? '#f59e0b' :
                  project.status === 'selection' ? '#6366f1' :
                  project.status === 'completed' ? '#10b981' : '#ef4444'
              }}
            />
          </div>
          
          <div style={{
            fontSize: '12px',
            color: '#6b7280',
            textAlign: 'right',
            marginTop: '4px'
          }}>
            {getStatusText(project.status)} - {getProgressPercentage(project.status)}% Complete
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
                {project.budgetMax
                  ? `${formatCurrency(project.budgetMax)}`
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
        ) : project.status === "availability_check" ? (
          <div className="mt-4 bg-purple-50 p-3 rounded-md">
            <h4 className="font-medium text-purple-700 mb-2">
              Checking Director Availability
            </h4>
            <p className="text-xs text-purple-600">
              We're contacting matched directors to confirm their availability and interest in your project.
              This typically takes 24-48 hours.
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
            onClick={() => {
              setTimeout(() => {
                navigate(`/projects/${project.id}`);
              }, 200);
            }}
          >
            View Details
          </Button>
          
          {project.status === "draft" ? (
            <Button 
              size="sm"
              className="bg-blue-500 hover:bg-blue-600" 
              onClick={() => {
                setTimeout(() => {
                  navigate(`/projects/${project.id}/edit`);
                }, 200);
              }}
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