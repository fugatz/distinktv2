import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, AlertTriangle, CheckCircle, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { QuestionnaireUserRole } from "@/types/questionnaire";

// Import all questionnaire forms
import CreativeStyleForm, { CreativeStyleFormRef } from "./creative-style-form";
import ProjectPreferencesForm, { ProjectPreferencesFormRef } from "./project-preferences-form";
import WorkingStyleForm from "./working-style-form";
import CareerFocusForm from "./career-focus-form";
import OpenEndedForm, { OpenEndedFormRef } from "./open-ended-form";
import { SpotifyOAuthForm } from "./spotify-oauth-form";
import ProfessionalLinksForm from "./forms/professional-links-form";

export default function DirectorQuestionnaire() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams();
  
  // Get director profile first to get correct director ID
  const { data: directorProfile } = useQuery({
    queryKey: ["/api/directors/profile/current"],
    enabled: !!user?.id,
    retry: false
  });
  
  // Extract director ID from params or from the director profile
  const directorId = params?.id ? parseInt(params.id as string) : directorProfile?.id;
  
  // State for active tab
  const [activeTab, setActiveTab] = useState("creative-style");
  
  // State to track completion
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  
  // Form refs for programmatic submission
  const creativeStyleFormRef = useRef<CreativeStyleFormRef>(null);
  const projectPreferencesFormRef = useRef<ProjectPreferencesFormRef>(null);
  const openEndedFormRef = useRef<OpenEndedFormRef>(null);

  
  // Initialize director profile if needed
  const { mutateAsync: initProfile, isPending: isInitializing } = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/directors/${directorId}/profile/init`);
      
      // Get the response details, even if it's an error
      const data = await res.json();
      
      if (!res.ok) {
        // Special handling for duplicate profile error (409 Conflict)
        if (res.status === 409) {
          toast({
            title: "Profile Already Exists",
            description: "We found another account with your email address that already has a director profile. Please contact support for assistance.",
            variant: "destructive",
            duration: 10000, // Show for longer time as this is an important message
          });
          
          throw new Error(`Duplicate profile: ${data.message}`);
        }
        
        throw new Error("Failed to initialize director profile: " + (data.message || "Unknown error"));
      }
      
      return data;
    },
  });

  // Get questionnaire data
  const { data: questionnaireData, isLoading, error: questionnaireError } = useQuery({
    queryKey: ["/api/directors", directorId, "questionnaire"],
    queryFn: async () => {
      // First ensure the director profile exists to avoid foreign key constraint errors
      try {
        await initProfile();
      } catch (error) {
        console.error("Profile initialization error:", error);
        
        // If this is a duplicate profile error, redirect to dashboard
        if (error instanceof Error && error.message && error.message.includes("Duplicate profile")) {
          toast({
            title: "Redirecting to Dashboard",
            description: "You'll be redirected to your dashboard. Please contact support for help with your account.",
            duration: 5000,
          });
          
          // Redirect after a short delay to show the toast
          setTimeout(() => {
            setLocation("/director-dashboard");
          }, 3000);
          
          throw error; // Rethrow to prevent further processing
        }
        
        // Continue for other errors as the profile might already exist
      }
      
      // Add cache-busting timestamp to prevent 304 Not Modified responses
      const timestamp = new Date().getTime();
      const res = await apiRequest("GET", `/api/directors/${directorId}/questionnaire?t=${timestamp}`);
      if (!res.ok) {
        throw new Error("Failed to load questionnaire data");
      }
      const data = await res.json();
      console.log("Loaded questionnaire data:", data);
      return data;
    },
    enabled: !!directorId,
    refetchOnWindowFocus: false,
    retry: false, // Don't retry on error for duplicate profiles
    staleTime: 0, // Consider data immediately stale
    gcTime: 0, // Disable garbage collection (don't keep in cache)
  });
  
  // Skip questionnaire mutation
  const skipMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        "POST", 
        `/api/directors/${directorId}/questionnaire/skip`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Questionnaire skipped",
        description: "You can complete it later from your dashboard",
        variant: "default",
      });
      // Redirect to dashboard
      setLocation("/director-dashboard");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
  
  // Complete questionnaire mutation
  const completeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        "POST", 
        `/api/directors/${directorId}/questionnaire/complete`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Questionnaire Completed!",
        description: "Your director profile is now 100% complete.",
        variant: "default",
      });
      // No longer redirect here - will show completion page instead
      setProgress(100);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to complete questionnaire",
        variant: "destructive",
      });
    },
  });
  
  // Calculate progress when data loads or sections complete
  useEffect(() => {
    if (questionnaireData) {
      const newCompletedSections = [];
      
      if (questionnaireData.creativeStyle) newCompletedSections.push("creative-style");
      if (questionnaireData.projectPreferences || questionnaireData.projectPreference) newCompletedSections.push("project-preferences");
      if (questionnaireData.workingStyle) newCompletedSections.push("working-style");
      if (questionnaireData.careerFocus) newCompletedSections.push("career-focus");
      if (questionnaireData.openEndedResponses) newCompletedSections.push("open-ended");
      if (questionnaireData.musicPreferences) newCompletedSections.push("spotify");
      
      setCompletedSections(newCompletedSections);
      setProgress(Math.round((newCompletedSections.length / 6) * 100));
      
      // Debug logging
      console.log("Loaded questionnaire data:", questionnaireData);
    }
  }, [questionnaireData, completedSections.length]);
  
  // Handle section completion
  const handleSectionComplete = (section: string) => {
    if (!completedSections.includes(section)) {
      const newCompletedSections = [...completedSections, section];
      setCompletedSections(newCompletedSections);
      
      // Auto-advance to next tab
      const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended", "spotify"];
      const currentIndex = sections.indexOf(section);
      
      if (currentIndex < sections.length - 1) {
        setActiveTab(sections[currentIndex + 1]);
      }
      
      // Invalidate query to refresh data with multiple cache keys
      queryClient.invalidateQueries({
        queryKey: [`/api/directors/${directorId}/questionnaire`],
      });
      
      // Also refetch the questionnaire data immediately
      queryClient.refetchQueries({
        queryKey: [`/api/directors/${directorId}/questionnaire`],
      });
      
      // Show success toast
      toast({
        title: "Section completed",
        description: "Your responses have been saved",
        variant: "default",
      });
    }
  };
  
  // Handle skipping the questionnaire
  const handleSkip = () => {
    skipMutation.mutate();
  };
  
  // If it's loading or initializing, show a loading state
  if (isLoading || isInitializing) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[300px] gap-4">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
        <p className="text-muted-foreground">
          {isInitializing ? "Initializing your profile..." : "Loading questionnaire data..."}
        </p>
      </div>
    );
  }
  
  // If there's a duplicate profile error, show a special error message
  if (questionnaireError && questionnaireError.message && questionnaireError.message.includes("Duplicate profile")) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-5 w-5" />
          <AlertTitle>Duplicate Profile Detected</AlertTitle>
          <AlertDescription>
            <p className="mb-2">We found that you have multiple accounts with the same email address.</p>
            <p className="mb-2">This can cause issues with your director profile and questionnaire data.</p>
            <p>Please contact admin support to resolve this issue.</p>
          </AlertDescription>
        </Alert>
        
        <div className="flex justify-center">
          <Button 
            onClick={() => setLocation("/director-dashboard")}
            variant="outline"
          >
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }
  
  // If no director ID, show an error
  if (!directorId) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Could not determine director ID. Please try again.
        </AlertDescription>
      </Alert>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">
            {questionnaireData?.questionnaire?.completedAt 
              ? "Edit Director Questionnaire" 
              : "Director Questionnaire"}
          </h1>
          <p className="text-muted-foreground">
            {questionnaireData?.questionnaire?.completedAt 
              ? "Update your questionnaire responses to keep your profile current" 
              : "Help us understand your creative approach and preferences"}
          </p>
        </div>
        {progress < 100 && !questionnaireData?.questionnaire?.completedAt && (
          <Button variant="outline" onClick={handleSkip}>
            Skip for now
          </Button>
        )}
      </div>
      
      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm">Profile completion</span>
          <span className="text-sm font-medium">{progress}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>
      
      {progress === 100 && (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertTitle>Questionnaire Complete</AlertTitle>
          <AlertDescription>
            {questionnaireData?.questionnaire?.completedAt ? (
              <>
                You are editing your questionnaire responses. Feel free to make changes to any section to keep your profile current and accurately reflect your skills and preferences.
              </>
            ) : (
              <>
                Thank you for completing your director profile. This will help us match you with the right projects.
              </>
            )}
          </AlertDescription>
        </Alert>
      )}
      
      {/* Questionnaire tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-7 mb-8">
          <TabsTrigger value="creative-style" className="relative">
            Creative Style
            {completedSections.includes("creative-style") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="project-preferences" className="relative">
            Project Preferences
            {completedSections.includes("project-preferences") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="working-style" className="relative">
            Working Style
            {completedSections.includes("working-style") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="career-focus" className="relative">
            Career Focus
            {completedSections.includes("career-focus") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="portfolio" className="relative">
            Portfolio
            {completedSections.includes("portfolio") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="open-ended" className="relative">
            Open-Ended
            {completedSections.includes("open-ended") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          <TabsTrigger value="spotify" className="relative">
            Spotify
            {completedSections.includes("spotify") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
          </TabsTrigger>
          {/* Hidden tab for completion page */}
          <TabsTrigger value="completion" className="hidden">
            Completion
          </TabsTrigger>
        </TabsList>
        
        {/* Tab content */}
        <TabsContent value="creative-style">
          <Card>
            <CardHeader>
              <CardTitle>Creative Style & Visual Influences</CardTitle>
              <CardDescription>
                Tell us about your creative approach and visual influences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreativeStyleForm
                ref={creativeStyleFormRef}
                directorId={directorId}
                initialData={questionnaireData?.creativeStyle || null}
                onComplete={() => handleSectionComplete("creative-style")}
              />
            </CardContent>
            {/* Remove the card footer to prevent duplicate buttons */}
          </Card>
        </TabsContent>
        
        <TabsContent value="project-preferences">
          <Card>
            <CardHeader>
              <CardTitle>Project Preferences</CardTitle>
              <CardDescription>
                Tell us about the types of projects you prefer to work on
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProjectPreferencesForm
                ref={projectPreferencesFormRef}
                directorId={directorId}
                initialData={questionnaireData?.projectPreference || null}
                onComplete={() => handleSectionComplete("project-preferences")}
              />
            </CardContent>
            {/* Remove the card footer to prevent duplicate buttons */}
          </Card>
        </TabsContent>
        
        <TabsContent value="working-style">
          <Card>
            <CardHeader>
              <CardTitle>Working Style</CardTitle>
              <CardDescription>
                Tell us how you prefer to work with clients, talent, and on set
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkingStyleForm
                directorId={directorId}
                initialData={questionnaireData?.workingStyle || null}
                onComplete={() => handleSectionComplete("working-style")}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="career-focus">
          <Card>
            <CardHeader>
              <CardTitle>Career Focus</CardTitle>
              <CardDescription>
                Tell us about your career goals and project scale preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CareerFocusForm
                directorId={directorId}
                initialData={questionnaireData?.careerFocus || null}
                onComplete={() => handleSectionComplete("career-focus")}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="portfolio">
          <Card>
            <CardHeader>
              <CardTitle>Portfolio & Work Samples</CardTitle>
              <CardDescription>
                Showcase your best work to help us match you with the right projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfessionalLinksForm
                role={QuestionnaireUserRole.DIRECTOR}
                userId={user?.id}
                directorId={directorId}
                initialData={questionnaireData?.professionalLinks || null}
                onComplete={() => handleSectionComplete("portfolio")}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="open-ended">
          <Card>
            <CardHeader>
              <CardTitle>Open-Ended Responses</CardTitle>
              <CardDescription>
                Tell us more about your creative philosophy and approach
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OpenEndedForm
                ref={openEndedFormRef}
                directorId={directorId}
                initialData={questionnaireData?.openEndedResponses || null}
                onComplete={() => handleSectionComplete("open-ended")}
              />
            </CardContent>
            {/* Remove the card footer to prevent duplicate buttons */}
          </Card>
        </TabsContent>
        
        <TabsContent value="spotify">
          <Card>
            <CardHeader>
              <CardTitle>Spotify Integration</CardTitle>
              <CardDescription>
                Connect your Spotify account to help us match you with projects based on your music preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SpotifyOAuthForm
                directorId={directorId}
                initialData={questionnaireData?.musicPreferences || null}
                onSubmit={() => handleSectionComplete("spotify")}
              />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="completion">
          <Card>
            <CardHeader>
              <CardTitle>
                {questionnaireData?.questionnaire?.completedAt ? "Changes Saved!" : "Profile Complete!"}
              </CardTitle>
              <CardDescription>
                {questionnaireData?.questionnaire?.completedAt 
                  ? "Your questionnaire edits have been successfully saved" 
                  : "Thank you for completing your director profile"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-8 space-y-4">
                <CheckCircle2 className="h-16 w-16 text-green-500" />
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-bold">
                    {questionnaireData?.questionnaire?.completedAt 
                      ? "Your questionnaire changes have been saved"
                      : "Your profile is now 100% complete"}
                  </h3>
                  <p className="text-gray-500">
                    {questionnaireData?.questionnaire?.completedAt 
                      ? "Your updated information has been saved to our database. Keeping your questionnaire responses current ensures the AI matching system can find the best projects for your skills and style."
                      : "All your information has been saved to our database. You'll now have greater visibility to clients looking for directors with your skills and style."}
                  </p>
                </div>
                <div className="pt-4">
                  <Button onClick={() => setLocation("/director-dashboard")}>
                    Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Navigation buttons - only show when not on completion page */}
      {activeTab !== "completion" && (
        <div className="flex justify-between pt-4">
          <Button 
            variant="outline" 
            onClick={() => {
              const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended", "spotify"];
              const currentIndex = sections.indexOf(activeTab);
              if (currentIndex > 0) {
                setActiveTab(sections[currentIndex - 1]);
              }
            }}
            disabled={activeTab === "creative-style"}
          >
            Previous
          </Button>
          <Button 
            onClick={async () => {
              const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended", "spotify"];
              const currentIndex = sections.indexOf(activeTab);
              
              // First save the current form data
              let isValid = false;
              
              if (activeTab === "creative-style" && creativeStyleFormRef.current) {
                isValid = await creativeStyleFormRef.current.submitForm();
              } else if (activeTab === "project-preferences" && projectPreferencesFormRef.current) {
                isValid = await projectPreferencesFormRef.current.submitForm();
              } else if (activeTab === "working-style") {
                // Working style form doesn't have a ref, consider it always valid for progression
                isValid = true; 
              } else if (activeTab === "career-focus") {
                // Career focus form doesn't have a ref, consider it always valid for progression
                isValid = true;
              } else if (activeTab === "open-ended" && openEndedFormRef.current) {
                isValid = await openEndedFormRef.current.submitForm();
              } else if (activeTab === "spotify" && spotifyFormRef.current) {
                isValid = await spotifyFormRef.current.submitForm();
                // If submission is successful, mark the section as complete
                if (isValid) {
                  handleSectionComplete("spotify");
                }
              }
              
              if (isValid) {
                if (currentIndex < sections.length - 1) {
                  // Move to the next section
                  setActiveTab(sections[currentIndex + 1]);
                } else if (completedSections.length >= 4) {
                  // If this is the last section and at least 4 other sections are complete,
                  // mark the questionnaire as complete and show completion page
                  completeMutation.mutate();
                  
                  // Create and navigate to a completion page
                  setActiveTab("completion");
                }
              }
            }}
            disabled={skipMutation.isPending || completeMutation.isPending}
          >
            {(activeTab === "open-ended" || activeTab === "spotify") && completedSections.length >= 4 ? (
              <>
                {questionnaireData?.questionnaire?.completedAt ? (
                  <>Save Changes <ArrowRight className="ml-2 h-4 w-4" /></>
                ) : (
                  <>Finish <ArrowRight className="ml-2 h-4 w-4" /></>
                )}
              </>
            ) : (
              "Next"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}