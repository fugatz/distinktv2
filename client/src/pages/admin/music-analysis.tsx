import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Music,
  User,
  Brain,
  Palette,
  Users,
  Target,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { SiSpotify } from "react-icons/si";
import AdminLayout from "@/components/admin/layout";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface MusicAnalysis {
  userId: number;
  userName: string;
  spotifyConnected: boolean;
  spotifyUserId?: string;
  analysis?: {
    creativityScore: number;
    aestheticProfile: string[];
    workingStyleTraits: string[];
    brandCompatibility: {
      luxury: number;
      youth: number;
      authentic: number;
      innovative: number;
    };
    personalityInsights: {
      openness: number;
      conscientiousness: number;
      extraversion: number;
      agreeableness: number;
      neuroticism: number;
    };
    topGenres: string[];
    musicalComplexity: number;
    collaborativeStyle: string;
  };
}

const BRAND_COLORS = {
  luxury: "text-purple-600 bg-purple-600",
  youth: "text-pink-600 bg-pink-600",
  authentic: "text-amber-600 bg-amber-600",
  innovative: "text-blue-600 bg-blue-600",
} as const;

const PERSONALITY_COLORS = {
  openness: "text-green-600 bg-green-600",
  conscientiousness: "text-blue-600 bg-blue-600",
  extraversion: "text-yellow-600 bg-yellow-600",
  agreeableness: "text-pink-600 bg-pink-600",
  neuroticism: "text-red-600 bg-red-600",
} as const;

export default function AdminMusicAnalysis() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [location] = useLocation();
  const { toast } = useToast();

  // Check for URL parameter and auto-select user
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const preSelectedUserId = urlParams.get("userId");
    if (preSelectedUserId && /^\d+$/.test(preSelectedUserId)) {
      setSelectedUserId(preSelectedUserId);
    }
  }, [location]);

  // Query for getting all users with Spotify connections
  const {
    data: spotifyUsers,
    isLoading: usersLoading,
    error: usersError,
  } = useQuery<MusicAnalysis[]>({
    queryKey: ["/api/admin/music-analysis/users"],
    queryFn: async () => {
      const response = await fetch("/api/admin/music-analysis/users", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      return response.json();
    },
    retry: 1,
    staleTime: 30000, // Cache for 30 seconds
  });

  // Query for specific user's music analysis
  const {
    data: userAnalysis,
    isLoading: analysisLoading,
    error: analysisError,
    refetch,
  } = useQuery<MusicAnalysis>({
    queryKey: ["/api/admin/music-analysis/user", selectedUserId],
    queryFn: async () => {
      const response = await fetch(
        `/api/admin/music-analysis/user/${selectedUserId}`,
        {
          credentials: "include",
        },
      );
      if (!response.ok) {
        throw new Error(`Failed to fetch analysis: ${response.statusText}`);
      }
      return response.json();
    },
    enabled: !!selectedUserId,
    retry: 1,
  });

  // Memoized selected user
  const selectedUser = useMemo(
    () =>
      spotifyUsers?.find((user) => user.userId.toString() === selectedUserId),
    [spotifyUsers, selectedUserId],
  );

  const handleAnalyzeUser = useCallback(() => {
    if (selectedUserId) {
      refetch();
    }
  }, [selectedUserId, refetch]);

  // Show error toast for failed queries
  useEffect(() => {
    if (usersError) {
      toast({
        title: "Failed to load users",
        description: "Unable to fetch Spotify users. Please try again.",
        variant: "destructive",
      });
    }
  }, [usersError, toast]);

  useEffect(() => {
    if (analysisError) {
      toast({
        title: "Failed to load analysis",
        description: "Unable to fetch user analysis. Please try again.",
        variant: "destructive",
      });
    }
  }, [analysisError, toast]);

  // Progress bar component
  const ProgressBar = ({ value, color }: { value: number; color: string }) => (
    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${color.replace("text-", "bg-")}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Music className="h-8 w-8 text-green-500" />
          <div>
            <h1 className="text-3xl font-bold">Music Analysis Dashboard</h1>
            <p className="text-muted-foreground">
              View AI insights from users' Spotify musical preferences and
              personality analysis
            </p>
          </div>
        </div>

        {/* User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Select User for Analysis
            </CardTitle>
            <CardDescription>
              Choose a user to view their musical personality insights
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Label htmlFor="userSelect">Select User</Label>
                <Select
                  value={selectedUserId}
                  onValueChange={setSelectedUserId}
                  disabled={usersLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a user to analyze" />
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
                onClick={handleAnalyzeUser}
                disabled={!selectedUserId || analysisLoading}
              >
                {analysisLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Loading Analysis...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    View Analysis
                  </>
                )}
              </Button>
            </div>

            {selectedUser && !selectedUser.spotifyConnected && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800">
                  <strong>{selectedUser.userName}</strong> hasn't connected
                  their Spotify account yet.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Spotify Users Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SiSpotify className="h-5 w-5 text-green-500" />
              Connected Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : usersError ? (
              <div className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <p>Failed to load users. Please refresh the page.</p>
              </div>
            ) : spotifyUsers && spotifyUsers.length > 0 ? (
              <div className="grid gap-2">
                {spotifyUsers.map((user) => (
                  <div
                    key={user.userId}
                    className={`flex items-center justify-between p-3 border rounded-lg transition-colors cursor-pointer
                      ${selectedUserId === user.userId.toString() ? "border-primary bg-primary/5" : "hover:bg-gray-50"}`}
                    onClick={() => setSelectedUserId(user.userId.toString())}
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
              <p className="text-muted-foreground">No users found</p>
            )}
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {userAnalysis && !analysisLoading && (
          <div className="grid gap-6">
            {/* User Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  User Profile: {userAnalysis.userName}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>User ID</Label>
                    <p className="font-mono">{userAnalysis.userId}</p>
                  </div>
                  <div>
                    <Label>Spotify Connection</Label>
                    <Badge
                      variant={
                        userAnalysis.spotifyConnected ? "default" : "secondary"
                      }
                      className="mt-1"
                    >
                      {userAnalysis.spotifyConnected
                        ? "Connected"
                        : "Not Connected"}
                    </Badge>
                  </div>
                  <div>
                    <Label>Spotify User ID</Label>
                    <p className="font-mono text-sm">
                      {userAnalysis.spotifyUserId || "N/A"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {userAnalysis.analysis && (
              <>
                {/* Personality Insights */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      AI Personality Analysis
                    </CardTitle>
                    <CardDescription>
                      Big Five personality traits derived from musical
                      preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {Object.entries(
                        userAnalysis.analysis.personalityInsights,
                      ).map(([trait, score]) => (
                        <div key={trait} className="text-center">
                          <div
                            className={`text-2xl font-bold ${PERSONALITY_COLORS[trait as keyof typeof PERSONALITY_COLORS]?.split(" ")[0] || "text-blue-600"}`}
                          >
                            {score}%
                          </div>
                          <div className="text-sm font-medium capitalize">
                            {trait.replace(/([A-Z])/g, " $1").trim()}
                          </div>
                          <ProgressBar
                            value={score}
                            color={
                              PERSONALITY_COLORS[
                                trait as keyof typeof PERSONALITY_COLORS
                              ]?.split(" ")[1] || "bg-blue-600"
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Brand Compatibility */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Brand Compatibility Scores
                    </CardTitle>
                    <CardDescription>
                      How well this director's aesthetic aligns with different
                      brand types
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(
                        userAnalysis.analysis.brandCompatibility,
                      ).map(([brand, score]) => (
                        <div key={brand} className="text-center">
                          <div
                            className={`text-2xl font-bold ${BRAND_COLORS[brand as keyof typeof BRAND_COLORS]?.split(" ")[0] || "text-green-600"}`}
                          >
                            {score}%
                          </div>
                          <div className="text-sm font-medium capitalize">
                            {brand}
                          </div>
                          <ProgressBar
                            value={score}
                            color={
                              BRAND_COLORS[
                                brand as keyof typeof BRAND_COLORS
                              ]?.split(" ")[1] || "bg-green-600"
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Creative Insights */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Palette className="h-5 w-5" />
                        Aesthetic Profile
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {userAnalysis.analysis.aestheticProfile.map(
                          (trait, index) => (
                            <Badge key={index} variant="outline">
                              {trait}
                            </Badge>
                          ),
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Working Style
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <Label>Collaborative Style</Label>
                          <p className="font-medium text-lg">
                            {userAnalysis.analysis.collaborativeStyle}
                          </p>
                        </div>
                        <Separator />
                        <div>
                          <Label>Working Traits</Label>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {userAnalysis.analysis.workingStyleTraits.map(
                              (trait, index) => (
                                <Badge key={index} variant="secondary">
                                  {trait}
                                </Badge>
                              ),
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Musical Profile */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Music className="h-5 w-5" />
                      Musical Profile Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-3 gap-6">
                      <div>
                        <Label>Creativity Score</Label>
                        <div className="mt-2">
                          <div className="text-2xl font-bold text-purple-600">
                            {userAnalysis.analysis.creativityScore}%
                          </div>
                          <ProgressBar
                            value={userAnalysis.analysis.creativityScore}
                            color="bg-purple-600"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Musical Complexity</Label>
                        <div className="mt-2">
                          <div className="text-2xl font-bold text-orange-600">
                            {userAnalysis.analysis.musicalComplexity}%
                          </div>
                          <ProgressBar
                            value={userAnalysis.analysis.musicalComplexity}
                            color="bg-orange-600"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Top Genres</Label>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {userAnalysis.analysis.topGenres
                            .slice(0, 5)
                            .map((genre, index) => (
                              <Badge
                                key={index}
                                variant={index < 2 ? "default" : "outline"}
                              >
                                {genre}
                              </Badge>
                            ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {!userAnalysis.analysis && userAnalysis.spotifyConnected && (
              <Card>
                <CardContent className="text-center py-8">
                  <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Analysis Not Available</h3>
                  <p className="text-muted-foreground mb-4">
                    This user has Spotify connected but no analysis has been
                    generated yet.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() =>
                      (window.location.href =
                        "/admin/music-personality?selectedUserId=" +
                        selectedUserId)
                    }
                  >
                    Generate Analysis
                  </Button>
                </CardContent>
              </Card>
            )}

            {!userAnalysis.spotifyConnected && (
              <Card>
                <CardContent className="text-center py-8">
                  <SiSpotify className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Spotify Not Connected</h3>
                  <p className="text-muted-foreground">
                    This user hasn't connected their Spotify account yet.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {analysisLoading && (
          <Card>
            <CardContent className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
              <p>Loading musical personality analysis...</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
