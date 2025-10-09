import { useAuth } from "@/lib/auth";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Briefcase, 
  MessageSquare, 
  Star, 
  TrendingUp,
  Calendar,
  Play,
  Edit,
  Check,
  X,
  Video,
  Plus,
  Eye,
  Shield
} from "lucide-react";
import { Link } from "wouter";

export default function DirectorDashboard() {
  const { user } = useAuth();
  
  // Set up BoldSign redirect handling for director dashboard
  useBoldSignHandler({
    enableRedirectHandling: true
  });

  // Fetch director profile
  const { data: directorProfile, error: profileError } = useQuery({
    queryKey: [`/api/directors/profile/${user?.id}`],
    enabled: !!user?.id,
  });

  // Fetch director portfolio
  const { data: portfolioItems } = useQuery({
    queryKey: [`/api/directors/${(directorProfile as any)?.id}/portfolio`],
    enabled: !!(directorProfile as any)?.id,
  });

  // Profile completion checks - properly type the responses
  const safeProfile = (directorProfile as any) || {};
  const safePortfolio = Array.isArray((portfolioItems as any)?.portfolioItems) 
    ? (portfolioItems as any).portfolioItems 
    : [];
  
  const hasLocation = !!(safeProfile.homeBaseCity || safeProfile.homeBaseCountry || safeProfile.location);
  const profileComplete = safeProfile.bio && hasLocation && safeProfile.experienceLevel && safeProfile.dayRate;
  const portfolioComplete = safePortfolio.length >= 3;
  const agreementComplete = safeProfile.agreementAccepted;
  const identityVerified = safeProfile.personaStatus === 'approved';

  // Show error state if profile fetch failed
  if (profileError) {
    console.error('Director profile fetch error:', profileError);
  }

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
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name || "Director"}!
          </h1>
          <p className="text-gray-600 mt-2">
            Here's what's happening with your projects and profile.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Projects</p>
                  <p className="text-2xl font-bold text-gray-900">3</p>
                </div>
                <Briefcase className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Messages</p>
                  <p className="text-2xl font-bold text-gray-900">7</p>
                </div>
                <MessageSquare className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Profile Views</p>
                  <p className="text-2xl font-bold text-gray-900">24</p>
                </div>
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Rating</p>
                  <p className="text-2xl font-bold text-gray-900">4.8</p>
                </div>
                <Star className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile Status */}
          <div className="lg:col-span-1">
            <Card className="mb-6">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Video className="w-5 h-5 mr-2" />
                  Profile Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <StatusCheck 
                  label="Profile Complete" 
                  complete={profileComplete}
                  description={profileComplete ? "All required fields filled" : "Missing bio, location, experience, or rate"}
                  actionHref="/director/profile/edit"
                  actionText="Edit Profile"
                />
                <StatusCheck 
                  label="Portfolio Ready" 
                  complete={portfolioComplete}
                  description={portfolioComplete ? `${safePortfolio.length} items` : "Need at least 3 portfolio items"}
                  actionHref="/director/portfolio/add"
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
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/director/portfolio">
                  <Button variant="outline" className="w-full justify-start">
                    <Eye className="w-4 h-4 mr-2" />
                    View Portfolio
                  </Button>
                </Link>
                <Link href="/director/portfolio/add">
                  <Button variant="outline" className="w-full justify-start">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Work
                  </Button>
                </Link>
                <Link href="/director/profile/edit">
                  <Button variant="outline" className="w-full justify-start">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Recent Projects */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Recent Project Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900">Nike Air Campaign</h4>
                      <p className="text-sm text-gray-600">Client interested in your profile</p>
                    </div>
                    <Badge variant="secondary">New</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900">Tesla Model Y Commercial</h4>
                      <p className="text-sm text-gray-600">Treatment submitted</p>
                    </div>
                    <Badge variant="outline">In Review</Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900">Apple iPhone 16 Launch</h4>
                      <p className="text-sm text-gray-600">Project completed</p>
                    </div>
                    <Badge variant="default" className="bg-green-100 text-green-800">Completed</Badge>
                  </div>
                </div>
                
                <div className="mt-6">
                  <Button variant="outline" className="w-full">
                    View All Projects
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Profile Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Profile Completion</span>
                    <span className="text-sm font-medium">85%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: '85%' }}></div>
                  </div>
                  <Link href="/director-profile-edit">
                    <Button variant="outline" size="sm" className="w-full">
                      <Edit className="h-4 w-4 mr-2" />
                      Complete Profile
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Link href="/director/profile">
                    <Button variant="outline" className="w-full justify-start">
                      <User className="h-4 w-4 mr-2" />
                      View Public Profile
                    </Button>
                  </Link>
                  
                  <Link href="/messages">
                    <Button variant="outline" className="w-full justify-start">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Check Messages
                    </Button>
                  </Link>
                  
                  <Link href="/director/availability">
                    <Button variant="outline" className="w-full justify-start">
                      <Calendar className="h-4 w-4 mr-2" />
                      Update Availability
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}