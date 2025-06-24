import { useState, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Music, Brain, User, Palette, Heart, Zap } from "lucide-react";
import { SiSpotify } from "react-icons/si";
import AdminLayout from "@/components/admin/layout";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface SpotifyUser {
  userId: number;
  userName: string;
  spotifyConnected: boolean;
  spotifyUserId: string | null;
}

interface PersonalityAnalysis {
  userId: number;
  userName: string;
  creativity: {
    score: number;
    traits: string[];
    description: string;
  };
  energy: {
    score: number;
    description: string;
  };
  mood: {
    primary: string;
    secondary: string;
    description: string;
  };
  genres: {
    top: string[];
    analysis: string;
  };
  workingStyle: {
    type: string;
    description: string;
    recommendations: string[];
  };
  summary: string;
}

export default function AdminMusicPersonality() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [analysisResults, setAnalysisResults] =
    useState<PersonalityAnalysis | null>(null);
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [analyzedUserIds, setAnalyzedUserIds] = useState<Set<string>>(
    new Set(),
  );
  const [location] = useLocation();
  const { toast } = useToast();

  // Check for URL parameter and auto-select user
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const preSelectedUserId = urlParams.get("selectedUserId");
    // Validate that it's a numeric ID
    if (preSelectedUserId && /^\d+$/.test(preSelectedUserId)) {
      setSelectedUserId(preSelectedUserId);
    }
  }, [location]);

  // Function to check for existing database analysis
  const checkExistingAnalysis = useCallback(
    async (userId: string, signal?: AbortSignal) => {
      setCheckingExisting(true);
      try {
        const response = await fetch(
          `/api/admin/music-personality/existing/${userId}`,
          {
            credentials: "include",
            signal,
          },
        );
        if (response.ok) {
          const existingData = await response.json();
          if (existingData) {
            setAnalysisResults(existingData);
          }
        }
      } catch (error: any) {
        // Don't log abort errors
        if (error.name !== "AbortError") {
          console.error("Error checking existing analysis:", error);
        }
      } finally {
        setCheckingExisting(false);
      }
    },
    [],
  );

  // Auto-fetch existing analysis when user is selected
  useEffect(() => {
    const controller = new AbortController();

    // Only check if we haven't already checked this user
    if (selectedUserId && !analyzedUserIds.has(selectedUserId)) {
      checkExistingAnalysis(selectedUserId, controller.signal);
      setAnalyzedUserIds((prev) => new Set(prev).add(selectedUserId));
    }

    return () => controller.abort();
  }, [selectedUserId, checkExistingAnalysis, analyzedUserIds]);

  // Get all users with Spotify connections
  const { data: spotifyUsers, isLoading: usersLoading } = useQuery<
    SpotifyUser[]
  >({
    queryKey: ["/api/admin/music-analysis/users"],
    queryFn: async () => {
      const response = await fetch("/api/admin/music-analysis/users", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }
      return response.json();
    },
  });

  // Generate personality analysis mutation
  const generateAnalysisMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await fetch(
        `/api/admin/music-personality/analyze/${userId}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || "Failed to generate analysis");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setAnalysisResults(data);
      toast({
        title: "Analysis Complete",
        description:
          "Music personality analysis has been generated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to generate personality analysis",
        variant: "destructive",
      });
    },
  });

  const handleGenerateAnalysis = () => {
    if (selectedUserId) {
      generateAnalysisMutation.mutate(selectedUserId);
    }
  };

  // Memoize selected user calculation
  const selectedUser = useMemo(
    () =>
      spotifyUsers?.find((user) => user.userId.toString() === selectedUserId),
    [spotifyUsers, selectedUserId],
  );

  const isConnected = selectedUser?.spotifyConnected;
  const isLoading = generateAnalysisMutation.isPending || checkingExisting;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Music Personality Analysis</h1>
          <p className="text-muted-foreground">
            Generate AI-powered personality insights from directors' Spotify
            music preferences
          </p>
        </div>

        {/* User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Select Director for Analysis
            </CardTitle>
            <CardDescription>
              Choose a director with a connected Spotify account to analyze
              their music personality
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Label htmlFor="userSelect">Select Director</Label>
                <Select
                  value={selectedUserId}
                  onValueChange={setSelectedUserId}
                  disabled={usersLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a director to analyze" />
                  </SelectTrigger>
                  <SelectContent>
                    {spotifyUsers?.map((user) => (
                      <SelectItem
                        key={user.userId}
                        value={user.userId.toString()}
                      >
                        <div className="flex items-center gap-2">
                          {user.spotifyConnected && (
                            <SiSpotify className="h-4 w-4 text-green-500" />
                          )}
                          {user.userName}
                          {!user.spotifyConnected && " (Not Connected)"}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleGenerateAnalysis}
                disabled={!selectedUserId || !isConnected || isLoading}
                className="min-w-[200px]"
              >
                {checkingExisting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Checking...
                  </>
                ) : generateAnalysisMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    {analysisResults
                      ? "Regenerate Analysis"
                      : "Generate Analysis"}
                  </>
                )}
              </Button>
            </div>

            {selectedUser && !isConnected && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800">
                  <strong>{selectedUser.userName}</strong> hasn't connected
                  their Spotify account yet. They need to complete the Spotify
                  connection to enable music personality analysis.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {analysisResults && (
          <div className="grid gap-6">
            {/* Header */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Music className="h-5 w-5 text-green-500" />
                  Music Personality Analysis: {analysisResults.userName}
                </CardTitle>
                <CardDescription>
                  AI-generated insights based on Spotify listening patterns and
                  preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg leading-relaxed">
                  {analysisResults.summary}
                </p>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Creativity Score */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Palette className="h-5 w-5 text-purple-500" />
                    Creativity Profile
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Creativity Score</span>
                        <Badge variant="secondary">
                          {analysisResults.creativity.score}/10
                        </Badge>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-purple-500 h-3 rounded-full transition-all duration-500"
                          style={{
                            width: `${analysisResults.creativity.score * 10}%`,
                          }}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysisResults.creativity.description}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {analysisResults.creativity.traits.map((trait, index) => (
                        <Badge key={index} variant="outline">
                          {trait}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Energy Level */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    Energy & Mood
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">Energy Level</span>
                        <Badge variant="secondary">
                          {analysisResults.energy.score}/10
                        </Badge>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                          className="bg-yellow-500 h-3 rounded-full transition-all duration-500"
                          style={{
                            width: `${analysisResults.energy.score * 10}%`,
                          }}
                        />
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysisResults.energy.description}
                    </p>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-red-500" />
                        <span className="font-medium">Primary Mood:</span>
                        <Badge>{analysisResults.mood.primary}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Heart className="h-4 w-4 text-pink-400" />
                        <span className="font-medium">Secondary Mood:</span>
                        <Badge variant="outline">
                          {analysisResults.mood.secondary}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Musical Genres */}
            <Card>
              <CardHeader>
                <CardTitle>Musical Preferences</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Top Genres</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysisResults.genres.top.map((genre, index) => (
                        <Badge
                          key={index}
                          variant={index < 3 ? "default" : "secondary"}
                        >
                          {genre}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {analysisResults.genres.analysis}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Working Style */}
            <Card>
              <CardHeader>
                <CardTitle>Creative Working Style</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Badge variant="default" className="mb-2">
                      {analysisResults.workingStyle.type}
                    </Badge>
                    <p className="text-sm text-muted-foreground">
                      {analysisResults.workingStyle.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">
                      Project Recommendations
                    </h4>
                    <ul className="space-y-1">
                      {analysisResults.workingStyle.recommendations.map(
                        (rec, index) => (
                          <li
                            key={index}
                            className="text-sm text-muted-foreground flex items-start gap-2"
                          >
                            <span className="text-green-500 mt-1">•</span>
                            {rec}
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Connected Users Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SiSpotify className="h-5 w-5 text-green-500" />
              Spotify Connection Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading directors...</span>
              </div>
            ) : spotifyUsers && spotifyUsers.length > 0 ? (
              <div className="grid gap-2">
                {spotifyUsers.map((user) => (
                  <div
                    key={user.userId}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {user.spotifyConnected && (
                        <SiSpotify className="h-4 w-4 text-green-500" />
                      )}
                      <div>
                        <span className="font-medium">{user.userName}</span>
                        <span className="text-muted-foreground ml-2">
                          ID: {user.userId}
                        </span>
                      </div>
                    </div>
                    <Badge
                      variant={user.spotifyConnected ? "default" : "secondary"}
                    >
                      {user.spotifyConnected ? "Connected" : "Not Connected"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">No directors found</p>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
