import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { Link, useLocation } from "wouter";
import ClientLayout from "@/components/client/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  CalendarIcon, 
  ArrowRight, 
  Eye, 
  AlertCircle, 
  Zap, 
  FilePlus, 
  Clock, 
  CheckCircle2, 
  FileQuestion,
  Plus
} from "lucide-react";
import { formatDistance } from "date-fns";
import { API_ROUTES, PROJECT_STATUS_LABELS, PROJECT_STATUS_COLORS, ROUTES } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getInitials } from "@/lib/utils";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function ClientDashboard() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  // Fetch projects data
  const { data: projects = [], isLoading: isLoadingProjects } = useQuery<any[]>({
    queryKey: [API_ROUTES.PROJECTS],
    enabled: !!user,
  });

  // Format project deadline
  const formatDeadline = (date: string) => {
    try {
      const deadlineDate = new Date(date);
      return formatDistance(deadlineDate, new Date(), { addSuffix: true });
    } catch (error) {
      return "Invalid date";
    }
  };

  // Get status badge className
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-100 text-gray-800 border-gray-200";
      case "pending_review": return "bg-orange-100 text-orange-800 border-orange-200";
      case "matching": return "bg-amber-100 text-amber-800 border-amber-200";
      case "availability_check": return "bg-purple-100 text-purple-800 border-purple-200";
      case "shortlisting": return "bg-indigo-100 text-indigo-800 border-indigo-200";
      case "selection": return "bg-blue-100 text-blue-800 border-blue-200";
      case "completed": return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "cancelled": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Process projects to find ones that need review
  const getProjectsNeedingReview = () => {
    if (!projects) return [];
    
    // Find shortlisting projects that need client review
    return projects
      .filter(p => p.status === 'shortlisting')
      .map(project => ({
        projectId: project.id,
        title: project.title,
        // This would ideally come from the actual count of shortlisted directors
        shortlistedCount: project.shortlists?.length || 5
      }))
      .filter(p => p.shortlistedCount > 0);
  };
  
  // Pending actions that need attention
  const pendingActions = [
    {
      id: 1,
      title: "Complete your company profile",
      description: "Add your company details to improve director matches",
      link: ROUTES.CLIENT_PROFILE_CREATE, // Fixed link to the correct route
      priority: "medium",
      icon: <FileQuestion className="h-4 w-4" />,
    },
    // Dynamically add director review actions if needed
    ...(getProjectsNeedingReview().length > 0 ? [
      {
        id: 2, 
        title: "Review matched directors",
        description: `${getProjectsNeedingReview().reduce((acc, p) => acc + p.shortlistedCount, 0)} directors waiting for your review`,
        link: `/projects/${getProjectsNeedingReview()[0]?.projectId}/directors`,
        priority: "high",
        icon: <AlertCircle className="h-4 w-4" />,
      }
    ] : []),
    {
      id: 3,
      title: "Update project requirements",
      description: "Additional information requested by our team",
      link: "/projects/124/edit",
      priority: "low",
      icon: <FilePlus className="h-4 w-4" />,
    },
  ];

  // Get project stats
  const getProjectStats = () => {
    if (!projects) return { total: 0, active: 0, completed: 0, draft: 0 };
    
    return {
      total: projects.length,
      active: projects.filter(p => 
        ["matching", "availability_check", "shortlisting", "selection"].includes(p.status)
      ).length,
      completed: projects.filter(p => p.status === "completed").length,
      draft: projects.filter(p => p.status === "draft").length
    };
  };

  const stats = getProjectStats();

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

  // Priority badge
  const PriorityBadge = ({ priority }: { priority: string }) => {
    const variantMap: Record<string, any> = {
      high: {
        variant: "destructive",
        label: "High Priority",
      },
      medium: {
        variant: "secondary",
        label: "Medium Priority",
      },
      low: {
        variant: "outline",
        label: "Low Priority",
      },
    };

    const config = variantMap[priority] || variantMap.low;

    return (
      <Badge variant={config.variant}>
        {config.label}
      </Badge>
    );
  };

  // Recent activities
  const recentActivities = [
    {
      id: 1,
      actor: "Admin",
      action: "added a new director to your shortlist for",
      project: { id: 123, name: "Brand Campaign" },
      time: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    },
    {
      id: 2,
      actor: "Sophia Rodriguez",
      action: "sent you a message about",
      project: { id: 124, name: "Product Launch Video" },
      time: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
    },
    {
      id: 3,
      actor: "System",
      action: "moved your project to selection phase for",
      project: { id: 125, name: "Corporate Documentary" },
      time: new Date(Date.now() - 1000 * 60 * 60 * 48), // 2 days ago
    },
  ];

  if (!user) {
    navigate(ROUTES.LOGIN);
    return null;
  }

  return (
    <ClientLayout title="Dashboard">
      <Helmet>
        <title>Client Dashboard | Distinkt</title>
      </Helmet>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Button onClick={() => navigate("/projects/new")}>
          <Plus className="mr-2 h-5 w-5" />
          New Project
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium">Total Projects</CardTitle>
            <CardDescription>All time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <div className="p-2 rounded-full bg-primary/10 mr-3">
                <FileQuestion className="h-5 w-5 text-primary" />
              </div>
              <div className="text-3xl font-bold">{isLoadingProjects ? "—" : stats.total}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium">Active Projects</CardTitle>
            <CardDescription>In progress</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <div className="p-2 rounded-full bg-blue-100 mr-3">
                <Clock className="h-5 w-5 text-blue-600" />
              </div>
              <div className="text-3xl font-bold">{isLoadingProjects ? "—" : stats.active}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium">Completed</CardTitle>
            <CardDescription>Successfully delivered</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <div className="p-2 rounded-full bg-emerald-100 mr-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold">{isLoadingProjects ? "—" : stats.completed}</div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium">Draft Projects</CardTitle>
            <CardDescription>Need completion</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <div className="p-2 rounded-full bg-amber-100 mr-3">
                <FilePlus className="h-5 w-5 text-amber-600" />
              </div>
              <div className="text-3xl font-bold">{isLoadingProjects ? "—" : stats.draft}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Projects Tab Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Your Projects</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={ROUTES.CLIENT_PROJECTS}>
                    View all
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="active" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="active">Active</TabsTrigger>
                  <TabsTrigger value="draft">Draft</TabsTrigger>
                  <TabsTrigger value="completed">Completed</TabsTrigger>
                </TabsList>
                
                <TabsContent value="active" className="space-y-4">
                  {isLoadingProjects ? (
                    <ProjectsLoadingSkeleton count={3} />
                  ) : projects && projects.filter(p => 
                    ["matching", "availability_check", "shortlisting", "selection"].includes(p.status)
                  ).length > 0 ? (
                    <div className="space-y-4">
                      {projects
                        .filter(p => ["matching", "availability_check", "shortlisting", "selection"].includes(p.status))
                        .slice(0, 3)
                        .map((project) => (
                          <ProjectCard 
                            key={project.id}
                            project={project}
                            getStatusBadgeClass={getStatusBadgeClass}
                            formatDeadline={formatDeadline}
                          />
                        ))
                      }
                    </div>
                  ) : (
                    <EmptyProjectsState type="active" />
                  )}
                </TabsContent>
                
                <TabsContent value="draft" className="space-y-4">
                  {isLoadingProjects ? (
                    <ProjectsLoadingSkeleton count={3} />
                  ) : projects && projects.filter(p => p.status === "draft").length > 0 ? (
                    <div className="space-y-4">
                      {projects
                        .filter(p => p.status === "draft")
                        .slice(0, 3)
                        .map((project) => (
                          <ProjectCard 
                            key={project.id}
                            project={project}
                            getStatusBadgeClass={getStatusBadgeClass}
                            formatDeadline={formatDeadline}
                          />
                        ))
                      }
                    </div>
                  ) : (
                    <EmptyProjectsState type="draft" />
                  )}
                </TabsContent>
                
                <TabsContent value="completed" className="space-y-4">
                  {isLoadingProjects ? (
                    <ProjectsLoadingSkeleton count={3} />
                  ) : projects && projects.filter(p => p.status === "completed").length > 0 ? (
                    <div className="space-y-4">
                      {projects
                        .filter(p => p.status === "completed")
                        .slice(0, 3)
                        .map((project) => (
                          <ProjectCard 
                            key={project.id}
                            project={project}
                            getStatusBadgeClass={getStatusBadgeClass}
                            formatDeadline={formatDeadline}
                          />
                        ))
                      }
                    </div>
                  ) : (
                    <EmptyProjectsState type="completed" />
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Project Progress Card */}
          <Card>
            <CardHeader>
              <CardTitle>Project Progress</CardTitle>
              <CardDescription>Current project completion status</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingProjects ? (
                <div className="space-y-6">
                  {[1, 2].map((i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-4 w-6" />
                      </div>
                      <Skeleton className="h-2 w-full" />
                      <div className="flex justify-between items-center mt-1">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : projects && projects.filter(p => 
                ["matching", "availability_check", "shortlisting", "selection"].includes(p.status)
              ).length > 0 ? (
                <div className="space-y-6">
                  {projects
                    .filter(p => ["matching", "availability_check", "shortlisting", "selection"].includes(p.status))
                    .slice(0, 2)
                    .map((project) => {
                      // Calculate progress based on status
                      let progress = 0;
                      switch(project.status) {
                        case "draft": progress = 10; break;
                        case "pending_review": progress = 20; break;
                        case "matching": progress = 40; break;
                        case "availability_check": progress = 50; break;
                        case "shortlisting": progress = 70; break;
                        case "selection": progress = 90; break;
                        case "completed": progress = 100; break;
                        default: progress = 0;
                      }
                      
                      return (
                        <div key={project.id} className="space-y-2">
                          <div className="flex justify-between">
                            <Link 
                              href={`/projects/${project.id}`}
                              className="font-medium hover:text-primary hover:underline transition-colors"
                            >
                              {project.title}
                            </Link>
                            <span className="text-sm font-semibold">{progress}%</span>
                          </div>
                          <Progress value={progress} className="h-2" />
                          <div className="flex justify-between items-center mt-1 text-sm text-muted-foreground">
                            <Badge
                              variant="outline"
                              className={getStatusBadgeClass(project.status)}
                            >
                              {PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS]}
                            </Badge>
                            <span className="flex items-center">
                              <CalendarIcon className="h-3 w-3 mr-1 opacity-70" />
                              {new Date(project.deadline).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <p className="mb-3">No active projects to show progress</p>
                  <Button size="sm" asChild>
                    <Link href="/projects/new">Start a new project</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Pending Actions Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Action Items</CardTitle>
                <Badge variant="outline" className="ml-2">
                  {pendingActions.length}
                </Badge>
              </div>
              <CardDescription>Items that need your attention</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingActions.map((action) => (
                  <div 
                    key={action.id} 
                    className="flex items-start p-3 border rounded-md hover:bg-accent/50 transition-colors"
                  >
                    <div className={`p-2 rounded-full mr-3 ${
                      action.priority === 'high' 
                        ? 'bg-destructive/10 text-destructive' 
                        : action.priority === 'medium'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-muted text-muted-foreground'
                    }`}>
                      {action.icon || <Zap className="h-4 w-4" />}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <h4 className="font-medium text-sm">{action.title}</h4>
                        <PriorityBadge priority={action.priority} />
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {action.description}
                      </p>
                      <Button 
                        variant="link" 
                        className="p-0 h-auto mt-1 text-sm"
                        asChild
                      >
                        <Link href={action.link}>
                          Take action
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity Card */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Latest updates on your projects</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-start space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage 
                        src={`https://avatar.vercel.sh/${activity.actor}?size=32`} 
                        alt={activity.actor} 
                      />
                      <AvatarFallback>{getInitials(activity.actor)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm">
                        <span className="font-medium">{activity.actor}</span>{" "}
                        {activity.action}{" "}
                        <Link 
                          href={`/projects/${activity.project.id}`} 
                          className="text-primary hover:underline"
                        >
                          {activity.project.name}
                        </Link>
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistance(activity.time, new Date(), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" size="sm" className="w-full">
                View all activity
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </ClientLayout>
  );
}

// Helper Components
const ProjectsLoadingSkeleton = ({ count = 3 }: { count?: number }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="flex items-center justify-between p-4 border rounded-lg">
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-48" />
          <div className="flex items-center space-x-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-9 w-16" />
      </div>
    ))}
  </div>
);

const EmptyProjectsState = ({ type }: { type: 'active' | 'draft' | 'completed' }) => {
  const messages = {
    active: "You don't have any active projects at the moment",
    draft: "No draft projects found",
    completed: "You haven't completed any projects yet"
  };
  
  return (
    <div className="text-center py-6">
      <p className="text-muted-foreground mb-4">{messages[type]}</p>
      {type !== 'completed' && (
        <Button asChild>
          <Link href="/projects/new">Create a new project</Link>
        </Button>
      )}
    </div>
  );
};

const ProjectCard = ({ 
  project, 
  getStatusBadgeClass, 
  formatDeadline 
}: { 
  project: any, 
  getStatusBadgeClass: (status: string) => string,
  formatDeadline: (date: string) => string 
}) => (
  <div 
    className="flex items-start justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
  >
    <div className="flex flex-col">
      <h3 className="font-medium hover:text-primary transition-colors">
        <Link href={`/projects/${project.id}`}>{project.title}</Link>
      </h3>
      <div className="flex items-center mt-1 space-x-3">
        <Badge 
          variant="outline"
          className={getStatusBadgeClass(project.status)}
        >
          {PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS]}
        </Badge>
        
        <div className="text-sm text-muted-foreground flex items-center">
          <CalendarIcon className="mr-1 h-3 w-3" />
          {formatDeadline(project.deadline)}
        </div>
      </div>
    </div>
    
    <Button variant="outline" size="sm" asChild>
      <Link href={`/projects/${project.id}`}>
        <Eye className="h-4 w-4 mr-1" />
        View
      </Link>
    </Button>
  </div>
);