import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Music, User, Brain, Palette, Users, Target } from "lucide-react";
import { SiSpotify } from "react-icons/si";
import AdminLayout from "@/components/admin/layout";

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

export default function AdminMusicAnalysis() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  
  // Query for getting all users with Spotify connections
  const { data: spotifyUsers, isLoading: usersLoading, error: usersError } = useQuery<MusicAnalysis[]>({
    queryKey: ['/api/admin/music-analysis/users'],
    queryFn: async () => {
      const response = await fetch('/api/admin/music-analysis/users', {
        credentials: 'include',
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch users: ${response.statusText}`);
      }
      return response.json();
    },
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });

  // Debug logging
  console.log('Spotify users data:', spotifyUsers);
  console.log('Users loading:', usersLoading);
  console.log('Users error:', usersError);

  // Query for specific user's music analysis
  const { data: userAnalysis, isLoading: analysisLoading, refetch } = useQuery<MusicAnalysis>({
    queryKey: ['/api/admin/music-analysis/user', selectedUserId],
    enabled: !!selectedUserId,
  });

  const handleAnalyzeUser = () => {
    if (selectedUserId) {
      refetch();
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Music className="h-8 w-8 text-green-500" />
        <div>
          <h1 className="text-3xl font-bold">Music Analysis Dashboard</h1>
          <p className="text-muted-foreground">
            View AI insights from users' Spotify musical preferences and personality analysis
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
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a user to analyze" />
                </SelectTrigger>
                <SelectContent>
                  {spotifyUsers?.map((user) => (
                    <SelectItem key={user.userId} value={user.userId.toString()}>
                      {user.userName} ({user.spotifyConnected ? 'Connected' : 'Not Connected'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleAnalyzeUser} disabled={!selectedUserId}>
              <Brain className="h-4 w-4 mr-2" />
              Analyze Music Profile
            </Button>
          </div>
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
            <p className="text-muted-foreground">Loading Spotify connections...</p>
          ) : spotifyUsers && spotifyUsers.length > 0 ? (
            <div className="grid gap-2">
              {spotifyUsers.map((user) => (
                <div key={user.userId} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <span className="font-medium">{user.userName}</span>
                    <span className="text-muted-foreground ml-2">ID: {user.userId}</span>
                  </div>
                  <Badge variant={user.spotifyConnected ? "default" : "secondary"}>
                    {user.spotifyConnected ? "Connected" : "Not Connected"}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground">No Spotify connections found</p>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {userAnalysis && (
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
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>User ID</Label>
                  <p className="font-mono">{userAnalysis.userId}</p>
                </div>
                <div>
                  <Label>Spotify Connection</Label>
                  <Badge variant={userAnalysis.spotifyConnected ? "default" : "secondary"}>
                    {userAnalysis.spotifyConnected ? "Connected" : "Not Connected"}
                  </Badge>
                </div>
                <div>
                  <Label>Spotify User ID</Label>
                  <p className="font-mono text-sm">{userAnalysis.spotifyUserId || "N/A"}</p>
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
                    Big Five personality traits derived from musical preferences
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-5 gap-4">
                    {Object.entries(userAnalysis.analysis.personalityInsights).map(([trait, score]) => (
                      <div key={trait} className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{score}%</div>
                        <div className="text-sm font-medium capitalize">{trait}</div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${score}%` }}
                          ></div>
                        </div>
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
                    How well this director's aesthetic aligns with different brand types
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-4">
                    {Object.entries(userAnalysis.analysis.brandCompatibility).map(([brand, score]) => (
                      <div key={brand} className="text-center">
                        <div className="text-2xl font-bold text-green-600">{score}%</div>
                        <div className="text-sm font-medium capitalize">{brand}</div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                          <div 
                            className="bg-green-600 h-2 rounded-full" 
                            style={{ width: `${score}%` }}
                          ></div>
                        </div>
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
                    <div className="space-y-2">
                      {userAnalysis.analysis.aestheticProfile.map((trait, index) => (
                        <Badge key={index} variant="outline">{trait}</Badge>
                      ))}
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
                    <div className="space-y-2">
                      <div>
                        <Label>Collaborative Style</Label>
                        <p className="font-medium">{userAnalysis.analysis.collaborativeStyle}</p>
                      </div>
                      <Separator />
                      <div>
                        <Label>Working Traits</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {userAnalysis.analysis.workingStyleTraits.map((trait, index) => (
                            <Badge key={index} variant="secondary">{trait}</Badge>
                          ))}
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
                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <Label>Creativity Score</Label>
                      <div className="text-2xl font-bold text-purple-600">{userAnalysis.analysis.creativityScore}%</div>
                    </div>
                    <div>
                      <Label>Musical Complexity</Label>
                      <div className="text-2xl font-bold text-orange-600">{userAnalysis.analysis.musicalComplexity}%</div>
                    </div>
                    <div>
                      <Label>Top Genres</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {userAnalysis.analysis.topGenres.map((genre, index) => (
                          <Badge key={index} variant="outline">{genre}</Badge>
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
                <p className="text-muted-foreground">
                  This user has Spotify connected but no analysis has been generated yet.
                </p>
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
            <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p>Analyzing musical personality...</p>
          </CardContent>
        </Card>
      )}
    </div>
    </AdminLayout>
  );
}