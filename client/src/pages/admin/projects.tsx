import React, { useState } from "react";
import Layout from "@/components/admin/layout";
import { useQuery, useMutation } from "@tanstack/react-query";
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
import ProjectForm from "@/components/admin/project-form";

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
  const [addProjectDialogOpen, setAddProjectDialogOpen] = useState(false);
  const [editProjectDialogOpen, setEditProjectDialogOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<any>(null);

  // Fetch all projects
  const { data: projects, isLoading, error, refetch } = useQuery({
    queryKey: ["/api/admin/projects"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Filter projects based on search query and status filter
  const filteredProjects = React.useMemo(() => {
    if (!projects) return [];
    
    return projects.filter((project: any) => {
      const matchesSearch = searchQuery === "" || 
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        project.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = statusFilter === null || project.status === statusFilter;
      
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

  // Open edit project dialog
  const openEditDialog = (project: any) => {
    setProjectToEdit(project);
    setEditProjectDialogOpen(true);
  };

  // Close edit project dialog
  const closeEditDialog = () => {
    setProjectToEdit(null);
    setEditProjectDialogOpen(false);
  };

  // Open add project dialog
  const openAddDialog = () => {
    setAddProjectDialogOpen(true);
  };

  // Close add project dialog
  const closeAddDialog = () => {
    setAddProjectDialogOpen(false);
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
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading projects...</span>
        </div>
      </Layout>
    );
  }

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Projects</h1>
          <p className="mt-4">There was a problem loading the projects data.</p>
          <p className="mt-2 text-gray-500">Please try refreshing the page or contact support if the issue persists.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-muted-foreground mt-2">
              Manage all projects on the platform
            </p>
          </div>
          <Button 
            className="w-full md:w-auto"
            onClick={openAddDialog}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Project
          </Button>
        </div>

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
              <Select value={statusFilter || ""} onValueChange={(value) => setStatusFilter(value || null)}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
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
                            <Button size="icon" variant="ghost">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              size="icon" 
                              variant="ghost"
                              onClick={() => openEditDialog(project)}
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

      {/* Add Project Dialog */}
      <Dialog open={addProjectDialogOpen} onOpenChange={setAddProjectDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto sm:max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Add New Project</DialogTitle>
            <DialogDescription>
              Create a new project on the platform.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto pr-1 max-h-[calc(80vh-180px)] sm:max-h-[calc(90vh-180px)]">
            <ProjectForm onCancel={closeAddDialog} onSuccess={closeAddDialog} />
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Project Dialog */}
      <Dialog open={editProjectDialogOpen} onOpenChange={setEditProjectDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto sm:max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update project information.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto pr-1 max-h-[calc(80vh-180px)] sm:max-h-[calc(90vh-180px)]">
            {projectToEdit && (
              <ProjectForm 
                initialData={projectToEdit} 
                onCancel={closeEditDialog} 
                onSuccess={closeEditDialog} 
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}