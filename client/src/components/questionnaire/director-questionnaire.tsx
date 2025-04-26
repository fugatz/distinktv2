import { useState, useEffect } from "react";
import { useParams, useLocation, useRoute } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import CreativeStyleForm from "./creative-style-form";
import ProjectPreferencesForm from "./project-preferences-form";
import WorkingStyleForm from "./working-style-form";
import CareerFocusForm from "./career-focus-form";
import OpenEndedForm from "./open-ended-form";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function DirectorQuestionnaire() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isAdmin] = useRoute("/admin/directors/:directorId/questionnaire");
  const { directorId: paramDirectorId } = useParams();
  
  // Use the directorId from URL if admin route, otherwise use current user's directorId
  const directorId = isAdmin ? paramDirectorId : user?.directorProfile?.id;
  
  const [activeTab, setActiveTab] = useState("creative-style");
  const [saving, setSaving] = useState(false);
  
  // Fetch director profile if necessary
  const {
    data: directorProfile,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ["/api/directors", directorId],
    queryFn: async () => {
      if (!directorId) return null;
      const res = await apiRequest("GET", `/api/directors/${directorId}`);
      return await res.json();
    },
    enabled: !!directorId,
  });
  
  // Fetch questionnaire data and completion status
  const {
    data: questionnaireData,
    isLoading: questionnaireLoading,
    error: questionnaireError,
  } = useQuery({
    queryKey: ["/api/directors", directorId, "questionnaire"],
    queryFn: async () => {
      if (!directorId) return null;
      const res = await apiRequest("GET", `/api/directors/${directorId}/questionnaire`);
      return await res.json();
    },
    enabled: !!directorId,
  });

  const {
    data: completionData,
    isLoading: completionLoading,
    refetch: refetchCompletion,
  } = useQuery({
    queryKey: ["/api/directors", directorId, "questionnaire", "completion"],
    queryFn: async () => {
      if (!directorId) return { completionPercentage: 0, completedSections: {} };
      const res = await apiRequest("GET", `/api/directors/${directorId}/questionnaire/completion`);
      return await res.json();
    },
    enabled: !!directorId,
  });

  // Mutation to mark questionnaire as complete
  const completeQuestionnaireMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/directors/${directorId}/questionnaire/complete`);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Questionnaire completed",
        description: "Your director profile is now complete!",
        variant: "success",
      });
      
      // Refetch relevant data
      queryClient.invalidateQueries({ queryKey: ["/api/directors", directorId] });
      refetchCompletion();
    },
    onError: (error: any) => {
      toast({
        title: "Error completing questionnaire",
        description: error.message || "All sections must be completed before marking as complete.",
        variant: "destructive",
      });
    },
  });

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  // Skip questionnaire for now
  const handleSkip = () => {
    setLocation("/director-dashboard");
    toast({
      title: "Questionnaire skipped",
      description: "You can complete your profile later from your dashboard.",
    });
  };

  // Mark questionnaire as complete
  const handleComplete = () => {
    completeQuestionnaireMutation.mutate();
  };

  // If director profile is not found
  if (!profileLoading && !directorProfile && directorId) {
    return (
      <Card className="w-full max-w-4xl mx-auto my-8">
        <CardHeader>
          <CardTitle className="text-center">Director Profile Not Found</CardTitle>
          <CardDescription className="text-center">
            The requested director profile could not be found.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex justify-center">
          <Button onClick={() => setLocation(isAdmin ? "/admin/directors" : "/")}>
            Go Back
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Loading state
  if (profileLoading || questionnaireLoading || completionLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
        <p className="text-lg">Loading questionnaire...</p>
      </div>
    );
  }

  const completionPercentage = completionData?.completionPercentage || 0;
  const completedSections = completionData?.completedSections || {};
  
  return (
    <Card className="w-full max-w-4xl mx-auto my-8">
      <CardHeader>
        <CardTitle className="text-2xl">Director Questionnaire</CardTitle>
        <CardDescription>
          Complete this questionnaire to help us better match you with projects that align with your
          style and preferences. The more details you provide, the better we can match you with suitable projects.
        </CardDescription>
        
        <div className="mt-4">
          <div className="flex justify-between mb-2">
            <span className="text-sm">Profile Completion</span>
            <span className="text-sm font-medium">{completionPercentage}%</span>
          </div>
          <Progress value={completionPercentage} className="h-2" />
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs 
          defaultValue="creative-style" 
          value={activeTab} 
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="creative-style" className="relative">
              Creative Style
              {completedSections.creativeStyle && (
                <CheckCircle className="h-4 w-4 text-green-500 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
            <TabsTrigger value="project-preferences" className="relative">
              Project Types
              {completedSections.projectPreference && (
                <CheckCircle className="h-4 w-4 text-green-500 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
            <TabsTrigger value="working-style" className="relative">
              Working Style
              {completedSections.workingStyle && (
                <CheckCircle className="h-4 w-4 text-green-500 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
            <TabsTrigger value="career-focus" className="relative">
              Career Focus
              {completedSections.careerFocus && (
                <CheckCircle className="h-4 w-4 text-green-500 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
            <TabsTrigger value="open-responses" className="relative">
              Open Responses
              {completedSections.openEndedResponses && (
                <CheckCircle className="h-4 w-4 text-green-500 absolute -top-1 -right-1" />
              )}
            </TabsTrigger>
          </TabsList>
          
          <div className="mt-6">
            <TabsContent value="creative-style">
              <CreativeStyleForm 
                directorId={directorId} 
                initialData={questionnaireData?.creativeStyle}
                onComplete={() => {
                  refetchCompletion();
                  toast({
                    title: "Section saved",
                    description: "Your creative style preferences have been saved.",
                  });
                }}
              />
            </TabsContent>
            
            <TabsContent value="project-preferences">
              <ProjectPreferencesForm 
                directorId={directorId}
                initialData={questionnaireData?.projectPreference}
                onComplete={() => {
                  refetchCompletion();
                  toast({
                    title: "Section saved",
                    description: "Your project preferences have been saved.",
                  });
                }}
              />
            </TabsContent>
            
            <TabsContent value="working-style">
              <WorkingStyleForm 
                directorId={directorId}
                initialData={questionnaireData?.workingStyle}
                onComplete={() => {
                  refetchCompletion();
                  toast({
                    title: "Section saved",
                    description: "Your working style preferences have been saved.",
                  });
                }}
              />
            </TabsContent>
            
            <TabsContent value="career-focus">
              <CareerFocusForm 
                directorId={directorId}
                initialData={questionnaireData?.careerFocus}
                onComplete={() => {
                  refetchCompletion();
                  toast({
                    title: "Section saved",
                    description: "Your career focus has been saved.",
                  });
                }}
              />
            </TabsContent>
            
            <TabsContent value="open-responses">
              <OpenEndedForm 
                directorId={directorId}
                initialData={questionnaireData?.openEndedResponses}
                onComplete={() => {
                  refetchCompletion();
                  toast({
                    title: "Section saved",
                    description: "Your responses have been saved.",
                  });
                }}
              />
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
      
      <CardFooter className="flex justify-between border-t p-6">
        {completionPercentage < 100 ? (
          <>
            <Button variant="outline" onClick={handleSkip}>
              Skip for now
            </Button>
            <div className="flex items-center gap-2">
              <Button 
                onClick={handleComplete} 
                disabled={completeQuestionnaireMutation.isPending || completionPercentage < 100}
              >
                {completeQuestionnaireMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Mark as Complete
              </Button>
              {completionPercentage < 100 && (
                <div className="flex items-center text-amber-500 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  Complete all sections first
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={() => setLocation("/director-dashboard")}>
              Return to Dashboard
            </Button>
            <span className="text-green-500 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2" />
              Questionnaire Complete
            </span>
          </>
        )}
      </CardFooter>
    </Card>
  );
}