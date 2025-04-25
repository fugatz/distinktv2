import { useState } from "react";
import { useDirectorMatches, useGenerateShortlist } from "@/hooks/use-ai-matching";
import { MatchCard } from "./match-card";
import { ProjectSuggestions } from "./project-suggestions";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { 
  AlertCircle, 
  RefreshCw, 
  ListFilter, 
  Wand2
} from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface MatchFinderProps {
  projectId: number;
  onAddToShortlist?: (directorId: number, matchScore: number) => Promise<void>;
  shortlistedDirectors?: number[];
}

export function MatchFinder({ 
  projectId, 
  onAddToShortlist,
  shortlistedDirectors = []
}: MatchFinderProps) {
  const [sortBy, setSortBy] = useState<"score" | "name">("score");
  const { 
    data: matches, 
    isLoading, 
    isError, 
    refetch,
    isFetching
  } = useDirectorMatches(projectId);

  const { 
    mutate: generateShortlist, 
    isPending: isGeneratingShortlist 
  } = useGenerateShortlist();

  // Handle generating an AI shortlist
  const handleGenerateShortlist = () => {
    if (!projectId) return;
    generateShortlist(projectId);
  };

  // Sort matches based on selected sort option
  const sortedMatches = [...(matches || [])].sort((a, b) => {
    if (sortBy === "score") {
      return b.matchScore - a.matchScore;
    }
    // Since we don't have name in the match data, we'll stick with score
    return b.matchScore - a.matchScore;
  });

  if (isError) {
    return (
      <Alert variant="destructive" className="mb-4">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          We couldn't find matching directors for this project. Please try again later.
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-2"
            onClick={() => refetch()}
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Try Again
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="matches" className="w-full">
        <div className="flex justify-between items-center mb-4">
          <TabsList>
            <TabsTrigger value="matches">AI Matches</TabsTrigger>
            <TabsTrigger value="suggestions">Project Suggestions</TabsTrigger>
          </TabsList>

          <div className="flex space-x-2">
            {onAddToShortlist && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerateShortlist}
                disabled={isGeneratingShortlist}
              >
                <Wand2 className="h-4 w-4 mr-1" />
                Auto-Shortlist
              </Button>
            )}
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortBy(sortBy === "score" ? "name" : "score")}
            >
              <ListFilter className="h-4 w-4 mr-1" />
              Sort by {sortBy === "score" ? "Name" : "Score"}
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <TabsContent value="matches" className="mt-0">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="w-full p-4 border rounded-lg">
                  <div className="flex items-center mb-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="ml-3 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : matches && matches.length > 0 ? (
            <div className="space-y-4">
              {sortedMatches.map((match) => (
                <MatchCard
                  key={match.directorId}
                  directorId={match.directorId}
                  directorName={`Director #${match.directorId}`} // This would be replaced with actual name in a real implementation
                  projectId={projectId}
                  matchScore={match.matchScore}
                  matchReasons={match.matchReasons}
                  matchTags={match.matchTags}
                  onAddToShortlist={
                    onAddToShortlist 
                      ? () => onAddToShortlist(match.directorId, match.matchScore) 
                      : undefined
                  }
                  alreadyShortlisted={shortlistedDirectors.includes(match.directorId)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No matching directors found for this project.</p>
              <Button 
                variant="outline" 
                className="mt-2"
                onClick={() => refetch()}
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Try Again
              </Button>
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="suggestions" className="mt-0">
          <ProjectSuggestions projectId={projectId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}