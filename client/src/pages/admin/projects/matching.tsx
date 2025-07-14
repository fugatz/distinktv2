import React, { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { ArrowUpDown, Search, RefreshCw, Brain, Clock, ThumbsUp, Zap, Eye, Tags } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
import { PageHeader } from "@/components/page-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import AILoadingModal, { useAILoading } from "@/components/ui/ai-loading-modal";

type Tag = {
  id: number;
  name: string;
  type: string;
  category: string;
};

type MatchingStatus = {
  totalDirectorsMatched: number;
  aiMatchingDate: string | null;
  shortlistCount: number;
};

type Project = {
  id: number;
  title: string;
  description: string;
  status: string;
  clientId: number;
  clientName: string;
  tags: Tag[];
  createdAt: string;
  matchingStatus?: MatchingStatus;
  needsReview?: boolean;
};

// Additional type for director match details
type DirectorMatchDetails = {
  id: number;
  directorId: number;
  matchScore: number;
  createdAt: string;
  director: {
    id: number;
    name: string;
    photoUrl: string | null;
    location: string;
    experienceLevel: string;
  };
  matchReasons?: string[];
  tags?: Tag[];
};

export default function MatchingProjectsPage() {
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [isMatchesDialogOpen, setIsMatchesDialogOpen] = useState(false);
  
  // AI Loading state management
  const { 
    isLoading: aiLoading, 
    progress: aiProgress, 
    message: aiMessage, 
    startLoading: startAILoading, 
    updateProgress: updateAIProgress, 
    stopLoading: stopAILoading 
  } = useAILoading();

  // Memory leak prevention: track timeouts
  const timeoutRefs = useRef<NodeJS.Timeout[]>([]);

  // Clean up timeouts on unmount
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
    };
  }, []);
  
  const {
    data: projects = [],
    isLoading,
    refetch,
  } = useQuery<Project[]>({
    queryKey: ["/api/admin/projects/matching"],
    throwOnError: false,
  });
  
  // State for selecting matching algorithm
  const [matchingAlgorithm, setMatchingAlgorithm] = useState<"ai" | "tags">("ai");
  
  // Query for matched directors when dialog is open
  const {
    data: matchedDirectors = [],
    isLoading: matchedDirectorsLoading,
  } = useQuery<DirectorMatchDetails[]>({
    queryKey: [`/api/projects/${selectedProject}/top-matches`, matchingAlgorithm],
    queryFn: async () => {
      return await apiRequest("GET", `/api/projects/${selectedProject}/top-matches?algorithm=${matchingAlgorithm}`);
    },
    enabled: !!selectedProject && isMatchesDialogOpen,
    throwOnError: false,
  });

  // Refetch matches when algorithm changes
  useEffect(() => {
    if (selectedProject && isMatchesDialogOpen) {
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${selectedProject}/top-matches`, matchingAlgorithm]
      });
    }
  }, [matchingAlgorithm, selectedProject, isMatchesDialogOpen, queryClient]);

  // Handle AI matching with WebGL loading animation
  const handleGenerateMatches = (projectId: number, algorithm: "ai" | "tags" = "ai") => {
    // Clear any existing timeouts
    timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
    timeoutRefs.current = [];

    // Start WebGL AI loading animation
    startAILoading('Initializing AI matching system...');
    
    // Simulate AI matching progress stages with cleanup tracking
    const progressTimeouts = [
      setTimeout(() => updateAIProgress(15, 'Analyzing project requirements...'), 500),
      setTimeout(() => updateAIProgress(30, 'Scanning director database...'), 1500),
      setTimeout(() => updateAIProgress(50, 'Running compatibility algorithms...'), 3000),
      setTimeout(() => updateAIProgress(70, 'Calculating match scores...'), 4500),
      setTimeout(() => updateAIProgress(85, 'Ranking candidates...'), 6000),
      setTimeout(() => updateAIProgress(95, 'Finalizing matches...'), 7000),
    ];
    
    // Store timeouts for cleanup
    timeoutRefs.current = progressTimeouts;
    
    generateMatchesMutation.mutate({ projectId, algorithm });
  };

  // Mutation for generating matches
  const generateMatchesMutation = useMutation({
    mutationFn: async ({ projectId, algorithm = "ai" }: { projectId: number, algorithm?: "ai" | "tags" }) => {
      const result = await apiRequest("POST", `/api/projects/${projectId}/generate-matches`, { algorithm });
      
      // Complete the loading animation
      updateAIProgress(100, 'Matches generated successfully!');
      const finishTimeout = setTimeout(stopAILoading, 500);
      timeoutRefs.current.push(finishTimeout);
      
      return result;
    },
    onSuccess: (data, variables) => {
      // Clear progress timeouts on success
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];

      const algorithmName = variables.algorithm === "tags" ? "Tag-based" : "AI";
      toast({
        title: `${algorithmName} Matching Complete`,
        description: `${data.matches?.length || 0} matches found. Navigating to review page.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/projects/matching"] });
      
      // Navigate to the project-specific matching page to review results
      const navTimeout = setTimeout(() => {
        navigate(`/admin/projects/${variables.projectId}/matching`);
      }, 500);
      
      // Track this timeout too
      timeoutRefs.current.push(navTimeout);
    },
    onError: (error: Error, variables) => {
      // Clear progress timeouts on error
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      stopAILoading(); // Stop loading on error
      const algorithmName = variables.algorithm === "tags" ? "Tag-based" : "AI";
      toast({
        title: `${algorithmName} Matching Failed`,
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Filter projects based on search term
  const filteredProjects = projects.filter((project) =>
    project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    project.clientName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort projects with those needing review first
  const sortedProjects = [...filteredProjects].sort((a, b) => {
    // Projects without matches come first
    if (!a.matchingStatus?.totalDirectorsMatched && b.matchingStatus?.totalDirectorsMatched) return -1;
    if (a.matchingStatus?.totalDirectorsMatched && !b.matchingStatus?.totalDirectorsMatched) return 1;
    
    // Then sort by newest first
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <PageHeader
          heading="AI Director Matching"
          description="Manage and generate AI-powered director matches for client projects"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 w-full max-w-sm">
            <Input
              placeholder="Search by project or client name..."
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs"
            />
            <Button variant="outline" size="icon">
              <Search className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : sortedProjects.length > 0 ? (
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">ID</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Tags</TableHead>
                  <TableHead>Matching Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedProjects.map((project) => (
                  <TableRow 
                    key={project.id}
                    className={!project.matchingStatus?.totalDirectorsMatched ? "bg-blue-50" : ""}
                  >
                    <TableCell className="font-medium">{project.id}</TableCell>
                    <TableCell>
                      <div className="font-medium">{project.title}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatDate(project.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell>{project.clientName}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {project.tags?.slice(0, 3).map((tag, index) => (
                          <Badge key={`tag-${project.id}-${tag.id || index}`} variant="outline" className="text-xs">
                            {tag.name}
                          </Badge>
                        ))}
                        {project.tags?.length > 3 && (
                          <Badge key={`more-tags-${project.id}`} variant="outline" className="text-xs">
                            +{project.tags.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {project.matchingStatus?.totalDirectorsMatched ? (
                          <>
                            <Brain className="h-4 w-4 text-blue-500" />
                            <span className="text-sm">
                              {project.matchingStatus.totalDirectorsMatched} matches,{' '}
                              {project.matchingStatus.shortlistCount} shortlisted
                            </span>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="ml-2 h-6 text-xs"
                              onClick={() => {
                                setSelectedProject(project.id);
                                setIsMatchesDialogOpen(true);
                              }}
                            >
                              View Matches
                            </Button>
                          </>
                        ) : (
                          <>
                            <Clock className="h-4 w-4 text-amber-500" />
                            <span className="text-sm">Awaiting AI matching</span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {!project.matchingStatus?.totalDirectorsMatched && (
                          <div className="flex">
                            <Button
                              variant="default"
                              size="sm"
                              className="rounded-r-none"
                              onClick={() => handleGenerateMatches(project.id)}
                              disabled={generateMatchesMutation.isPending || aiLoading}
                            >
                              <Zap className="h-4 w-4 mr-2" />
                              {generateMatchesMutation.isPending || aiLoading ? "Processing..." : "Run AI Match"}
                            </Button>
                            <Button
                              variant="default"
                              size="sm"
                              className="rounded-l-none border-l border-l-primary-foreground/20"
                              disabled={generateMatchesMutation.isPending}
                              onClick={() => {
                                // Run tag-based matching
                                handleGenerateMatches(project.id, "tags");
                              }}
                              title="Use tag-based matching algorithm"
                            >
                              <Tags className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setTimeout(() => {
                              navigate(`/admin/projects/${project.id}/matching`);
                            }, 200);
                          }}
                        >
                          Manage Matches
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="border rounded-md p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-1">No matching projects</h3>
            <p className="text-gray-500 mb-4">
              There are currently no projects in the matching phase. Projects need to be approved from the 
              "Project Reviews" section to move to the matching phase.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                const navTimeout = setTimeout(() => {
                  navigate('/admin/projects/review');
                }, 200);
                timeoutRefs.current.push(navTimeout);
              }}
            >
              Go to Project Reviews
            </Button>
          </div>
        )}
      </div>

      {/* Dialog for displaying matched directors */}
      <Dialog open={isMatchesDialogOpen} onOpenChange={setIsMatchesDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Matched Directors
            </DialogTitle>
            <DialogDescription>
              {projects.find(p => p.id === selectedProject)?.title || "Project"} - Director matches
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex items-center justify-between mb-4 border-b pb-4">
            <div className="text-sm text-muted-foreground">
              Choose matching algorithm:
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={matchingAlgorithm === "ai" ? "default" : "outline"}
                onClick={() => setMatchingAlgorithm("ai")}
              >
                <Brain className="h-4 w-4 mr-2" />
                {matchedDirectors.length > 0 ? "Regenerate Matches" : "AI Matching"}
              </Button>
              <Button
                size="sm"
                variant={matchingAlgorithm === "tags" ? "default" : "outline"}
                onClick={() => setMatchingAlgorithm("tags")}
              >
                <Tags className="h-4 w-4 mr-2" />
                Tag Matching
              </Button>
            </div>
          </div>

          {matchedDirectorsLoading ? (
            <div className="space-y-4 py-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : matchedDirectors.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              {matchedDirectors.map((director) => (
                <Card key={director.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg flex items-center">
                      <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden mr-2">
                        {director.profileImageUrl ? (
                          <img
                            src={director.profileImageUrl}
                            alt={director.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-medium">
                            {director.name?.charAt(0) || "?"}
                          </span>
                        )}
                      </div>
                      {director.name}
                      <Badge className="ml-auto" variant={director.matchScore >= 75 ? "default" : "outline"}>
                        {director.matchScore}% Match
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-sm font-medium mb-1">Why This Director Matches:</h4>
                        <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1">
                          {director.matchReasons && director.matchReasons.length > 0 ? (
                            director.matchReasons.map((reason, idx) => (
                              <li key={idx}>{reason}</li>
                            ))
                          ) : (
                            <li>Matched based on project requirements and tags</li>
                          )}
                        </ul>
                      </div>
                      
                      <Separator />
                      
                      <div>
                        <h4 className="text-sm font-medium mb-1">Director Profile:</h4>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p><span className="font-medium">Location:</span> {director.location || "Not specified"}</p>
                          <p><span className="font-medium">Experience:</span> {director.experienceLevel || "Not specified"}</p>
                        </div>
                      </div>
                      
                      {director.tags && director.tags.length > 0 && (
                        <>
                          <Separator />
                          <div>
                            <h4 className="text-sm font-medium mb-1">Matching Tags:</h4>
                            <div className="flex flex-wrap gap-1">
                              {director.tags.map((tag) => (
                                <Badge key={tag.id} variant="outline" className="text-xs">
                                  {tag.name}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                      
                      <Button 
                        size="sm" 
                        className="w-full mt-2"
                        onClick={() => navigate(`/admin/projects/${selectedProject}/matching`)}
                      >
                        View Full Profile
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-gray-500 mb-4">No matched directors found for this project.</p>
              <Button 
                variant="outline"
                onClick={() => navigate(`/admin/projects/${selectedProject}/matching`)}
              >
                Go to Detailed Matching Page
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* AI Loading Modal with WebGL Orb */}
      <AILoadingModal
        isOpen={aiLoading}
        title="AI Matching in Progress"
        message={aiMessage}
        progress={aiProgress}
        hue={280}
        size="xl"
        useWebGL={true}
        allowClose={false}
      />
    </AdminLayout>
  );
}