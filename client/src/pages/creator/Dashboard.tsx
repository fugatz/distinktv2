import React from 'react';
import { Link } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  Package, 
  Users, 
  DollarSign,
  Calendar,
  Bell,
  Star,
  MessageCircle,
  FileText,
  Plus,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle,
  BarChart3,
  Settings,
  PieChart,
  Check,
  X,
  Eye,
  Edit,
  Shield
} from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { formatNumber, formatPrice, formatDate } from '@/lib/utils';
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import CreatorLayout from '@/components/creator/layout';
import { CreatorAgreementBanner } from '@/components/creator/creator-agreement-banner';

interface DashboardData {
  profile: any;
  metrics: {
    totalFollowers: number;
    avgEngagementRate: string;
    completedDeals: number;
    totalEarnings: number;
    activeProjects: number;
    pendingInvites: number;
  };
  recentActivity: any[];
  upcomingDeadlines: any[];
  topContent: any[];
  notifications: any[];
}

export function CreatorDashboard() {
  const { user } = useAuth();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/creators/dashboard'],
    queryFn: () => apiRequest('GET', '/api/creators/dashboard')
  });

  if (isLoading) {
    return (
      <CreatorLayout title="Dashboard">
        <div className="max-w-7xl mx-auto p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  if (error || !data) {
    return (
      <CreatorLayout title="Dashboard">
        <div className="max-w-7xl mx-auto p-6">
          <Card>
            <CardHeader>
              <CardTitle>Welcome to Your Creator Dashboard</CardTitle>
              <CardDescription>
                Complete your profile setup to get started with brand collaborations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Complete your creator profile to unlock dashboard features.
                    <Link href="/creator/onboarding" className="font-medium underline ml-1">
                      Start onboarding
                    </Link>
                  </AlertDescription>
                </Alert>
                <Button asChild>
                  <Link href="/creator/onboarding">
                    Complete Profile Setup
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </CreatorLayout>
    );
  }

  const { profile, metrics, recentActivity, upcomingDeadlines, topContent, notifications } = data;

  // Check if profile needs completion
  const profileIncomplete = (profile?.profileCompleteness || 0) < 80;
  const noPackages = !profile?.hasPackages;
  const noPortfolio = !profile?.hasPortfolio;

  // Profile completion checks
  const safeProfile = profile || {};
  const hasLocation = !!(safeProfile.homeBaseCity || safeProfile.homeBaseCountry || safeProfile.location);
  const profileComplete = safeProfile.displayName && safeProfile.bio && hasLocation && safeProfile.website;
  const portfolioComplete = safeProfile.hasPortfolio && topContent?.length >= 3;
  const agreementComplete = safeProfile.agreementAccepted;
  const identityVerified = safeProfile.personaStatus === 'approved';

  const StatusCheck = ({ label, complete, description, actionHref, actionText }: { 
    label: string; 
    complete: boolean; 
    description: string; 
    actionHref?: string; 
    actionText?: string;
  }) => (
    <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
      <div className={`w-5 h-5 rounded-full flex items-center justify-center ${complete ? 'bg-green-500' : 'bg-red-500'}`}>
        {complete ? <Check className="w-3 h-3 text-white" /> : <X className="w-3 h-3 text-white" />}
      </div>
      <div className="flex-1">
        <div className="font-medium text-sm">{label}</div>
        <div className="text-xs text-gray-600">{description}</div>
        {!complete && actionHref && actionText && (
          <Link href={actionHref}>
            <Button variant="link" size="sm" className="h-auto p-0 text-xs text-blue-600 hover:text-blue-800">
              {actionText} →
            </Button>
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <CreatorLayout title="Dashboard">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Agreement Banner */}
      {profile?.id && (
        <CreatorAgreementBanner creatorId={profile.id} />
      )}

      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome back, {profile?.displayName || user?.name}!</h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening with your creator account
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button variant="outline" asChild>
            <Link href="/creator/analytics">
              <PieChart className="h-4 w-4 mr-2" />
              Analytics
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/creator/packages">
              <Package className="h-4 w-4 mr-2" />
              Packages
            </Link>
          </Button>
          <Button asChild>
            <Link href="/projects/browse">
              Find Projects
            </Link>
          </Button>
        </div>
      </div>

      {/* Profile Status Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center">
                <Star className="w-5 h-5 mr-2" />
                Profile Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <StatusCheck 
                label="Profile Complete" 
                complete={profileComplete}
                description={profileComplete ? "All required fields filled" : "Missing display name, bio, location, or website"}
                actionHref="/creator/profile/edit"
                actionText="Edit Profile"
              />
              <StatusCheck 
                label="Portfolio Ready" 
                complete={portfolioComplete}
                description={portfolioComplete ? `${topContent?.length || 0} items` : "Need at least 3 portfolio items"}
                actionHref="/creator/portfolio"
                actionText="Add Work"
              />
              <StatusCheck 
                label="Agreement Signed" 
                complete={agreementComplete}
                description={agreementComplete ? "Legal agreement completed" : "Agreement signature required"}
                actionHref="#"
                actionText="Sign Agreement"
              />
              <StatusCheck 
                label="Identity Verified" 
                complete={identityVerified}
                description={identityVerified ? "Identity verification approved" : "Verify your identity to build trust"}
                actionHref="/verify-identity"
                actionText="Verify Identity"
              />
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="mt-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link href="/creator/portfolio">
                <Button variant="outline" className="w-full justify-start">
                  <Eye className="w-4 h-4 mr-2" />
                  View Portfolio
                </Button>
              </Link>
              <Link href="/creator/portfolio">
                <Button variant="outline" className="w-full justify-start">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Work
                </Button>
              </Link>
              <Link href="/creator/profile/edit">
                <Button variant="outline" className="w-full justify-start">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              </Link>
              <Link href="/creator/packages">
                <Button variant="outline" className="w-full justify-start">
                  <Package className="w-4 h-4 mr-2" />
                  Packages
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {/* Key Metrics will be moved here */}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Reach
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {formatNumber(metrics?.totalFollowers || 0)}
              </span>
              <span className="text-sm text-green-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                +12%
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">followers across platforms</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Engagement Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {metrics?.avgEngagementRate || '0'}%
              </span>
              <Badge variant="secondary">Above average</Badge>
            </div>
            <p className="text-sm text-gray-500 mt-1">across all content</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Earnings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatPrice(metrics?.totalEarnings || 0)}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {metrics?.completedDeals || 0} completed deals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Active Projects
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-3">
              <span className="text-2xl font-bold">
                {metrics?.activeProjects || 0}
              </span>
              {(metrics?.pendingInvites || 0) > 0 && (
                <Badge variant="default">
                  {metrics?.pendingInvites} invites
                </Badge>
              )}
            </div>
            <Link 
              href="/creator/projects" 
              className="text-sm text-blue-600 hover:underline mt-1 inline-flex items-center"
            >
              View all
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Activity & Deadlines */}
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Deadlines */}
          {upcomingDeadlines?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Upcoming Deadlines</span>
                  <Clock className="h-5 w-5 text-gray-400" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {upcomingDeadlines.map((deadline: any) => (
                    <div key={deadline.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <h4 className="font-medium">{deadline.title}</h4>
                        <p className="text-sm text-gray-500">
                          {deadline.projectName} • {deadline.type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-red-600">
                          {formatDate(deadline.dueDate, 'relative')}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(deadline.dueDate)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest updates and interactions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity?.length > 0 ? (
                  recentActivity.map((activity: any) => (
                    <div key={activity.id} className="flex items-start space-x-3">
                      <div className={`p-2 rounded-full ${
                        activity.type === 'project' ? 'bg-blue-100' :
                        activity.type === 'payment' ? 'bg-green-100' :
                        activity.type === 'message' ? 'bg-purple-100' :
                        'bg-gray-100'
                      }`}>
                        {activity.type === 'project' && <FileText className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'payment' && <DollarSign className="h-4 w-4 text-green-600" />}
                        {activity.type === 'message' && <MessageCircle className="h-4 w-4 text-purple-600" />}
                        {activity.type === 'review' && <Star className="h-4 w-4 text-yellow-600" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm">{activity.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(activity.createdAt, 'relative')}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No recent activity</p>
                    <p className="text-sm">Complete your profile to start getting opportunities</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        </div>

        {/* Right Column - Quick Actions & Top Content */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/creator/profile/edit">
                  <Users className="h-4 w-4 mr-2" />
                  Update Profile
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/creator/packages/new">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Package
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/creator/portfolio">
                  <Star className="h-4 w-4 mr-2" />
                  Manage Portfolio
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/projects/browse">
                  <FileText className="h-4 w-4 mr-2" />
                  Browse Projects
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Top Performing Content */}
          {topContent?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Top Performing Content</CardTitle>
                <CardDescription>Your best content this month</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topContent.slice(0, 3).map((content: any) => (
                    <div key={content.id} className="flex items-center space-x-3">
                      <img
                        src={content.thumbnailUrl}
                        alt={content.title}
                        className="w-12 h-12 rounded object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{content.title}</p>
                        <p className="text-xs text-gray-500">
                          {formatNumber(content.views)} views • {content.engagementRate}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <Button asChild variant="outline" className="w-full mt-4">
                  <Link href="/creator/analytics">
                    View All Analytics
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Profile Completion */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Strength</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Profile Completeness</span>
                  <span className="text-sm font-medium">{profile?.profileCompleteness || 0}%</span>
                </div>
                <Progress value={profile?.profileCompleteness || 0} className="h-2" />
                
                <div className="space-y-2 text-xs">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className={`h-3 w-3 ${profile?.hasBasicInfo ? 'text-green-500' : 'text-gray-300'}`} />
                    <span>Basic information</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className={`h-3 w-3 ${profile?.hasSocialAccounts ? 'text-green-500' : 'text-gray-300'}`} />
                    <span>Social accounts connected</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className={`h-3 w-3 ${profile?.hasPortfolio ? 'text-green-500' : 'text-gray-300'}`} />
                    <span>Portfolio uploaded</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className={`h-3 w-3 ${profile?.hasPackages ? 'text-green-500' : 'text-gray-300'}`} />
                    <span>Service packages created</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </CreatorLayout>
  );
}