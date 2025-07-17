import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { 
  Camera, 
  Briefcase, 
  Settings, 
  FileText,
  PlusCircle,
  Eye,
  MessageSquare,
  Calendar,
  TrendingUp,
  Image,
  CheckCircle,
  Edit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import PhotographerLayout from '@/components/photographer/layout';
import { PhotographerAgreementBanner } from '@/components/photographer/photographer-agreement-banner';

const PhotographerDashboard: React.FC = () => {
  const { user } = useAuth();

  // First, fetch photographer profile by user ID
  const { data: photographerProfile, isLoading, refetch: refetchProfile } = useQuery({
    queryKey: [`/api/photographers/profile/${user?.id}`],
    enabled: !!user?.id,
  });

  const photographerId = photographerProfile?.id;

  // Fetch photographer questionnaire completion status
  const { data: questionnaireData, refetch: refetchQuestionnaire } = useQuery({
    queryKey: [`/api/users/${user?.id}/questionnaire`],
    enabled: !!user && user.role === "photographer",
  });

  // Auto-complete questionnaire when profile is sufficiently complete
  const autoCompleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/users/${user?.id}/questionnaire/complete`, {});
    },
    onSuccess: (data) => {
      console.log('Photographer questionnaire auto-completed successfully:', data);
      refetchQuestionnaire();
      refetchProfile();
    },
    onError: (error) => {
      console.error('Failed to auto-complete photographer questionnaire:', error);
    }
  });

  // Check if profile is sufficiently complete to auto-complete questionnaire
  useEffect(() => {
    if (photographerProfile && user && user.role === 'photographer' && !photographerProfile.questionnaireCompleted && !autoCompleteMutation.isPending) {
      const profile = photographerProfile;
      
      // Check if basic profile fields are complete (simplified completion check)
      const hasBasicInfo = profile.bio && profile.location && profile.experienceLevel;
      const hasPortfolio = profile.portfolioUrls && profile.portfolioUrls.length > 0;
      const hasSpecialty = profile.specialty && profile.specialty.length > 0;
      
      if (hasBasicInfo && (hasPortfolio || hasSpecialty)) {
        console.log('Photographer profile sufficiently complete, auto-completing questionnaire...');
        autoCompleteMutation.mutate();
      }
    }
  }, [photographerProfile, user]);

  // Fetch portfolio items using photographer profile ID
  const { data: portfolioItems } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/portfolio`],
    enabled: !!photographerId,
  });

  // Fetch recent projects/opportunities
  const { data: recentProjects } = useQuery({
    queryKey: ['/api/projects', { role: 'photographer' }],
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#6A8D8D] mx-auto"></div>
          <p className="mt-4 text-[#6A8D8D] font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const profileCompletion = photographerProfile ? 
    (() => {
      const profile = photographerProfile;
      const essentialFields = [
        'bio',
        'location', 
        'experienceLevel',
        'specialty',
        'dayRate',
        'availableForWork',
        'website',
        'portfolioWebsite',
        'locationStrategy',
        'homeBaseCountry',
        'homeBaseCity',
        'preferredCountries',
        'studioAccess',
        'postProductionCapable'
      ];
      
      const completedFields = essentialFields.filter(field => {
        const value = profile[field];
        if (Array.isArray(value)) {
          return value.length > 0;
        }
        return value !== null && value !== undefined && value !== '';
      });
      
      return Math.round((completedFields.length / essentialFields.length) * 100);
    })() : 0;

  // Safe data access with proper typing
  const safeProfile = photographerProfile || {};
  const safePortfolio = Array.isArray(portfolioItems?.portfolioItems) ? portfolioItems.portfolioItems : 
                        Array.isArray(portfolioItems) ? portfolioItems : [];
  const safeProjects = Array.isArray(recentProjects) ? recentProjects : [];

  return (
    <PhotographerLayout title="Dashboard">
      <div className="container mx-auto px-4 py-8">
        {/* Agreement Banner */}
        {photographerId && (
          <PhotographerAgreementBanner photographerId={photographerId} />
        )}

        {/* Questionnaire Completion Cards */}
        {!photographerProfile?.questionnaireCompleted && (
          <Card className="bg-muted/50 border-dashed mb-8">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 p-3 rounded-full">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">Complete Your Photographer Profile</h3>
                  <p className="text-sm text-muted-foreground">
                    Complete your profile information to help us match you with the right projects. Photographers with complete profiles are more likely to be shortlisted.
                  </p>
                </div>
                <Button variant="default" size="sm" asChild>
                  <Link href="/photographer/profile-edit">
                    Complete Profile
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {photographerProfile?.questionnaireCompleted && (
          <Card className="bg-green-50 border-green-200 mb-8">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="bg-green-100 p-3 rounded-full">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">Photographer Profile Complete</h3>
                  <p className="text-sm text-muted-foreground">
                    Your profile is complete and ready for matching. You can edit your profile information at any time to keep it current.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/photographer/profile-edit">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#2C5530] mb-2">
                Welcome back, {user?.name || 'Photographer'}
              </h1>
              <p className="text-[#6A8D8D] text-lg">
                Your creative photography dashboard
              </p>
            </div>
          </div>
        </motion.div>

        {/* Portfolio Quick Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <Card className="bg-gradient-to-r from-[#E8F4F8] to-[#D1E7DD] border-[#6A8D8D]/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="bg-[#6A8D8D]/10 p-3 rounded-full">
                    <Image className="h-6 w-6 text-[#6A8D8D]" />
                  </div>
                  <div>
                    <h3 className="font-medium text-[#2C5530]">
                      Portfolio Status: {Array.isArray(safePortfolio) && safePortfolio.length > 0 ? `${safePortfolio.length} items` : 'Empty'}
                    </h3>
                    <p className="text-sm text-[#6A8D8D]">
                      {Array.isArray(safePortfolio) && safePortfolio.length > 0 
                        ? `You have ${safePortfolio.length} portfolio item${safePortfolio.length !== 1 ? 's' : ''} showcasing your work`
                        : 'Start building your portfolio to attract clients and showcase your photography skills'
                      }
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href="/photographer/portfolio">
                      <Eye className="w-4 h-4 mr-2" />
                      View Portfolio
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/photographer/portfolio/${photographerId}/add`}>
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Add Work
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Profile & Stats */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Overview */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center text-[#2C5530]">
                    <Camera className="w-5 h-5 mr-2" />
                    Profile Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#6A8D8D]">Profile Completion</span>
                    <Badge variant={profileCompletion > 80 ? "default" : "secondary"}>
                      {profileCompletion}%
                    </Badge>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-[#6A8D8D] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${profileCompletion}%` }}
                    ></div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Specialty</span>
                      <span className="text-sm font-medium">
                        {(safeProfile as any)?.specialty ? (Array.isArray((safeProfile as any).specialty) ? (safeProfile as any).specialty.join(', ') : (safeProfile as any).specialty) : 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Experience</span>
                      <span className="text-sm font-medium">
                        {(safeProfile as any)?.experienceLevel || 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Location</span>
                      <span className="text-sm font-medium">
                        {(safeProfile as any)?.location || 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Day Rate</span>
                      <span className="text-sm font-medium">
                        {(safeProfile as any)?.dayRate ? `$${(safeProfile as any).dayRate}` : 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Studio Access</span>
                      <span className="text-sm font-medium">
                        {(safeProfile as any)?.studioAccess ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>

                  <Button asChild variant="outline" className="w-full">
                    <Link href="/photographer/profile-edit">
                      <Settings className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center text-[#2C5530]">
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#6A8D8D]">
                        {Array.isArray(safePortfolio) ? safePortfolio.length : 0}
                      </div>
                      <div className="text-xs text-gray-600">Portfolio Items</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#6A8D8D]">
                        {Array.isArray(safeProjects) ? safeProjects.length : 0}
                      </div>
                      <div className="text-xs text-gray-600">Active Projects</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Right Column - Portfolio & Projects */}
          <div className="lg:col-span-2 space-y-6">
            {/* Portfolio Management */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center text-[#2C5530]">
                      <Briefcase className="w-5 h-5 mr-2" />
                      Your Portfolio
                    </CardTitle>
                    <CardDescription>
                      Showcase your best photography work
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild>
                      <Link href="/photographer/portfolio">
                        <Eye className="w-4 h-4 mr-2" />
                        View Portfolio
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href={`/photographer/portfolio/${photographerId}/add`}>
                        <PlusCircle className="w-4 h-4 mr-2" />
                        Add Work
                      </Link>
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {Array.isArray(safePortfolio) && safePortfolio.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {safePortfolio.slice(0, 4).map((item: any) => (
                        <div key={item.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-[#2C5530]">{item.title}</h4>
                            <Badge variant="outline">{item.category}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                          <div className="flex items-center space-x-2">
                            <Button size="sm" variant="outline" asChild>
                              <Link href={`/photographer/portfolio/${item.id}`}>
                                <Eye className="w-3 h-3 mr-1" />
                                View
                              </Link>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No portfolio items yet</h3>
                      <p className="text-gray-600 mb-4">Start building your portfolio to attract clients and showcase your work</p>
                      <div className="flex justify-center gap-2">
                        <Button asChild>
                          <Link href={`/photographer/portfolio/${photographerId}/add`}>
                            <PlusCircle className="w-4 h-4 mr-2" />
                            Add Your First Work
                          </Link>
                        </Button>
                        <Button asChild variant="outline">
                          <Link href="/photographer/portfolio">
                            <Eye className="w-4 h-4 mr-2" />
                            View Portfolio
                          </Link>
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Opportunities */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-[#2C5530]">
                    <MessageSquare className="w-5 h-5 mr-2" />
                    Recent Opportunities
                  </CardTitle>
                  <CardDescription>
                    Projects matching your photography skills
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {Array.isArray(safeProjects) && safeProjects.length > 0 ? (
                    <div className="space-y-4">
                      {safeProjects.slice(0, 3).map((project: any) => (
                        <div key={project.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-[#2C5530]">{project.title}</h4>
                            <Badge variant="outline">{project.status}</Badge>
                          </div>
                          <p className="text-sm text-gray-600 mb-3">{project.description}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">
                              {project.location && `📍 ${project.location}`}
                            </span>
                            <Button size="sm" variant="outline">
                              <Eye className="w-3 h-3 mr-1" />
                              View Details
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No opportunities yet</h3>
                      <p className="text-gray-600">Complete your profile to start receiving project matches</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </PhotographerLayout>
  );
};

export default PhotographerDashboard;