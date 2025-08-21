import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, Users, DollarSign, TrendingUp, Calendar, Plus, Edit, Eye, Star, Heart, MessageSquare, Share2, BarChart3, Package, Camera, Video, Edit3, CheckCircle, FileText, X, ExternalLink } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ROUTES } from "@/lib/constants";

interface CreatorProfile {
  id: number;
  displayName: string;
  bio: string;
  location: string;
  website?: string;
  experienceLevel: string;
  primaryPlatform: string;
  contentNiche: string[];
  availableForWork: boolean;
  minBudget: number;
  maxBudget: number;
  totalFollowers: number;
  engagementRate: number;
  averageViews: number;
  profileViews: number;
}

interface SocialAccount {
  id: number;
  platform: string;
  username: string;
  followers: number;
  verified: boolean;
  engagementRate: number;
}

interface ContentPackage {
  id: number;
  title: string;
  description: string;
  packageType: string;
  platforms: string[];
  deliverables: string[];
  price: number;
  turnaroundDays: number;
  isActive: boolean;
}

interface AnalyticsData {
  totalViews: number;
  totalEngagement: number;
  profileViews: number;
  inquiries: number;
  bookings: number;
  revenue: number;
  periodType: string;
}

export function CreatorDashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState("30days");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: profile, isLoading: profileLoading, refetch: refetchProfile } = useQuery({
    queryKey: ["/api/creators/profile"],
    queryFn: () => apiRequest("/api/creators/profile")
  });

  // Fetch creator questionnaire completion status
  const { data: questionnaireData, refetch: refetchQuestionnaire } = useQuery({
    queryKey: [`/api/users/${profile?.userId}/questionnaire`],
    enabled: !!profile?.userId,
  });

  // Auto-complete questionnaire when profile is sufficiently complete
  const autoCompleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/users/${profile?.userId}/questionnaire/complete`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to complete questionnaire');
      }
      return response.json();
    },
    onSuccess: () => {
      console.log('Creator questionnaire auto-completed successfully');
      refetchQuestionnaire();
      refetchProfile();
    },
    onError: (error) => {
      console.error('Failed to auto-complete creator questionnaire:', error);
    }
  });

  // Check if profile is sufficiently complete to auto-complete questionnaire
  useEffect(() => {
    if (profile && profile.userId && !profile.questionnaireCompleted) {
      // Check if basic profile fields are complete (simplified completion check)
      const hasBasicInfo = profile.displayName && profile.bio && profile.location;
      const hasContentInfo = profile.primaryPlatform && profile.contentNiche && profile.contentNiche.length > 0;
      const hasPortfolio = socialAccounts.length > 0 || contentPackages.length > 0;
      
      if (hasBasicInfo && hasContentInfo && hasPortfolio) {
        console.log('Creator profile sufficiently complete, auto-completing questionnaire...');
        autoCompleteMutation.mutate();
      }
    }
  }, [profile, socialAccounts, contentPackages, autoCompleteMutation]);

  const { data: socialAccounts = [] } = useQuery({
    queryKey: ["/api/creators/social-accounts"],
    queryFn: () => apiRequest("/api/creators/social-accounts")
  });

  const { data: contentPackages = [] } = useQuery({
    queryKey: ["/api/creators/packages"],
    queryFn: () => apiRequest("/api/creators/packages")
  });

  const { data: analytics } = useQuery({
    queryKey: ["/api/creators/analytics", selectedPeriod],
    queryFn: () => apiRequest(`/api/creators/analytics?period=${selectedPeriod}`)
  });

  const { data: projectMatches = [] } = useQuery({
    queryKey: ["/api/creators/matches"],
    queryFn: () => apiRequest("/api/creators/matches")
  });

  // Fetch agreement status
  const { data: agreementStatus } = useQuery({
    queryKey: [`/api/creators/${profile?.id}/agreement-status`],
    queryFn: () => apiRequest(`/api/creators/${profile?.id}/agreement-status`),
    enabled: !!profile?.id
  });

  // Fetch portfolio items to check portfolio readiness
  const { data: portfolioItems = [] } = useQuery({
    queryKey: ["/api/creators/portfolio"],
    queryFn: () => apiRequest("/api/creators/portfolio")
  });

  const updateAvailabilityMutation = useMutation({
    mutationFn: (available: boolean) => apiRequest("/api/creators/profile", {
      method: "PUT",
      body: JSON.stringify({ availableForWork: available })
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creators/profile"] });
      toast({
        title: "Availability Updated",
        description: "Your work availability has been updated successfully."
      });
    }
  });

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
          <p className="mt-4 text-lg">Loading your creator dashboard...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Complete Your Creator Profile
            </CardTitle>
            <CardDescription>
              You need to complete your creator profile to access the dashboard and start receiving project opportunities.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button size="lg">
              Complete Profile Setup
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalFollowers = socialAccounts.reduce((sum: number, account: SocialAccount) => sum + account.followers, 0);
  const averageEngagement = socialAccounts.length > 0 
    ? socialAccounts.reduce((sum: number, account: SocialAccount) => sum + account.engagementRate, 0) / socialAccounts.length 
    : 0;

  const activePackages = contentPackages.filter((pkg: ContentPackage) => pkg.isActive);
  const pendingMatches = projectMatches.filter((match: any) => match.status === 'pending');
  const acceptedMatches = projectMatches.filter((match: any) => match.status === 'accepted');

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Creator Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {profile.displayName}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${profile.availableForWork ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm">
              {profile.availableForWork ? 'Available for Work' : 'Not Available'}
            </span>
          </div>
          <Button 
            variant={profile.availableForWork ? "outline" : "default"}
            onClick={() => updateAvailabilityMutation.mutate(!profile.availableForWork)}
            disabled={updateAvailabilityMutation.isPending}
          >
            {profile.availableForWork ? 'Mark Unavailable' : 'Mark Available'}
          </Button>
        </div>
      </div>

      {/* Questionnaire Completion Cards */}
      {!profile?.questionnaireCompleted && (
        <Card className="bg-muted/50 border-dashed">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-primary/10 p-3 rounded-full">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium">Complete Your Creator Profile</h3>
                <p className="text-sm text-muted-foreground">
                  Complete your profile information to help us match you with the right projects. Creators with complete profiles are more likely to be shortlisted.
                </p>
              </div>
              <Button variant="default" size="sm">
                Complete Profile
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {profile?.questionnaireCompleted && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-full">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium">Creator Profile Complete</h3>
                <p className="text-sm text-muted-foreground">
                  Your profile is complete and ready for matching. You can edit your profile information at any time to keep it current.
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={ROUTES.CREATOR_PROFILE_EDIT}>
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Profile Status Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Profile Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Profile Complete Status */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                profile?.displayName && profile?.bio && profile?.location 
                  ? 'bg-green-500' 
                  : 'bg-red-500'
              }`} />
              <div>
                <p className="font-medium">Profile Complete</p>
                <p className="text-sm text-muted-foreground">
                  {profile?.displayName && profile?.bio && profile?.location 
                    ? 'Profile information is complete'
                    : 'Missing display name, bio, location, or website'
                  }
                </p>
              </div>
            </div>
            <Link href={ROUTES.CREATOR_PROFILE_EDIT}>
              <Button variant="link" size="sm" className="text-blue-600 hover:text-blue-800">
                Edit Profile →
              </Button>
            </Link>
          </div>

          {/* Portfolio Ready Status */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                portfolioItems.length >= 3 
                  ? 'bg-green-500' 
                  : 'bg-red-500'
              }`} />
              <div>
                <p className="font-medium">Portfolio Ready</p>
                <p className="text-sm text-muted-foreground">
                  {portfolioItems.length >= 3 
                    ? `Portfolio complete with ${portfolioItems.length} items`
                    : `Need at least 3 portfolio items`
                  }
                </p>
              </div>
            </div>
            <Link href="/creator/portfolio/add">
              <Button variant="link" size="sm" className="text-blue-600 hover:text-blue-800">
                Add Work →
              </Button>
            </Link>
          </div>

          {/* Agreement Signed Status */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${
                agreementStatus?.agreementAccepted 
                  ? 'bg-green-500' 
                  : 'bg-red-500'
              }`} />
              <div>
                <p className="font-medium">Agreement Signed</p>
                <p className="text-sm text-muted-foreground">
                  {agreementStatus?.agreementAccepted 
                    ? 'Creator agreement signed and active'
                    : 'Agreement signature required'
                  }
                </p>
              </div>
            </div>
            {!agreementStatus?.agreementAccepted ? (
              <Link href={`/creator/agreement/${profile?.id}`}>
                <Button variant="link" size="sm" className="text-blue-600 hover:text-blue-800">
                  Sign Agreement →
                </Button>
              </Link>
            ) : (
              <Button variant="link" size="sm" className="text-green-600 cursor-default">
                Complete ✓
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Followers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalFollowers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across {socialAccounts.length} platforms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averageEngagement.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Average across platforms
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Packages</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePackages.length}</div>
            <p className="text-xs text-muted-foreground">
              Available for booking
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Projects</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingMatches.length}</div>
            <p className="text-xs text-muted-foreground">
              Awaiting response
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="packages">Packages</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="profile">Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Recent Project Matches
                </CardTitle>
              </CardHeader>
              <CardContent>
                {projectMatches.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No project matches yet</p>
                    <p className="text-sm">Complete your profile to receive opportunities</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {projectMatches.slice(0, 3).map((match: any) => (
                      <div key={match.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{match.projectTitle}</h4>
                          <p className="text-sm text-muted-foreground">
                            Match Score: {match.matchScore}%
                          </p>
                        </div>
                        <Badge variant={match.status === 'pending' ? 'default' : 'secondary'}>
                          {match.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Performance Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {analytics ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Profile Views</span>
                      <span className="font-bold">{analytics.profileViews}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Project Inquiries</span>
                      <span className="font-bold">{analytics.inquiries}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm">Bookings</span>
                      <span className="font-bold">{analytics.bookings}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Total Revenue</span>
                      <span className="font-bold text-green-600">${analytics.revenue}</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No analytics data available</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Social Media Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5" />
                Social Media Accounts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {socialAccounts.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">No social accounts connected</p>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Connect Social Account
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {socialAccounts.map((account: SocialAccount) => (
                    <div key={account.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <Badge variant="outline" className="capitalize">
                          {account.platform}
                        </Badge>
                        {account.verified && (
                          <Badge variant="secondary" className="text-xs">
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium">@{account.username}</p>
                      <p className="text-sm text-muted-foreground">
                        {account.followers.toLocaleString()} followers
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {account.engagementRate}% engagement
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Project Opportunities</h2>
            <div className="flex gap-2">
              <Badge variant="outline">{pendingMatches.length} Pending</Badge>
              <Badge variant="secondary">{acceptedMatches.length} Active</Badge>
            </div>
          </div>

          {projectMatches.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No Project Matches Yet</h3>
                <p className="text-muted-foreground mb-6">
                  Complete your profile and connect social accounts to start receiving project opportunities
                </p>
                <Button>Complete Profile</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {projectMatches.map((match: any) => (
                <Card key={match.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{match.projectTitle}</h3>
                          <Badge variant={match.status === 'pending' ? 'default' : 'secondary'}>
                            {match.status}
                          </Badge>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500" />
                            <span className="text-sm font-medium">{match.matchScore}% match</span>
                          </div>
                        </div>
                        <p className="text-muted-foreground mb-4">{match.projectDescription}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Budget: ${match.budget}</span>
                          <span>Deadline: {match.deadline}</span>
                          <span>Location: {match.location}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                        {match.status === 'pending' && (
                          <Button size="sm">
                            Respond
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="packages" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Content Packages</h2>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Package
            </Button>
          </div>

          {contentPackages.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No Content Packages</h3>
                <p className="text-muted-foreground mb-6">
                  Create content packages to showcase your services and pricing to potential clients
                </p>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Package
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {contentPackages.map((pkg: ContentPackage) => (
                <Card key={pkg.id} className={!pkg.isActive ? 'opacity-60' : ''}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{pkg.title}</CardTitle>
                        <CardDescription className="capitalize">
                          {pkg.packageType} Package
                        </CardDescription>
                      </div>
                      <Badge variant={pkg.isActive ? 'default' : 'secondary'}>
                        {pkg.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {pkg.description}
                    </p>
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-sm">
                        <span>Price:</span>
                        <span className="font-semibold">${pkg.price}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Turnaround:</span>
                        <span>{pkg.turnaroundDays} days</span>
                      </div>
                    </div>
                    <div className="mb-4">
                      <p className="text-sm font-medium mb-2">Platforms:</p>
                      <div className="flex flex-wrap gap-1">
                        {pkg.platforms.map((platform: string) => (
                          <Badge key={platform} variant="outline" className="text-xs">
                            {platform}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Analytics & Performance</h2>
            <select 
              value={selectedPeriod} 
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="border rounded-md px-3 py-2"
            >
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
              <option value="90days">Last 90 days</option>
              <option value="12months">Last 12 months</option>
            </select>
          </div>

          {analytics ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Profile Views
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{analytics.profileViews}</div>
                  <p className="text-sm text-muted-foreground">
                    People viewed your profile
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Inquiries
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{analytics.inquiries}</div>
                  <p className="text-sm text-muted-foreground">
                    Project inquiries received
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Revenue
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2 text-green-600">
                    ${analytics.revenue}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Total earnings this period
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Bookings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{analytics.bookings}</div>
                  <p className="text-sm text-muted-foreground">
                    Projects completed
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Engagement
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{analytics.totalEngagement}</div>
                  <p className="text-sm text-muted-foreground">
                    Total social engagement
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Content Views
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-2">{analytics.totalViews}</div>
                  <p className="text-sm text-muted-foreground">
                    Total content views
                  </p>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <BarChart3 className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No Analytics Data</h3>
                <p className="text-muted-foreground">
                  Connect your social accounts to start tracking analytics
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="profile" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">Profile Settings</h2>
            <Button>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Display Name</label>
                  <p className="text-base">{profile.displayName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Location</label>
                  <p className="text-base">{profile.location}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Experience Level</label>
                  <p className="text-base capitalize">{profile.experienceLevel}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Primary Platform</label>
                  <p className="text-base capitalize">{profile.primaryPlatform}</p>
                </div>
                {profile.website && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Website</label>
                    <p className="text-base">
                      <a href={profile.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        {profile.website}
                      </a>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Work Preferences</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Budget Range</label>
                  <p className="text-base">${profile.minBudget} - ${profile.maxBudget}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Availability</label>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${profile.availableForWork ? 'bg-green-500' : 'bg-red-500'}`} />
                    <span>{profile.availableForWork ? 'Available for Work' : 'Not Available'}</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Content Niches</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {profile.contentNiche.map((niche: string) => (
                      <Badge key={niche} variant="secondary">{niche}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Bio</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-base leading-relaxed">{profile.bio}</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}