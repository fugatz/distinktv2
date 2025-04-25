import { formatDate, formatCurrency } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type Project } from "@shared/schema";

interface ProjectBriefModalProps {
  project: Project & {
    tags?: { id: number; name: string }[];
  };
  isOpen: boolean;
  onClose: () => void;
}

export function ProjectModal({ project, isOpen, onClose }: ProjectBriefModalProps) {
  if (!project) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">
            Project Brief: {project.title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4 my-4">
          <div>
            <h4 className="text-sm font-medium text-gray-500">Project Overview</h4>
            <p className="mt-1 text-sm text-gray-900 whitespace-pre-line">{project.description}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-500">Project Type</h4>
              <p className="mt-1 text-sm text-gray-900">{project.projectType || "Not specified"}</p>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-500">Budget Range</h4>
              <p className="mt-1 text-sm text-gray-900">
                {project.budgetMin && project.budgetMax
                  ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
                  : "Not specified"}
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-500">Created On</h4>
              <p className="mt-1 text-sm text-gray-900">{formatDate(project.createdAt)}</p>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-500">Deadline</h4>
              <p className="mt-1 text-sm text-gray-900">
                {project.deadline ? formatDate(project.deadline) : "Not specified"}
              </p>
            </div>
          </div>
          
          {project.tags && project.tags.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-500">Required Tags</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <Badge key={tag.id} variant="blue" size="sm">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
