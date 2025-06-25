import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { API_ROUTES, API_BASE_URL, ADMIN_API_ROUTES } from "@/lib/constants";
import { useLocation } from "wouter";
import { Loader2, Check, X, ArrowRight, Calendar, DollarSign, MapPin, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatCurrency, formatDate } from "@/lib/utils";
import { type Project } from "@shared/schema";

interface ProjectReviewCardProps {
  project: Project;
  onRefresh: () => void;
}

// Component for displaying a single project awaiting review
export function ProjectReviewCard({ project, onRefresh }: ProjectReviewCardProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  // Mutation for approving a project
  const approveProject = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `${API_BASE_URL}/admin/projects/${project.id}/approve`);
    },
    onSuccess: () => {
      toast({
        title: "Project Approved",
        description: "The project has been approved and moved to the matching stage.",
      });
      // Invalidate both the pending projects list and the count query
      onRefresh();
      queryClient.invalidateQueries({ queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to approve project. Please try again.",
        variant: "destructive",
      });
      console.error("Error approving project:", error);
    },
  });

  // Mutation for rejecting a project
  const rejectProject = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", `${API_BASE_URL}/admin/projects/${project.id}/reject`, {
        feedback: rejectionReason
      });
    },
    onSuccess: () => {
      toast({
        title: "Project Rejected",
        description: "The project has been returned to the client for revisions.",
      });
      setRejectDialogOpen(false);
      setRejectionReason("");
      // Invalidate both the pending projects list and the count query
      onRefresh();
      queryClient.invalidateQueries({ queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to reject project. Please try again.",
        variant: "destructive",
      });
      console.error("Error rejecting project:", error);
    },
  });

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{project.title}</CardTitle>
            <CardDescription className="mt-1">
              Client ID: {project.clientId} • Submitted on {formatDate(project.createdAt)}
            </CardDescription>
          </div>
          <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
            Pending Review
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3 pt-0">
        <p className="text-sm text-muted-foreground mb-4">{project.description}</p>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          {project.budgetMax && (
            <div className="flex items-center">
              <DollarSign className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm">
                {formatCurrency(project.budgetMax)}
              </span>
            </div>
          )}
          
          {project.location && (
            <div className="flex items-center">
              <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm">{project.location}</span>
            </div>
          )}
          
          {project.deadline && (
            <div className="flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
              <span className="text-sm">{formatDate(project.deadline)}</span>
            </div>
          )}
        </div>
        
        {project.brief && (
          <div className="mt-2 mb-4">
            <h4 className="text-sm font-medium mb-1">Brief</h4>
            <p className="text-sm text-muted-foreground">{project.brief}</p>
          </div>
        )}
        
        <div className="mt-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate(`/admin/projects/${project.id}/view`)}
          >
            View Full Details
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </CardContent>
      <CardFooter className="border-t pt-4 flex justify-end space-x-2">
        <Button
          variant="outline"
          onClick={() => setRejectDialogOpen(true)}
          disabled={rejectProject.isPending}
        >
          {rejectProject.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Rejecting...
            </>
          ) : (
            <>
              <X className="mr-2 h-4 w-4" />
              Return for Revisions
            </>
          )}
        </Button>
        <Button
          onClick={() => approveProject.mutate()}
          disabled={approveProject.isPending}
        >
          {approveProject.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Approving...
            </>
          ) : (
            <>
              <Check className="mr-2 h-4 w-4" />
              Approve Project
            </>
          )}
        </Button>
      </CardFooter>
      
      {/* Rejection Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Return Project for Revisions</DialogTitle>
            <DialogDescription>
              Provide feedback to the client about what needs to be revised before resubmission.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Provide feedback on what needs to be improved..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => rejectProject.mutate()}
              disabled={rejectProject.isPending || !rejectionReason.trim()}
            >
              {rejectProject.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Feedback"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// Component for displaying a list of projects pending review
export function PendingProjectsReview() {
  const { toast } = useToast();
  
  // Query to fetch pending projects
  const { data: pendingReviewProjects = [], isLoading, refetch } = useQuery<Project[]>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS],
  });
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold">Projects Pending Review</h2>
        <Button variant="outline" onClick={() => refetch()}>
          Refresh
        </Button>
      </div>
      
      {isLoading ? (
        <div className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p className="text-muted-foreground">Loading projects...</p>
        </div>
      ) : pendingReviewProjects.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-lg mb-2">No projects pending review</p>
            <p className="text-muted-foreground">
              All submitted projects have been reviewed. Check back later for new submissions.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div>
          {pendingReviewProjects.map((project) => (
            <ProjectReviewCard 
              key={project.id} 
              project={project} 
              onRefresh={refetch}
            />
          ))}
        </div>
      )}
    </div>
  );
}