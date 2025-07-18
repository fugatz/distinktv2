import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import Layout from "@/components/admin/layout";
import ProjectForm from "@/components/admin/project-form";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function ProjectEditPage() {
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const [projectId, setProjectId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Extract project ID from URL if editing
  useEffect(() => {
    const pathParts = window.location.pathname.split('/');
    
    if (pathParts.includes('new')) {
      setIsCreating(true);
    } else if (pathParts.includes('edit')) {
      // For /admin/projects/:id/edit, the ID is at index -2
      const idIndex = pathParts.indexOf('edit') - 1;
      const idPart = pathParts[idIndex];
      if (idPart && !isNaN(parseInt(idPart))) {
        setProjectId(parseInt(idPart));
      }
    }
  }, []);

  // Fetch project data if editing existing project
  const { data: project, isLoading, error } = useQuery({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: projectId !== null && !isCreating,
    refetchOnMount: true,
  });

  const handleSuccess = () => {
    toast({
      title: isCreating ? "Project created" : "Project updated",
      description: isCreating 
        ? "The project has been created successfully." 
        : "The project has been updated successfully.",
    });
    
    // Navigate back to projects list using proper router navigation
    setLocation("/admin/projects");
  };

  const handleCancel = () => {
    // Navigate back to projects list using proper router navigation
    setLocation("/admin/projects");
  };

  // Loading state
  if (!isCreating && isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading project...</span>
        </div>
      </Layout>
    );
  }

  // Error state
  if (!isCreating && error) {
    return (
      <Layout>
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Project</h1>
          <p className="mt-4">There was a problem loading the project data.</p>
          <p className="mt-2 text-gray-500">Please try refreshing the page or contact support if the issue persists.</p>
          <Button asChild className="mt-6">
            <Link href="/admin/projects">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 mb-24">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              {isCreating ? "Create Project" : "Edit Project"}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isCreating
                ? "Add a new project to the platform"
                : "Update project information"}
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/admin/projects">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Link>
          </Button>
        </div>

        <div className="bg-white dark:bg-gray-950 rounded-lg border p-6 pb-16">
          <ProjectForm 
            initialData={isCreating ? null : project} 
            onCancel={handleCancel} 
            onSuccess={handleSuccess} 
          />
        </div>
      </div>
    </Layout>
  );
}