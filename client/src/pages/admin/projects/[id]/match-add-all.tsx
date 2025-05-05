import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, RefreshCw, UserCheck } from "lucide-react";

import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Types
type DirectorMatch = {
  id: number;
  name: string;
  score: number;
  alreadyInShortlist?: boolean;
};

export default function ProjectMatchAddAllPage() {
  const { id } = useParams();
  const projectId = parseInt(id);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  // Fetch top matching directors 
  const {
    data: matchingDirectors = [],
    isLoading: isLoadingMatches,
    refetch: refetchMatches,
  } = useQuery<DirectorMatch[]>({
    queryKey: [`/api/projects/${projectId}/top-matches`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Fetch project title
  const {
    data: project,
  } = useQuery<{id: number, title: string}>({
    queryKey: [`/api/admin/projects/${projectId}`],
    throwOnError: false,
    enabled: !!projectId,
  });

  // Add all matches to shortlist function
  const addAllToShortlist = async () => {
    setIsLoading(true);
    setResult(null);
    
    try {
      // Filter out directors that are already in the shortlist
      const directorsToAdd = matchingDirectors.filter(director => !director.alreadyInShortlist);
      
      if (directorsToAdd.length === 0) {
        setResult("All directors are already in the shortlist");
        setIsLoading(false);
        return;
      }
      
      // Add all directors to shortlist sequentially
      for (const director of directorsToAdd) {
        await apiRequest(
          "POST",
          `/api/projects/${projectId}/shortlist/${director.id}`,
          {}
        );
      }
      
      setResult(`Successfully added ${directorsToAdd.length} directors to the shortlist`);
      toast({
        title: "Success",
        description: `Added ${directorsToAdd.length} directors to the shortlist`,
      });
      
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/shortlist`] });
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/top-matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      
      refetchMatches();
    } catch (error) {
      console.error("Error adding directors to shortlist:", error);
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
          description="Add all matched directors to the shortlist"
        />

        <Card>
          <CardHeader>
            <CardTitle>Add All Matches to Shortlist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600 mb-4">
              {matchingDirectors.length === 0 ? (
                <p>There are no matched directors for this project yet. Please generate matches first.</p>
              ) : (
                <p>This will add all {matchingDirectors.length} matched directors to the shortlist.</p>
              )}
            </div>

            <div className="flex justify-between items-center">
              <Button
                onClick={addAllToShortlist}
                disabled={isLoading || matchingDirectors.length === 0}
                className="w-full"
              >
                <UserCheck className="mr-2 h-4 w-4" />
                {isLoading ? "Processing..." : "Add All Matches to Shortlist"}
              </Button>
            </div>

            {result && (
              <div className={`mt-4 p-3 border rounded-md ${result.includes("Error") ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"}`}>
                {result}
              </div>
            )}

            <div className="mt-8">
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