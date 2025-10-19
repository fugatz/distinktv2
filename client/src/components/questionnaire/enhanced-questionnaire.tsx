import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, useRoute } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, ArrowRight, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { QuestionnaireUserRole, ROLE_DISPLAY_NAMES } from "@/types/questionnaire";
import { FormStateProvider } from "./form-state-context";

// Import form sections
import BasicInfoForm from "./forms/basic-info-form";
import ProfessionalLinksForm from "./forms/professional-links-form";
import CreativeStyleForm from "./forms/creative-style-form";
import ProjectPreferencesForm from "./forms/project-preferences-form";
import WorkingStyleForm from "./forms/working-style-form";
import AvailabilityForm from "./forms/availability-form";
import CareerDevelopmentForm from "./forms/career-development-form";
import OpenEndedForm from "./forms/open-ended-form";
import IntegrationsForm from "./forms/integrations-form";

interface EnhancedQuestionnaireProps {
  initialRole?: QuestionnaireUserRole;
}

export default function EnhancedQuestionnaire({ initialRole }: EnhancedQuestionnaireProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Get role from props, defaulting to DIRECTOR
  const role = initialRole || QuestionnaireUserRole.DIRECTOR;
  const userId = user?.id;
  
  // State management
  const [activeTab, setActiveTab] = useState("basic-info");
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [directorId, setDirectorId] = useState<number | null>(null);
  const [editorId, setEditorId] = useState<number | null>(null);
  const [photographerId, setPhotographerId] = useState<number | null>(null);
  const [creatorId, setCreatorId] = useState<number | null>(null);

  // Helper function to scroll to top smoothly
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  // Define sections based on role
  const getSectionsForRole = (role: QuestionnaireUserRole) => {
    const baseSections = [
      { id: 'basic-info', label: 'Basic Info', required: true },
      { id: 'professional-links', label: 'Portfolio', required: true },
      { id: 'creative-style', label: 'Creative Style', required: true },
      { id: 'project-preferences', label: 'Projects', required: true },
      { id: 'working-style', label: 'Working Style', required: true },
      { id: 'availability', label: 'Availability', required: true },
      { id: 'career-development', label: 'Career', required: true },
      { id: 'open-ended', label: 'About You', required: true }
    ];

    // Only add integrations section for creators
    if (role === QuestionnaireUserRole.CREATOR) {
      baseSections.push({ id: 'integrations', label: 'Integrations', required: true });
    }
    
    return baseSections;
  };

  const sections = useMemo(() => getSectionsForRole(role), [role]);
  const requiredSections = useMemo(() => sections.filter(s => s.required).map(s => s.id), [sections]);
  
  // Helper function to merge profile data with questionnaire data for pre-population
  const getMergedInitialData = (sectionId: string) => {
    if (!questionnaireData) return undefined;
    
    const profile = questionnaireData.profile;
    
    switch (sectionId) {
      case 'basic-info':
        // Merge basic info from questionnaire and profile
        return {
          ...questionnaireData.basicInfo,
          city: questionnaireData.basicInfo?.city || profile?.homeBaseCity || profile?.location?.split(',')[0]?.trim() || "",
          country: questionnaireData.basicInfo?.country || profile?.homeBaseCountry || profile?.location?.split(',')[1]?.trim() || "",
          // Map experienceLevel correctly - questionnaire uses 'yearsExperience' field
          yearsExperience: questionnaireData.basicInfo?.yearsExperience || profile?.experienceLevel || "",
        };
      
      case 'professional-links':
        // Merge professional links from questionnaire and profile
        return {
          ...questionnaireData.professionalLinks,
          ...questionnaireData?.questionnaire?.professionalLinksData,
          website: questionnaireData.professionalLinks?.website || profile?.website || "",
          portfolio: questionnaireData.professionalLinks?.portfolio || profile?.portfolioUrls?.[0] || "",
        };
      
      case 'working-style':
        // Merge working style data from questionnaire and profile
        return {
          ...questionnaireData.workingStyle,
          ...questionnaireData?.questionnaire?.workingStyleData,
          primaryPlatform: questionnaireData?.questionnaire?.workingStyleData?.primaryPlatform || profile?.primaryPlatform || "",
          contentNiche: questionnaireData?.questionnaire?.workingStyleData?.contentNiche || profile?.contentNiche || [],
          languages: questionnaireData?.questionnaire?.workingStyleData?.languages || profile?.languages || ["English"],
          turnaroundTime: questionnaireData?.questionnaire?.workingStyleData?.turnaroundTime || profile?.turnaroundTime || "",
          responseTime: questionnaireData?.questionnaire?.workingStyleData?.responseTime || profile?.responseTime || "",
        };
      
      case 'project-preferences':
        // Merge project preferences from questionnaire (no profile overlap for this section)
        return questionnaireData.projectPreferences || questionnaireData.projectPreference || questionnaireData?.questionnaire?.projectPreferencesData;
      
      case 'availability':
        // Merge availability from questionnaire and profile
        return {
          ...questionnaireData.availability,
          ...questionnaireData?.questionnaire?.availabilityData,
          locationStrategy: questionnaireData?.questionnaire?.availabilityData?.locationStrategy || profile?.locationStrategy || "anywhere",
          preferredCountries: questionnaireData?.questionnaire?.availabilityData?.preferredCountries || profile?.preferredCountries || [],
          excludedCountries: questionnaireData?.questionnaire?.availabilityData?.excludedCountries || profile?.excludedCountries || [],
          homeBaseCountry: questionnaireData?.questionnaire?.availabilityData?.homeBaseCountry || profile?.homeBaseCountry || "",
          homeBaseCity: questionnaireData?.questionnaire?.availabilityData?.homeBaseCity || profile?.homeBaseCity || "",
          travelWillingness: questionnaireData?.questionnaire?.availabilityData?.travelWillingness || profile?.travelWillingness || "",
        };
      
      default:
        // Return original questionnaire data for other sections
        if (sectionId === 'creative-style') {
          return questionnaireData?.questionnaire?.creativeStyleData || questionnaireData.creativeStyleData || questionnaireData.creativeStyle;
        } else if (sectionId === 'career-development') {
          return questionnaireData.questionnaire?.careerFocusData || questionnaireData.careerFocusData || questionnaireData.careerDevelopment || questionnaireData.careerFocus;
        } else if (sectionId === 'open-ended') {
          return questionnaireData.questionnaire?.openEndedData || questionnaireData.openEndedData || questionnaireData.openEnded;
        }
        return undefined;
    }
  };
  
  // Initialize profile mutation
  const { mutateAsync: initProfile, isPending: isInitializing } = useMutation({
    mutationFn: async () => {
      const endpoint = `/api/users/${userId}/profile/init`;
      const data = await apiRequest("POST", endpoint, { role });
      return data;
    },
  });

  // Get questionnaire data with stabilized query
  const { data: questionnaireData, isLoading, error } = useQuery({
    queryKey: [`/api/questionnaire`, userId, role],
    queryFn: async () => {
      let currentDirectorId = directorId;
      let currentEditorId = editorId;
      let currentPhotographerId = photographerId;
      let currentCreatorId = creatorId;
      
      // Initialize profile first and get profile ID for role-specific profiles
      try {
        const profileData = await initProfile();
        if (role === QuestionnaireUserRole.DIRECTOR && profileData.profile) {
          currentDirectorId = profileData.profile.id;
        } else if (role === QuestionnaireUserRole.EDITOR && profileData.profile) {
          currentEditorId = profileData.profile.id;
        } else if (role === QuestionnaireUserRole.PHOTOGRAPHER && profileData.profile) {
          currentPhotographerId = profileData.profile.id;
        } else if (role === QuestionnaireUserRole.CREATOR && profileData.profile) {
          currentCreatorId = profileData.profile.id;
        }
      } catch (error) {
        console.error("Profile init error:", error);
      }
      
      // Use role-specific endpoint for all roles - prefer simpler current user endpoints
      let endpoint;
      if (role === QuestionnaireUserRole.DIRECTOR) {
        endpoint = currentDirectorId ? `/api/directors/${currentDirectorId}/questionnaire` : `/api/directors/questionnaire/current`;
      } else if (role === QuestionnaireUserRole.EDITOR) {
        endpoint = currentEditorId ? `/api/editors/${currentEditorId}/questionnaire` : `/api/editors/questionnaire/current`;
      } else if (role === QuestionnaireUserRole.PHOTOGRAPHER) {
        endpoint = currentPhotographerId ? `/api/photographers/${currentPhotographerId}/questionnaire` : `/api/photographers/questionnaire/current`;
      } else if (role === QuestionnaireUserRole.CREATOR) {
        endpoint = currentCreatorId ? `/api/creators/${currentCreatorId}/questionnaire` : `/api/creators/questionnaire/current`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire?role=${role}`;
      }
      
      const data = await apiRequest("GET", endpoint);
      
      return data;
    },
    enabled: !!userId,
    staleTime: 10000,  // Keep data fresh for 10 seconds
    refetchOnWindowFocus: false,  // Prevent unnecessary refetches
  });

  // Update profile IDs from questionnaire data
  useEffect(() => {
    if (questionnaireData?.directorId && questionnaireData.directorId !== directorId) {
      setDirectorId(questionnaireData.directorId);
    }
    if (questionnaireData?.editorId && questionnaireData.editorId !== editorId) {
      setEditorId(questionnaireData.editorId);
    }
    if (questionnaireData?.photographerId && questionnaireData.photographerId !== photographerId) {
      setPhotographerId(questionnaireData.photographerId);
    }
    if (questionnaireData?.creatorId && questionnaireData.creatorId !== creatorId) {
      setCreatorId(questionnaireData.creatorId);
    }
  }, [questionnaireData?.directorId, questionnaireData?.editorId, 
      questionnaireData?.photographerId, questionnaireData?.creatorId, 
      directorId, editorId, photographerId, creatorId]);

  // Calculate progress
  useEffect(() => {
    if (questionnaireData) {
      const completed = [];
      
      // If questionnaire is marked as completed, set progress to 100% immediately
      if (questionnaireData.completedAt || questionnaireData.completionPercentage === 100) {
        setCompletedSections(requiredSections);
        setProgress(100);
        return;
      }
      
      // Check each section for completion based on actual data structure
      sections.forEach(section => {
        let isCompleted = false;
        
        switch (section.id) {
          case 'basic-info':
            // Check for any basic info data structure
            isCompleted = !!(
              questionnaireData.basicInfo || 
              questionnaireData.bio ||
              questionnaireData.user?.email ||
              questionnaireData.profile?.bio
            );
            break;
          case 'professional-links':
            // Check for professional links data
            isCompleted = !!(
              questionnaireData.professionalLinks ||
              questionnaireData.professionalLinksData ||
              questionnaireData.questionnaire?.professionalLinksData ||
              questionnaireData.website ||
              questionnaireData.profile?.website
            );
            break;
          case 'creative-style':
            // Check for creative style data - prioritize JSONB data over legacy structure
            isCompleted = !!(
              questionnaireData.questionnaire?.creativeStyleData ||
              questionnaireData.creativeStyleData ||
              questionnaireData.creativeStyle || 
              questionnaireData.creativestyle ||
              questionnaireData.creativeStyleId
            );
            break;
          case 'project-preferences':
            // Check for project preferences data - prioritize JSONB data
            isCompleted = !!(
              questionnaireData.questionnaire?.projectPreferencesData ||
              questionnaireData.projectPreferencesData ||
              questionnaireData.projectPreferences || 
              questionnaireData.projectpreferences ||
              questionnaireData.projectPreferenceId
            );
            break;
          case 'working-style':
            // Check for working style data - prioritize JSONB data
            isCompleted = !!(
              questionnaireData.questionnaire?.workingStyleData ||
              questionnaireData.workingStyleData ||
              questionnaireData.workingStyle || 
              questionnaireData.workingstyle ||
              questionnaireData.workingStyleId
            );
            break;
          case 'availability':
            // Check for availability data - prioritize JSONB data
            isCompleted = !!(
              questionnaireData.questionnaire?.availabilityData ||
              questionnaireData.availabilityData ||
              questionnaireData.availability ||
              questionnaireData.availabilityId
            );
            break;
          case 'career-development':
            // Check for career development data in both JSONB and legacy formats
            isCompleted = !!(
              questionnaireData.questionnaire?.careerFocusData ||
              questionnaireData.careerFocusData ||
              questionnaireData.careerDevelopment || 
              questionnaireData.careerFocus ||
              questionnaireData.careerdevelopment ||
              questionnaireData.careerFocusId
            );
            break;
          case 'open-ended':
            // Check for open-ended responses - prioritize JSONB data
            isCompleted = !!(
              questionnaireData.questionnaire?.openEndedData ||
              questionnaireData.openEndedData ||
              questionnaireData.openEnded || 
              questionnaireData.openended ||
              questionnaireData.openEndedResponseId
            );
            break;
          case 'integrations':
            isCompleted = !!(questionnaireData.integrations && role === QuestionnaireUserRole.CREATOR);
            break;
        }
        
        if (isCompleted) {
          completed.push(section.id);
        }
      });
      
      setCompletedSections(completed);
      
      const requiredCompleted = completed.filter(id => requiredSections.includes(id));
      const progressValue = requiredSections.length > 0 
        ? Math.round((requiredCompleted.length / requiredSections.length) * 100)
        : 0;
      setProgress(progressValue);
    }
  }, [questionnaireData, sections, requiredSections, role]);

  // Section completion handler
  const handleSectionComplete = async (sectionId: string) => {
    if (!completedSections.includes(sectionId)) {
      const newCompleted = [...completedSections, sectionId];
      setCompletedSections(newCompleted);
      
      // Calculate if all required sections are now complete
      const requiredCompleted = newCompleted.filter(id => requiredSections.includes(id));
      const newProgress = requiredSections.length > 0 
        ? Math.round((requiredCompleted.length / requiredSections.length) * 100)
        : 0;
      setProgress(newProgress);
      
      // Auto-advance to next section
      const currentIndex = sections.findIndex(s => s.id === sectionId);
      if (currentIndex < sections.length - 1) {
        setActiveTab(sections[currentIndex + 1].id);
        // Scroll to top when advancing to next section
        setTimeout(scrollToTop, 100);
      }
      
      // Check if questionnaire is complete and auto-redirect
      if (newProgress === 100 && !questionnaireData?.completedAt) {
        // Wait a moment for the user to see the completion, then auto-complete
        setTimeout(() => {
          toast({
            title: "Profile Complete!",
            description: "Redirecting to your dashboard...",
          });
          
          // Auto-complete and redirect
          completeMutation.mutate();
        }, 1500);
      }
      
      // Refresh questionnaire data
      await queryClient.invalidateQueries({
        queryKey: [`/api/users/${userId}/questionnaire`, role],
      });
      
      toast({
        title: "Section completed",
        description: "Your responses have been saved",
      });
    }
  };

  // Complete questionnaire mutation
  const completeMutation = useMutation({
    mutationFn: async () => {
      let endpoint;
      if (role === QuestionnaireUserRole.DIRECTOR && directorId) {
        endpoint = `/api/directors/${directorId}/questionnaire/complete`;
      } else if (role === QuestionnaireUserRole.EDITOR && editorId) {
        endpoint = `/api/editors/${editorId}/questionnaire/complete`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/complete`;
      }
        
      const res = await apiRequest("POST", endpoint, { role });
      if (!res.ok) throw new Error("Failed to complete questionnaire");
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Questionnaire Complete!",
        description: `Your ${ROLE_DISPLAY_NAMES[role]} profile is now complete.`,
      });
      setLocation(`/${role}-dashboard`);
    },
  });

  // Skip questionnaire mutation
  const skipMutation = useMutation({
    mutationFn: async () => {
      let endpoint;
      if (role === QuestionnaireUserRole.DIRECTOR && directorId) {
        endpoint = `/api/directors/${directorId}/questionnaire/skip`;
      } else if (role === QuestionnaireUserRole.EDITOR && editorId) {
        endpoint = `/api/editors/${editorId}/questionnaire/skip`;
      } else {
        endpoint = `/api/users/${userId}/questionnaire/skip`;
      }
        
      const res = await apiRequest("POST", endpoint, { role });
      if (!res.ok) throw new Error("Failed to skip");
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Questionnaire skipped",
        description: "You can complete it later from your dashboard",
      });
      setLocation(`/${role}-dashboard`);
    },
  });

  if (isLoading || isInitializing) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-4">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        <p className="text-muted-foreground">Loading questionnaire...</p>
      </div>
    );
  }

  if (!userId) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>Please log in to continue.</AlertDescription>
      </Alert>
    );
  }

  return (
    <FormStateProvider role={role} initialData={questionnaireData}>
      <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-primary/10 rounded-lg">
              <User className="h-5 w-5 text-primary" />
            </div>
            <span className="text-sm font-medium text-muted-foreground">
              {ROLE_DISPLAY_NAMES[role]} Profile
            </span>
          </div>
          <h1 className="text-3xl font-bold">
            {questionnaireData?.completedAt ? "Update Your Questionnaire" : "Complete Your Questionnaire"}
          </h1>
          <p className="text-muted-foreground mt-1">
            Help us understand your skills and preferences to match you with the right opportunities
          </p>
        </div>
        
        {progress < 100 && !questionnaireData?.completedAt && (
          <Button 
            variant="outline" 
            onClick={() => skipMutation.mutate()}
            disabled={skipMutation.isPending}
          >
            Skip for now
          </Button>
        )}
      </div>

      {/* Progress bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm">Profile completion</span>
          <span className="text-sm font-medium">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Completion alert */}
      {progress === 100 && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertTitle>Ready to Submit!</AlertTitle>
          <AlertDescription>
            All required sections are complete. Review your answers and submit when ready.
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(value) => {
        setActiveTab(value);
        // Scroll to top when clicking on a tab
        setTimeout(scrollToTop, 100);
      }}>
        <TabsList className="grid grid-cols-3 lg:grid-cols-5 gap-2 h-auto p-1">
          {sections.map((section) => (
            <TabsTrigger 
              key={section.id} 
              value={section.id}
              className="relative data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
            >
              {section.label}
              {completedSections.includes(section.id) && (
                <CheckCircle2 className="h-3 w-3 text-green-600 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Tab Contents */}
        <TabsContent value="basic-info">
          <BasicInfoForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('basic-info') : questionnaireData?.basicInfo}
            onComplete={() => handleSectionComplete('basic-info')}
          />
        </TabsContent>

        <TabsContent value="professional-links">
          <ProfessionalLinksForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('professional-links') : (questionnaireData?.professionalLinks || questionnaireData?.questionnaire?.professionalLinksData)}
            onComplete={() => handleSectionComplete('professional-links')}
          />
        </TabsContent>

        <TabsContent value="creative-style">
          <CreativeStyleForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('creative-style') : (questionnaireData?.questionnaire?.creativeStyleData || questionnaireData?.creativeStyleData || questionnaireData?.creativeStyle)}
            onComplete={() => handleSectionComplete('creative-style')}
          />
        </TabsContent>

        <TabsContent value="project-preferences">
          <ProjectPreferencesForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('project-preferences') : (questionnaireData?.projectPreferences || questionnaireData?.projectPreference || questionnaireData?.questionnaire?.projectPreferencesData)}
            onComplete={() => handleSectionComplete('project-preferences')}
          />
        </TabsContent>

        <TabsContent value="working-style">
          <WorkingStyleForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('working-style') : (questionnaireData?.workingStyle || questionnaireData?.questionnaire?.workingStyleData)}
            onComplete={() => handleSectionComplete('working-style')}
          />
        </TabsContent>

        <TabsContent value="availability">
          <AvailabilityForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={role === QuestionnaireUserRole.CREATOR ? getMergedInitialData('availability') : (questionnaireData?.availability || questionnaireData?.questionnaire?.availabilityData)}
            onComplete={() => handleSectionComplete('availability')}
          />
        </TabsContent>

        <TabsContent value="career-development">
          <CareerDevelopmentForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={questionnaireData?.questionnaire?.careerFocusData || questionnaireData?.careerFocusData || questionnaireData?.careerDevelopment || questionnaireData?.careerFocus}
            onComplete={() => handleSectionComplete('career-development')}
          />
        </TabsContent>

        <TabsContent value="open-ended">
          <OpenEndedForm
            role={role}
            userId={userId}
            directorId={directorId}
            editorId={editorId}
            photographerId={photographerId}
            creatorId={creatorId}
            initialData={questionnaireData?.questionnaire?.openEndedData || questionnaireData?.openEndedData || questionnaireData?.openended || questionnaireData?.openEnded || questionnaireData?.openEndedResponse}
            onComplete={() => handleSectionComplete('open-ended')}
          />
        </TabsContent>

        {role === QuestionnaireUserRole.CREATOR && (
          <TabsContent value="integrations">
            <IntegrationsForm
              role={role}
              userId={userId}
              creatorId={creatorId}
              initialData={questionnaireData?.integrations}
              onComplete={() => handleSectionComplete('integrations')}
            />
          </TabsContent>
        )}
      </Tabs>

      {/* Navigation */}
      <div className="flex justify-between items-center pt-4">
        <Button
          variant="outline"
          onClick={() => {
            const currentIndex = sections.findIndex(s => s.id === activeTab);
            if (currentIndex > 0) {
              setActiveTab(sections[currentIndex - 1].id);
              // Scroll to top when navigating to previous section
              setTimeout(scrollToTop, 100);
            }
          }}
          disabled={activeTab === sections[0].id}
        >
          Previous
        </Button>

        <div className="flex gap-2">
          {/* Show single action button based on completion state */}
          {questionnaireData?.completedAt ? (
            // If questionnaire is already complete, show "Go to Dashboard" button
            <Button
              onClick={() => setLocation(`/${role}-dashboard`)}
              className="bg-green-600 hover:bg-green-700"
            >
              Go to Dashboard <CheckCircle2 className="ml-2 h-4 w-4" />
            </Button>
          ) : activeTab === sections[sections.length - 1].id && progress === 100 ? (
            // If on last section and progress is 100% but not yet marked complete, show Complete button
            <Button
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
            >
              {completeMutation.isPending ? (
                <>Submitting...</>
              ) : (
                <>Complete Profile <CheckCircle2 className="ml-2 h-4 w-4" /></>
              )}
            </Button>
          ) : activeTab !== sections[sections.length - 1].id ? (
            // Regular Next button for navigation (only show if not on last tab)
            <Button
              onClick={() => {
                const currentIndex = sections.findIndex(s => s.id === activeTab);
                if (currentIndex < sections.length - 1) {
                  setActiveTab(sections[currentIndex + 1].id);
                  // Scroll to top when navigating to next section
                  setTimeout(scrollToTop, 100);
                }
              }}
            >
              Next <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
      </div>
    </FormStateProvider>
  );
}