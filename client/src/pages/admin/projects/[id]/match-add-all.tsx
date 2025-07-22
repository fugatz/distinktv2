import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, RefreshCw, UserCheck, Zap, AlertCircle, CheckCircle } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Types
type DirectorMatch = {
  id: number;
  directorId: number;
  matchScore: number;
  director?: {
    id: number;
    name: string;
    photoUrl?: string;
    location?: string;
    experienceLevel?: string;
  };
  // Direct properties (fallback)
  name?: string;
  profileImageUrl?: string;
  location?: string;
  experienceLevel?: string;
  alreadyInShortlist?: boolean; // Different from availability list - this is the final shortlist phase
};

export default function ProjectMatchAddAllPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  // Generate matches mutation to create matches directly from this page
  const generateMatchesMutation = useMutation({
    mutationFn: async () => {
      // apiRequest already returns the parsed JSON, so we don't need to call .json()
      return await apiRequest("POST", `/api/projects/${projectId}/generate-matches`, {});
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "AI matches have been generated",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/top-matches`] });
      refetchMatches();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to generate matches: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Fetch top matching directors 
  const {
    data: matchingDirectors = [],
    isLoading: isLoadingMatches,
    refetch: refetchMatches,
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: !!projectId,
    onSuccess: (data) => {
      console.log("Successfully fetched matches:", data);
    },
    onError: (error) => {
      console.error("Error fetching matches:", error);
      toast({
        title: "Error",
        description: `Failed to fetch matches: ${error.message}`,
        variant: "destructive",
      });
    }
  });

  // Fetch project title
  const {
    data: project,
    isLoading: isLoadingProject,
    error: projectError
  } = useQuery<{id: number, title: string}>({
    queryKey: [`/api/admin/projects/${projectId}`],
    throwOnError: false,
    enabled: !!projectId,
    retry: 1, // Only retry once
  });

  // Add all matches to availability list function
  const addAllToAvailabilityList = async () => {
    setIsLoading(true);
    setResult(null);
    
    try {
      // Use the bulk availability check endpoint
      const response = await apiRequest(
        "POST",
        `/api/projects/${projectId}/bulk-availability-check`,
        {
          message: `Bulk availability check for ${project?.title || "this project"}`
        }
      );
      
      setResult(`Successfully added ${response.created} talent to availability list. ${response.skippedExisting} were already added.`);
      toast({
        title: "Bulk Availability Check Complete", 
        description: `Added ${response.created} talent to availability list. Progressing to Curation phase.`,
      });
      
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/availability-checks`] });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/top-matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/talent-matching/projects/${projectId}/workflow/status`] });
      
      refetchMatches();
      
      // Automatically redirect to matching page with availability tab after a brief delay
      setTimeout(() => {
        navigate(`/admin/projects/${projectId}/matching?tab=availability`);
      }, 2000);
    } catch (error: any) {
      console.error("Error adding talent to availability list:", error);
      setResult(`Error: ${error.message}`);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => navigate(`/admin/projects/${projectId}/matching`)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Matching
        </Button>
        
        <PageHeader
          heading={`Add All Matches: ${project?.title || "Project"}`}
          description="Add all matched talent to the availability list"
        />

        <Card>
          <CardHeader>
            <CardTitle>Add All Matches to Availability List</CardTitle>
            <CardDescription>
              {matchingDirectors.length === 0 ? (
                "There are no matched talent for this project yet. Please generate matches first."
              ) : (
                `Add all ${matchingDirectors.length} matched talent to the availability list.`
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-between items-center">
              <Button
                onClick={addAllToAvailabilityList}
                disabled={isLoading || matchingDirectors.length === 0 || result?.includes("Successfully")}
                className="w-full"
              >
                <UserCheck className="mr-2 h-4 w-4" />
                {isLoading ? "Processing..." : result?.includes("Successfully") ? "Completed - Redirecting..." : "Add All to Availability List"}
              </Button>
            </div>

            {result && (
              <div className={`mt-4 p-3 border rounded-md ${result.includes("Error") ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"}`}>
                <div className="flex items-center">
                  {result.includes("Error") ? (
                    <AlertCircle className="h-4 w-4 mr-2 text-red-600" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                  )}
                  {result}
                </div>
                {!result.includes("Error") && (
                  <div className="mt-2 text-sm text-green-700">
                    Redirecting to Availability management in 2 seconds...
                  </div>
                )}
              </div>
            )}

            {/* Directors data section */}
            <div className="mt-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg">Matched Directors</h3>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => refetchMatches()}
                  disabled={isLoadingMatches}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingMatches ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
              
              {isLoadingMatches ? (
                <div className="text-center py-8">
                  <RefreshCw className="h-8 w-8 animate-spin mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500">Loading matches...</p>
                </div>
              ) : matchingDirectors.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Director Name</TableHead>
                      <TableHead>Match Score</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matchingDirectors.map((match, index) => (
                      <TableRow key={`director-match-${match.id}-${index}`}>
                        <TableCell className="font-medium">{match.director?.name || match.name || 'Unknown Director'}</TableCell>
                        <TableCell>{match.matchScore}%</TableCell>
                        <TableCell>
                          {match.alreadyInShortlist ? 
                            <span className="text-green-600 font-medium flex items-center">
                              <CheckCircle className="h-4 w-4 mr-1" />
                              In Final Shortlist
                            </span> : 
                            <span className="text-amber-600 flex items-center">
                              <AlertCircle className="h-4 w-4 mr-1" />
                              Not in Final Shortlist
                            </span>
                          }
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center p-8 border rounded-md bg-gray-50">
                  <AlertCircle className="h-8 w-8 mx-auto text-amber-500 mb-2" />
                  <h4 className="font-medium mb-1">No Matched Directors Found</h4>
                  <p className="text-gray-500 text-sm mb-4">
                    No AI matches have been generated for this project yet.
                  </p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => generateMatchesMutation.mutate()}
                    disabled={generateMatchesMutation.isPending}
                  >
                    <Zap className={`mr-2 h-4 w-4 ${generateMatchesMutation.isPending ? 'animate-spin' : ''}`} />
                    {generateMatchesMutation.isPending ? "Processing..." : "Generate Matches"}
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-4">
              <Button variant="outline" onClick={() => navigate(`/admin/projects/${projectId}/matching`)}>
                Return to Matching Page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}