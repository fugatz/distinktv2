import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { 
  ArrowLeft, 
  RefreshCw, 
  Filter, 
  CheckCircle, 
  Info, 
  User, 
  Star,
  ThumbsUp,
  ThumbsDown,
  PlayCircle
} from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/page-header";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

// Types
type Project = {
  id: number;
  title: string;
  description: string;
  status: string;
  clientId: number;
  clientName: string;
  createdAt: string;
  matchingProgress?: number;
  // Add other project fields as needed
};

type DirectorMatch = {
  directorId: number;
  matchScore: number;
  name: string;
  photoUrl: string | null;
  location: string;
  experienceLevel: string;
  strengths?: string[];
  concerns?: string[];
};

type MatchAnalysis = {
  matchScore: number;
  summary: string;
  strengths: string[];
  concerns: string[];
  alignmentDetails: {
    creativeStyle: string;
    projectType: string;
    workingStyle: string;
    expertise: string;
  };
  detailedRationale: string;
};

export default function ProjectMatchingPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [selectedDirectorId, setSelectedDirectorId] = useState<number | null>(null);
  const [matchAnalysis, setMatchAnalysis] = useState<MatchAnalysis | null>(null);
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);
  const [isGeneratingShortlist, setIsGeneratingShortlist] = useState(false);
  
  // Fetch project details
  const {
    data: project,
    isLoading: isProjectLoading
  } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${id}`],
    throwOnError: false,
  });
  
  // Fetch director matches for this project
  const {
    data: matches = [],
    isLoading: isMatchesLoading,
    refetch: refetchMatches
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${id}/top-matches`],
    throwOnError: false,
  });

  // Mutation for generating shortlist
  const generateShortlistMutation = useMutation({
    mutationFn: async () => {
      setIsGeneratingShortlist(true);
      const res = await apiRequest("POST", `/api/projects/${id}/generate-shortlist`);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Shortlist generated",
        description: "The shortlist has been generated and the project moved to shortlisting phase.",
      });
      // Redirect to the project view page
      navigate(`/admin/projects/${id}/view`);
    },
    onError: (error) => {
      toast({
        title: "Failed to generate shortlist",
        description: error.message,
        variant: "destructive",
      });
      setIsGeneratingShortlist(false);
    },
  });

  // Load match analysis for a director
  const loadMatchAnalysis = async (directorId: number) => {
    setSelectedDirectorId(directorId);
    setIsAnalysisLoading(true);
    
    try {
      const response = await fetch(`/api/projects/${id}/directors/${directorId}/match-analysis`);
      
      if (!response.ok) {
        throw new Error("Failed to fetch match analysis");
      }
      
      const data = await response.json();
      setMatchAnalysis(data);
    } catch (error) {
      toast({
        title: "Error loading match analysis",
        description: error.message,
        variant: "destructive",
      });
      setMatchAnalysis(null);
    } finally {
      setIsAnalysisLoading(false);
    }
  };
  
  // Sort matches by score (highest first)
  const sortedMatches = [...matches].sort((a, b) => b.matchScore - a.matchScore);
  
  // Calculate thresholds for color-coding
  const highScoreThreshold = 80;
  const mediumScoreThreshold = 60;
  
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/admin/projects/matching")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <PageHeader
            heading={project?.title || "Loading Project..."}
            description="Match this project with the most suitable directors"
          />
        </div>
        
        {isProjectLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-full max-w-md" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Project Details</CardTitle>
                  <CardDescription>Review the project details to make informed matching decisions</CardDescription>
                </div>
                <Badge variant={project?.status === "matching" ? "blue" : "outline"}>
                  {project?.status === "matching" ? "Matching in Progress" : project?.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium">Description</h3>
                  <p className="text-sm text-gray-600 mt-1">{project?.description}</p>
                </div>
                {/* Add more project details as needed */}
              </div>
            </CardContent>
          </Card>
        )}
        
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Suggested Director Matches</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetchMatches()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Matches
            </Button>
            <Button 
              onClick={() => generateShortlistMutation.mutate()}
              disabled={isGeneratingShortlist || sortedMatches.length === 0}
            >
              {isGeneratingShortlist ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Generate Shortlist
                </>
              )}
            </Button>
          </div>
        </div>
        
        {isMatchesLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[320px] w-full" />
            ))}
          </div>
        ) : sortedMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedMatches.map((match) => (
              <Card 
                key={match.directorId} 
                className={`
                  ${match.matchScore >= highScoreThreshold ? 'border-green-300' : 
                    match.matchScore >= mediumScoreThreshold ? 'border-blue-300' : 'border-gray-300'}
                  ${selectedDirectorId === match.directorId ? 'ring-2 ring-blue-500' : ''}
                `}
              >
                <CardHeader className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-3 items-center">
                      <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden">
                        {match.photoUrl ? (
                          <img 
                            src={match.photoUrl} 
                            alt={match.name}
                            className="w-full h-full object-cover" 
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className="h-6 w-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-base">{match.name}</CardTitle>
                        <CardDescription className="flex items-center">
                          {match.location || "Location not specified"}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className={`
                        font-bold text-lg
                        ${match.matchScore >= highScoreThreshold ? 'text-green-600' : 
                          match.matchScore >= mediumScoreThreshold ? 'text-blue-600' : 'text-gray-600'}
                      `}>
                        {match.matchScore}%
                      </div>
                      <span className="text-xs text-gray-500">Match Score</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <div className="mt-2">
                    <p className="text-sm text-gray-600 mb-1">Experience Level: {match.experienceLevel}</p>
                    
                    {/* Match Strengths */}
                    {match.strengths && match.strengths.length > 0 && (
                      <div className="mt-3">
                        <h4 className="text-sm font-medium flex items-center gap-1 mb-1">
                          <ThumbsUp className="h-3.5 w-3.5 text-green-600" />
                          <span>Strengths</span>
                        </h4>
                        <ul className="text-xs space-y-1">
                          {match.strengths.slice(0, 2).map((strength, idx) => (
                            <li key={idx} className="text-gray-600 flex gap-1.5">
                              <span className="text-green-600">•</span>
                              {strength}
                            </li>
                          ))}
                          {match.strengths.length > 2 && (
                            <li className="text-gray-500 text-xs italic">
                              +{match.strengths.length - 2} more strengths
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                    
                    {/* Match Concerns */}
                    {match.concerns && match.concerns.length > 0 && (
                      <div className="mt-3">
                        <h4 className="text-sm font-medium flex items-center gap-1 mb-1">
                          <ThumbsDown className="h-3.5 w-3.5 text-amber-600" />
                          <span>Concerns</span>
                        </h4>
                        <ul className="text-xs space-y-1">
                          {match.concerns.map((concern, idx) => (
                            <li key={idx} className="text-gray-600 flex gap-1.5">
                              <span className="text-amber-600">•</span>
                              {concern}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-0 flex justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => loadMatchAnalysis(match.directorId)}
                  >
                    <Info className="h-4 w-4 mr-2" />
                    View Analysis
                  </Button>
                  
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(`/admin/directors/${match.directorId}`, '_blank')}
                        >
                          <PlayCircle className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>View Director's Reel</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-1">No matches found</h3>
              <p className="text-gray-500 mb-4">
                No director matches have been generated for this project yet.
              </p>
              <Button onClick={() => refetchMatches()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Generate Matches
              </Button>
            </CardContent>
          </Card>
        )}
        
        {/* Match Analysis Dialog */}
        {selectedDirectorId && (
          <Dialog open={!!selectedDirectorId} onOpenChange={(open) => !open && setSelectedDirectorId(null)}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Match Analysis</DialogTitle>
                <DialogDescription>
                  Detailed analysis of the match between this project and director
                </DialogDescription>
              </DialogHeader>
              
              {isAnalysisLoading ? (
                <div className="space-y-4 py-4">
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : matchAnalysis ? (
                <div className="space-y-4 py-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Match Score: {matchAnalysis.matchScore}%</h3>
                    <Badge className={
                      matchAnalysis.matchScore >= highScoreThreshold ? 'bg-green-500' : 
                      matchAnalysis.matchScore >= mediumScoreThreshold ? 'bg-blue-500' : 'bg-amber-500'
                    }>
                      {matchAnalysis.matchScore >= highScoreThreshold ? 'High Match' : 
                       matchAnalysis.matchScore >= mediumScoreThreshold ? 'Good Match' : 'Average Match'}
                    </Badge>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-1">Summary</h4>
                    <p className="text-sm text-gray-600">{matchAnalysis.summary}</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium mb-1 flex items-center gap-1">
                        <ThumbsUp className="h-4 w-4 text-green-600" />
                        <span>Strengths</span>
                      </h4>
                      <ul className="text-sm space-y-2">
                        {matchAnalysis.strengths.map((strength, idx) => (
                          <li key={idx} className="text-gray-600 flex gap-2">
                            <span className="text-green-600">•</span>
                            {strength}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium mb-1 flex items-center gap-1">
                        <ThumbsDown className="h-4 w-4 text-amber-600" />
                        <span>Concerns</span>
                      </h4>
                      {matchAnalysis.concerns.length > 0 ? (
                        <ul className="text-sm space-y-2">
                          {matchAnalysis.concerns.map((concern, idx) => (
                            <li key={idx} className="text-gray-600 flex gap-2">
                              <span className="text-amber-600">•</span>
                              {concern}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-600">No major concerns identified.</p>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-1">Alignment Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="text-sm space-y-1">
                        <p><span className="font-medium">Creative Style:</span> {matchAnalysis.alignmentDetails.creativeStyle}</p>
                        <p><span className="font-medium">Project Type:</span> {matchAnalysis.alignmentDetails.projectType}</p>
                      </div>
                      <div className="text-sm space-y-1">
                        <p><span className="font-medium">Working Style:</span> {matchAnalysis.alignmentDetails.workingStyle}</p>
                        <p><span className="font-medium">Expertise:</span> {matchAnalysis.alignmentDetails.expertise}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-1">Detailed Rationale</h4>
                    <p className="text-sm text-gray-600">{matchAnalysis.detailedRationale}</p>
                  </div>
                </div>
              ) : (
                <div className="py-4 text-center text-gray-500">
                  Failed to load analysis. Please try again.
                </div>
              )}
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedDirectorId(null)}>Close</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </AdminLayout>
  );
}