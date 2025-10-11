import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, FileText, Calendar, DollarSign, Clock, Building, CheckCircle, XCircle, Edit, FileSignature, AlertTriangle, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import DirectorLayout from "@/components/director/layout";
import TreatmentSubmissionForm from "@/components/director/treatment-submission-form";
import { apiRequest } from "@/lib/queryClient";
import { API_ROUTES } from "@/lib/constants";
import DirectorAgreementCard from "@/components/agreement/director-agreement-card";

// Define project status color mapping
const statusColors: Record<string, string> = {
  draft: "bg-gray-200 text-gray-700",
  matching: "bg-blue-100 text-blue-700",
  shortlisting: "bg-purple-100 text-purple-700",
  selection: "bg-amber-100 text-amber-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

// Define project type mapping for small icons
const projectTypeIcons: Record<string, JSX.Element> = {
  Commercial: <FileText className="h-4 w-4" />,
  Corporate: <Building className="h-4 w-4" />,
  "Music Video": <FileText className="h-4 w-4" />,
  Documentary: <FileText className="h-4 w-4" />,
};

export default function DirectorDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("projects");
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [isSubmittingTreatment, setIsSubmittingTreatment] = useState(false);
  const { toast } = useToast();
  const [_, setLocation] = useLocation();

  // Handle Spotify OAuth success/error messages
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const spotifySuccess = urlParams.get('spotify_success');
    const spotifyError = urlParams.get('spotify_error');
    
    if (spotifySuccess === 'true') {
      toast({
        title: "Spotify Connected Successfully",
        description: "Your Spotify account has been linked for music-based matching.",
        variant: "default",
      });
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (spotifyError) {
      const errorMessages: Record<string, string> = {
        access_denied: "Spotify authorization was denied.",
        missing_params: "Missing authorization parameters from Spotify.",
        invalid_state: "Invalid authorization state. Please try again.",
        token_exchange_failed: "Failed to exchange Spotify authorization code.",
        callback_failed: "Spotify authorization callback failed."
      };
      
      const message = errorMessages[spotifyError] || "Failed to connect to Spotify. Please try again.";
      toast({
        title: "Spotify Connection Failed",
        description: message,
        variant: "destructive",
      });
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);
  
  // Define director profile interface
  interface DirectorProfile {
    id: number;
    userId: number;
    bio: string;
    location: string;
    experienceLevel: string;
    availableForWork: boolean;
    signatureStatus?: string;
    agreementAccepted?: boolean;
    agreementVersion?: string;
    personaStatus?: string | null;
    personaVerifiedAt?: string | null;
  }
  
  // Fetch director profile to get the correct profile ID
  const { data: directorProfile, isLoading: profileLoading } = useQuery<DirectorProfile>({
    queryKey: ['/api/director/profile/current'],
    enabled: !!user && user.role === 'director',
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  // Define project interface
  interface Project {
    project: {
      id: number;
      title: string;
      description: string;
      budgetMin: number;
      budgetMax: number | null;
      deadline: string;
      status: string;
      projectType: string[];
    };
    shortlist: {
      id: number;
      projectId: number;
      directorId: number;
      selected: boolean | null;
      commitmentConfirmed: boolean;
    };
    client: {
      id: number;
      name: string;
      companyName: string;
    };
    treatments: any[]; // We'll leave this as any[] for now
  }

  // Fetch director projects from the API
  const { 
    data: projects,
    isLoading: projectsLoading,
    error: projectsError,
    refetch: refetchProjects
  } = useQuery<Project[]>({
    queryKey: ["/api/director/projects"],
    enabled: !!user && user.role === "director",
  });
  
  // Define questionnaire data interface
  interface QuestionnaireData {
    id: number;
    directorId: number;
    completedAt: string | null;
    completionPercentage: number | null;
  }

  // Fetch director questionnaire completion status
  const { 
    data: questionnaireData,
    isLoading: questionnaireLoading,
    refetch: refetchQuestionnaire
  } = useQuery<QuestionnaireData>({
    queryKey: [`/api/directors/${directorProfile?.id}/questionnaire`],
    enabled: !!directorProfile?.id && !!user && user.role === "director",
  });
  
  // Auto-complete functionality temporarily disabled to prevent infinite loops
  // TODO: Re-implement with proper completion detection logic
  
  useEffect(() => {
    if (user && user.role !== "director") {
      toast({
        title: "Access Denied",
        description: "You need to be logged in as a director to access this page.",
        variant: "destructive",
      });
      setLocation("/");
    }
  }, [user, setLocation, toast]);
  
  const handleTreatmentSubmit = () => {
    setIsSubmittingTreatment(false);
    refetchProjects();
    toast({
      title: "Treatment Submitted",
      description: "Your treatment has been successfully submitted.",
    });
  };
  
  const getShortlistById = (shortlistId: number): Project | null => {
    if (!projects || !shortlistId) return null;
    
    for (const project of projects) {
      if (project?.shortlist?.id === shortlistId) {
        return project;
      }
    }
    
    return null;
  };
  
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "TBD";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (error) {
      return "TBD";
    }
  };
  
  const formatBudgetRange = (min?: number | null, max?: number | null) => {
    if (!min && !max) return "Budget TBD";
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `From $${min.toLocaleString()}`;
    if (max) return `Up to $${max.toLocaleString()}`;
    return "Budget TBD";
  };
  
  if (authLoading || !user) {
    return (
      <DirectorLayout>
        <div className="flex justify-center items-center h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DirectorLayout>
    );
  }
  
  return (
    <DirectorLayout>
      <div className="space-y-6 pb-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          {/* Top-level button removed to avoid duplication */}
        </div>
        
        {/* Director Agreement Card */}
        {user && user.role === 'director' && directorProfile && (
          // Use directorProfile.id instead of user.id to ensure we're passing the correct director profile ID
          <DirectorAgreementCard directorId={directorProfile.id} />
        )}
        
        {/* Identity Verification Card */}
        {user && user.role === 'director' && directorProfile && (
          directorProfile.personaStatus === 'approved' ? (
            <Card className="bg-green-50 border-green-200">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="bg-green-100 p-3 rounded-full">
                    <Shield className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">Identity Verified</h3>
                    <p className="text-sm text-muted-foreground">
                      Your identity has been successfully verified. This helps build trust with clients.
                    </p>
                  </div>
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-muted/50 border-dashed">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="bg-primary/10 p-3 rounded-full">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium">Verify Your Identity</h3>
                    <p className="text-sm text-muted-foreground">
                      Complete identity verification to build trust with potential clients and increase your chances of being selected for projects.
                    </p>
                  </div>
                  <Button
                    variant="default" 
                    size="sm"
                    onClick={() => setLocation("/verify-identity")}
                  >
                    Verify Now
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        )}
        
        {/* Show message if profile is not yet available */}
        {user && user.role === 'director' && !directorProfile && !profileLoading && (
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <AlertTriangle className="h-6 w-6 text-amber-500" />
                <div>
                  <h3 className="font-medium">Director Profile Not Found</h3>
                  <p className="text-sm text-muted-foreground">
                    Your director profile is being created. Please refresh the page in a few moments.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {(!questionnaireData?.completedAt && (!questionnaireData?.completionPercentage || questionnaireData?.completionPercentage < 100)) && (
          <Card className="bg-muted/50 border-dashed">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 p-3 rounded-full">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">Complete Your AI Matching Questionnaire</h3>
                  <p className="text-sm text-muted-foreground">
                    Answer open-ended questions to help our AI match you with the right projects. Directors with complete questionnaires are more likely to be shortlisted.
                  </p>
                </div>
                <Button
                  variant="default" 
                  size="sm"
                  onClick={() => setLocation("/director-questionnaire")}
                >
                  Complete Questionnaire
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {(questionnaireData?.completedAt || questionnaireData?.completionPercentage === 100) && (
          <Card className="bg-green-50 border-green-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="bg-green-100 p-3 rounded-full">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">AI Matching Questionnaire Complete</h3>
                  <p className="text-sm text-muted-foreground">
                    Your questionnaire is complete and ready for AI matching. You can edit both your profile and questionnaire responses at any time to ensure your information stays current.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline" 
                    size="sm"
                    onClick={() => setLocation("/director-profile-edit")}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Profile
                  </Button>
                  <Button
                    variant="outline" 
                    size="sm"
                    onClick={() => setLocation("/director-questionnaire")}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Edit Questionnaire
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        <Tabs defaultValue="projects" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
          </TabsList>
          
          <TabsContent value="projects" className="space-y-6">
            {projectsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : projectsError ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 border border-dashed rounded-lg bg-muted/20">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <FileText className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">No Projects Yet</h3>
                <p className="mt-2 text-center text-muted-foreground max-w-md">
                  You don't have any projects assigned to you yet. When you're added to a project shortlist, it will appear here.
                </p>
                <p className="mt-2 text-center text-muted-foreground max-w-md text-sm">
                  Complete your profile questionnaire to increase your chances of being matched with projects.
                </p>
              </div>
            ) : !projects || projects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 border border-dashed rounded-lg bg-muted/20">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                  <FileText className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">No Projects Yet</h3>
                <p className="mt-2 text-center text-muted-foreground max-w-md">
                  You don't have any projects assigned to you yet. When you're added to a project shortlist, it will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects?.filter(project => project && project.shortlist && project.project).map((project) => (
                  <Card key={project?.shortlist?.id || Math.random()} className="overflow-hidden transition-all hover:shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start mb-1">
                        <Badge className={statusColors[project?.project?.status || 'draft']}>
                          {project?.project?.status ? project.project.status.charAt(0).toUpperCase() + project.project.status.slice(1) : 'Draft'}
                        </Badge>
                        {project?.treatments && project.treatments.length > 0 ? (
                          <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Treatment Submitted
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-amber-50 border-amber-200 text-amber-700">
                            <Clock className="h-3 w-3 mr-1" />
                            Awaiting Treatment
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{project?.project?.title || 'Untitled Project'}</CardTitle>
                      <CardDescription>
                        <span className="flex items-center gap-1">
                          <Building className="h-3 w-3" /> 
                          {project?.client?.companyName || 'Unknown Client'}
                        </span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pb-2">
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-4 w-4" /> Deadline
                          </span>
                          <span className="font-medium">{formatDate(project?.project?.deadline)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <DollarSign className="h-4 w-4" /> Budget
                          </span>
                          <span className="font-medium">
                            {formatBudgetRange(project?.project?.budgetMin, project?.project?.budgetMax)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <FileText className="h-4 w-4" /> Type
                          </span>
                          <span className="font-medium">{project?.project?.projectType || 'TBD'}</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <div className="flex items-center justify-between w-full">
                        <Button 
                          variant="outline" 
                          className="text-sm"
                          onClick={() => {
                            setSelectedProject(project?.shortlist?.id);
                            setIsSubmittingTreatment(true);
                          }}
                        >
                          {project.treatments && project.treatments.length > 0 
                            ? (
                              <>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Treatment
                              </>
                            ) : (
                              <>
                                <FileText className="h-4 w-4 mr-2" />
                                Submit Treatment
                              </>
                            )
                          }
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-sm"
                          onClick={() => {
                            // Project details view
                          }}
                        >
                          View Details
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="insights">
            <div className="bg-muted rounded-lg p-8 text-center">
              <h3 className="font-medium text-lg mb-2">Coming Soon</h3>
              <p className="text-muted-foreground">
                Director insights and analytics will be available in a future update.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      
      {isSubmittingTreatment && selectedProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg w-full max-w-3xl max-h-[90vh] overflow-auto">
            <div className="p-4 flex justify-between items-center border-b">
              <h2 className="text-xl font-semibold">Submit Treatment</h2>
              <Button variant="ghost" size="icon" onClick={() => setIsSubmittingTreatment(false)}>
                <XCircle className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-6">
              {selectedProject && getShortlistById(selectedProject) && (
                <TreatmentSubmissionForm
                  shortlistId={selectedProject}
                  project={getShortlistById(selectedProject)!.project as any}
                  shortlist={getShortlistById(selectedProject)!.shortlist as any}
                  onSuccess={handleTreatmentSubmit}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </DirectorLayout>
  );
}