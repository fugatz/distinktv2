import React, { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link } from 'wouter';
import { motion } from 'framer-motion';
import { 
  Scissors, 
  User, 
  Briefcase, 
  Settings, 
  FileText,
  PlusCircle,
  Eye,
  MessageSquare,
  Calendar,
  TrendingUp,
  Film,
  CheckCircle,
  Edit,
  Check,
  X,
  Plus,
  Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import EditorLayout from '@/components/editor/layout';
import { EditorAgreementBanner } from '@/components/editor/editor-agreement-banner';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';

const EditorDashboard: React.FC = () => {
  const { user } = useAuth();

  // Fetch editor profile
  const { data: editorProfile, isLoading, error, refetch: refetchProfile } = useQuery<any>({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id,
    retry: false
  });

  // Fetch editor questionnaire completion status
  const { data: questionnaireData, refetch: refetchQuestionnaire } = useQuery({
    queryKey: [`/api/users/${user?.id}/questionnaire`],
    enabled: !!user && user.role === "editor",
  });

  // Auto-complete questionnaire when profile is sufficiently complete
  const autoCompleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/users/${user?.id}/questionnaire/complete`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to complete questionnaire');
      }
      return response.json();
    },
    onSuccess: () => {
      console.log('Editor questionnaire auto-completed successfully');
      refetchQuestionnaire();
      refetchProfile();
    },
    onError: (error) => {
      console.error('Failed to auto-complete editor questionnaire:', error);
    }
  });

  // Check if profile is sufficiently complete to auto-complete questionnaire
  useEffect(() => {
    if (editorProfile && user && user.role === 'editor' && !editorProfile.questionnaireCompleted) {
      const profile = editorProfile;
      
      // Check if basic profile fields are complete (simplified completion check)
      const hasLocation = !!(profile.homeBaseCity || profile.homeBaseCountry || profile.location);
      const hasBasicInfo = profile.bio && hasLocation && profile.experienceLevel;
      const hasPortfolio = profile.portfolioUrls && profile.portfolioUrls.length > 0;
      const hasSkills = profile.softwareProficiency && Object.keys(profile.softwareProficiency).length > 0;
      
      if (hasBasicInfo && (hasPortfolio || hasSkills)) {
        console.log('Editor profile sufficiently complete, auto-completing questionnaire...');
        autoCompleteMutation.mutate();
      }
    }
  }, [editorProfile, user, autoCompleteMutation]);
  
  // Debug logging
  console.log('🔍 Editor Dashboard Debug:', {
    user: user,
    userId: user?.id,
    editorProfile: editorProfile,
    isLoading: isLoading,
    error: error,
    queryEnabled: !!user?.id
  });

  // Fetch portfolio items
  const { data: portfolioItems } = useQuery<any>({
    queryKey: [`/api/editors/${editorProfile?.id}/portfolio`],
    enabled: !!user?.id && !!editorProfile?.id,
  });

  // Fetch recent projects/opportunities
  const { data: recentProjects } = useQuery<any>({
    queryKey: [`/api/editors/${editorProfile?.id}/projects/recent`],
    enabled: !!user?.id && !!editorProfile?.id,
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

  // Handle authentication or profile errors
  if (error || !editorProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center p-8">
          <div className="mb-6">
            <Scissors className="h-16 w-16 text-[#6A8D8D] mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-[#2C5530] mb-2">Editor Profile Setup Required</h2>
            <p className="text-[#6A8D8D] mb-6">
              {error?.message?.includes('Authentication') ? 
                'Please log in again to continue.' : 
                'Your editor profile needs to be created to access the dashboard.'
              }
            </p>
          </div>
          <div className="space-x-4">
            <Button asChild className="bg-[#6A8D8D] hover:bg-[#5A7D7D]">
              <Link href="/login">Log In Again</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/editor/onboarding">Complete Profile</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate completion based on fields actually shown in the UI
  const calculateEditorProfileCompletion = (profile: any) => {
    if (!profile) return 0;
    
    // Core required fields that are displayed in the UI
    const coreFields = [
      'bio',
      'location', 
      'experienceLevel',
      'editingStyle',
      'availableForWork' // Boolean, should always be set
    ];
    
    // Optional but important fields shown in UI
    const optionalFields = [
      'website',
      'dayRate',
      'softwareProficiency', // Object/JSON field
      'hardwareSetup',
      'remoteCapable' // Boolean
    ];
    
    let completedCount = 0;
    let totalCount = coreFields.length + optionalFields.length + 1; // +1 for capabilities group
    
    // Check core fields
    coreFields.forEach(field => {
      const value = profile[field];
      if (field === 'availableForWork') {
        // Boolean field - should always be set (true or false)
        if (typeof value === 'boolean') completedCount++;
      } else {
        // String fields - check for non-empty values
        if (value && value.toString().trim() !== '') completedCount++;
      }
    });
    
    // Check optional fields  
    optionalFields.forEach(field => {
      const value = profile[field];
      if (field === 'softwareProficiency') {
        // Object field - check if it has any keys
        if (value && typeof value === 'object' && Object.keys(value).length > 0) {
          completedCount++;
        }
      } else if (field === 'remoteCapable') {
        // Boolean field - always count as complete since it has default value
        if (typeof value === 'boolean') completedCount++;
      } else if (field === 'dayRate') {
        // Numeric field
        if (value && (typeof value === 'number' || !isNaN(parseInt(value)))) {
          completedCount++;
        }
      } else {
        // String fields
        if (value && value.toString().trim() !== '') completedCount++;
      }
    });
    
    // Check capabilities as a group - complete if ANY 1+ capability is true
    const hasAnyCapability = profile.colorGradingCapable || 
                            profile.motionGraphicsCapable || 
                            profile.soundDesignCapable;
    if (hasAnyCapability) completedCount++;
    
    return Math.round((completedCount / totalCount) * 100);
  };

  const profileCompletion = editorProfile ? calculateEditorProfileCompletion(editorProfile) : 0;
  
  // Debug the completion calculation
  console.log('🔍 Editor Profile Completion Debug:', {
    profile: editorProfile,
    completion: profileCompletion,
    fields: editorProfile ? {
      bio: !!editorProfile.bio,
      location: !!editorProfile.location,
      experienceLevel: !!editorProfile.experienceLevel,
      // specialties debug removed - field not used
      editingStyle: !!editorProfile.editingStyle,
      availableForWork: typeof editorProfile.availableForWork,
      website: !!editorProfile.website,
      dayRate: !!editorProfile.dayRate,
      softwareProficiency: editorProfile.softwareProficiency ? Object.keys(editorProfile.softwareProficiency).length : 'null',
      colorGradingCapable: typeof editorProfile.colorGradingCapable,
      motionGraphicsCapable: typeof editorProfile.motionGraphicsCapable,
      soundDesignCapable: typeof editorProfile.soundDesignCapable,
      hardwareSetup: !!editorProfile.hardwareSetup,
      remoteCapable: typeof editorProfile.remoteCapable,
    } : null
  });

  // Profile completion checks (FIXED: Use director pattern with camelCase field names)
  const safeProfile = editorProfile || {};
  const safePortfolio = Array.isArray((portfolioItems as any)?.portfolioItems) 
    ? (portfolioItems as any).portfolioItems 
    : [];
  
  // Debug portfolio data
  console.log('🔍 Portfolio Debug:', {
    portfolioItems,
    safePortfolio,
    portfolioLength: safePortfolio.length,
    portfolioQuery: `/api/editors/${editorProfile?.id}/portfolio`,
    editorProfileId: editorProfile?.id
  });
  
  // Use camelCase field names (as returned by Drizzle ORM) and structured location fields
  const hasLocation = !!(safeProfile.homeBaseCity || safeProfile.homeBaseCountry || safeProfile.location);
  const profileComplete = safeProfile.bio && hasLocation && safeProfile.experienceLevel && safeProfile.dayRate;
  const portfolioComplete = safePortfolio.length >= 3;
  const agreementComplete = safeProfile.agreementAccepted;
  const identityVerified = safeProfile.personaStatus === 'approved';
  
  // Debug status checks
  console.log('🔍 Status Check Debug:', {
    profileComplete,
    portfolioComplete,
    agreementComplete,
    profileData: {
      bio: !!safeProfile.bio,
      location: !!safeProfile.location,
      experienceLevel: !!safeProfile.experienceLevel, // camelCase (as returned by Drizzle)
      dayRate: !!safeProfile.dayRate // camelCase (as returned by Drizzle)
    }
  });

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
    <EditorLayout title="Dashboard">
      <div className="container mx-auto px-4 py-8">
        {/* Agreement Banner */}
        {editorProfile?.id && (
          <EditorAgreementBanner editorId={editorProfile.id} />
        )}

        {/* Profile Status Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center">
                  <Scissors className="w-5 h-5 mr-2" />
                  Profile Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <StatusCheck 
                  label="Profile Complete" 
                  complete={profileComplete}
                  description={profileComplete ? "All required fields filled" : "Missing bio, location, experience, or rate"}
                  actionHref={`/editor/profile/${editorProfile?.id}/edit`}
                  actionText="Edit Profile"
                />
                <StatusCheck 
                  label="Portfolio Ready" 
                  complete={portfolioComplete}
                  description={portfolioComplete ? `${safePortfolio.length} items` : "Need at least 3 portfolio items"}
                  actionHref="/editor/portfolio"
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
          </div>
          <div className="lg:col-span-2">
            {/* Placeholder for other content */}
          </div>
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#2C5530] mb-2">
                Welcome back, {user?.name || 'Editor'}
              </h1>
              <p className="text-[#6A8D8D] text-lg">
                Your creative editing dashboard
              </p>
            </div>

          </div>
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
                    <Scissors className="w-5 h-5 mr-2" />
                    Profile Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Profile Completion */}
                  <div className="space-y-2">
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
                  </div>
                  
                  <Separator />
                  
                  {/* Profile Details */}
                  <div className="space-y-4">
                    {/* Specialties section removed - no input field exists for this field */}
                    
                    {/* Experience Level */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">Experience</span>
                      <span className="text-sm text-[#6A8D8D] font-medium capitalize">
                        {editorProfile?.experienceLevel || 'Not specified'}
                      </span>
                    </div>
                    
                    {/* Location */}
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">Location</span>
                      <span className="text-sm text-[#6A8D8D] font-medium">
                        {editorProfile?.location || 'Not specified'}
                      </span>
                    </div>
                  </div>

                  <Button asChild variant="outline" className="w-full mt-4">
                    <Link href={`/editor/profile/${editorProfile?.id}/edit`}>
                      <Settings className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            {/* Profile Image Upload */}
            {editorProfile && editorProfile.id && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
              >
                <ProfileImageUpload
                  talentType="editor"
                  talentId={editorProfile.id}
                  talentName={user?.name || 'Editor'}
                  currentImageUrl={user?.profileImageUrl}
                  onImageUpdated={(newUrl) => {
                    console.log('🖼️ Editor profile image updated:', newUrl);
                    // Force reload to update sidebar and all profile displays
                    window.location.reload();
                  }}
                />
              </motion.div>
            )}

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
                        {safePortfolio?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Portfolio Items</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#6A8D8D]">
                        {recentProjects?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Active Projects</div>
                    </div>
                  </div>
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
                        {safePortfolio?.length || 0}
                      </div>
                      <div className="text-xs text-gray-600">Portfolio Items</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#6A8D8D]">
                        {recentProjects?.length || 0}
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
                      <Film className="w-5 h-5 mr-2" />
                      Your Portfolio
                    </CardTitle>
                    <CardDescription>
                      Showcase your best editing work
                    </CardDescription>
                  </div>
                  <Button asChild>
                    <Link href="/editor/portfolio">
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Add Work
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {safePortfolio && safePortfolio.length > 0 ? (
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
                              <Link href={`/editor/portfolio/${item.id}`}>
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
                      <Scissors className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No portfolio items yet</h3>
                      <p className="text-gray-600">Start building your portfolio to attract clients</p>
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
                    Projects matching your editing skills
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recentProjects && recentProjects.length > 0 ? (
                    <div className="space-y-4">
                      {recentProjects.slice(0, 3).map((project: any) => (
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
    </EditorLayout>
  );
};

export default EditorDashboard;