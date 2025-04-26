import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2, ArrowRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

// Import all questionnaire forms
import CreativeStyleForm from "./creative-style-form";
import ProjectPreferencesForm from "./project-preferences-form";
import WorkingStyleForm from "./working-style-form";
import CareerFocusForm from "./career-focus-form";
import OpenEndedForm from "./open-ended-form";

export default function DirectorQuestionnaire() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const params = useParams();
  
  // Extract director ID from params or from the user object
  const directorId = params?.id ? parseInt(params.id) : user?.id;
  
  // State for active tab
  const [activeTab, setActiveTab] = useState("creative-style");
  
  // State to track completion
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  
  // Initialize director profile if needed
  const { mutateAsync: initProfile, isPending: isInitializing } = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/directors/${directorId}/profile/init`);
      if (!res.ok) {
        throw new Error("Failed to initialize director profile");
      }
      return res.json();
    },
  });

  // Get questionnaire data
  const { data: questionnaireData, isLoading } = useQuery({
    queryKey: ["/api/directors", directorId, "questionnaire"],
    queryFn: async () => {
      // First ensure the director profile exists to avoid foreign key constraint errors
      try {
        await initProfile();
      } catch (error) {
        console.error("Profile initialization error:", error);
        // Continue anyway as the profile might already exist
      }
      
      const res = await apiRequest("GET", `/api/directors/${directorId}/questionnaire`);
      if (!res.ok) {
        throw new Error("Failed to load questionnaire data");
      }
      return res.json();
    },
    enabled: !!directorId,
    refetchOnWindowFocus: false,
  });
  
  // Skip questionnaire mutation
  const skipMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest(
        "POST", 
        `/api/directors/${directorId}/questionnaire/skip`,
        {}
      );
      return res.json();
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
  
  // Calculate progress when data loads or sections complete
  useEffect(() => {
    if (questionnaireData) {
      const newCompletedSections = [];
      
      if (questionnaireData.creativeStyle) newCompletedSections.push("creative-style");
      if (questionnaireData.projectPreferences) newCompletedSections.push("project-preferences");
      if (questionnaireData.workingStyle) newCompletedSections.push("working-style");
      if (questionnaireData.careerFocus) newCompletedSections.push("career-focus");
      if (questionnaireData.openEndedResponses) newCompletedSections.push("open-ended");
      
      setCompletedSections(newCompletedSections);
      setProgress(Math.round((newCompletedSections.length / 5) * 100));
    }
  }, [questionnaireData, completedSections.length]);
  
  // Handle section completion
  const handleSectionComplete = (section: string) => {
    if (!completedSections.includes(section)) {
      const newCompletedSections = [...completedSections, section];
      setCompletedSections(newCompletedSections);
      
      // Auto-advance to next tab
      const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended"];
      const currentIndex = sections.indexOf(section);
      
      if (currentIndex < sections.length - 1) {
        setActiveTab(sections[currentIndex + 1]);
      }
      
      // Invalidate query to refresh data
      queryClient.invalidateQueries({
        queryKey: ["/api/directors", directorId, "questionnaire"],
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
          <h1 className="text-2xl font-bold">Director Questionnaire</h1>
          <p className="text-muted-foreground">
            Help us understand your creative approach and preferences
          </p>
        </div>
        {progress < 100 && (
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
            Thank you for completing your director profile. This will help us match you with the right projects.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Questionnaire tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 mb-8">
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
          <TabsTrigger value="open-ended" className="relative">
            Open-Ended
            {completedSections.includes("open-ended") && (
              <CheckCircle2 className="h-4 w-4 text-green-600 absolute -top-1 -right-1" />
            )}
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
                directorId={directorId}
                initialData={questionnaireData?.creativeStyle}
                onComplete={() => handleSectionComplete("creative-style")}
              />
            </CardContent>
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
                directorId={directorId}
                initialData={questionnaireData?.projectPreferences}
                onComplete={() => handleSectionComplete("project-preferences")}
              />
            </CardContent>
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
                initialData={questionnaireData?.workingStyle}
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
                initialData={questionnaireData?.careerFocus}
                onComplete={() => handleSectionComplete("career-focus")}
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
                directorId={directorId}
                initialData={questionnaireData?.openEndedResponses}
                onComplete={() => handleSectionComplete("open-ended")}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Navigation buttons */}
      <div className="flex justify-between pt-4">
        <Button 
          variant="outline" 
          onClick={() => {
            const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended"];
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
          onClick={() => {
            const sections = ["creative-style", "project-preferences", "working-style", "career-focus", "open-ended"];
            const currentIndex = sections.indexOf(activeTab);
            if (currentIndex < sections.length - 1) {
              setActiveTab(sections[currentIndex + 1]);
            } else if (progress === 100) {
              // If all sections complete, go to dashboard
              setLocation("/director-dashboard");
            }
          }}
          disabled={skipMutation.isPending}
        >
          {activeTab === "open-ended" && progress === 100 ? (
            <>
              Finish <ArrowRight className="ml-2 h-4 w-4" />
            </>
          ) : (
            "Next"
          )}
        </Button>
      </div>
    </div>
  );
}