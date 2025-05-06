import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatsCard } from "@/components/dashboard/stats-card";
import { ClientProjectCard } from "@/components/dashboard/client-project-card";
import { Button } from "@/components/ui/button";
import ClientLayout from "@/components/client/layout";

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
      title: "Pending Review",
      value: projects.filter((p) => p.status === "pending_review").length,
      bgColor: "bg-indigo-50",
      textColor: "text-indigo-500",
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
    <ClientLayout title="Dashboard">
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
                    <div className="mt-2 md:mt-0 flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => navigate(`/projects/${project.id}/edit`)}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Edit Project
                      </Button>
                      <Button 
                        size="sm"
                        disabled={resubmitMutation.isPending}
                        onClick={() => handleResubmit(project.id)}
                      >
                        {resubmitMutation.isPending && resubmitMutation.variables === project.id ? (
                          <div className="flex items-center">
                            <span className="animate-spin mr-1 h-3.5 w-3.5 border-b-2 border-white rounded-full"></span>
                            Resubmitting...
                          </div>
                        ) : (
                          <>
                            <ArrowRight className="mr-1 h-3.5 w-3.5" />
                            Resubmit
                          </>
                        )}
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

      {/* Pending projects section */}
      {projects.filter(p => p.status === "pending_review").length > 0 && (
        <>
          <h2 className="text-2xl font-semibold mb-4">Projects Awaiting Approval</h2>
          
          {/* Blue info box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  You have {projects.filter(p => p.status === "pending_review").length} project{projects.filter(p => p.status === "pending_review").length > 1 ? 's' : ''} awaiting approval
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    Your project submission{projects.filter(p => p.status === "pending_review").length > 1 ? 's are' : ' is'} currently being reviewed by our team. Once approved, we'll match you with the perfect directors for your project. This usually takes 1-2 business days.
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Pending review projects with ClientProjectCard */}
          <div className="mb-8">
            {projects
              .filter(p => p.status === "pending_review")
              .map((project) => (
                <div key={project.id} className="bg-blue-50 border-2 border-blue-200 rounded-lg overflow-hidden mb-6">
                  <ClientProjectCard
                    project={{
                      ...project,
                      tags: [
                        { id: 1, name: "Lifestyle" },
                        { id: 2, name: "Fashion" }
                      ]
                    }}
                  />
                </div>
              ))
            }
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
        <>
          {/* Draft projects */}
          {projects.filter(p => p.status === "draft" && !p.adminFeedback).length > 0 && (
            <div className="mb-8">
              <h3 className="text-xl font-medium mb-3">Draft Projects</h3>
              {projects
                .filter(p => p.status === "draft" && !p.adminFeedback)
                .map((project) => (
                  <ClientProjectCard
                    key={project.id}
                    project={{
                      ...project,
                      tags: [
                        { id: 1, name: "Lifestyle" },
                        { id: 2, name: "Fashion" }
                      ]
                    }}
                  />
                ))
              }
            </div>
          )}
          
          {/* Active projects (Matching, Shortlisting, Selection) */}
          {projects.filter(p => 
            p.status === "matching" || 
            p.status === "availability_check" ||
            p.status === "shortlisting" || 
            p.status === "selection"
          ).length > 0 && (
            <div className="mb-8">
              <h3 className="text-xl font-medium mb-3">In Progress</h3>
              {projects
                .filter(p => 
                  p.status === "matching" || 
                  p.status === "availability_check" ||
                  p.status === "shortlisting" || 
                  p.status === "selection"
                )
                .map((project) => (
                  <ClientProjectCard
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
              }
            </div>
          )}
        </>
      )}

      {projects.filter((p) => p.status === "completed").length > 0 && (
        <>
          <h2 className="text-2xl font-semibold mb-4 mt-8">Completed Projects</h2>
          {projects
            .filter((p) => p.status === "completed")
            .map((project) => (
              <ClientProjectCard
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


    </ClientLayout>
  );
}
