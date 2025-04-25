import { AdminLayout } from "@/components/admin/layout";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Table, 
  TableBody, 
  TableCaption, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Check, Clock, Search, Eye, ArrowUpDown, Calendar } from "lucide-react";
import { format } from "date-fns";

// These would come from the schema in a real app
const PROJECT_STATUSES = [
  "draft",
  "matching",
  "shortlisting",
  "selection",
  "completed",
  "cancelled"
];

export default function AdminProjectsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  
  // This would fetch from the API in a real app
  const { data: projects, isLoading, isError, error } = useQuery({
    queryKey: ['/api/admin/projects'],
    // Sample data for demonstration
    initialData: [
      {
        id: 1,
        title: "Brand Campaign Shoot",
        status: "matching",
        clientId: 1,
        clientName: "Acme Corporation",
        description: "Looking for a director for our new brand campaign.",
        createdAt: new Date(2023, 3, 15),
        budgetMin: 50000,
        budgetMax: 75000,
        deadline: new Date(2023, 5, 30),
        shortlistedDirectors: 5
      },
      {
        id: 2,
        title: "Fashion Commercial",
        status: "shortlisting",
        clientId: 2,
        clientName: "Style Co.",
        description: "Commercial shoot for our summer collection.",
        createdAt: new Date(2023, 2, 20),
        budgetMin: 30000,
        budgetMax: 45000,
        deadline: new Date(2023, 4, 15),
        shortlistedDirectors: 8
      },
      {
        id: 3,
        title: "Documentary Series",
        status: "completed",
        clientId: 3,
        clientName: "Discovery Media",
        description: "Three-part documentary series on wildlife conservation.",
        createdAt: new Date(2023, 1, 10),
        budgetMin: 100000,
        budgetMax: 150000,
        deadline: new Date(2023, 6, 1),
        shortlistedDirectors: 3
      },
      {
        id: 4,
        title: "Music Video Production",
        status: "selection",
        clientId: 4,
        clientName: "Sound Records",
        description: "Music video for upcoming single release.",
        createdAt: new Date(2023, 3, 5),
        budgetMin: 25000,
        budgetMax: 35000,
        deadline: new Date(2023, 4, 25),
        shortlistedDirectors: 4
      },
      {
        id: 5,
        title: "Corporate Training Videos",
        status: "draft",
        clientId: 5,
        clientName: "Enterprise Solutions",
        description: "Series of training videos for new employees.",
        createdAt: new Date(2023, 3, 18),
        budgetMin: 40000,
        budgetMax: 60000,
        deadline: new Date(2023, 5, 20),
        shortlistedDirectors: 0
      },
      {
        id: 6,
        title: "Product Launch Event",
        status: "cancelled",
        clientId: 1,
        clientName: "Acme Corporation",
        description: "Video coverage of our new product launch event.",
        createdAt: new Date(2023, 2, 1),
        budgetMin: 20000,
        budgetMax: 30000,
        deadline: new Date(2023, 3, 15),
        shortlistedDirectors: 2
      }
    ]
  });

  // Filter projects
  const getFilteredProjects = () => {
    if (!projects) return [];

    return projects.filter(project => {
      const matchesSearch = searchQuery === "" || 
        project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.clientName.toLowerCase().includes(searchQuery.toLowerCase());
        
      const matchesStatus = statusFilter === "" || project.status === statusFilter;
      
      const matchesTab = activeTab === "all" || 
        (activeTab === "active" && ["matching", "shortlisting", "selection"].includes(project.status)) ||
        (activeTab === "completed" && project.status === "completed") ||
        (activeTab === "cancelled" && project.status === "cancelled");
      
      return matchesSearch && matchesStatus && matchesTab;
    });
  };

  const filteredProjects = getFilteredProjects();

  // Get project counts for tabs
  const getProjectCounts = () => {
    if (!projects) return { all: 0, active: 0, completed: 0, cancelled: 0 };
    
    return {
      all: projects.length,
      active: projects.filter(p => ["matching", "shortlisting", "selection"].includes(p.status)).length,
      completed: projects.filter(p => p.status === "completed").length,
      cancelled: projects.filter(p => p.status === "cancelled").length,
    };
  };
  
  const projectCounts = getProjectCounts();

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "draft":
        return "outline";
      case "matching":
        return "secondary";
      case "shortlisting":
        return "default";
      case "selection":
        return "default";
      case "completed":
        return "success";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case "completed":
        return <Check className="h-4 w-4 text-green-500 mr-1.5" />;
      case "cancelled":
        return <AlertCircle className="h-4 w-4 text-red-500 mr-1.5" />;
      default:
        return <Clock className="h-4 w-4 text-blue-500 mr-1.5" />;
    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">Loading projects...</div>
      </AdminLayout>
    );
  }

  if (isError) {
    return (
      <AdminLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load projects: {(error as Error).message}
          </AlertDescription>
        </Alert>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Project Management</h2>
          <p className="text-muted-foreground">
            Review and manage all projects in the system.
          </p>
        </div>

        <Separator />
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="all">
              All Projects
              <Badge variant="outline" className="ml-2">{projectCounts.all}</Badge>
            </TabsTrigger>
            <TabsTrigger value="active">
              Active
              <Badge variant="outline" className="ml-2">{projectCounts.active}</Badge>
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed
              <Badge variant="outline" className="ml-2">{projectCounts.completed}</Badge>
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              Cancelled
              <Badge variant="outline" className="ml-2">{projectCounts.cancelled}</Badge>
            </TabsTrigger>
          </TabsList>
        
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects by title or client..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex gap-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  {PROJECT_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Projects Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[300px]">Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {searchQuery || statusFilter
                        ? "No projects match your filters"
                        : "No projects found"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredProjects.map((project) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{project.title}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-xs">
                            {project.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{project.clientName}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <StatusIcon status={project.status} />
                          <Badge 
                            variant={getStatusBadgeVariant(project.status)}
                            className="capitalize"
                          >
                            {project.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        ${project.budgetMin.toLocaleString()} - ${project.budgetMax.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1.5 text-muted-foreground" />
                          {format(new Date(project.deadline), "MMM d, yyyy")}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                        >
                          <a href={`/admin/projects/${project.id}`}>
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Tabs>
      </div>
    </AdminLayout>
  );
}