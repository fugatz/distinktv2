import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import {
  ArrowLeft,
  RefreshCw,
  Zap,
  UserCheck,
  Users,
  Brain,
  ListFilter,
  ThumbsUp,
  ThumbsDown,
  Edit,
  CheckCheck,
  Star,
  Bookmark,
  ClipboardEdit,
  MessageSquare,
  UserPlus,
  UserMinus,
  Info,
  X
} from "lucide-react";

import AdminLayout from "@/components/admin/layout";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";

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
  matchingStatus?: MatchingStatus;
};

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

type Director = {
  id: number;
  name: string;
  score: number;
  matchReason?: string;
  matchReasons?: string[];
  profileImageUrl: string | null;
  tags: Tag[];
  alreadyInShortlist?: boolean;
  curationNotes?: string;
  curationStatus?: "approved" | "rejected" | "pending";
  aiMatchStrength?: number;
  humanMatchStrength?: number;
  availabilityStatus?: "available" | "unavailable" | "tentative";
  interestStatus?: "interested" | "not_interested" | "no_response";
};

type CurationNote = {
  id: number;
  directorId: number;
  projectId: number;
  note: string;
  createdAt: string;
  curatorId: number;
  curatorName: string;
};

export default function ProjectCurationPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  
  // State for dialogs
  const [isAddNoteDialogOpen, setIsAddNoteDialogOpen] = useState(false);
  const [selectedDirector, setSelectedDirector] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [curatorAssessment, setCuratorAssessment] = useState<"approved" | "rejected" | "pending">("pending");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("score");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [teamNotes, setTeamNotes] = useState<string>("");

  // Fetch project details
  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError,
  } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    throwOnError: false,
  });

  // Fetch matched directors
  const {
    data: matchedDirectors = [],
    isLoading: isLoadingMatches,
    refetch: refetchMatches,
  } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch current shortlist
  const {
    data: shortlistedDirectors = [],
    isLoading: isLoadingShortlist,
    refetch: refetchShortlist,
  } = useQuery<Director[]>({
    queryKey: [`/api/projects/${projectId}/shortlist`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch curation notes
  const {
    data: curationNotes = [],
    isLoading: isLoadingNotes,
    refetch: refetchNotes,
  } = useQuery<CurationNote[]>({
    queryKey: [`/api/projects/${projectId}/curation-notes`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Add curation note mutation
  const addCurationNoteMutation = useMutation({
    mutationFn: async ({
      directorId,
      note,
      status,
    }: {
      directorId: number;
      note: string;
      status: string;
    }) => {
      const response = await apiRequest(
        "POST",
        `/api/projects/${projectId}/curation-notes`,
        {
          directorId,
          note,
          status,
        }
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Note added",
        description: "Your curation note has been added successfully",
      });
      setIsAddNoteDialogOpen(false);
      setNote("");
      setCuratorAssessment("pending");
      refetchNotes();
      refetchMatches();
      refetchShortlist();
    },
    onError: (error: Error) => {
      toast({
        title: "Error adding note",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update director curation status mutation
  const updateDirectorStatusMutation = useMutation({
    mutationFn: async ({
      directorId,
      status,
    }: {
      directorId: number;
      status: "approved" | "rejected" | "pending";
    }) => {
      const response = await apiRequest(
        "PATCH",
        `/api/projects/${projectId}/director-status/${directorId}`,
        {
          status,
        }
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Status updated",
        description: "Director curation status has been updated",
      });
      refetchMatches();
      refetchShortlist();
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Add to shortlist mutation
  const addToShortlistMutation = useMutation({
    mutationFn: async (directorId: number) => {
      const response = await apiRequest(
        "POST",
        `/api/projects/${projectId}/shortlist/${directorId}`,
        {}
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Added to shortlist",
        description: "Director added to project shortlist",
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
      const response = await apiRequest(
        "DELETE",
        `/api/projects/${projectId}/shortlist/${directorId}`,
        {}
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Removed from shortlist",
        description: "Director removed from project shortlist",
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

  // Update team notes mutation
  const updateTeamNotesMutation = useMutation({
    mutationFn: async (notes: string) => {
      const response = await apiRequest(
        "PATCH",
        `/api/projects/${projectId}/team-notes`,
        {
          notes,
        }
      );
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Team notes updated",
        description: "Project team notes have been updated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating team notes",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handle add note
  const handleAddNote = () => {
    if (!selectedDirector) return;
    
    addCurationNoteMutation.mutate({
      directorId: selectedDirector,
      note,
      status: curatorAssessment,
    });
  };

  // Handle status update
  const handleStatusUpdate = (directorId: number, status: "approved" | "rejected" | "pending") => {
    updateDirectorStatusMutation.mutate({
      directorId,
      status,
    });
  };

  // Helper to get director notes
  const getDirectorNotes = (directorId: number) => {
    return curationNotes.filter(note => note.directorId === directorId);
  };

  // Filter and sort directors
  const filterDirectors = (directors: Director[]) => {
    let filtered = [...directors];
    
    // Apply filter
    if (selectedFilter !== "all") {
      filtered = filtered.filter(
        (director) => director.curationStatus === selectedFilter
      );
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case "score":
          aValue = a.score;
          bValue = b.score;
          break;
        case "name":
          aValue = a.name?.toLowerCase() || "";
          bValue = b.name?.toLowerCase() || "";
          return sortOrder === "asc" 
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        case "status":
          aValue = a.curationStatus || "pending";
          bValue = b.curationStatus || "pending";
          return sortOrder === "asc" 
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        default:
          aValue = a.score;
          bValue = b.score;
      }
      
      return sortOrder === "asc" ? aValue - bValue : bValue - aValue;
    });
    
    return filtered;
  };

  // Get directors for curation
  const directorsForCuration = filterDirectors(matchedDirectors);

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
        <Button variant="ghost" onClick={() => navigate(`/admin/projects/${projectId}/matching`)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Project Matching
        </Button>
        
        <PageHeader
          heading={`Expert Curation: ${project.title}`}
          description="Refine and curate AI-matched directors for client presentation"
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

          {/* Curation stats card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Curation Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Directors Matched:</span>
                    <span className="font-semibold">
                      {matchedDirectors.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Shortlisted:</span>
                    <span className="font-semibold">
                      {shortlistedDirectors.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Curator Approved:</span>
                    <span className="font-semibold">
                      {matchedDirectors.filter(d => d.curationStatus === "approved").length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Curator Rejected:</span>
                    <span className="font-semibold">
                      {matchedDirectors.filter(d => d.curationStatus === "rejected").length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Pending Curation:</span>
                    <span className="font-semibold">
                      {matchedDirectors.filter(d => !d.curationStatus || d.curationStatus === "pending").length}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="text-sm font-medium mb-2">Curation Progress:</div>
                  <Progress
                    value={
                      matchedDirectors.length > 0
                        ? (matchedDirectors.filter(d => d.curationStatus === "approved" || d.curationStatus === "rejected").length / matchedDirectors.length) * 100
                        : 0
                    }
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    {matchedDirectors.filter(d => d.curationStatus === "approved" || d.curationStatus === "rejected").length} of {matchedDirectors.length} directors curated
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="directors">
              Director Curation
              {matchedDirectors?.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {matchedDirectors.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="team-notes">Team Notes</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Curation Overview</CardTitle>
                <CardDescription>
                  A summary of the curation process and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h3 className="font-medium">Curation Process</h3>
                  <p className="text-sm text-gray-600">
                    The curation process involves expert review of AI-matched directors to ensure the best fit 
                    for this project. This human layer enhances the matching by considering factors beyond the algorithm.
                  </p>
                  
                  <h3 className="font-medium mt-4">Status Summary</h3>
                  <div className="grid grid-cols-3 gap-4 mt-2">
                    <Card className="bg-green-50">
                      <CardContent className="p-4 flex flex-col items-center justify-center">
                        <ThumbsUp className="h-8 w-8 text-green-500 mb-2" />
                        <span className="font-bold text-xl">
                          {matchedDirectors.filter(d => d.curationStatus === "approved").length}
                        </span>
                        <span className="text-sm text-gray-600">Approved</span>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-red-50">
                      <CardContent className="p-4 flex flex-col items-center justify-center">
                        <ThumbsDown className="h-8 w-8 text-red-500 mb-2" />
                        <span className="font-bold text-xl">
                          {matchedDirectors.filter(d => d.curationStatus === "rejected").length}
                        </span>
                        <span className="text-sm text-gray-600">Rejected</span>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gray-50">
                      <CardContent className="p-4 flex flex-col items-center justify-center">
                        <ClipboardEdit className="h-8 w-8 text-gray-500 mb-2" />
                        <span className="font-bold text-xl">
                          {matchedDirectors.filter(d => !d.curationStatus || d.curationStatus === "pending").length}
                        </span>
                        <span className="text-sm text-gray-600">Pending</span>
                      </CardContent>
                    </Card>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <h3 className="font-medium">Next Steps</h3>
                  <ul className="space-y-2">
                    {matchedDirectors.filter(d => !d.curationStatus || d.curationStatus === "pending").length > 0 && (
                      <li className="flex items-start gap-2 text-sm">
                        <ClipboardEdit className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Complete the curation of <strong>{matchedDirectors.filter(d => !d.curationStatus || d.curationStatus === "pending").length}</strong> pending directors
                        </span>
                      </li>
                    )}
                    
                    {matchedDirectors.filter(d => d.curationStatus === "approved").length > 0 && shortlistedDirectors.length < 5 && (
                      <li className="flex items-start gap-2 text-sm">
                        <UserCheck className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Add approved directors to the shortlist for client presentation
                        </span>
                      </li>
                    )}
                    
                    {shortlistedDirectors.length >= 5 && (
                      <li className="flex items-start gap-2 text-sm">
                        <CheckCheck className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                        <span>
                          Shortlist is ready for client review. Move to the selection phase.
                        </span>
                      </li>
                    )}
                    
                    {teamNotes === "" && (
                      <li className="flex items-start gap-2 text-sm">
                        <MessageSquare className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        <span>
                          Add team notes to document the curation process and decisions
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant="default" 
                  onClick={() => setActiveTab("directors")}
                >
                  <ClipboardEdit className="mr-2 h-4 w-4" />
                  Start Curation
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          {/* Directors Tab */}
          <TabsContent value="directors" className="space-y-4 mt-4">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="flex flex-wrap gap-2 items-center">
                <Label className="whitespace-nowrap">Filter:</Label>
                <Select 
                  value={selectedFilter} 
                  onValueChange={setSelectedFilter}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Filter Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Directors</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                
                <Label className="ml-2 whitespace-nowrap">Sort:</Label>
                <Select 
                  value={sortBy} 
                  onValueChange={setSortBy}
                >
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="Sort By" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="score">Match Score</SelectItem>
                    <SelectItem value="name">Name</SelectItem>
                    <SelectItem value="status">Status</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  className="ml-1"
                >
                  {sortOrder === "asc" ? "↑" : "↓"}
                </Button>
              </div>
              
              <Button variant="outline" size="sm" onClick={() => refetchMatches()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
            
            {isLoadingMatches ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : directorsForCuration.length > 0 ? (
              <div className="space-y-4">
                {directorsForCuration.map((director) => (
                  <Card 
                    key={director.id} 
                    className={
                      director.curationStatus === "approved" 
                        ? "border-green-200 bg-green-50" 
                        : director.curationStatus === "rejected"
                        ? "border-red-200 bg-red-50"
                        : ""
                    }
                  >
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row gap-4">
                        {/* Director info */}
                        <div className="md:w-2/3 space-y-3">
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={director.profileImageUrl || ""} />
                              <AvatarFallback>
                                {director.name ? director.name.charAt(0) : "?"}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div>
                              <h3 className="font-medium">{director.name}</h3>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">
                                  {director.score}% Match
                                </Badge>
                                {director.alreadyInShortlist && (
                                  <Badge>Shortlisted</Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="text-sm font-medium mb-1">Match Reasons:</h4>
                            <ul className="text-sm list-disc pl-5 space-y-1">
                              {director.matchReasons && director.matchReasons.length > 0 ? (
                                director.matchReasons.map((reason, idx) => (
                                  <li key={idx}>{reason}</li>
                                ))
                              ) : director.matchReason ? (
                                <li>{director.matchReason}</li>
                              ) : (
                                <li>Matched based on project requirements</li>
                              )}
                            </ul>
                          </div>
                          
                          <div>
                            <h4 className="text-sm font-medium mb-1">Matching Tags:</h4>
                            <div className="flex flex-wrap gap-1">
                              {director.tags?.map((tag) => (
                                <Badge key={tag.id} variant="outline" className="text-xs">
                                  {tag.name}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          
                          {/* Curator notes summary */}
                          {getDirectorNotes(director.id).length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium mb-1">Curation Notes:</h4>
                              <div className="text-sm bg-gray-50 p-2 rounded-md max-h-20 overflow-y-auto">
                                {getDirectorNotes(director.id).map((note, idx) => (
                                  <div key={idx} className="mb-1 pb-1 border-b border-gray-100 last:border-0 last:mb-0 last:pb-0">
                                    <p className="text-xs text-gray-500">
                                      {formatDate(note.createdAt)} - {note.curatorName}:
                                    </p>
                                    <p>{note.note}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        
                        {/* Curation actions */}
                        <div className="md:w-1/3 flex flex-col space-y-3 justify-center border-t md:border-l md:border-t-0 pt-3 md:pt-0 md:pl-4 mt-3 md:mt-0">
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Curator Assessment:</h4>
                            <div className="flex space-x-2">
                              <Button
                                variant={director.curationStatus === "approved" ? "default" : "outline"}
                                size="sm"
                                className="flex-1"
                                onClick={() => handleStatusUpdate(director.id, "approved")}
                              >
                                <ThumbsUp className="h-4 w-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                variant={director.curationStatus === "rejected" ? "default" : "outline"}
                                size="sm"
                                className="flex-1"
                                onClick={() => handleStatusUpdate(director.id, "rejected")}
                              >
                                <ThumbsDown className="h-4 w-4 mr-2" />
                                Reject
                              </Button>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Actions:</h4>
                            <div className="flex flex-col gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedDirector(director.id);
                                  setIsAddNoteDialogOpen(true);
                                }}
                              >
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Add Note
                              </Button>
                              
                              {!director.alreadyInShortlist ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => addToShortlistMutation.mutate(director.id)}
                                  disabled={addToShortlistMutation.isPending}
                                  className="text-green-600 hover:text-green-700 border-green-200 hover:border-green-300 hover:bg-green-50"
                                >
                                  <UserPlus className="h-4 w-4 mr-2" />
                                  Add to Shortlist
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => removeFromShortlistMutation.mutate(director.id)}
                                  disabled={removeFromShortlistMutation.isPending}
                                  className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300 hover:bg-red-50"
                                >
                                  <UserMinus className="h-4 w-4 mr-2" />
                                  Remove from Shortlist
                                </Button>
                              )}
                              
                              <Button
                                variant="link"
                                size="sm"
                                onClick={() => navigate(`/admin/directors/${director.id}`)}
                              >
                                View Full Profile
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="border rounded-md p-8 text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  No directors matched
                </h3>
                <p className="text-gray-500 mb-4">
                  There are no directors matched with this project yet.
                </p>
                <Button onClick={() => navigate(`/admin/projects/${projectId}/matching`)}>
                  Go to Matching
                </Button>
              </div>
            )}
          </TabsContent>
          
          {/* Team Notes Tab */}
          <TabsContent value="team-notes" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Team Curation Notes</CardTitle>
                <CardDescription>
                  Document the curation process and decision rationale for the team
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="team-notes">Project Curation Notes</Label>
                    <Textarea
                      id="team-notes"
                      placeholder="Document your curation approach, special considerations, and rationale for selecting specific directors..."
                      className="min-h-[200px] mt-2"
                      value={teamNotes}
                      onChange={(e) => setTeamNotes(e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground mt-2">
                      These notes will be visible to other team members but not to clients or directors.
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  onClick={() => updateTeamNotesMutation.mutate(teamNotes)}
                  disabled={updateTeamNotesMutation.isPending}
                >
                  {updateTeamNotesMutation.isPending ? "Saving..." : "Save Notes"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Note Dialog */}
      <Dialog open={isAddNoteDialogOpen} onOpenChange={setIsAddNoteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Curation Note</DialogTitle>
            <DialogDescription>
              Document your curation insights for this director
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="curation-note">Note</Label>
              <Textarea
                id="curation-note"
                placeholder="Enter your insights, observations, or recommendations..."
                className="min-h-[100px]"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status-assessment">Recommendation</Label>
              <Select 
                value={curatorAssessment} 
                onValueChange={(value: any) => setCuratorAssessment(value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select recommendation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Approve for Shortlist</SelectItem>
                  <SelectItem value="rejected">Reject</SelectItem>
                  <SelectItem value="pending">Pending (Need More Info)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsAddNoteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddNote}
              disabled={!note.trim()}
            >
              Add Note
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}