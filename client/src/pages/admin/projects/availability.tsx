import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Clock, 
  Users, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw,
  ArrowRight,
  MessageSquare
} from "lucide-react";
import { Link } from "wouter";

interface Project {
  id: number;
  title: string;
  clientName: string;
  status: string;
  deadline: string;
  createdAt: string;
  availabilityStats?: {
    totalDirectors: number;
    responded: number;
    available: number;
    unavailable: number;
    pending: number;
  };
}

interface AvailabilityResponse {
  id: number;
  projectId: number;
  directorId: number;
  status: "pending" | "available" | "unavailable" | "no_response";
  responseReceivedAt?: string;
  requestSentAt?: string;
  director: {
    id: number;
    name: string;
  };
}

export default function AdminAvailabilityCheckPage() {
  const { toast } = useToast();

  // Fetch projects in availability check status
  const { data: projects = [], isLoading: isLoadingProjects, refetch: refetchProjects } = useQuery<Project[]>({
    queryKey: ["/api/admin/projects/availability-check"],
  });

  // Fetch all availability responses for summary stats
  const { data: allResponses = [], isLoading: isLoadingResponses } = useQuery<AvailabilityResponse[]>({
    queryKey: ["/api/admin/availability-responses"],
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/admin/projects/availability-check"] }),
        queryClient.invalidateQueries({ queryKey: ["/api/admin/availability-responses"] })
      ]);
    },
    onSuccess: () => {
      toast({
        title: "Data refreshed",
        description: "Availability check data has been updated"
      });
    }
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "bg-green-100 text-green-800";
      case "unavailable": return "bg-red-100 text-red-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "no_response": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "available": return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "unavailable": return <AlertCircle className="h-4 w-4 text-red-600" />;
      case "pending": return <Clock className="h-4 w-4 text-yellow-600" />;
      case "no_response": return <MessageSquare className="h-4 w-4 text-gray-600" />;
      default: return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  // Calculate summary statistics
  const summaryStats = React.useMemo(() => {
    const totalProjects = projects.length;
    const totalDirectorsContacted = allResponses.length;
    const responded = allResponses.filter(r => r.status !== "pending" && r.status !== "no_response").length;
    const available = allResponses.filter(r => r.status === "available").length;
    const unavailable = allResponses.filter(r => r.status === "unavailable").length;
    const pending = allResponses.filter(r => r.status === "pending" || r.status === "no_response").length;

    return {
      totalProjects,
      totalDirectorsContacted,
      responded,
      available,
      unavailable,
      pending,
      responseRate: totalDirectorsContacted > 0 ? Math.round((responded / totalDirectorsContacted) * 100) : 0
    };
  }, [projects, allResponses]);

  if (isLoadingProjects || isLoadingResponses) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Availability Check</h1>
          </div>
          <div className="text-center py-8">Loading availability data...</div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Availability Check</h1>
            <p className="text-gray-600 mt-1">
              Monitor director availability responses across all active projects
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Projects</p>
                  <p className="text-2xl font-bold">{summaryStats.totalProjects}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Directors Contacted</p>
                  <p className="text-2xl font-bold">{summaryStats.totalDirectorsContacted}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Available</p>
                  <p className="text-2xl font-bold text-green-600">{summaryStats.available}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center">
                <MessageSquare className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Response Rate</p>
                  <p className="text-2xl font-bold">{summaryStats.responseRate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Projects Table */}
        <Card>
          <CardHeader>
            <CardTitle>Projects in Availability Check</CardTitle>
            <CardDescription>
              Projects currently waiting for director availability responses
            </CardDescription>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No projects in availability check</h3>
                <p className="text-gray-500">
                  All projects are either pending matching or have completed availability checks.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Directors</TableHead>
                    <TableHead>Responses</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.map((project) => {
                    const projectResponses = allResponses.filter(r => r.projectId === project.id);
                    const responded = projectResponses.filter(r => r.status !== "pending" && r.status !== "no_response").length;
                    const available = projectResponses.filter(r => r.status === "available").length;
                    const pending = projectResponses.filter(r => r.status === "pending" || r.status === "no_response").length;

                    return (
                      <TableRow key={project.id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{project.title}</div>
                            <div className="text-sm text-gray-500">ID: {project.id}</div>
                          </div>
                        </TableCell>
                        <TableCell>{project.clientName}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            <span>{projectResponses.length}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span>{responded}/{projectResponses.length}</span>
                            {pending > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {pending} pending
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium text-green-600">{available}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {project.deadline ? formatDate(project.deadline) : "Not set"}
                        </TableCell>
                        <TableCell>
                          <Link href={`/admin/projects/${project.id}/availability`}>
                            <Button variant="ghost" size="sm">
                              <ArrowRight className="h-4 w-4 mr-1" />
                              Manage
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}