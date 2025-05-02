import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import PageContainer from "@/components/layout/page-container";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ProjectCard } from "@/components/dashboard/project-card";
import { Button } from "@/components/ui/button";

import { useToast } from "@/hooks/use-toast";
import { API_ROUTES } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { Plus, ArrowRight, Pencil } from "lucide-react";
import { useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { type Project } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function ClientDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();



  // Fetch client projects
  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: [API_ROUTES.PROJECTS],
    enabled: !!user,
  });

  // Calculate project statistics
  const stats = [
    {
      title: "Active Projects",
      value: projects.filter(
        (p) => p.status === "matching" || p.status === "shortlisting" || p.status === "selection"
      ).length,
      bgColor: "bg-blue-50",
      textColor: "text-primary",
    },
    {
      title: "Needs Revision",
      value: projects.filter((p) => p.status === "draft" && p.adminFeedback).length,
      bgColor: "bg-amber-50",
      textColor: "text-amber-500",
    },
    {
      title: "Directors Shortlisted",
      value: 12, // This would come from the API in a real implementation
      bgColor: "bg-violet-50",
      textColor: "text-violet-500",
    },
    {
      title: "Completed Projects",
      value: projects.filter((p) => p.status === "completed").length,
      bgColor: "bg-emerald-50",
      textColor: "text-emerald-500",
    },
  ];

  // Handle view shortlist
  const handleViewShortlist = (projectId: number) => {
    // In a real implementation, this would navigate to the shortlist page for the project
    navigate(`/projects/${projectId}/shortlist`);
  };

  // Mutation for resubmitting a project
  const resubmitMutation = useMutation({
    mutationFn: async (projectId: number) => {
      const response = await apiRequest(
        "PATCH", 
        `/api/projects/${projectId}`, 
        { status: "pending_review" }
      );
      if (!response.ok) {
        throw new Error("Failed to resubmit project");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Project resubmitted",
        description: "Your project has been resubmitted for review.",
      });
      queryClient.invalidateQueries({ queryKey: [API_ROUTES.PROJECTS] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle resubmit project
  const handleResubmit = (projectId: number) => {
    resubmitMutation.mutate(projectId);
  };

  if (!user) {
    navigate(ROUTES.LOGIN);
    return null;
  }

  return (
    <PageContainer>
      <div className="pb-5 border-b border-gray-200 mb-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold leading-tight text-gray-900">Dashboard</h1>
        <Button onClick={() => navigate("/projects/new")}>
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          New Project
        </Button>
      </div>

      <StatsCard stats={stats} />

      {/* Projects that need attention (rejected projects with feedback) */}
      {projects.filter(p => p.status === "draft" && p.adminFeedback).length > 0 && (
        <>
          <h2 className="text-2xl font-semibold mb-4">Projects Needing Attention</h2>
          <div className="mb-8">
            {projects
              .filter(p => p.status === "draft" && p.adminFeedback)
              .map(project => (
                <div key={project.id} className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                  <div className="flex flex-col md:flex-row justify-between items-start mb-3">
                    <h3 className="text-lg font-medium text-gray-900">{project.title}</h3>
                    <div className="mt-2 md:mt-0">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => navigate(`/projects/${project.id}/edit`)}
                      >
                        Edit Project
                      </Button>
                    </div>
                  </div>
                  <div className="mb-2">
                    <span className="font-medium text-gray-700">Admin Feedback:</span>
                    <p className="mt-1 text-gray-600">{project.adminFeedback}</p>
                  </div>
                  <p className="text-sm text-amber-700">
                    Please review the feedback above and update your project to address these points, then resubmit for review.
                  </p>
                </div>
              ))}
          </div>
        </>
      )}

      <h2 className="text-2xl font-semibold mb-4">Your Active Projects</h2>
      
      {isLoading ? (
        <div className="py-8 text-center">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg p-6 text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
          <p className="text-gray-500 mb-4">Get started by creating your first project.</p>
          <Button onClick={() => navigate("/projects/new")}>
            <Plus className="-ml-1 mr-2 h-5 w-5" />
            Create New Project
          </Button>
        </div>
      ) : (
        projects
          .filter(
            (p) =>
              p.status === "matching" ||
              p.status === "shortlisting" ||
              p.status === "selection"
          )
          .map((project) => (
            <ProjectCard
              key={project.id}
              project={{
                ...project,
                tags: [
                  { id: 1, name: "Lifestyle" },
                  { id: 2, name: "Fashion" },
                  { id: 3, name: "Cinematic" },
                  { id: 4, name: "Character-driven" },
                ],
                shortlistedDirectors: project.status === "shortlisting" || project.status === "selection"
                  ? [
                      { id: 1, name: "John Smith" },
                      { id: 2, name: "Jane Doe" },
                      { id: 3, name: "Mark Johnson" },
                      { id: 4, name: "Sarah Williams" },
                      { id: 5, name: "Michael Brown" },
                      { id: 6, name: "Emily Davis" },
                    ]
                  : [],
                matchingProgress: project.status === "matching" ? 75 : undefined,
              }}
              onViewShortlist={handleViewShortlist}
            />
          ))
      )}

      {projects.filter((p) => p.status === "completed").length > 0 && (
        <>
          <h2 className="text-2xl font-semibold mb-4 mt-8">Completed Projects</h2>
          {projects
            .filter((p) => p.status === "completed")
            .map((project) => (
              <ProjectCard
                key={project.id}
                project={{
                  ...project,
                  tags: [
                    { id: 5, name: "Tech" },
                    { id: 6, name: "Modern" },
                    { id: 7, name: "Minimalist" },
                  ],
                  shortlistedDirectors: [
                    { id: 7, name: "Robert Wilson" },
                  ],
                }}
              />
            ))}
        </>
      )}


    </PageContainer>
  );
}
