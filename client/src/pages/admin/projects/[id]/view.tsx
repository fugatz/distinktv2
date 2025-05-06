import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Layout from "@/components/admin/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  CalendarIcon,
  MapPinIcon,
  ClockIcon,
  DollarSignIcon,
  BuildingIcon,
  CheckSquareIcon,
  Wrench, // Using Wrench instead of Tool
  Medal, // Using Medal instead of Award
  Loader2,
  File,
  Download,
  FileText,
  ExternalLink,
  Users,
  Eye,
  Brain,
  UserCheck,
  Cog,
  Edit as FileEdit,
  Clock,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";

// Gets status badge variant based on project status
const getStatusBadge = (status: string): "default" | "destructive" | "secondary" | "outline" | "blue" | "amber" | "emerald" | "indigo" | "gray" | "red" | "purple" | null | undefined => {
  const statusMap: Record<string, "default" | "destructive" | "secondary" | "outline" | "blue" | "amber" | "emerald" | "indigo" | "gray" | "red" | "purple"> = {
    "draft": "gray",
    "matching": "blue",
    "availability_check": "purple",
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

export default function ProjectViewPage() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Extract project ID from URL, accounting for both /admin/projects/:id/view and /admin/projects/:id paths
  const urlParts = location.split("/");
  const projectId = urlParts[3] === "view" ? urlParts[2] : urlParts[3];

  // Fetch project data
  const { data: project, isLoading, error } = useQuery({
    queryKey: [`/api/admin/projects/${projectId}`],
  });

  // Fetch project documents
  const { data: projectDocuments = [], isLoading: documentsLoading } = useQuery({
    queryKey: [`/api/projects/${projectId}/documents`],
    enabled: !!projectId, // Only fetch when projectId is available
  });

  // Fetch client profiles for more details
  const { data: clientProfilesData } = useQuery({
    queryKey: ["/api/admin/client-profiles"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: !!project, // Only fetch when project data is available
  });
  
  // Start availability check mutation
  const startAvailabilityCheckMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/start-availability-check`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Availability Check Started",
        description: "The project status has been updated to 'Checking Availability'",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error Starting Availability Check",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Ensure clientProfiles is always an array
  const clientProfiles = React.useMemo(() => {
    return Array.isArray(clientProfilesData) ? clientProfilesData : [];
  }, [clientProfilesData]);

  // Navigate back to projects list
  const navigateBack = () => {
    setLocation("/admin/projects");
  };

  // Navigate to edit page
  const navigateToEdit = () => {
    setLocation(`/admin/projects/${projectId}/edit`);
  };
  
  // Navigate to matching page
  const navigateToMatching = () => {
    console.log("Navigating to matching page:", `/admin/projects/${projectId}/matching`);
    setLocation(`/admin/projects/${projectId}/matching`);
  };
  
  // Navigate to curation page
  const navigateToCuration = () => {
    setLocation(`/admin/projects/${projectId}/curation`);
  };

  // Loading state
  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading project details...</span>
        </div>
      </Layout>
    );
  }

  // Error state
  if (error || !project) {
    return (
      <Layout>
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Project</h1>
          <p className="mt-4">There was a problem loading the project data.</p>
          <p className="mt-2 text-gray-500">The project may have been deleted or you might not have permission to view it.</p>
          <Button onClick={navigateBack} className="mt-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Projects
          </Button>
        </div>
      </Layout>
    );
  }

  // Find client information if available
  const clientProfile = clientProfiles.find((c: any) => c.userId === project.clientId);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <Button
              variant="outline"
              onClick={navigateBack}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Projects
            </Button>
            <h1 className="text-3xl font-bold">{project.title}</h1>
            <div className="flex items-center mt-2 space-x-2">
              <Badge variant={getStatusBadge(project.status)}>
                {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
              </Badge>
              <span className="text-muted-foreground">Project ID: {project.id}</span>
            </div>
          </div>
          <div className="flex flex-col md:flex-row gap-2">
            <Button onClick={navigateToEdit}>
              Edit Project
            </Button>
            <Button 
              variant="outline" 
              onClick={navigateToMatching}
              className="flex items-center"
            >
              <Brain className="mr-2 h-4 w-4" />
              AI Matching
            </Button>
            {project.status === 'matching' && (
              <>
                <Button 
                  variant="default" 
                  onClick={() => setLocation(`/admin/projects/${projectId}/match-add-all`)}
                  className="flex items-center bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <UserCheck className="mr-2 h-4 w-4" />
                  Accept All Matches
                </Button>
                <Button 
                  variant="default" 
                  onClick={() => startAvailabilityCheckMutation.mutate()}
                  className="flex items-center bg-purple-600 hover:bg-purple-700 text-white"
                  disabled={startAvailabilityCheckMutation.isPending}
                >
                  {startAvailabilityCheckMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Clock className="mr-2 h-4 w-4" />
                  )}
                  Start Availability Check
                </Button>
              </>
            )}
            <Button 
              variant="outline" 
              onClick={navigateToCuration}
              className="flex items-center"
            >
              <FileEdit className="mr-2 h-4 w-4" />
              Expert Curation
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
              <CardDescription>
                Complete information about this project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium text-lg">Description</h3>
                <p className="mt-2 text-muted-foreground whitespace-pre-wrap">
                  {project.description || "No description provided"}
                </p>
              </div>

              <Separator className="my-4" />

              <div>
                <h3 className="font-medium text-lg">Project Brief</h3>
                <p className="mt-2 text-muted-foreground whitespace-pre-wrap">
                  {project.brief || "No brief provided"}
                </p>
              </div>

              <Separator className="my-4" />

              <div>
                <h3 className="font-medium text-lg">Creative Links</h3>
                {project.creativeLinks && project.creativeLinks.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {project.creativeLinks.map((link: string, index: number) => (
                      <li key={index}>
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center"
                        >
                          {link}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-muted-foreground">No creative links provided</p>
                )}
              </div>

              {/* Project Documents Section */}
              {Array.isArray(projectDocuments) && projectDocuments.length > 0 && (
                <>
                  <Separator className="my-4" />
                  <div>
                    <h3 className="font-medium text-lg">Project Documents</h3>
                    <div className="mt-4 space-y-3">
                      {projectDocuments.map((document: any) => (
                        <div 
                          key={document.id} 
                          className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center">
                            <File className="h-5 w-5 mr-3 text-primary" />
                            <div>
                              <p className="font-medium">{document.fileName}</p>
                              <p className="text-sm text-muted-foreground">
                                {document.documentType} • {(document.fileSize / 1024).toFixed(1)} KB
                              </p>
                              {document.description && (
                                <p className="text-sm mt-1">{document.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <a 
                              href={`/api/documents/${document.id}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              title="View file"
                            >
                              <Button size="sm" variant="ghost">
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </a>
                            <a 
                              href={`/api/documents/${document.id}`} 
                              download={document.fileName}
                              title="Download file"
                            >
                              <Button size="sm" variant="ghost">
                                <Download className="h-4 w-4" />
                              </Button>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Client Information</CardTitle>
              </CardHeader>
              <CardContent>
                {clientProfile ? (
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Company</h4>
                      <p className="text-lg font-semibold">{clientProfile.companyName || "Not provided"}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Contact</h4>
                      <p>{clientProfile.name || "Not provided"}</p>
                    </div>
                    {clientProfile.industry && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground">Industry</h4>
                        <p>{clientProfile.industry}</p>
                      </div>
                    )}
                    {clientProfile.website && (
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground">Website</h4>
                        <a
                          href={clientProfile.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {clientProfile.website}
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Client ID: {project.clientId}</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Project Specifications</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <DollarSignIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Budget</h4>
                      <p>
                        {project.budgetMin && project.budgetMax
                          ? `${formatCurrency(project.budgetMin)} - ${formatCurrency(project.budgetMax)}`
                          : project.budgetMin
                            ? `Min: ${formatCurrency(project.budgetMin)}`
                            : project.budgetMax
                              ? `Max: ${formatCurrency(project.budgetMax)}`
                              : "Not specified"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <CalendarIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Deadline</h4>
                      <p>{formatDate(project.deadline)}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <MapPinIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Location</h4>
                      <p>{project.location || "Not specified"}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Medal className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Award Date</h4>
                      <p>{project.awardDate ? formatDate(project.awardDate) : "Not specified"}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <ClockIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Prelight Days</h4>
                      <p>{project.prelightDays !== null ? project.prelightDays : "Not specified"}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Wrench className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Build Required</h4>
                      <p>{project.buildRequired ? "Yes" : "No"}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <CheckSquareIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Full Production Bid</h4>
                      <p>{project.fullProductionBid ? "Yes" : "No"}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <BuildingIcon className="h-5 w-5 mr-2 text-muted-foreground" />
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground">Project Type</h4>
                      <p>{project.projectType || "Not specified"}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}