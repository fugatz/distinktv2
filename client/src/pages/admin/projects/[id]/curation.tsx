import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, RefreshCw, Edit, Plus, Trash2, XCircle, Save, UserPlus, UserCheck, UserMinus, Loader2, Eye, TrendingUp, Star } from "lucide-react";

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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatDateTime } from "@/lib/date-utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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

type Director = {
  id: number;
  name: string;
  score: number;
  profileImageUrl: string | null;
  tags: Tag[];
  alreadyInShortlist?: boolean;
};

type CurationMetrics = {
  total: number;
  addedCount: number;
  removedCount: number;
  lastCuratedAt: string | null;
  curatorName: string | null;
};

type CurationNote = {
  id: number;
  projectId: number;
  directorId: number;
  note: string;
  createdAt: string;
  curatorId: number;
  curatorName: string;
};

type DirectorCurationStatus = {
  id: number;
  projectId: number;
  directorId: number;
  directorName: string;
  status: "added" | "removed" | "unchanged";
  reason: string;
  curatorId: number;
  curatedAt: string;
};

export default function ProjectCurationPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [curationNote, setCurationNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [isAddingTalent, setIsAddingTalent] = useState(false);
  const [selectedTalent, setSelectedTalent] = useState<Director | null>(null);
  const [curationReason, setCurationReason] = useState("");
  const [sendingAvailabilityCheck, setSendingAvailabilityCheck] = useState(false);
  const [selectedDirectorForAnalysis, setSelectedDirectorForAnalysis] = useState<Director | null>(null);
  const [showMatchAnalysis, setShowMatchAnalysis] = useState(false);
  const [talentSearchTerm, setTalentSearchTerm] = useState("");

  // Fetch project details
  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError,
  } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    throwOnError: false,
  });

  // Fetch AI matched talent 
  const {
    data: aiMatchedTalent = [],
    isLoading: isLoadingAIMatches,
    refetch: refetchAIMatches,
  } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: !!projectId,
  });
  
  // Fetch current shortlist
  const {
    data: shortlistedTalent = [],
    isLoading: isLoadingShortlist,
    refetch: refetchShortlist,
  } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch curation status
  const {
    data: curationStatus = [],
    isLoading: isLoadingCurationStatus,
    refetch: refetchCurationStatus,
  } = useQuery<DirectorCurationStatus[]>({
    queryKey: [`/api/projects/${projectId}/curation/status`],
    throwOnError: false,
    enabled: !!projectId && activeTab === "curation-status",
  });

  // Fetch curation metrics
  const {
    data: curationMetrics,
    isLoading: isLoadingCurationMetrics,
  } = useQuery<CurationMetrics>({
    queryKey: [`/api/projects/${projectId}/curation/metrics`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch curation notes
  const {
    data: curationNotes = [],
    isLoading: isLoadingCurationNotes,
    refetch: refetchCurationNotes,
  } = useQuery<CurationNote[]>({
    queryKey: [`/api/projects/${projectId}/curation/notes`],
    throwOnError: false,
    enabled: !!projectId && activeTab === "notes",
  });

  // Fetch searchable talent with search term
  const {
    data: searchResults,
    isLoading: isLoadingAllTalent,
  } = useQuery<{ directors: Director[], total: number }>({
    queryKey: ['/api/admin/directors/search', talentSearchTerm],
    throwOnError: false,
    enabled: isAddingTalent,
  });

  const allTalent = searchResults?.directors || [];
  const filteredTalent = talentSearchTerm 
    ? allTalent
    : allTalent;

  // Fetch match analysis for selected director
  const {
    data: matchAnalysis,
    isLoading: isLoadingMatchAnalysis,
  } = useQuery<{
    explanation: string;
    score: number;
    areas: { creative: number; technical: number; practical: number; personal: number };
    strengths: string[];
    weaknesses: string[];
    reasons: string[];
    director: {
      id: number;
      name: string;
      photoUrl: string | null;
      location: string;
      experienceLevel: string;
    };
  }>({
    queryKey: [`/api/projects/${projectId}/directors/${selectedDirectorForAnalysis?.directorId || selectedDirectorForAnalysis?.id}/analysis`],
    throwOnError: false,
    enabled: !!projectId && !!selectedDirectorForAnalysis && showMatchAnalysis,
  });

  // Add curation note mutation
  const addCurationNoteMutation = useMutation({
    mutationFn: async (note: string) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/curation/notes`,
        { note }
      );
    },
    onSuccess: () => {
      toast({
        title: "Note added",
        description: "Curation note added successfully",
      });
      setCurationNote("");
      refetchCurationNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Edit curation note mutation
  const editCurationNoteMutation = useMutation({
    mutationFn: async ({ noteId, note }: { noteId: number, note: string }) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "PATCH",
        `/api/projects/${projectId}/curation/notes/${noteId}`,
        { note }
      );
    },
    onSuccess: () => {
      toast({
        title: "Note updated",
        description: "Curation note updated successfully",
      });
      setCurationNote("");
      setEditingNoteId(null);
      refetchCurationNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Send availability check mutation
  const sendAvailabilityCheckMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/availability-check`
      );
    },
    onSuccess: () => {
      toast({
        title: "Availability checks sent",
        description: "Availability requests have been sent to all shortlisted talent",
      });
      // Refetch relevant data
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/shortlist`]
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error sending availability checks",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle send availability check
  const handleSendAvailabilityCheck = async () => {
    if (!shortlistedTalent?.length) {
      toast({
        title: "No talent to check",
        description: "There are no talent in availability check to send requests to",
        variant: "destructive",
      });
      return;
    }

    setSendingAvailabilityCheck(true);
    try {
      await sendAvailabilityCheckMutation.mutateAsync();
    } finally {
      setSendingAvailabilityCheck(false);
    }
  };

  // Delete curation note mutation
  const deleteCurationNoteMutation = useMutation({
    mutationFn: async (noteId: number) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "DELETE",
        `/api/projects/${projectId}/curation/notes/${noteId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Note deleted",
        description: "Curation note deleted successfully",
      });
      refetchCurationNotes();
    },
    onError: (error: Error) => {
      toast({
        title: "Error deleting note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add talent to curation mutation
  const addTalentToCurationMutation = useMutation({
    mutationFn: async ({ directorId, reason }: { directorId: number, reason: string }) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/curation/directors/${directorId}`,
        { status: "added", reason }
      );
    },
    onSuccess: () => {
      toast({
        title: "Talent added",
        description: "Talent added to availability check successfully",
      });
      handleCloseAddTalentDialog();
      refetchCurationStatus();
      refetchShortlist();
      
      // Invalidate availability check queries for real-time updates
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/availability-responses`]
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/availability`]
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding talent",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Remove talent from curation mutation
  const removeTalentFromCurationMutation = useMutation({
    mutationFn: async ({ directorId, reason }: { directorId: number, reason: string }) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "POST",
        `/api/projects/${projectId}/curation/directors/${directorId}`,
        { status: "removed", reason }
      );
    },
    onSuccess: () => {
      toast({
        title: "Talent removed",
        description: "Talent removed from availability check successfully",
      });
      setCurationReason("");
      refetchCurationStatus();
      refetchShortlist();
      
      // Invalidate availability check queries for real-time updates
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/availability-responses`]
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/availability`]
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error removing talent",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Reset curation status mutation
  const resetCurationStatusMutation = useMutation({
    mutationFn: async (directorId: number) => {
      // Use apiRequest which already handles response parsing properly
      return await apiRequest(
        "DELETE",
        `/api/projects/${projectId}/curation/directors/${directorId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Status reset",
        description: "Talent curation status reset successfully",
      });
      refetchCurationStatus();
      refetchShortlist();
    },
    onError: (error: Error) => {
      toast({
        title: "Error resetting status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle adding a new curation note
  const handleAddNote = () => {
    if (!curationNote.trim()) {
      toast({
        title: "Empty note",
        description: "Please enter a note before submitting",
        variant: "destructive",
      });
      return;
    }

    if (editingNoteId) {
      editCurationNoteMutation.mutate({ noteId: editingNoteId, note: curationNote });
    } else {
      addCurationNoteMutation.mutate(curationNote);
    }
  };

  // Handle editing an existing note
  const handleEditNote = (note: CurationNote) => {
    setCurationNote(note.note);
    setEditingNoteId(note.id);
  };

  // Handle canceling note edit
  const handleCancelEdit = () => {
    setCurationNote("");
    setEditingNoteId(null);
  };

  const handleAddTalent = () => {
    if (!selectedTalent) {
      toast({
        title: "No talent selected",
        description: "Please select talent to add",
        variant: "destructive",
      });
      return;
    }

    if (!curationReason.trim()) {
      toast({
        title: "No reason provided",
        description: "Please provide a reason for this curation decision",
        variant: "destructive",
      });
      return;
    }

    addTalentToCurationMutation.mutate({
      directorId: selectedTalent.id,
      reason: curationReason
    });
  };

  const handleCloseAddTalentDialog = () => {
    setIsAddingTalent(false);
    setSelectedTalent(null);
    setCurationReason("");
    setTalentSearchTerm("");
  };

  const handleRemoveTalent = (directorId: number) => {
    if (!curationReason.trim()) {
      toast({
        title: "No reason provided",
        description: "Please provide a reason for this curation decision",
        variant: "destructive",
      });
      return;
    }

    removeTalentFromCurationMutation.mutate({
      directorId,
      reason: curationReason
    });
  };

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
          <Button variant="ghost" onClick={() => navigate("/admin/projects")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Projects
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
        <Button variant="ghost" onClick={() => navigate(`/admin/projects/${projectId}/matching`)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Project Matching
        </Button>
        
        {/* Workflow Navigation */}
        <WorkflowNavigation 
          projectId={projectId}
          currentStep="curation"
          projectStatus={project.status}
        />
        
        <PageHeader
          heading={`Expert Curation: ${project.title}`}
          description="Manually curate the algorithmically matched talent for this project"
        />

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
                  {project.tags?.map((tag) => (
                    <Badge key={tag.id} variant="outline">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Curation metrics card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Curation Metrics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingCurationMetrics ? (
                <div className="space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-full" />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Talent Added:</span>
                    <span className="font-semibold">
                      {curationMetrics?.addedCount || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Talent Removed:</span>
                    <span className="font-semibold">
                      {curationMetrics?.removedCount || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Last Curated:</span>
                    <span className="text-sm text-gray-600">
                      {curationMetrics?.lastCuratedAt
                        ? formatDate(curationMetrics.lastCuratedAt)
                        : "Never"}
                    </span>
                  </div>
                  {curationMetrics?.curatorName && (
                    <div className="flex justify-between">
                      <span className="text-sm font-medium">Curator:</span>
                      <span className="text-sm text-gray-600">
                        {curationMetrics.curatorName}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Dialog open={isAddingTalent} onOpenChange={(open) => {
                if (!open) {
                  handleCloseAddTalentDialog();
                } else {
                  setIsAddingTalent(true);
                }
              }}>
                <DialogTrigger asChild>
                  <Button className="w-full" data-testid="button-open-add-talent">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add Talent Manually
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Add Talent to Availability Check</DialogTitle>
                    <DialogDescription>
                      Add talent that may not have been automatically matched
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="py-4 space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Search for Talent</label>
                      <Input
                        type="text"
                        placeholder="Search by name..."
                        value={talentSearchTerm}
                        onChange={(e) => setTalentSearchTerm(e.target.value)}
                        className="w-full"
                        data-testid="input-search-talent"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        {talentSearchTerm ? `Search Results (${filteredTalent.length})` : 'Available Talent'}
                      </label>
                      <div className="border rounded-md max-h-64 overflow-y-auto">
                        {isLoadingAllTalent ? (
                          <div className="p-4 space-y-2">
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                            <Skeleton className="h-12 w-full" />
                          </div>
                        ) : filteredTalent.length === 0 ? (
                          <div className="p-4 text-center text-sm text-muted-foreground">
                            {talentSearchTerm ? 'No talent found matching your search' : 'No talent available'}
                          </div>
                        ) : (
                          <div className="divide-y">
                            {filteredTalent.map(director => (
                              <button
                                key={director.id}
                                type="button"
                                onClick={() => setSelectedTalent(director)}
                                className={`w-full p-3 text-left hover:bg-gray-50 transition-colors ${
                                  selectedTalent?.id === director.id ? 'bg-blue-50 border-l-2 border-blue-500' : ''
                                }`}
                                data-testid={`button-select-talent-${director.id}`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    {director.profileImageUrl ? (
                                      <img 
                                        src={director.profileImageUrl} 
                                        alt={director.name}
                                        className="w-10 h-10 rounded-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 font-medium">
                                        {director.name.charAt(0)}
                                      </div>
                                    )}
                                    <div>
                                      <div className="font-medium">{director.name}</div>
                                      {director.alreadyInShortlist && (
                                        <Badge variant="secondary" className="text-xs mt-1">
                                          Already in shortlist
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                  {selectedTalent?.id === director.id && (
                                    <UserCheck className="h-5 w-5 text-blue-500" />
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Curation Reason</label>
                      <Textarea
                        placeholder="Why are you adding this talent to the availability check?"
                        value={curationReason}
                        onChange={(e) => setCurationReason(e.target.value)}
                        rows={3}
                      />
                    </div>
                  </div>
                  
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={handleCloseAddTalentDialog}
                      data-testid="button-cancel-add-talent"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddTalent}
                      disabled={!selectedTalent || !curationReason.trim() || addTalentToCurationMutation.isPending}
                      data-testid="button-confirm-add-talent"
                    >
                      {addTalentToCurationMutation.isPending ? (
                        "Adding..."
                      ) : (
                        "Add to Availability Check"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardFooter>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="curation-status">
              Curation Status
              {curationStatus?.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {curationStatus.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="notes">
              Curation Notes
              {curationNotes?.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {curationNotes.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
          
          {/* Overview Tab Content */}
          <TabsContent value="overview" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Curation Overview</CardTitle>
                <CardDescription>
                  Expert curation allows you to manually refine AI-matched talent
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">
                    As an expert curator, you can enhance the AI matching results by:
                  </p>
                  
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-start gap-2">
                      <UserPlus className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <span>
                        <strong>Adding talent</strong> who may be a good fit but weren't matched by the algorithm
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <UserMinus className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                      <span>
                        <strong>Removing talent</strong> who were matched but may not be suitable for this project
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Save className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
                      <span>
                        <strong>Adding notes</strong> to document your reasoning and provide context for the client
                      </span>
                    </li>
                  </ul>
                  
                  <div className="rounded-md bg-amber-50 p-4 mt-4">
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        <RefreshCw className="h-5 w-5 text-amber-400" aria-hidden="true" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-amber-800">Important Note</h3>
                        <div className="mt-2 text-sm text-amber-700">
                          <p>
                            All curation decisions should be documented with detailed reasoning.
                            These notes help maintain transparency in the talent selection process.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* AI Matched Talent Card */}
            <Card>
              <CardHeader>
                <CardTitle>AI Matched Talent</CardTitle>
                <CardDescription>
                  Top talent matched by our AI algorithm
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingAIMatches ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : aiMatchedTalent.length > 0 ? (
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Talent</TableHead>
                          <TableHead>Match Score</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {aiMatchedTalent.slice(0, 5).map((director) => (
                          <TableRow key={director.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                  {(director.profileImageUrl || director.director?.photoUrl) ? (
                                    <img
                                      src={director.profileImageUrl || director.director?.photoUrl}
                                      alt={director.director?.name || director.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (director.director?.name || director.name) ? (
                                    <span className="text-sm font-medium">
                                      {(director.director?.name || director.name).charAt(0)}
                                    </span>
                                  ) : (
                                    <span className="text-sm font-medium">?</span>
                                  )}
                                </div>
                                <div>
                                  <p className="font-medium">{director.director?.name || director.name || 'Unknown'}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="w-[60px] h-2 bg-gray-200 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${
                                      director && director.matchScore > 80 
                                        ? "bg-green-500" 
                                        : director && director.matchScore > 60 
                                        ? "bg-amber-500" 
                                        : "bg-gray-400"
                                    }`}
                                    style={{ width: `${director && director.matchScore ? director.matchScore : 0}%` }}
                                  />
                                </div>
                                <span className="text-sm font-medium">
                                  {director && director.matchScore ? Math.round(director.matchScore) : 0}%
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedDirectorForAnalysis(director);
                                    setShowMatchAnalysis(true);
                                  }}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Analysis
                                </Button>
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                    >
                                      <UserMinus className="mr-2 h-4 w-4" />
                                      Remove
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="sm:max-w-md">
                                    <DialogHeader>
                                      <DialogTitle>Remove Talent</DialogTitle>
                                      <DialogDescription>
                                        Explain why this talent isn't suitable for this project
                                      </DialogDescription>
                                    </DialogHeader>
                                    
                                    <div className="py-4">
                                      <Textarea
                                        placeholder="Reason for removing this talent..."
                                        value={curationReason}
                                        onChange={(e) => setCurationReason(e.target.value)}
                                        rows={4}
                                      />
                                    </div>
                                    
                                    <DialogFooter>
                                      <Button variant="outline" onClick={() => setCurationReason("")}>
                                        Cancel
                                      </Button>
                                      <Button 
                                        variant="destructive"
                                        onClick={() => handleRemoveTalent(director.id)}
                                        disabled={!curationReason.trim() || removeTalentFromCurationMutation.isPending}
                                      >
                                        {removeTalentFromCurationMutation.isPending ? "Removing..." : "Remove Talent"}
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="border rounded-md p-6 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No talent matched
                    </h3>
                    <p className="text-gray-500 mb-4">
                      No talent have been matched to this project yet.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Availability Check Card */}
            <Card>
              <CardHeader>
                <CardTitle>Availability Check</CardTitle>
                <CardDescription>
                  Talent pending availability confirmation for this project
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingShortlist ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : shortlistedTalent.length > 0 ? (
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Talent</TableHead>
                          <TableHead>Match Score</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {shortlistedTalent.map((director) => {
                          const curatedStatus = curationStatus?.find(
                            (status) => status.directorId === director.id
                          );
                          
                          return (
                            <TableRow key={director.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                    {director && director.director && director.director.profileImageUrl ? (
                                      <img
                                        src={director.director.profileImageUrl}
                                        alt={director.director.name}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : director && director.director && director.director.name ? (
                                      <span className="text-sm font-medium">
                                        {director.director.name.charAt(0)}
                                      </span>
                                    ) : (
                                      <span className="text-sm font-medium">?</span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-medium">{director && director.director && director.director.name ? director.director.name : 'Unknown'}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="w-[60px] h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full rounded-full ${
                                        director && director.matchScore > 80 
                                          ? "bg-green-500" 
                                          : director && director.matchScore > 60 
                                          ? "bg-amber-500" 
                                          : "bg-gray-400"
                                      }`}
                                      style={{ width: `${director && director.matchScore ? director.matchScore : 0}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium">
                                    {director && director.matchScore ? Math.round(director.matchScore) : 0}%
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {curatedStatus ? (
                                  <Badge
                                    className={
                                      curatedStatus.status === "added"
                                        ? "bg-green-100 text-green-800 hover:bg-green-100"
                                        : curatedStatus.status === "removed"
                                        ? "bg-red-100 text-red-800 hover:bg-red-100"
                                        : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                                    }
                                  >
                                    {curatedStatus.status === "added" ? "Curator Added" : 
                                      curatedStatus.status === "removed" ? "Curator Removed" : 
                                      "AI Matched"}
                                  </Badge>
                                ) : (
                                  <Badge variant="outline">AI Matched</Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    
                    {/* Send Availability Check Button */}
                    <div className="mt-6 p-4 bg-gray-50 border-t">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">Ready for Availability Check?</h4>
                          <p className="text-sm text-muted-foreground">
                            Send availability requests to {shortlistedTalent.length} talent
                          </p>
                        </div>
                        <Button 
                          onClick={handleSendAvailabilityCheck}
                          disabled={sendingAvailabilityCheck}
                          className="shrink-0"
                        >
                          {sendingAvailabilityCheck ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Sending...
                            </>
                          ) : (
                            "Send Availability Checks"
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border rounded-md p-6 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No talent in availability check
                    </h3>
                    <p className="text-gray-500 mb-4">
                      No talent have been added to availability check for this project yet.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Curation Status Tab Content */}
          <TabsContent value="curation-status" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Talent Curation Status</CardTitle>
                <CardDescription>
                  Track changes made by curators to the matched talent
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingCurationStatus ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : curationStatus.length > 0 ? (
                  <div className="border rounded-md">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Talent</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Reason</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {curationStatus.map((status) => (
                          <TableRow key={status.id}>
                            <TableCell>
                              <span className="font-medium">{status.directorName}</span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  status.status === "added"
                                    ? "bg-green-100 text-green-800 hover:bg-green-100"
                                    : status.status === "removed"
                                    ? "bg-red-100 text-red-800 hover:bg-red-100"
                                    : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                                }
                              >
                                {status.status === "added" ? "Added" : 
                                  status.status === "removed" ? "Removed" : 
                                  "Unchanged"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm">{status.reason}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">
                                {formatDate(status.curatedAt)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => resetCurationStatusMutation.mutate(status.directorId)}
                                disabled={resetCurationStatusMutation.isPending}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Reset
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="border rounded-md p-6 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No curation changes
                    </h3>
                    <p className="text-gray-500 mb-4">
                      No manual curation changes have been made to this project yet.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notes Tab Content */}
          <TabsContent value="notes" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Curation Notes</CardTitle>
                <CardDescription>
                  Add notes about your curation decisions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="note" className="text-sm font-medium">
                    {editingNoteId ? "Edit note" : "Add a note"}
                  </label>
                  <div className="flex gap-2">
                    <Textarea
                      id="note"
                      placeholder="Add a note about this project's curation..."
                      value={curationNote}
                      onChange={(e) => setCurationNote(e.target.value)}
                      rows={3}
                      className="flex-1"
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        onClick={handleAddNote}
                        disabled={!curationNote.trim() || addCurationNoteMutation.isPending || editCurationNoteMutation.isPending}
                      >
                        {editingNoteId ? (
                          editCurationNoteMutation.isPending ? "Updating..." : "Update"
                        ) : (
                          addCurationNoteMutation.isPending ? "Adding..." : "Add Note"
                        )}
                      </Button>
                      {editingNoteId && (
                        <Button
                          variant="outline"
                          onClick={handleCancelEdit}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                {isLoadingCurationNotes ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-24 w-full" />
                    ))}
                  </div>
                ) : curationNotes.length > 0 ? (
                  <div className="space-y-4">
                    {curationNotes.map((note) => (
                      <div key={note.id} className="border rounded-md p-4 space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-sm font-medium">{note.curatorName}</span>
                            <span className="text-xs text-gray-500 ml-2">
                              {formatDateTime(note.createdAt)}
                            </span>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditNote(note)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteCurationNoteMutation.mutate(note.id)}
                              disabled={deleteCurationNoteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm">{note.note}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border rounded-md p-6 text-center">
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No notes yet
                    </h3>
                    <p className="text-gray-500 mb-4">
                      No curation notes have been added to this project yet.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Match Analysis Dialog */}
      <Dialog open={showMatchAnalysis} onOpenChange={setShowMatchAnalysis}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Match Analysis: {selectedDirectorForAnalysis?.director?.name || selectedDirectorForAnalysis?.name}
            </DialogTitle>
            <DialogDescription>
              Detailed AI analysis of why this talent matches your project
            </DialogDescription>
          </DialogHeader>

          {isLoadingMatchAnalysis ? (
            <div className="py-8 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Analyzing match...</span>
            </div>
          ) : matchAnalysis ? (
            <div className="space-y-6">
              {/* Overall Score */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Overall Match Score</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${
                          matchAnalysis.score > 80 ? "bg-green-500" : 
                          matchAnalysis.score > 60 ? "bg-amber-500" : "bg-gray-400"
                        }`}
                        style={{ width: `${matchAnalysis.score}%` }}
                      />
                    </div>
                    <span className="font-bold text-lg">{Math.round(matchAnalysis.score)}%</span>
                  </div>
                </div>
              </div>

              {/* Category Breakdown */}
              <div>
                <h3 className="font-semibold mb-3">Match Breakdown</h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(matchAnalysis.areas).map(([category, score]) => (
                    <div key={category} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                      <span className="capitalize font-medium">{category}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${
                              score > 80 ? "bg-green-500" : 
                              score > 60 ? "bg-amber-500" : "bg-gray-400"
                            }`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium">{Math.round(score)}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strengths */}
              {matchAnalysis.strengths && matchAnalysis.strengths.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Star className="h-4 w-4 text-green-500" />
                    Key Strengths
                  </h3>
                  <ul className="space-y-2">
                    {matchAnalysis.strengths.map((strength, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                        <span className="text-sm">{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Considerations */}
              {matchAnalysis.weaknesses && matchAnalysis.weaknesses.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    Considerations
                  </h3>
                  <ul className="space-y-2">
                    {matchAnalysis.weaknesses.map((weakness, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0" />
                        <span className="text-sm">{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* AI Explanation */}
              {matchAnalysis.explanation && (
                <div>
                  <h3 className="font-semibold mb-3">AI Analysis</h3>
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-sm leading-relaxed">{matchAnalysis.explanation}</p>
                  </div>
                </div>
              )}

              {/* Match Reasons */}
              {matchAnalysis.reasons && matchAnalysis.reasons.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Match Reasons</h3>
                  <ul className="space-y-1">
                    {matchAnalysis.reasons.map((reason, index) => (
                      <li key={index} className="text-sm text-gray-600">• {reason}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-gray-500">No match analysis available for this talent.</p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMatchAnalysis(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}