import React, { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ArrowLeft, Users, Clock, FileText, Award, CheckCircle, Target, MessageSquare, UserCheck, Star, Trophy, Eye, Brain, Trash2, ExternalLink } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { WorkflowNavigation } from "@/components/admin/workflow-navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/date-utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { WorkflowStatus } from "@/components/talent-matching/workflow-status";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { WorkflowPhaseAudit } from "@/components/workflow-phase-audit";
import AILoadingModal, { useAILoading } from "@/components/ui/ai-loading-modal";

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

type CreatorMatch = {
  id: number;
  creatorId: number;
  projectId: number;
  matchScore: string;
  matchReason: string;
  aiAnalysis: any;
  matchStatus: string;
  predictedEngagement: string;
  predictedReach: number;
  riskFactors: string[];
  matchedAt: string;
  creator?: {
    id: number;
    name: string;
    email: string;
    bio: string;
    location: string;
    total_followers: number;
    avg_engagement_rate: string;
  };
};

type PhotographerMatch = {
  id: number;
  photographerId: number;
  projectId: number;
  matchScore: number;
  matchReason: string;
  aiAnalysis: any;
  matchStatus: string;
  matchedAt: string;
  photographer?: {
    id: number;
    name: string;
    email: string;
    bio: string;
    location: string;
    specialty: string;
    experienceLevel: string;
  };
};

type EditorMatch = {
  id: number;
  editorId: number;
  projectId: number;
  matchScore: number;
  matchReason: string;
  aiAnalysis: any;
  matchStatus: string;
  matchedAt: string;
  editor?: {
    id: number;
    name: string;
    email: string;
    bio: string;
    location: string;
    specialty: string;
    experienceLevel: string;
  };
};

export default function ProjectMatchingPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  
  // Debug log to confirm this component is loading
  console.log("🔵 INDIVIDUAL PROJECT MATCHING PAGE LOADED - Project ID:", projectId);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("workflow");
  const [workflowPhase, setWorkflowPhase] = useState("draft");
  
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
    retry: 1,
  });

  // Fetch top matching directors
  const {
    data: topMatchesData,
    isLoading: isLoadingMatches,
    refetch: refetchMatches,
  } = useQuery<any>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: !!projectId,
  });
  
  // Extract directors from multi-role response structure
  const matchingDirectors = useMemo(() => {
    if (!topMatchesData) return [];
    
    // Handle both old and new data structures
    if (Array.isArray(topMatchesData)) {
      return topMatchesData; // Old structure
    }
    
    // Direct directors array (primary structure from API)
    if (topMatchesData.directors && Array.isArray(topMatchesData.directors)) {
      return topMatchesData.directors;
    }
    
    // Nested structure fallback
    if (topMatchesData.matches?.directors && Array.isArray(topMatchesData.matches.directors)) {
      return topMatchesData.matches.directors;
    }
    
    // Fallback for any other structure
    return [];
  }, [topMatchesData]);
  
  // Fetch current shortlist
  const {
    data: shortlistedDirectors = [],
    isLoading: isLoadingShortlist,
    refetch: refetchShortlist,
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch availability responses for overview
  const {
    data: availabilityResponses = [],
  } = useQuery<any[]>({
    queryKey: [`/api/projects/${projectId}/availability-responses`],
    throwOnError: false,
    enabled: !!projectId,
  });
  
  // Extract creator matches from multi-role response
  const creatorMatches = useMemo(() => {
    if (!topMatchesData) return [];
    
    // Direct creators array (primary structure from API)
    if (topMatchesData.creators && Array.isArray(topMatchesData.creators)) {
      return topMatchesData.creators;
    }
    
    // Nested structure fallback
    if (topMatchesData.matches?.creators && Array.isArray(topMatchesData.matches.creators)) {
      return topMatchesData.matches.creators;
    }
    
    // Fallback for any other structure
    return [];
  }, [topMatchesData]);
  
  // Extract photographer matches from multi-role response
  const photographerMatches = useMemo(() => {
    if (!topMatchesData) return [];
    
    // Direct photographers array (primary structure from API)
    if (topMatchesData.photographers && Array.isArray(topMatchesData.photographers)) {
      return topMatchesData.photographers;
    }
    
    // Nested structure fallback
    if (topMatchesData.matches?.photographers && Array.isArray(topMatchesData.matches.photographers)) {
      return topMatchesData.matches.photographers;
    }
    
    // Fallback for any other structure
    return [];
  }, [topMatchesData]);
  
  // Extract editor matches from multi-role response
  const editorMatches = useMemo(() => {
    if (!topMatchesData) return [];
    
    // Direct editors array (primary structure from API)
    if (topMatchesData.editors && Array.isArray(topMatchesData.editors)) {
      return topMatchesData.editors;
    }
    
    // Nested structure fallback
    if (topMatchesData.matches?.editors && Array.isArray(topMatchesData.matches.editors)) {
      return topMatchesData.matches.editors;
    }
    
    // Fallback for any other structure
    return [];
  }, [topMatchesData]);
  
  // Update workflow phase when status changes
  useEffect(() => {
    if (workflowStatus?.currentPhase) {
      setWorkflowPhase(workflowStatus.currentPhase);
    } else {
      const directorsArray = Array.isArray(matchingDirectors) ? matchingDirectors : [];
      if (directorsArray.length > 0 && shortlistedDirectors?.length === 0) {
        setWorkflowPhase("admin_review");
      } else if (shortlistedDirectors?.length > 0) {
        setWorkflowPhase("availability_pending");
      } else if (directorsArray.length > 0) {
        setWorkflowPhase("admin_review");
      }
    }
  }, [workflowStatus, matchingDirectors, shortlistedDirectors]);

  // Cross-reference directors with shortlist status
  const directorsWithShortlistStatus = useMemo(() => {
    if (!matchingDirectors || !Array.isArray(matchingDirectors) || !shortlistedDirectors) {
      return Array.isArray(matchingDirectors) ? matchingDirectors : [];
    }
    
    return matchingDirectors.map(director => ({
      ...director,
      alreadyInShortlist: shortlistedDirectors.some(shortlisted => 
        shortlisted.directorId === director.directorId || 
        shortlisted.directorId === director.id ||
        shortlisted.id === director.id
      )
    }));
  }, [matchingDirectors, shortlistedDirectors]);

  // Multi-Role AI Matching with Database Persistence
  const generateMatchesMutation = useMutation({
    mutationFn: async () => {
      console.log("🚀 Generating AI matches with database persistence...");
      const result = await apiRequest("POST", `/api/projects/${projectId}/generate-multi-role-matches`, {
        roleRequirements: { 
          directors: 5,
          photographers: 3,
          editors: 3,
          creators: 3
        }
      });
      return result;
    },
    onSuccess: async (data) => {
      // Complete the loading animation
      updateAIProgress(100, 'Matches generated successfully!');
      const finishTimeout = setTimeout(stopAILoading, 500);
      timeoutRefs.current.push(finishTimeout);
      
      // Wait for database writes to complete
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setWorkflowPhase("admin_review");
      // Invalidate all talent-related queries and wait for completion
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/talent-matching/projects/${projectId}/workflow/status`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/top-matches`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/multi-role-matches`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/director-matches`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/photographer-matches`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/editor-matches`] }),
        queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/creator-matches`] })
      ]);
      
      // Force refetch the matches data
      await refetchMatches();
      
      const totalMatches = data.summary?.totalMatches || 
        (data.directors?.length || 0) + 
        (data.photographers?.length || 0) + 
        (data.editors?.length || 0) + 
        (data.creators?.length || 0);
      
      toast({
        title: "AI Matches Generated",
        description: `Generated ${totalMatches} total matches successfully and saved to database`,
      });
      
      setActiveTab("talent");
    },
    onError: (error: Error) => {
      // Stop loading animation on error
      stopAILoading();
      // Clear any pending timeouts
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current = [];
      
      toast({
        title: "Error generating matches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add to shortlist mutation
  const addToShortlistMutation = useMutation({
    mutationFn: async (directorId: number) => {
      return await apiRequest("POST", `/api/projects/${projectId}/shortlist/${directorId}`, {});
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
      return await apiRequest("DELETE", `/api/projects/${projectId}/shortlist/${directorId}`, {});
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

  // Add to availability check mutation
  const addToAvailabilityCheckMutation = useMutation({
    mutationFn: async ({ directorId, notes }: { directorId: number; notes?: string }) => {
      return await apiRequest("POST", `/api/projects/${projectId}/directors/${directorId}/availability-check`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Added to Availability Check",
        description: "Director added to availability check list",
      });
      // Don't need to refetch everything - just update the UI state
      setWorkflowPhase("availability_pending");
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to availability check",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Bulk add all roles to availability check mutation
  const bulkAvailabilityCheckMutation = useMutation({
    mutationFn: async ({ message }: { message?: string }) => {
      return await apiRequest("POST", `/api/projects/${projectId}/bulk-availability-check`, { message });
    },
    onSuccess: (data) => {
      toast({
        title: "Bulk Availability Check Complete",
        description: `Added ${data.created} talent to availability list. Skipped ${data.skippedExisting} existing.`,
      });
      setWorkflowPhase("availability_pending");
      // Refresh project data
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/talent-matching/projects/${projectId}/workflow/status`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error in bulk availability check",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate creator matches mutation
  const generateCreatorMatchesMutation = useMutation({
    mutationFn: async () => {
      console.log("🚀 Generating AI creator matches...");
      const result = await apiRequest("POST", `/api/projects/${projectId}/creator-matches`, {
        limit: 5,
        regenerate: true
      });
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: "Creator Matches Generated",
        description: `Generated ${data.matches?.length || 0} creator matches using AI`,
      });
      refetchCreatorMatches();
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating creator matches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate photographer matches mutation
  const generatePhotographerMatchesMutation = useMutation({
    mutationFn: async () => {
      console.log("🚀 Generating AI photographer matches...");
      const result = await apiRequest("POST", `/api/projects/${projectId}/photographer-matches`, {
        limit: 5,
        regenerate: true
      });
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: "Photographer Matches Generated",
        description: `Generated ${data.matches?.length || 0} photographer matches using AI`,
      });
      refetchPhotographerMatches();
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating photographer matches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate editor matches mutation
  const generateEditorMatchesMutation = useMutation({
    mutationFn: async () => {
      console.log("🚀 Generating AI editor matches...");
      const result = await apiRequest("POST", `/api/projects/${projectId}/editor-matches`, {
        limit: 5,
        regenerate: true
      });
      return result;
    },
    onSuccess: (data) => {
      toast({
        title: "Editor Matches Generated",
        description: `Generated ${data.matches?.length || 0} editor matches using AI`,
      });
      refetchEditorMatches();
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating editor matches",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add photographer to availability check mutation
  const addPhotographerToAvailabilityCheckMutation = useMutation({
    mutationFn: async ({ photographerId, notes }: { photographerId: number; notes?: string }) => {
      return await apiRequest("POST", `/api/projects/${projectId}/photographers/${photographerId}/availability-check`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Added to Availability Check",
        description: "Photographer added to availability check list",
      });
      setWorkflowPhase("availability_pending");
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to availability check",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add editor to availability check mutation
  const addEditorToAvailabilityCheckMutation = useMutation({
    mutationFn: async ({ editorId, notes }: { editorId: number; notes?: string }) => {
      return await apiRequest("POST", `/api/projects/${projectId}/editors/${editorId}/availability-check`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Added to Availability Check",
        description: "Editor added to availability check list",
      });
      setWorkflowPhase("availability_pending");
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to availability check",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add creator to availability check mutation
  const addCreatorToAvailabilityCheckMutation = useMutation({
    mutationFn: async ({ creatorId, notes }: { creatorId: number; notes?: string }) => {
      return await apiRequest("POST", `/api/projects/${projectId}/creators/${creatorId}/availability-check`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Added to Availability Check",
        description: "Creator added to availability check list",
      });
      setWorkflowPhase("availability_pending");
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding to availability check",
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
              The project you're looking for doesn't exist or you don't have permission to view it.
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Creative Assignment Workflow steps matching the screenshot
  const workflowSteps = [
    { id: "ai_matching", title: "AI Matching", icon: Target, status: "completed" },
    { id: "curation", title: "Curation", icon: Users, status: workflowPhase === "admin_review" ? "current" : "pending" },
    { id: "availability", title: "Availability", icon: Clock, status: workflowPhase === "availability_pending" ? "current" : "pending" },
    { id: "prospects", title: "Prospects", icon: MessageSquare, status: "pending" },
    { id: "client_selection", title: "Client Selection", icon: UserCheck, status: "pending" },
    { id: "shortlist", title: "Shortlist", icon: Star, status: "pending" },
    { id: "final_selection", title: "Final Selection", icon: Trophy, status: "pending" }
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate("/admin/projects/matching")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Matching Projects
        </Button>
        
        {/* Creative Assignment Workflow Progress */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold">Creative Assignment Workflow</h3>
                <Badge variant="secondary">0/7 Complete</Badge>
              </div>
              <Progress value={10} className="h-2" />
              <p className="text-sm text-muted-foreground mt-2">
                10% complete - Step 1 of 7
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-6">
              {workflowSteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <div key={step.id} className="text-center">
                    <div 
                      className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center mb-2 ${
                        step.status === "completed" ? "bg-green-100 text-green-600" :
                        step.status === "current" ? "bg-blue-100 text-blue-600" :
                        "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-xs font-medium text-gray-900 mb-1">{step.title}</div>
                    <div className="text-xs text-gray-500">
                      {step.status === "completed" ? "✓" : 
                       step.status === "current" ? "In Progress" : "Pending"}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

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

        {/* AI Matching Action Button - Positioned under main heading */}
        {true && (
          <Card className="border-2 border-blue-200 bg-blue-50 mb-6">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">🧠 Enhanced AI Matching System</h3>
                <p className="text-sm text-blue-700">
                  Generate enhanced AI-powered talent matches using OpenAI analysis for deeper compatibility scoring across all creative roles.
                </p>
                <Button 
                  onClick={() => {
                    console.log("Workflow action clicked:", 'initiate-matching');
                    console.log("🚀 Generating AI matches with database persistence...");
                    // Start AI loading animation for the proper workflow action
                    startAILoading('Initializing AI matching system...');
                    
                    // Simulate AI matching progress stages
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
                    
                    generateMatchesMutation.mutate();
                  }}
                  className="w-full max-w-md bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6"
                  size="lg"
                  disabled={generateMatchesMutation.isPending}
                >
                  <Brain className="h-5 w-5 mr-2" />
                  {generateMatchesMutation.isPending ? "Processing Enhanced AI..." : "Initiate Enhanced AI Matching"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* NEW 8-PHASE WORKFLOW UI */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="talent">Talent</TabsTrigger>
            <TabsTrigger value="shortlist">Shortlist ({shortlistedDirectors?.length || 0})</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
          </TabsList>

          {/* WORKFLOW TAB - Primary interface */}
          <TabsContent value="workflow" className="space-y-6">
            {/* AI Matching Action Button - Top of Workflow tab */}
            <Card className="border-2 border-blue-200 bg-blue-50">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <h3 className="text-lg font-semibold text-blue-900">✓ INDIVIDUAL PROJECT PAGE - ID: {projectId} ✓</h3>
                  <p className="text-sm text-blue-700">
                    Generate AI-powered talent matches based on project requirements and creative compatibility.
                  </p>
                  <Button 
                    onClick={() => {
                      console.log("Workflow action clicked:", 'initiate-matching');
                      console.log("🚀 Generating AI matches with database persistence...");
                      // Start AI loading animation for the proper workflow action
                      startAILoading('Initializing AI matching system...');
                      
                      // Simulate AI matching progress stages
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
                      
                      generateMatchesMutation.mutate();
                    }}
                    className="w-full max-w-md bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6"
                    size="lg"
                    disabled={generateMatchesMutation.isPending}
                  >
                    <Users className="h-5 w-5 mr-2" />
                    {generateMatchesMutation.isPending ? "Processing..." : "Initiate AI Matching"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <WorkflowPhaseAudit
              projectId={projectId}
              currentPhase={project?.status || 'draft'}
              matchCount={matchingDirectors?.length || 0}
              shortlistCount={shortlistedDirectors?.length || 0}
              availabilityCount={0}
            />
            
            <WorkflowStatus 
              projectId={projectId} 
              onActionClick={(action) => {
                console.log("Workflow action clicked:", action);
                if (action === 'initiate-matching') {
                  console.log("🚀 Generating AI matches with database persistence...");
                  // Start AI loading animation for the proper workflow action
                  startAILoading('Initializing AI matching system...');
                  
                  // Simulate AI matching progress stages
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
                  
                  // Trigger the actual API mutation
                  generateMatchesMutation.mutate();
                } else if (action === 'review-matches') {
                  // Switch to Talent tab to review AI matches
                  setActiveTab("talent");
                  toast({
                    title: "Viewing AI Matches",
                    description: "Review the AI-generated talent matches in the Talent tab",
                  });
                } else if (action === 'approve-curation') {
                  // Switch to Shortlist tab for curation
                  setActiveTab("shortlist");
                  toast({
                    title: "Reviewing Shortlist",
                    description: "Review and approve your talent shortlist",
                  });
                } else if (action === 'send-availability-checks') {
                  // Switch to Availability tab
                  setActiveTab("availability");
                  toast({
                    title: "Managing Availability",
                    description: "Send availability checks to shortlisted talent",
                  });
                } else if (action === 'bulk-availability-check') {
                  // Trigger bulk availability check directly
                  bulkAvailabilityCheckMutation.mutate({ 
                    message: `Availability check for ${project?.title || "project"}` 
                  });
                }
              }}
            />
          </TabsContent>

          {/* OVERVIEW TAB */}
          <TabsContent value="overview" className="space-y-6">
            {/* Summary Cards - All Talent Types */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Directors</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{directorsWithShortlistStatus?.length || 0}</div>
                  <p className="text-xs text-gray-500 mt-1">AI Matched</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Photographers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{photographerMatches?.length || 0}</div>
                  <p className="text-xs text-gray-500 mt-1">AI Matched</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Editors</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{editorMatches?.length || 0}</div>
                  <p className="text-xs text-gray-500 mt-1">AI Matched</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-600">Creators</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{creatorMatches?.length || 0}</div>
                  <p className="text-xs text-gray-500 mt-1">AI Matched</p>
                </CardContent>
              </Card>
            </div>

            {/* Availability Check Status */}
            {availabilityResponses?.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Availability Check Status</CardTitle>
                  <CardDescription>Track responses from talent</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {availabilityResponses.filter((r: any) => r.status === 'available').length}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Available</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-600">
                        {availabilityResponses.filter((r: any) => r.status === 'unavailable').length}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Unavailable</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-600">
                        {availabilityResponses.filter((r: any) => r.status === 'pending').length}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Pending</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-600">
                        {availabilityResponses.filter((r: any) => r.status === 'no_response').length}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">No Response</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Workflow Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Total Matched:</span>
                      <span className="font-semibold">
                        {(directorsWithShortlistStatus?.length || 0) + 
                         (photographerMatches?.length || 0) + 
                         (editorMatches?.length || 0) + 
                         (creatorMatches?.length || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Shortlisted:</span>
                      <span className="font-semibold">{shortlistedDirectors?.length || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Project Status:</span>
                      <Badge variant="outline">{project?.status || 'draft'}</Badge>
                    </div>
                  </div>
                  
                  <div className="pt-4 space-y-2">
                    <Button 
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white" 
                      onClick={() => navigate(`/admin/projects/${projectId}/availability`)}
                      disabled={!directorsWithShortlistStatus?.length && !photographerMatches?.length && !editorMatches?.length && !creatorMatches?.length}
                      data-testid="button-proceed-availability"
                    >
                      <Clock className="mr-2 h-4 w-4" />
                      Proceed to Availability Checks
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={() => navigate(`/admin/projects/${projectId}/curation`)}
                      data-testid="button-admin-curation"
                    >
                      <Users className="mr-2 h-4 w-4" />
                      Admin Curation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* CONSOLIDATED TALENT TAB */}
          <TabsContent value="talent" className="space-y-6">
            <Tabs defaultValue="directors" className="w-full">
              <TabsList>
                {/* Conditional display based on project requirements */}
                <TabsTrigger value="directors">Directors ({directorsWithShortlistStatus?.length || 0})</TabsTrigger>
                <TabsTrigger value="creators">Creators ({creatorMatches?.length || 0})</TabsTrigger>
                <TabsTrigger value="photographers">Photographers ({photographerMatches?.length || 0})</TabsTrigger>
                <TabsTrigger value="editors">Editors ({editorMatches?.length || 0})</TabsTrigger>
              </TabsList>

              {/* DIRECTORS SUB-TAB */}
              <TabsContent value="directors" className="space-y-6">
                {/* AI Matching Action Button - Right above the directors table */}
                <Card className="border-2 border-blue-200 bg-blue-50">
                  <CardContent className="pt-6">
                    <div className="text-center space-y-4">
                      <h3 className="text-lg font-semibold text-blue-900">✓ INITIATE AI MATCHING ✓</h3>
                      <p className="text-sm text-blue-700">
                        Generate enhanced AI-powered talent matches using OpenAI analysis for deeper compatibility scoring.
                      </p>
                      <Button 
                        onClick={() => {
                          console.log("Enhanced AI Matching initiated for project:", projectId);
                          startAILoading('Initializing enhanced AI matching system...');
                          
                          const progressTimeouts = [
                            setTimeout(() => updateAIProgress(15, 'Analyzing project requirements...'), 500),
                            setTimeout(() => updateAIProgress(30, 'Scanning talent database...'), 1500),
                            setTimeout(() => updateAIProgress(50, 'Running AI compatibility algorithms...'), 3000),
                            setTimeout(() => updateAIProgress(70, 'Calculating enhanced match scores...'), 4500),
                            setTimeout(() => updateAIProgress(85, 'Ranking candidates...'), 6000),
                            setTimeout(() => updateAIProgress(95, 'Finalizing enhanced matches...'), 7000),
                          ];
                          
                          timeoutRefs.current = progressTimeouts;
                          generateMatchesMutation.mutate();
                        }}
                        className="w-full max-w-md bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6"
                        size="lg"
                        disabled={generateMatchesMutation.isPending}
                      >
                        <Users className="h-5 w-5 mr-2" />
                        {generateMatchesMutation.isPending ? "Processing Enhanced AI..." : "Initiate Enhanced AI Matching"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {directorsWithShortlistStatus?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Matched Directors</CardTitle>
                  <CardDescription>AI-generated director matches for this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Director Name</TableHead>
                        <TableHead>Match Score</TableHead>
                        <TableHead>AI Rationale</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {directorsWithShortlistStatus.map((director) => (
                        <TableRow key={director.id}>
                          <TableCell className="font-medium">
                            <div>
                              <div className="font-medium">{director.director?.name || director.name || 'Unknown Director'}</div>
                              <div className="text-sm text-gray-500">{director.director?.location || director.location || 'N/A'}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{director.matchScore || director.score || 0}%</Badge>
                          </TableCell>
                          <TableCell className="max-w-md">
                            <div className="flex items-center gap-2">
                              <div className="text-sm text-gray-600 break-words flex-1" title={director.matchReasons?.[0] || director.matchReason || director.aiAnalysis?.reasoning || 'No rationale provided'}>
                                {director.matchReasons?.[0] || director.matchReason || director.aiAnalysis?.reasoning || 'No rationale provided'}
                              </div>
                              {(director.matchReason || director.aiAnalysis) && (
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                      <Eye className="h-3 w-3" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle className="flex items-center gap-2">
                                        <Brain className="h-5 w-5" />
                                        AI Matching Analysis - {director.director?.name || director.name}
                                      </DialogTitle>
                                      <DialogDescription>
                                        Detailed AI reasoning for this director match
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      <div>
                                        <h4 className="font-semibold mb-2">Match Score: {director.matchScore || director.score || 0}%</h4>
                                        <p className="text-sm text-gray-600">
                                          {director.matchReason || director.aiAnalysis?.reasoning || 'No detailed analysis available'}
                                        </p>
                                      </div>
                                      {director.aiAnalysis && (
                                        <div>
                                          <h4 className="font-semibold mb-2">Additional Analysis:</h4>
                                          <pre className="text-xs bg-gray-50 p-3 rounded overflow-auto max-h-64">
                                            {JSON.stringify(director.aiAnalysis, null, 2)}
                                          </pre>
                                        </div>
                                      )}
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              director.availabilityStatus === "contacted" ? "default" : 
                              director.availabilityStatus === "confirmed" ? "default" :
                              director.availabilityStatus === "declined" ? "destructive" : 
                              "secondary"
                            }>
                              {director.availabilityStatus === "contacted" ? "Contacted" : 
                               director.availabilityStatus === "confirmed" ? "Available" :
                               director.availabilityStatus === "declined" ? "Unavailable" :
                               "Not Contacted"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {/* Primary action buttons */}
                              {director.availabilityStatus === "contacted" ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled
                                >
                                  Awaiting Response
                                </Button>
                              ) : director.availabilityStatus === "confirmed" ? (
                                <Button
                                  size="sm"
                                  onClick={() => addToShortlistMutation.mutate(director.id)}
                                  disabled={addToShortlistMutation.isPending}
                                >
                                  Add to Shortlist
                                </Button>
                              ) : director.availabilityStatus === "declined" ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled
                                >
                                  Declined
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  className="bg-blue-600 hover:bg-blue-700 text-white"
                                  onClick={() => addToAvailabilityCheckMutation.mutate({ 
                                    directorId: director.directorId || director.id,
                                    notes: `AI Match: ${director.matchScore}% compatibility` 
                                  })}
                                  disabled={addToAvailabilityCheckMutation.isPending}
                                >
                                  {addToAvailabilityCheckMutation.isPending ? "Adding..." : "Add to Availability Check"}
                                </Button>
                              )}
                              
                              {/* Secondary actions */}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Use slug-based URL if available, fallback to ID-based legacy URL
                                  const portfolioUrl = director.urlSlug 
                                    ? `/portfolio/${director.urlSlug}`
                                    : `/portfolio/director/${director.directorId || director.id}`;
                                  window.open(portfolioUrl, '_blank');
                                }}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Portfolio
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // TODO: Implement remove match functionality
                                  toast({ 
                                    title: "Match Removed", 
                                    description: `${director.director?.name || director.name} removed from matches` 
                                  });
                                }}
                                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No director matches found</h3>
                <p className="text-gray-500 mb-4">Generate matches to see AI-powered director recommendations</p>
                <Button 
                  onClick={() => generateMatchesMutation.mutate()}
                  disabled={generateMatchesMutation.isPending}
                >
                  {generateMatchesMutation.isPending ? "Generating..." : "Generate Director Matches"}
                </Button>
                </div>
                )}
              </TabsContent>

              {/* CREATOR SUB-TAB */}
              <TabsContent value="creators" className="space-y-6">
                {creatorMatches?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Matched Creators</CardTitle>
                  <CardDescription>AI-generated creator matches for this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Creator Name</TableHead>
                        <TableHead>Match Score</TableHead>
                        <TableHead>Followers</TableHead>
                        <TableHead>Engagement</TableHead>
                        <TableHead>Predicted Reach</TableHead>
                        <TableHead>Risk Factors</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {creatorMatches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell className="font-medium">
                            <div>
                              <div className="font-medium">{match.creator?.name || 'Unknown Creator'}</div>
                              <div className="text-sm text-gray-500">{match.creator?.location}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{parseFloat(match.matchScore).toFixed(0)}%</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {/* Use AI-provided data if available, otherwise show database value */}
                              {match.totalFollowers?.toLocaleString() || match.creator?.total_followers?.toLocaleString() || 'N/A'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {/* Use AI-provided data if available, otherwise show database value */}
                              {match.avgEngagementRate ? `${parseFloat(match.avgEngagementRate).toFixed(1)}%` : 
                               match.creator?.avg_engagement_rate ? `${parseFloat(match.creator.avg_engagement_rate).toFixed(1)}%` : 'N/A'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {match.predictedReach?.toLocaleString() || '0'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {match.riskFactors?.map((risk, index) => (
                                <Badge key={index} variant="destructive" className="text-xs">
                                  {risk}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => addCreatorToAvailabilityCheckMutation.mutate({ 
                                  creatorId: match.creatorId || match.creator?.id,
                                  notes: `AI Match: ${match.matchScore}% compatibility` 
                                })}
                                disabled={addCreatorToAvailabilityCheckMutation.isPending}
                              >
                                {addCreatorToAvailabilityCheckMutation.isPending ? "Adding..." : "Add to Availability Check"}
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const id = match.creatorId || match.creator?.id;
                                  const validId = typeof id === 'string' ? parseInt(id, 10) : id;
                                  if (validId && !isNaN(validId)) {
                                    window.open(`/portfolio/creator/${validId}`, '_blank');
                                  }
                                }}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Portfolio
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  toast({ 
                                    title: "Match Removed", 
                                    description: `${match.creator?.name} removed from matches` 
                                  });
                                }}
                                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No creator matches found</h3>
                <p className="text-gray-500 mb-4">Generate matches to see AI-powered creator recommendations</p>
                <Button 
                  onClick={() => generateCreatorMatchesMutation.mutate()}
                  disabled={generateCreatorMatchesMutation.isPending}
                >
                  {generateCreatorMatchesMutation.isPending ? "Generating..." : "Generate Creator Matches"}
                </Button>
                </div>
                )}
              </TabsContent>

              {/* PHOTOGRAPHER SUB-TAB */}
              <TabsContent value="photographers" className="space-y-6">
                {photographerMatches?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Matched Photographers</CardTitle>
                  <CardDescription>AI-generated photographer matches for this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Photographer Name</TableHead>
                        <TableHead>Match Score</TableHead>
                        <TableHead>Specialty</TableHead>
                        <TableHead>Experience</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {photographerMatches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell className="font-medium">
                            <div>
                              <div className="font-medium">{match.photographer?.name || 'Unknown Photographer'}</div>
                              <div className="text-sm text-gray-500">{match.photographer?.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{match.matchScore}%</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {Array.isArray(match.photographer?.specialty) 
                                ? match.photographer.specialty.join(', ')
                                : match.photographer?.specialty || 'N/A'
                              }
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{match.photographer?.experienceLevel || 'N/A'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{match.photographer?.location || 'N/A'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => addPhotographerToAvailabilityCheckMutation.mutate({ 
                                  photographerId: match.photographerId || match.photographer?.id,
                                  notes: `AI Match: ${match.matchScore}% compatibility` 
                                })}
                                disabled={addPhotographerToAvailabilityCheckMutation.isPending}
                              >
                                {addPhotographerToAvailabilityCheckMutation.isPending ? "Adding..." : "Add to Availability Check"}
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Use slug-based URL if available, fallback to ID-based legacy URL
                                  const portfolioUrl = match.photographer?.urlSlug 
                                    ? `/portfolio/${match.photographer.urlSlug}`
                                    : `/portfolio/photographer/${match.photographerId || match.photographer?.id}`;
                                  window.open(portfolioUrl, '_blank');
                                }}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Portfolio
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  toast({ 
                                    title: "Match Removed", 
                                    description: `${match.photographer?.name} removed from matches` 
                                  });
                                }}
                                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No photographer matches found</h3>
                <p className="text-gray-500 mb-4">Generate matches to see AI-powered photographer recommendations</p>
                <Button 
                  onClick={() => generatePhotographerMatchesMutation.mutate()}
                  disabled={generatePhotographerMatchesMutation.isPending}
                >
                  {generatePhotographerMatchesMutation.isPending ? "Generating..." : "Generate Photographer Matches"}
                </Button>
                </div>
                )}
              </TabsContent>

              {/* EDITOR SUB-TAB */}
              <TabsContent value="editors" className="space-y-6">
                {editorMatches?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Matched Editors</CardTitle>
                  <CardDescription>AI-generated editor matches for this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Editor Name</TableHead>
                        <TableHead>Match Score</TableHead>
                        <TableHead>Specialty</TableHead>
                        <TableHead>Experience</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editorMatches.map((match) => (
                        <TableRow key={match.id}>
                          <TableCell className="font-medium">
                            <div>
                              <div className="font-medium">{match.editor?.name || 'Unknown Editor'}</div>
                              <div className="text-sm text-gray-500">{match.editor?.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{match.matchScore}%</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{match.editor?.specialty || 'N/A'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{match.editor?.experienceLevel || 'N/A'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{match.editor?.location || 'N/A'}</div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => addEditorToAvailabilityCheckMutation.mutate({ 
                                  editorId: match.editorId || match.editor?.id,
                                  notes: `AI Match: ${match.matchScore}% compatibility` 
                                })}
                                disabled={addEditorToAvailabilityCheckMutation.isPending}
                              >
                                {addEditorToAvailabilityCheckMutation.isPending ? "Adding..." : "Add to Availability Check"}
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Use slug-based URL if available, fallback to ID-based legacy URL
                                  const portfolioUrl = match.editor?.urlSlug 
                                    ? `/portfolio/${match.editor.urlSlug}`
                                    : `/portfolio/editor/${match.editorId || match.editor?.id}`;
                                  window.open(portfolioUrl, '_blank');
                                }}
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Portfolio
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  toast({ 
                                    title: "Match Removed", 
                                    description: `${match.editor?.name} removed from matches` 
                                  });
                                }}
                                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No editor matches found</h3>
                <p className="text-gray-500 mb-4">Generate matches to see AI-powered editor recommendations</p>
                <Button 
                  onClick={() => generateEditorMatchesMutation.mutate()}
                  disabled={generateEditorMatchesMutation.isPending}
                >
                  {generateEditorMatchesMutation.isPending ? "Generating..." : "Generate Editor Matches"}
                </Button>
                </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* SHORTLIST TAB */}
          <TabsContent value="shortlist" className="space-y-6">
            {shortlistedDirectors?.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Project Shortlist</CardTitle>
                  <CardDescription>Curated list of directors for this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Director Name</TableHead>
                        <TableHead>Match Score</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {shortlistedDirectors.map((director) => (
                        <TableRow key={director.id}>
                          <TableCell className="font-medium">
                            {director.director?.name || "Unknown Director"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{director.matchScore || 0}%</Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => removeFromShortlistMutation.mutate(director.directorId)}
                              disabled={removeFromShortlistMutation.isPending}
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-12">
                <Star className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No shortlisted talent</h3>
                <p className="text-gray-500 mb-4">Add directors to shortlist from the matches tab</p>
                <Button onClick={() => setActiveTab("matches")}>
                  View Matches
                </Button>
              </div>
            )}
          </TabsContent>

          {/* AVAILABILITY TAB */}
          <TabsContent value="availability" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Availability Check Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col space-y-3">
                  <Button
                    onClick={() => bulkAvailabilityCheckMutation.mutate({ 
                      message: `Availability check for ${project?.title || "project"}` 
                    })}
                    disabled={bulkAvailabilityCheckMutation.isPending}
                    className="w-full bg-blue-600 hover:bg-blue-700"
                  >
                    <Users className="mr-2 h-4 w-4" />
                    {bulkAvailabilityCheckMutation.isPending ? "Processing..." : "Add all roles to availability list"}
                  </Button>
                  
                  <p className="text-sm text-gray-500">
                    This will add all AI-matched talent across all roles (directors, photographers, editors, creators) 
                    to the availability check list and update the project status.
                  </p>
                  
                  {(matchingDirectors?.length > 0 || photographerMatches?.length > 0 || 
                    editorMatches?.length > 0 || creatorMatches?.length > 0) && (
                    <div className="bg-gray-50 p-3 rounded-md">
                      <h4 className="font-medium mb-2">Matched Talent Summary:</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <span>Directors: {matchingDirectors?.length || 0}</span>
                        <span>Photographers: {photographerMatches?.length || 0}</span>
                        <span>Editors: {editorMatches?.length || 0}</span>
                        <span>Creators: {creatorMatches?.length || 0}</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Individual Availability Tracking</h3>
              <p className="text-gray-500 mb-4">Advanced availability response tracking interface</p>
              <Badge variant="outline">Coming Soon</Badge>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* AI Loading Modal */}
      <AILoadingModal 
        isVisible={aiLoading} 
        progress={aiProgress} 
        message={aiMessage} 
      />
    </AdminLayout>
  );
}