import React, { useEffect, useState } from "react";
import { useLocation, useParams, useRoute } from "wouter";
import Layout from "@/components/admin/layout";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProjectForm from "@/components/admin/project-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProjectEditPage() {
  const [, setLocation] = useLocation();
  const [isCreating, setIsCreating] = useState(true);
  const { toast } = useToast();
  const params = useParams();
  const projectId = params.id ? parseInt(params.id) : null;
  const [match] = useRoute("/admin/projects/new");
  
  useEffect(() => {
    // Check if we're creating a new project or editing an existing one
    if (match) {
      setIsCreating(true);
    } else if (projectId) {
      setIsCreating(false);
    }
  }, [match, projectId]);

  // Fetch project data if editing
  const { data: project, isLoading, error } = useQuery({
    queryKey: ["/api/admin/projects", projectId],
    queryFn: async () => {
      if (!projectId) return null;
      const response = await fetch(`/api/admin/projects/${projectId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch project");
      }
      return response.json();
    },
    enabled: !!projectId,
  });

  const handleCancel = () => {
    setLocation("/admin/projects");
  };

  const handleSuccess = () => {
    toast({
      title: isCreating ? "Project created" : "Project updated",
      description: isCreating 
        ? "New project has been created successfully" 
        : "The project has been updated successfully",
    });
    setLocation("/admin/projects");
  };

  if (!isCreating && isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!isCreating && error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <h2 className="text-xl font-semibold text-destructive">Error loading project</h2>
          <p className="text-muted-foreground">
            {error instanceof Error ? error.message : "Failed to load project details"}
          </p>
          <Button onClick={handleCancel} variant="outline">
            Back to Projects
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-center mb-6">
        <Button 
          variant="ghost" 
          className="mr-4" 
          onClick={handleCancel}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Button>
        <h1 className="text-2xl font-bold">
          {isCreating ? "Create New Project" : "Edit Project"}
        </h1>
      </div>

      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>{isCreating ? "Project Details" : `Editing: ${project?.title}`}</CardTitle>
          <CardDescription>
            {isCreating 
              ? "Fill in the details below to create a new project" 
              : "Update the project information below"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectForm 
            initialData={!isCreating ? project : undefined} 
            onCancel={handleCancel} 
            onSuccess={handleSuccess} 
          />
        </CardContent>
      </Card>
    </Layout>
  );
}