import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ArrowLeft, RefreshCw, Zap, UserCheck, Users, Brain, ListFilter, ClipboardEdit, Clock, Loader2 } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { WorkflowNavigation } from "@/components/admin/workflow-navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDateTime } from "@/lib/date-utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { GeographicMatchDisplay, MatchScoreBreakdown } from "@/components/admin/geographic-match-display";
import AILoadingModal, { useAILoading } from "@/components/ui/ai-loading-modal";
import { WorkflowStatus } from "@/components/talent-matching/workflow-status";

// Types
type Project = {
  id: number;
  title: string;
  description: string;
  status: string;
  clientId: number;
  clientName: string;
  tags: Tag[];
  createdAt: string;
};

type Tag = {
  id: number;
  name: string;
  type: string;
  category: string;
};

type DirectorMatch = {
  id: number;
  name: string;
  score: number;
  matchReason: string;
  profileImageUrl: string | null;
  tags: Tag[];
  alreadyInShortlist?: boolean;
};

type MatchingMetrics = {
  totalDirectorsMatched: number;
  aiMatchingDate: string | null;
  shortlistCount: number;
};

export default function ProjectMatchingPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("workflow");
  const [workflowPhase, setWorkflowPhase] = useState("draft");
  
  // Fetch workflow status
  const {
    data: workflowStatus,
    isLoading: isLoadingWorkflow,
  } = useQuery<any>({
    queryKey: [`/api/talent-matching/projects/${projectId}/workflow/status`],
    throwOnError: false,
    enabled: !!projectId,
  });
  


  // Fetch project details
  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError,
  } = useQuery<any>({
    queryKey: [`/api/admin/projects/${projectId}`],
    throwOnError: false,
    retry: 1, // Only retry once to avoid hanging
  });

  // Fetch top matching directors - only load after matches are generated
  const {
    data: matchingDirectors = [],
    isLoading: isLoadingMatches,
    refetch: refetchMatches,
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: false,  // Don't auto-load, only load after user clicks "Generate Matches"
  });
  
  // Fetch current shortlist
  const {
    data: shortlistedDirectors = [],
    isLoading: isLoadingShortlist,
    refetch: refetchShortlist,
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    throwOnError: false,
    enabled: !!projectId,  // Always fetch shortlist even if tab not active
  });
  
  // Update workflow phase when status changes
  useEffect(() => {
    if (workflowStatus?.currentPhase) {
      setWorkflowPhase(workflowStatus.currentPhase);
    } else {
      // Fallback logic when API is failing
      if (matchingDirectors?.length > 0 && shortlistedDirectors?.length === 0) {
        setWorkflowPhase("admin_review");
      } else if (shortlistedDirectors?.length > 0) {
        setWorkflowPhase("availability_pending");
      } else if (matchingDirectors?.length > 0) {
        setWorkflowPhase("admin_review");
      }
    }
  }, [workflowStatus, matchingDirectors, shortlistedDirectors]);
  
  // Automatically switch to matches tab when directors are available
  useEffect(() => {
    if (matchingDirectors && matchingDirectors.length > 0 && activeTab === "overview") {
      setActiveTab("matches");
    }
  }, [matchingDirectors, activeTab]);

  // Workflow management mutations
  const initiateMatchingMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        "POST",
        `/api/talent-matching/projects/${projectId}/matching/initiate`,
        {}
      );
    },
    onSuccess: () => {
      setWorkflowPhase("matching_initiated");
      toast({
        title: "Matching Initiated",
        description: "AI talent matching process has begun",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
  });

  const approveMatchesMutation = useMutation({
    mutationFn: async (approvedTalentIds: number[]) => {
      return await apiRequest(
        "POST",
        `/api/talent-matching/projects/${projectId}/matches/approve`,
        { approvedTalentIds }
      );
    },
    onSuccess: () => {
      setWorkflowPhase("availability_pending");
      toast({
        title: "Availability Checks Sent",
        description: "Talent has been notified and availability checks initiated",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setActiveTab("availability");
    },
  });

  const createShortlistMutation = useMutation({
    mutationFn: async (selectedTalent: number[]) => {
      return await apiRequest(
        "POST",
        `/api/talent-matching/projects/${projectId}/shortlist`,
        { selectedTalent }
      );
    },
    onSuccess: () => {
      setWorkflowPhase("shortlist_notified");
      toast({
        title: "Shortlist Created",
        description: "Client shortlist has been created and talent notified",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setActiveTab("treatments");
    },
  });

  const initiateTreatmentsMutation = useMutation({
    mutationFn: async (shortlistedTalent: number[]) => {
      return await apiRequest(
        "POST",
        `/api/talent-matching/projects/${projectId}/treatments/initiate`,
        { shortlistedTalent }
      );
    },
    onSuccess: () => {
      setWorkflowPhase("treatments_ready");
      toast({
        title: "Treatment Phase Started",
        description: "Treatment submissions are now open for shortlisted talent",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
  });

  // Log data for debugging
  console.log("Project data:", project);
  console.log("Matching directors:", matchingDirectors);
  console.log("Shortlisted directors:", shortlistedDirectors);
  console.log("Active tab:", activeTab);
  console.log("Workflow phase:", workflowPhase);
  
  // Ensure matchingStatus exists even if the API doesn't provide it
  if (project && !project.matchingStatus) {
    project.matchingStatus = {
      totalDirectorsMatched: 0,
      aiMatchingDate: null,
      shortlistCount: 0
    };
  }

  // State for progressive matching
  const [isEnhancingMatches, setIsEnhancingMatches] = useState(false);
  const [matchType, setMatchType] = useState<"rule-based" | "ai-enhanced">("rule-based");

  // Generate AI matches (instant rule-based for admins, AI-only for clients)
  const generateMatchesMutation = useMutation({
    mutationFn: async () => {
      // Clear any existing timeouts
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];

      // For admin users: Show instant rule-based matches first (progressive UX)
      // For client users: Skip to AI matching directly (premium experience)
      if (user?.role === 'admin') {
        // Step 1: Get instant rule-based matches for admins
        console.log("🚀 Admin workflow: Getting instant rule-based matches...");
        const instantResult = await apiRequest("POST", `/api/projects/${projectId}/generate-instant-matches`, {});
        
        // Show instant results immediately for admin efficiency
        setMatchType("rule-based");
        
        // Refresh matches display with instant results
        await refetchMatches();
        
        // Start background AI enhancement process
        setIsEnhancingMatches(true);
        
        // Check for AI enhancement completion periodically
        const checkEnhancement = setInterval(async () => {
          try {
            await refetchMatches();
            // Check if matches have been enhanced (higher quality scores typically)
            const currentMatches = queryClient.getQueryData<DirectorMatch[]>([`/api/projects/${projectId}/top-matches`]);
            if (currentMatches && currentMatches.length > 0) {
              // Check if we have enhanced match data (AI-enhanced matches typically have more detailed analysis)
              const hasEnhancedData = currentMatches.some(match => 
                match.matchAreas && (match.matchAreas.creative > 0 || match.matchAreas.technical > 0)
              );
              
              if (hasEnhancedData) {
                setIsEnhancingMatches(false);
                setMatchType("ai-enhanced");
                clearInterval(checkEnhancement);
                toast({
                  title: "AI Enhancement Complete",
                  description: "Matches have been enhanced with AI analysis",
                  duration: 3000,
                });
              }
            }
          } catch (error) {
            console.error("Error checking AI enhancement:", error);
          }
        }, 3000); // Check every 3 seconds
        
        // Stop checking after 60 seconds
        setTimeout(() => {
          clearInterval(checkEnhancement);
          setIsEnhancingMatches(false);
        }, 60000);
        
        return instantResult;
      } else {
        // Clients get AI-enhanced matches directly (core value proposition)
        console.log("🚀 Client workflow: Generating premium AI matches...");
        startAILoading('Generating AI-powered talent matches...');
        
        const progressTimeouts = [
          setTimeout(() => updateAIProgress(20, 'Analyzing project requirements...'), 1000),
          setTimeout(() => updateAIProgress(40, 'Evaluating talent compatibility...'), 3000),
          setTimeout(() => updateAIProgress(60, 'Calculating personality matches...'), 8000),
          setTimeout(() => updateAIProgress(80, 'Generating detailed analysis...'), 15000),
          setTimeout(() => updateAIProgress(95, 'Finalizing recommendations...'), 20000),
        ];
        
        timeoutRefs.current = progressTimeouts;

        const aiResult = await apiRequest("POST", `/api/projects/${projectId}/generate-matches`, {});
        
        // Complete AI processing
        updateAIProgress(100, 'AI matching complete!');
        const finishTimeout = setTimeout(() => {
          stopAILoading();
          setMatchType("ai-enhanced");
        }, 500);
        timeoutRefs.current.push(finishTimeout);
        
        return aiResult;
      }
    },
    onSuccess: () => {
      // Clear progress timeouts on success
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];

      if (user?.role === 'admin') {
        // Admin workflow: Progressive enhancement
        toast({
          title: "Instant matches generated",
          description: "Rule-based matches ready. AI enhancement starting...",
        });
        
        // Automatically trigger AI enhancement after instant results for admins
        setTimeout(() => {
          enhanceWithAIMutation.mutate();
        }, 1000);
      } else {
        // Client workflow: AI matching complete
        toast({
          title: "AI Matching Complete",
          description: "Premium AI-enhanced talent matches are ready for review",
        });
      }
      
      refetchMatches();
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      
      // Navigate to the matches view after successful generation
      const navTimeout = setTimeout(() => {
        navigate(`/admin/projects/${projectId}/match-add-all`);
      }, 500);
      timeoutRefs.current.push(navTimeout);
    },
    onError: (error: Error) => {
      // Clear progress timeouts on error
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      stopAILoading(); // Stop loading on error
      toast({
        title: "Error generating matches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Separate AI enhancement mutation that runs in background
  const enhanceWithAIMutation = useMutation({
    mutationFn: async () => {
      // Step 2: Start AI enhancement in background
      setIsEnhancingMatches(true);
      startAILoading('Enhancing matches with AI analysis...');
      
      const progressTimeouts = [
        setTimeout(() => updateAIProgress(20, 'Running AI compatibility analysis...'), 500),
        setTimeout(() => updateAIProgress(50, 'Calculating personality traits...'), 2000),
        setTimeout(() => updateAIProgress(75, 'Generating detailed explanations...'), 5000),
        setTimeout(() => updateAIProgress(90, 'Finalizing AI enhancements...'), 10000),
      ];
      
      timeoutRefs.current = progressTimeouts;

      // Enhanced AI matching in background
      const aiResult = await apiRequest("POST", `/api/projects/${projectId}/generate-matches`, {});
      
      // Complete the enhancement
      updateAIProgress(100, 'AI enhancement complete!');
      const finishTimeout = setTimeout(() => {
        stopAILoading();
        setIsEnhancingMatches(false);
        setMatchType("ai-enhanced");
      }, 500);
      timeoutRefs.current.push(finishTimeout);
      
      return aiResult;
    },
    onSuccess: () => {
      // Clear progress timeouts on success
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];

      toast({
        title: "AI Enhancement Complete",
        description: "Matches now include detailed AI analysis and reasoning",
      });
      refetchMatches();
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
    onError: (error: Error) => {
      // Clear progress timeouts on error
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      stopAILoading();
      setIsEnhancingMatches(false);
      toast({
        title: "AI Enhancement Failed",
        description: "Rule-based matches are still available. " + error.message,
        variant: "destructive",
      });
    },
  });

  // Add to shortlist mutation
  const addToShortlistMutation = useMutation({
    mutationFn: async (directorId: number) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/shortlist/${directorId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Added to shortlist",
        description: "Talent added to project shortlist",
      });
      refetchShortlist();
      refetchMatches();
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to shortlist",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Remove from shortlist mutation
  const removeFromShortlistMutation = useMutation({
    mutationFn: async (directorId: number) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "DELETE",
        `/api/projects/${projectId}/shortlist/${directorId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Removed from shortlist",
        description: "Talent removed from project shortlist",
      });
      refetchShortlist();
      refetchMatches();
    },
    onError: (error: Error) => {
      toast({
        title: "Error removing from shortlist",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate automatic shortlist mutation
  const generateShortlistMutation = useMutation({
    mutationFn: async () => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/generate-shortlist`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Shortlist generated",
        description: "Successfully generated shortlist based on AI matching",
      });
      refetchShortlist();
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setActiveTab("shortlist");
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating shortlist",
        description: error.message,
        variant: "destructive",
      });
    },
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
  
  // Multi-role AI matching mutation
  const [multiRoleMatches, setMultiRoleMatches] = useState<any>(null);
  const [multiRoleLoading, setMultiRoleLoading] = useState(false);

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

  const generateMultiRoleMatchesMutation = useMutation({
    mutationFn: async (roleRequirements: any) => {
      setMultiRoleLoading(true);
      
      // Clear any existing timeouts
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      // Start WebGL loading for multi-role matching
      startAILoading('Initializing multi-role AI matching...');
      
      const progressTimeouts = [
        setTimeout(() => updateAIProgress(20, 'Analyzing role requirements...'), 500),
        setTimeout(() => updateAIProgress(40, 'Matching directors, photographers, and editors...'), 1500),
        setTimeout(() => updateAIProgress(60, 'Calculating team compatibility...'), 3000),
        setTimeout(() => updateAIProgress(80, 'Optimizing creative combinations...'), 4500),
        setTimeout(() => updateAIProgress(95, 'Finalizing team recommendations...'), 6000),
      ];
      
      timeoutRefs.current = progressTimeouts;
      
      const response = await apiRequest(
        "POST",
        `/api/projects/${projectId}/ai-match/multi-role`,
        { roleRequirements }
      );
      
      updateAIProgress(100, 'Multi-role matching complete!');
      const finishTimeout = setTimeout(stopAILoading, 500);
      timeoutRefs.current.push(finishTimeout);
      
      return response;
    },
    onSuccess: (data) => {
      // Clear progress timeouts on success
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      setMultiRoleMatches(data);
      setMultiRoleLoading(false);
      toast({
        title: "Multi-role matching complete",
        description: `Found ${data.summary?.totalMatches || 0} potential creative matches`,
      });
    },
    onError: (error: Error) => {
      // Clear progress timeouts on error
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      setMultiRoleLoading(false);
      stopAILoading();
      toast({
        title: "Multi-role matching failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add all current matches to shortlist mutation
  const addAllMatchesToShortlistMutation = useMutation({
    mutationFn: async () => {
      // Filter out talent that are already in the shortlist
      const directorsToAdd = matchingDirectors.filter(director => !director.alreadyInShortlist);
      
      if (directorsToAdd.length === 0) {
        throw new Error("All talent are already in the shortlist");
      }
      
      // Add all talent to shortlist sequentially
      const results = [];
      for (const director of directorsToAdd) {
        const result = await apiRequest(
          "POST",
          `/api/projects/${projectId}/shortlist/${director.id}`,
          {}
        );
        results.push(result);
      }
      return results;
    },
    onSuccess: () => {
      toast({
        title: "All matches added to shortlist",
        description: "Successfully added all matching talent to the shortlist",
      });
      refetchShortlist();
      refetchMatches();
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setActiveTab("shortlist");
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding matches to shortlist",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (isLoadingProject) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AdminLayout>
    );
  }

  if (!project) {
    return (
      <AdminLayout>
        <div className="space-y-4">
          <Button variant="ghost" onClick={() => navigate("/admin/projects/matching")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Matching Projects
          </Button>
          
          <div className="border rounded-md p-8 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-1">
              Project not found
            </h3>
            <p className="text-gray-500 mb-4">
              The project you're looking for doesn't exist or you don't have
              permission to view it.
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate("/admin/projects/matching")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Matching Projects
        </Button>
        
        {/* Workflow Navigation */}
        <WorkflowNavigation 
          projectId={projectId}
          currentStep="matching"
          projectStatus={project.status}
        />
        
        <div className="flex justify-between items-center">
          <PageHeader
            heading={`Matching: ${project.title}`}
            description="Manage director matching and shortlisting for this project"
          />
          <Button 
            variant="default"
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            onClick={() => navigate(`/admin/projects/${projectId}/match-add-all`)}
          >
            <UserCheck className="mr-2 h-5 w-5" />
            Accept All Matches
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Project details card */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="text-xl">Project Details</CardTitle>
              <CardDescription>
                Created {formatDate(project.createdAt)} by {project.clientName}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium mb-1">Description</h3>
                <p className="text-sm text-gray-600">{project.description}</p>
              </div>
              
              <div>
                <h3 className="font-medium mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {project.tags?.map((tag, index) => (
                    <Badge key={`project-tag-${tag.id}-${index}`} variant="outline">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Matching metrics card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Matching Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Talent Matched:</span>
                  <span className="font-semibold">
                    {matchingDirectors?.length || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Shortlisted:</span>
                  <span className="font-semibold">
                    {project.matchingStatus?.shortlistCount || 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Last AI Match:</span>
                  <span className="text-sm text-gray-600">
                    {project.matchingStatus?.aiMatchingDate
                      ? formatDate(project.matchingStatus.aiMatchingDate)
                      : "Never"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Match Quality:</span>
                  <span className="text-sm text-gray-600">
                    {matchType === "ai-enhanced" ? "AI Enhanced" : "Rule-based"}
                  </span>
                </div>
                {isEnhancingMatches && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">AI Enhancement:</span>
                    <span className="text-sm text-amber-600 flex items-center">
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-amber-600 mr-1"></div>
                      Processing...
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex-col space-y-2">
              <Button 
                className="w-full" 
                onClick={() => generateMatchesMutation.mutate()}
                disabled={generateMatchesMutation.isPending}
              >
                <Brain className="mr-2 h-4 w-4" />
                {generateMatchesMutation.isPending ? "Generating Matches..." : "Generate Matches"}
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => generateShortlistMutation.mutate()}
                disabled={generateShortlistMutation.isPending || (matchingDirectors?.length || 0) === 0}
              >
                <UserCheck className="mr-2 h-4 w-4" />
                {generateShortlistMutation.isPending ? "Processing..." : "Auto-Generate Shortlist"}
              </Button>
            </CardFooter>
          </Card>
        </div>

        <div className="flex flex-col space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">Talent Matching</h2>
            {matchingDirectors?.length > 0 && (
              <div className="flex space-x-2">
                {/* Phase 3: Admin Review - Manual Curation */}
                {workflowPhase === 'admin_review' && (
                  <>
                    <Button 
                      variant="outline" 
                      onClick={() => setActiveTab("matches")}
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Review & Curate Matches
                    </Button>
                    <Button 
                      variant="default" 
                      onClick={() => addAllMatchesToShortlistMutation.mutate()}
                      disabled={addAllMatchesToShortlistMutation.isPending}
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      {addAllMatchesToShortlistMutation.isPending ? "Processing..." : "Accept All for Shortlist"}
                    </Button>
                  </>
                )}
                
                {/* Phase 4: Ready for Availability Checks */}
                {(shortlistedDirectors?.length > 0 && workflowPhase !== 'admin_review') && (
                  <Button 
                    variant="default" 
                    onClick={() => startAvailabilityCheckMutation.mutate()}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                    disabled={startAvailabilityCheckMutation.isPending}
                  >
                    {startAvailabilityCheckMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Clock className="mr-2 h-4 w-4" />
                    )}
                    Start Availability Check
                  </Button>
                )}
              </div>
            )}
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="workflow">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Workflow
                </div>
              </TabsTrigger>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="matches">
                Talent Matches
                {matchingDirectors?.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {matchingDirectors.length}
                  </Badge>
                )}
                {isEnhancingMatches && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    AI Enhancing
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="shortlist">
                Shortlist
                {shortlistedDirectors?.length > 0 && (
                  <Badge variant="secondary" className="ml-2">
                    {shortlistedDirectors.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="availability">
                Availability
                <Badge variant="outline" className="ml-2 text-xs">
                  New
                </Badge>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="workflow" className="space-y-4 mt-4">
              <WorkflowStatus 
                projectId={projectId} 
                onActionClick={(action) => {
                  console.log("Workflow action clicked:", action);
                  // Handle workflow actions
                  switch(action) {
                    case 'initiate_matching':
                      initiateMatchingMutation.mutate();
                      break;
                    case 'approve_matches':
                      // Navigate to matches tab for selection
                      setActiveTab("matches");
                      break;
                    case 'create_shortlist':
                      setActiveTab("shortlist");
                      break;
                    case 'initiate_treatments':
                      initiateTreatmentsMutation.mutate(shortlistedDirectors.map(d => d.id));
                      break;
                  }
                }} 
              />
              
              {/* Workflow Actions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Phase Actions</CardTitle>
                    <CardDescription>
                      Workflow management controls
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => initiateMatchingMutation.mutate()}
                      disabled={initiateMatchingMutation.isPending || workflowPhase !== 'draft'}
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      {initiateMatchingMutation.isPending ? 'Initiating...' : 'Initiate Matching'}
                    </Button>
                    
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setActiveTab("matches")}
                      disabled={matchingDirectors?.length === 0}
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Review Matches
                    </Button>
                    
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setActiveTab("availability")}
                      disabled={workflowPhase !== 'availability_pending'}
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      Check Availability
                    </Button>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Workflow Progress</CardTitle>
                    <CardDescription>
                      Current phase: {workflowPhase.replace('_', ' ')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Progress</span>
                        <span>
                          {workflowPhase === 'draft' && '10%'}
                          {workflowPhase === 'matching_initiated' && '25%'}
                          {workflowPhase === 'admin_review' && '40%'}
                          {workflowPhase === 'availability_pending' && '60%'}
                          {workflowPhase === 'shortlist_notified' && '80%'}
                          {workflowPhase === 'treatments_ready' && '90%'}
                          {workflowPhase === 'awarded' && '100%'}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: 
                            workflowPhase === 'draft' ? '10%' :
                            workflowPhase === 'matching_initiated' ? '25%' :
                            workflowPhase === 'admin_review' ? '40%' :
                            workflowPhase === 'availability_pending' ? '60%' :
                            workflowPhase === 'shortlist_notified' ? '80%' :
                            workflowPhase === 'treatments_ready' ? '90%' :
                            workflowPhase === 'awarded' ? '100%' : '10%'
                          }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="overview" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Overview</CardTitle>
                <CardDescription>
                  A summary of project matching status and next steps
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Matching Status</h3>
                  <p className="text-sm text-gray-600">
                    {matchingDirectors?.length ? (
                      `This project has been matched with ${matchingDirectors.length} potential talent.`
                    ) : (
                      "This project hasn't been processed by the AI matching algorithm yet."
                    )}
                  </p>
                  
                  <h3 className="font-medium mt-4">Shortlisting Status</h3>
                  <p className="text-sm text-gray-600">
                    {project.matchingStatus?.shortlistCount ? (
                      `There are ${project.matchingStatus.shortlistCount} directors on the shortlist.`
                    ) : (
                      "No directors have been shortlisted yet."
                    )}
                  </p>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <h3 className="font-medium">Next Steps</h3>
                  <ul className="space-y-2">
                    {!project.matchingStatus?.totalDirectorsMatched && (
                      <li className="flex items-start gap-2 text-sm">
                        <Zap className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Use the <strong>Generate AI Matches</strong> button to find potential directors for this project
                        </span>
                      </li>
                    )}
                    
                    {project.matchingStatus?.totalDirectorsMatched && !project.matchingStatus?.shortlistCount && (
                      <li className="flex items-start gap-2 text-sm">
                        <UserCheck className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Review matches and either manually add directors to the shortlist or use <strong>Auto-Generate Shortlist</strong>
                        </span>
                      </li>
                    )}
                    
                    {project.matchingStatus?.totalDirectorsMatched > 0 && project.status === "matching" && (
                      <li className="flex items-start gap-2 text-sm">
                        <Clock className="h-5 w-5 text-purple-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>Start availability check</strong> to contact matched directors and confirm their availability.
                        </span>
                      </li>
                    )}

                    {project.status === "availability_check" && (
                      <li className="flex items-start gap-2 text-sm">
                        <Clock className="h-5 w-5 text-purple-500 shrink-0 mt-0.5" />
                        <span>
                          Directors are being contacted to confirm availability. Once complete, you can move to shortlisting.
                        </span>
                      </li>
                    )}

                    {project.matchingStatus?.shortlistCount > 0 && (
                      <li className="flex items-start gap-2 text-sm">
                        <Users className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                        <span>
                          The shortlist is ready. You can now share it with the client or move to the selection phase.
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-2">
                <div className="flex justify-between w-full gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => navigate(`/admin/projects/${projectId}/curation`)}
                  >
                    <ClipboardEdit className="mr-2 h-4 w-4" />
                    Expert Curation
                  </Button>
                  
                  {project.status === "matching" && matchingDirectors?.length > 0 && (
                    <Button
                      variant="default"
                      className="flex-1 bg-purple-600 hover:bg-purple-700"
                      onClick={() => startAvailabilityCheckMutation.mutate()}
                      disabled={startAvailabilityCheckMutation.isPending}
                    >
                      <Clock className="mr-2 h-4 w-4" />
                      {startAvailabilityCheckMutation.isPending ? "Processing..." : "Start Availability Check"}
                    </Button>
                  )}
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="matches" className="space-y-4 mt-4">
            {/* Multi-Role AI Matching Panel */}
            <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  Multi-Role AI Matching
                </CardTitle>
                <CardDescription>
                  Find the perfect creative team for your project using advanced AI matching
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-4">
                  <Button
                    variant="default"
                    className="bg-purple-600 hover:bg-purple-700"
                    onClick={() => generateMultiRoleMatchesMutation.mutate({
                      directors: 3,
                      photographers: 2,
                      editors: 2
                    })}
                    disabled={multiRoleLoading}
                  >
                    {multiRoleLoading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Zap className="h-4 w-4 mr-2" />
                    )}
                    {multiRoleLoading ? "Matching..." : "Generate Complete Team"}
                  </Button>
                </div>

                {multiRoleMatches && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      {multiRoleMatches.matches?.directors && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-purple-700">Directors ({multiRoleMatches.matches.directors.length})</h4>
                          {multiRoleMatches.matches.directors.slice(0, 2).map((match: any) => (
                            <div key={match.creativeId} className="p-2 bg-white rounded border text-xs">
                              <div className="font-medium">{match.creativeProfile?.identity || `Director ${match.creativeId}`}</div>
                              <div className="text-purple-600">Score: {match.matchScore}%</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {multiRoleMatches.matches?.photographers && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-blue-700">Photographers ({multiRoleMatches.matches.photographers.length})</h4>
                          {multiRoleMatches.matches.photographers.slice(0, 2).map((match: any) => (
                            <div key={match.creativeId} className="p-2 bg-white rounded border text-xs">
                              <div className="font-medium">{match.creativeProfile?.identity || `Photographer ${match.creativeId}`}</div>
                              <div className="text-blue-600">Score: {match.matchScore}%</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {multiRoleMatches.matches?.editors && (
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm text-green-700">Editors ({multiRoleMatches.matches.editors.length})</h4>
                          {multiRoleMatches.matches.editors.slice(0, 2).map((match: any) => (
                            <div key={match.creativeId} className="p-2 bg-white rounded border text-xs">
                              <div className="font-medium">{match.creativeProfile?.identity || `Editor ${match.creativeId}`}</div>
                              <div className="text-green-600">Score: {match.matchScore}%</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {multiRoleMatches.summary && (
                      <div className="text-xs text-gray-600 p-2 bg-white rounded border">
                        Total matches: {multiRoleMatches.summary.totalMatches} | 
                        Processing time: {multiRoleMatches.summary.processingTimeMs}ms
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">
                Top Matching Directors
              </h3>
              <div className="flex gap-2">
                {matchingDirectors?.length > 0 && (
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={() => addAllMatchesToShortlistMutation.mutate()}
                    disabled={addAllMatchesToShortlistMutation.isPending}
                  >
                    <UserCheck className="h-4 w-4 mr-2" />
                    {addAllMatchesToShortlistMutation.isPending ? "Processing..." : "Accept All Matches"}
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => refetchMatches()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </div>
            
            {/* Match Processing Status Indicator */}
            {matchingDirectors.length > 0 && (
              <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className={`h-3 w-3 rounded-full ${matchType === "ai-enhanced" ? "bg-green-500" : "bg-amber-500"}`}></div>
                  <div>
                    <p className="font-medium text-sm">
                      {user?.role === 'admin' 
                        ? (matchType === "ai-enhanced" ? "✅ AI Processing Complete" : "⚡ Processing AI Analysis...")
                        : "✅ Premium AI Matching Complete"
                      }
                    </p>
                    <p className="text-xs text-gray-600">
                      {user?.role === 'admin' 
                        ? (matchType === "ai-enhanced" 
                          ? "Matches ready for client presentation with full AI reasoning"
                          : "Preparing premium AI-enhanced matches for client delivery")
                        : "AI-powered talent matches with detailed personality analysis"
                      }
                    </p>
                  </div>
                </div>
                {isEnhancingMatches ? (
                  <div className="flex items-center gap-2 text-sm text-purple-600">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI analyzing...
                  </div>
                ) : user?.role === 'admin' && matchType === "rule-based" && matchingDirectors.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => enhanceWithAIMutation.mutate()}
                      disabled={enhanceWithAIMutation.isPending}
                      className="text-xs"
                    >
                      <Brain className="h-3 w-3 mr-1" />
                      Complete AI Analysis
                    </Button>
                    <span className="text-xs text-amber-600 font-medium">Client will only see AI-enhanced matches</span>
                  </div>
                )}
              </div>
            )}
            
            {isLoadingMatches ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : matchingDirectors.length > 0 ? (
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Talent</TableHead>
                      <TableHead>Match Score</TableHead>
                      <TableHead>Matching Tags</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matchingDirectors.map((director) => (
                      <TableRow key={director.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                              {director.director?.photoUrl || director.profileImageUrl ? (
                                <img
                                  src={director.director?.photoUrl || director.profileImageUrl}
                                  alt={director.director?.name || director.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-sm font-medium">
                                  {director.director?.name || director.name?.charAt(0) || "?"}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-medium">{director.director?.name || director.name}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-[60px] h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  director.matchScore || director.score > 80 
                                    ? "bg-green-500" 
                                    : director.matchScore || director.score > 60 
                                    ? "bg-amber-500" 
                                    : "bg-gray-400"
                                }`}
                                style={{ width: `${director.matchScore || director.score}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">
                              {director.matchScore || director.score}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {director.tags?.slice(0, 3)?.map((tag, index) => (
                              <Badge key={`match-table-director-${director.id}-tag-${tag.id}-${index}`} variant="outline" className="text-xs">
                                {tag.name}
                              </Badge>
                            ))}
                            {Array.isArray(director.tags) ? director.tags.length : 0 > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{Array.isArray(director.tags) ? director.tags.length : 0 - 3} more
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {director.alreadyInShortlist ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeFromShortlistMutation.mutate(director.id)}
                              disabled={removeFromShortlistMutation.isPending}
                            >
                              Remove from Shortlist
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => addToShortlistMutation.mutate(director.id)}
                              disabled={addToShortlistMutation.isPending}
                            >
                              Add to Shortlist
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="border rounded-md p-8 text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  No matches found
                </h3>
                <p className="text-gray-500 mb-4">
                  There are no talent matches for this project yet.
                </p>
                <Button 
                  onClick={() => generateMatchesMutation.mutate()}
                  disabled={generateMatchesMutation.isPending || aiLoading}
                >
                  <Brain className="mr-2 h-4 w-4" />
                  {generateMatchesMutation.isPending || aiLoading ? "Processing..." : "Generate AI Matches"}
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="shortlist" className="space-y-4 mt-4">
            <div className="flex justify-between">
              <h3 className="text-lg font-semibold">
                Shortlisted Talent
              </h3>
              <Button variant="outline" size="sm" onClick={() => refetchShortlist()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
            
            {isLoadingShortlist ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : shortlistedDirectors.length > 0 ? (
              <div className="border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Talent</TableHead>
                      <TableHead>Match Score</TableHead>
                      <TableHead>Matching Tags</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shortlistedDirectors.map((director) => (
                      <TableRow key={director.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                              {director.director?.photoUrl || director.profileImageUrl ? (
                                <img
                                  src={director.director?.photoUrl || director.profileImageUrl}
                                  alt={director.director?.name || director.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span className="text-sm font-medium">
                                  {director.director?.name || director.name?.charAt(0) || "?"}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-medium">{director.director?.name || director.name}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-[60px] h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  director.matchScore || director.score > 80 
                                    ? "bg-green-500" 
                                    : director.matchScore || director.score > 60 
                                    ? "bg-amber-500" 
                                    : "bg-gray-400"
                                }`}
                                style={{ width: `${director.matchScore || director.score}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium">
                              {director.matchScore || director.score}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {director.tags?.slice(0, 3)?.map((tag, index) => (
                              <Badge key={`shortlist-table-director-${director.id}-tag-${tag.id}-${index}`} variant="outline" className="text-xs">
                                {tag.name}
                              </Badge>
                            ))}
                            {Array.isArray(director.tags) ? director.tags.length : 0 > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{Array.isArray(director.tags) ? director.tags.length : 0 - 3} more
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeFromShortlistMutation.mutate(director.id)}
                            disabled={removeFromShortlistMutation.isPending}
                          >
                            Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="border rounded-md p-8 text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  No directors shortlisted
                </h3>
                <p className="text-gray-500 mb-4">
                  There are no directors on the shortlist for this project yet.
                </p>
                {project.matchingStatus?.totalDirectorsMatched > 0 ? (
                  <Button
                    onClick={() => generateShortlistMutation.mutate()}
                    disabled={generateShortlistMutation.isPending}
                  >
                    <UserCheck className="mr-2 h-4 w-4" />
                    {generateShortlistMutation.isPending ? "Processing..." : "Auto-Generate Shortlist"}
                  </Button>
                ) : (
                  <Button
                    onClick={() => setActiveTab("matches")}
                    disabled={!project.matchingStatus?.totalDirectorsMatched}
                  >
                    <Users className="mr-2 h-4 w-4" />
                    View Available Matches
                  </Button>
                )}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="availability" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Availability Checks
                </CardTitle>
                <CardDescription>
                  Track talent availability responses for this project
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="border rounded-lg p-4">
                      <div className="text-2xl font-bold text-blue-600">0</div>
                      <div className="text-sm text-gray-600">Pending</div>
                    </div>
                    <div className="border rounded-lg p-4">
                      <div className="text-2xl font-bold text-green-600">0</div>
                      <div className="text-sm text-gray-600">Confirmed</div>
                    </div>
                    <div className="border rounded-lg p-4">
                      <div className="text-2xl font-bold text-red-600">0</div>
                      <div className="text-sm text-gray-600">Declined</div>
                    </div>
                  </div>
                  
                  <div className="border rounded-md p-8 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No availability checks sent yet
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Start by generating matches and creating availability checks
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => setActiveTab("matches")}
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Review Matches First
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        </div>
      </div>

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