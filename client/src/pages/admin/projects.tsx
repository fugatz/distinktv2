import React, { useState, useEffect } from "react";
import AdminLayout from "@/components/admin/layout";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Loader2,
  ArrowUpDown,
  ClipboardList,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ROUTES, ADMIN_API_ROUTES } from "@/lib/constants";
import { useAuth } from "@/lib/auth";

// Gets status badge variant based on project status
const getStatusBadge = (status: string): "default" | "destructive" | "secondary" | "outline" | "blue" | "amber" | "emerald" | "indigo" | "gray" | "red" | null | undefined => {
  const statusMap: Record<string, "default" | "destructive" | "secondary" | "outline" | "blue" | "amber" | "emerald" | "indigo" | "gray" | "red"> = {
    "draft": "gray",
    "matching": "blue",
    "shortlisting": "amber",
    "selection": "indigo",
    "completed": "emerald",
    "cancelled": "red",
  };
  
  return statusMap[status] || "gray";
};

// Format currency for display
const formatCurrency = (amount: number | null) => {
  if (amount === null) return "Not specified";
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format date for display
const formatDate = (date: string | null) => {
  if (!date) return "Not specified";
  return new Date(date).toLocaleDateString();
};

export default function AdminProjects() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const { user, isLoading: userLoading } = useAuth();
  const [, navigate] = useLocation();

  // Check if user is admin
  useEffect(() => {
    if (!userLoading && (!user || user.role !== 'admin')) {
      // Not an admin, redirect to login
      navigate('/auth/login');
    }
  }, [user, userLoading, navigate]);

  // Fetch all projects with error handling
  const { data: projects, isLoading, error, refetch } = useQuery({
    queryKey: ["/api/admin/projects"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!user && user.role === 'admin',
    retry: 1,
    onError: (err: any) => {
      console.error("Error fetching projects:", err);
      if (err.message?.includes('401')) {
        setAuthError("Authentication error. Please try logging in again.");
      } else {
        setAuthError("Error loading projects. Please try refreshing.");
      }
    }
  });
  
  // Fetch pending projects count
  const { data: pendingCountData } = useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!user && user.role === 'admin',
  });

  // Filter projects based on search query and status filter
  const filteredProjects = React.useMemo(() => {
    if (!projects || !Array.isArray(projects)) return [];
    
    return projects.filter((project: any) => {
      const matchesSearch = searchQuery === "" || 
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        project.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === null || statusFilter === "all" || project.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  // Open delete confirmation dialog
  const openDeleteDialog = (projectId: number) => {
    setSelectedProject(projectId);
    setDeleteDialogOpen(true);
  };

  // Close delete confirmation dialog
  const closeDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setSelectedProject(null);
  };

  // Navigate to edit project page - using wouter for smoother transitions
  const navigateToEdit = (project: any) => {
    navigate(`/admin/projects/${project.id}/edit`);
  };

  // Navigate to view project page - using wouter for smoother transitions
  const navigateToView = (project: any) => {
    navigate(`/admin/projects/${project.id}/view`);
  };

  // Navigate to add project page - using wouter for smoother transitions
  const navigateToAdd = () => {
    navigate("/admin/projects/new");
  };

  // Delete project
  const deleteProject = async () => {
    try {
      const response = await apiRequest("DELETE", `/api/admin/projects/${selectedProject}`);
      
      if (response.ok) {
        toast({
          title: "Project deleted",
          description: "The project has been deleted successfully.",
        });
        
        queryClient.invalidateQueries({ queryKey: ["/api/admin/projects"] });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      } else {
        throw new Error("Failed to delete project");
      }
      
      closeDeleteDialog();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete project. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <AdminLayout title="Projects">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading projects...</span>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <AdminLayout title="Projects">
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Projects</h1>
          <p className="mt-4">There was a problem loading the projects data.</p>
          <p className="mt-2 text-gray-500">Please try refreshing the page or contact support if the issue persists.</p>
        </div>
      </AdminLayout>
    );
  }

  // If user is loading, show loading spinner
  if (userLoading) {
    return (
      <AdminLayout title="Projects">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  // If not authenticated as admin, don't render anything (the useEffect will redirect)
  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <AdminLayout title="Projects">
      <div className="space-y-6">
        <div className="flex md:items-center justify-between gap-4">
          <div>
            <p className="text-muted-foreground">
              Manage all projects on the platform
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline"
              className="w-full md:w-auto"
              onClick={() => {
                setTimeout(() => {
                  navigate(ROUTES.ADMIN_PROJECTS_PENDING);
                }, 200);
              }}
            >
              <ClipboardList className="mr-2 h-4 w-4" />
              Pending Review
              {pendingCountData && pendingCountData.count > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {pendingCountData.count}
                </Badge>
              )}
            </Button>
            <Button 
              className="w-full md:w-auto"
              onClick={navigateToAdd}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Project
            </Button>
          </div>
        </div>
        
        {/* Display authentication error if present */}
        {authError && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <p className="text-red-700">{authError}</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="ml-auto"
                  onClick={() => {
                    setAuthError(null);
                    refetch();
                  }}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Project List</CardTitle>
            <CardDescription>
              View and manage all projects
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search projects..."
                  className="pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Select value={statusFilter || "all"} onValueChange={(value) => setStatusFilter(value === "all" ? null : value)}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="matching">Matching</SelectItem>
                  <SelectItem value="shortlisting">Shortlisting</SelectItem>
                  <SelectItem value="selection">Selection</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[100px]">ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProjects.length > 0 ? (
                    filteredProjects.map((project: any) => (
                      <TableRow key={project.id}>
                        <TableCell className="font-medium">{project.id}</TableCell>
                        <TableCell>{project.title}</TableCell>
                        <TableCell>Client {project.clientId}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadge(project.status)}>
                            {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {project.budgetMin && project.budgetMax
                            ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
                            : project.budgetMin
                              ? `Min: ${formatCurrency(project.budgetMin)}`
                              : project.budgetMax
                                ? `Max: ${formatCurrency(project.budgetMax)}`
                                : "Not specified"}
                        </TableCell>
                        <TableCell>{formatDate(project.deadline)}</TableCell>
                        <TableCell>{formatDate(project.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button 
                              size="icon" 
                              variant="ghost"
                              onClick={() => {
                                setTimeout(() => {
                                  navigateToView(project);
                                }, 200);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="icon" 
                              variant="ghost"
                              onClick={() => {
                                setTimeout(() => {
                                  navigateToEdit(project);
                                }, 200);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openDeleteDialog(project.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center">
                        No projects found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this project? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={deleteProject}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Project dialogs removed in favor of dedicated pages */}
    </AdminLayout>
  );
}