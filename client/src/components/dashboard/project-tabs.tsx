import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, FileText, Brain, Clock, Users, CheckCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { DashboardStats } from "./dashboard-stats";
import { LoadingStats, LoadingTable } from "./loading-states";

interface Project {
  id: number;
  title: string;
  status: string;
  clientName?: string;
  companyName?: string;
  budgetMin?: number;
  budgetMax?: number;
  createdAt: string;
}

interface PendingProject {
  id: number;
  title: string;
  status: string;
  clientName?: string;
  companyName?: string;
  createdAt: string;
}

interface ProjectTabsProps {
  isLoading?: boolean;
}

export function ProjectTabs({ isLoading = false }: ProjectTabsProps) {
  // Fetch recent projects
  const { 
    data: recentProjects, 
    isLoading: recentProjectsLoading 
  } = useQuery<Project[]>({
    queryKey: ['/api/admin/projects/recent'],
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  // Fetch pending projects for reviews tab
  const { 
    data: pendingProjects, 
    isLoading: pendingProjectsLoading 
  } = useQuery<PendingProject[]>({
    queryKey: ['/api/admin/projects/pending'],
    staleTime: 1000 * 60, // 1 minute
  });

  // Fetch all projects for matching tab
  const { 
    data: allProjects, 
    isLoading: allProjectsLoading 
  } = useQuery<Project[]>({
    queryKey: ['/api/admin/projects'],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const isAnyLoading = isLoading || recentProjectsLoading || pendingProjectsLoading || allProjectsLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-muted animate-pulse rounded" />
        <div className="h-64 bg-muted animate-pulse rounded" />
      </div>
    );
  }

  const getStatusVariant = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'default';
      case 'pending_review':
      case 'draft':
        return 'secondary';
      case 'matching':
      case 'availability_check':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const formatStatus = (status: string) => {
    return status?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown';
  };

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="overview" className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Overview
        </TabsTrigger>
        <TabsTrigger value="projects" className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          Projects
        </TabsTrigger>
        <TabsTrigger value="matching" className="flex items-center gap-2">
          <Brain className="h-4 w-4" />
          AI Matching
        </TabsTrigger>
        <TabsTrigger value="reviews" className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4" />
          Reviews
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-6">
        {isAnyLoading ? <LoadingStats /> : <DashboardStats />}
      </TabsContent>

      <TabsContent value="projects" className="mt-6">
        {recentProjectsLoading ? (
          <LoadingTable />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Recent Projects</CardTitle>
              <CardDescription>
                Latest project submissions and their current status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentProjects?.length ? (
                  recentProjects.slice(0, 10).map((project) => (
                    <div key={project.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="space-y-1">
                        <p className="font-medium">{project.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {project.companyName || project.clientName || 'Client'} • 
                          {project.budgetMin && project.budgetMax 
                            ? ` $${project.budgetMin.toLocaleString()} - $${project.budgetMax.toLocaleString()}`
                            : ' Budget TBD'
                          }
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Created: {new Date(project.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant={getStatusVariant(project.status)}>
                        {formatStatus(project.status)}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No recent projects found
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="matching" className="mt-6">
        {allProjectsLoading ? (
          <LoadingTable />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>AI Matching Status</CardTitle>
              <CardDescription>
                Projects in matching phase and their progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {allProjects?.filter(p => p.status === 'matching' || p.status === 'availability_check')?.length ? (
                  allProjects
                    .filter(p => p.status === 'matching' || p.status === 'availability_check')
                    .slice(0, 5)
                    .map((project) => (
                      <div key={project.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <p className="font-medium">{project.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {project.companyName || project.clientName || 'Client'} • 
                            {project.status === 'matching' ? 'AI analysis in progress' : 'Checking availability'}
                          </p>
                        </div>
                        <Badge variant={project.status === 'matching' ? "default" : "outline"}>
                          {formatStatus(project.status)}
                        </Badge>
                      </div>
                    ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No projects currently in matching phase
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="reviews" className="mt-6">
        {pendingProjectsLoading ? (
          <LoadingTable />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Pending Reviews</CardTitle>
              <CardDescription>
                Projects awaiting admin review and approval
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingProjects?.length ? (
                  pendingProjects.slice(0, 8).map((project) => (
                    <div key={project.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <p className="font-medium">{project.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {project.companyName || project.clientName || 'Client'} • 
                          Submitted {new Date(project.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge variant="outline">{formatStatus(project.status)}</Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No projects pending review
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>
    </Tabs>
  );
}