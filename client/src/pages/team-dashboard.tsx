import React, { useState, useEffect } from "react";
import { Container } from "@/components/ui/container";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ThumbsUp, ThumbsDown, Loader2, Calendar, AlertCircle, FileText, Film, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { useTeam } from "@/hooks/use-team";
import { TeamProvider } from "@/lib/team-provider";
// Using Error instead of a custom ApiError class
import { apiRequest } from "@/lib/queryClient";
import { Helmet } from "react-helmet";
import { useLocation } from "wouter";

interface Project {
  id: number;
  title: string;
  status: string;
  clientId: number;
}

interface Client {
  id: number;
  name: string;
  companyName: string;
  profileImageUrl: string | null;
}

interface ShortlistedDirector {
  id: number;
  directorId: number;
  director: {
    id: number;
    name: string;
    profileImageUrl?: string;
  };
}

interface Treatment {
  id: number;
  shortlistId: number;
  content: string;
  status: string;
  createdAt: string;
}

interface TeamDashboardData {
  project: Project;
  client: Client;
  shortlists: ShortlistedDirector[];
  treatments: Treatment[];
}

// Create a component that uses the useTeam hook inside the TeamProvider
function TeamDashboardContent() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("projects");
  const [projects, setProjects] = useState<TeamDashboardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();
  const [selectedProjectIndex, setSelectedProjectIndex] = useState<number | null>(null);
  const [selectedDirectorId, setSelectedDirectorId] = useState<number | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [feedbackType, setFeedbackType] = useState<"thumbs_up" | "thumbs_down" | "neutral">("neutral");
  
  // Access team hooks for feedback submission - this hook must be used within a TeamProvider
  const { addReelFeedback, addTreatmentFeedback, fetchReelFeedback, fetchTreatmentFeedback,
          reelFeedback, treatmentFeedback, isLoadingReelFeedback, isLoadingTreatmentFeedback } = useTeam();
  
  // Fetch team member projects data
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch("/api/team/dashboard");
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        setProjects(data);
      } catch (error) {
        console.error("Error fetching team dashboard data:", error);
        toast({
          title: "Error",
          description: "Failed to load your projects. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchProjects();
  }, [toast]);
  
  // If user is not a team member, redirect them
  useEffect(() => {
    if (user && user.role !== "team_member" && user.role !== "client" && user.role !== "admin") {
      setLocation("/");
    }
  }, [user, setLocation]);
  
  // Handle feedback submission for director reels
  const handleReelFeedbackSubmit = async (directorProfileId: number, projectId: number) => {
    try {
      await addReelFeedback({
        directorProfileId,
        projectId,
        feedbackType,
        notes: feedback
      });
      
      // Clear the form
      setFeedback("");
      setFeedbackType("neutral");
      
      // Refresh feedback
      await fetchReelFeedback(directorProfileId, projectId);
    } catch (error) {
      console.error("Error submitting reel feedback:", error);
      toast({
        title: "Error",
        description: error instanceof Error 
          ? error.message 
          : "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Handle feedback submission for treatments
  const handleTreatmentFeedbackSubmit = async (treatmentId: number) => {
    try {
      await addTreatmentFeedback({
        treatmentId,
        feedbackType,
        notes: feedback
      });
      
      // Clear the form
      setFeedback("");
      setFeedbackType("neutral");
      
      // Refresh feedback
      await fetchTreatmentFeedback(treatmentId);
    } catch (error) {
      console.error("Error submitting treatment feedback:", error);
      toast({
        title: "Error",
        description: error instanceof Error 
          ? error.message 
          : "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Load feedback for a director
  const loadDirectorFeedback = async (directorId: number, projectId: number) => {
    setSelectedDirectorId(directorId);
    setSelectedTreatmentId(null);
    await fetchReelFeedback(directorId, projectId);
  };
  
  // Load feedback for a treatment
  const loadTreatmentFeedback = async (treatmentId: number) => {
    setSelectedTreatmentId(treatmentId);
    setSelectedDirectorId(null);
    await fetchTreatmentFeedback(treatmentId);
  };
  
  return (
    <>
      <Helmet>
        <title>Team Dashboard | Distinkt</title>
      </Helmet>
      
      <Container>
        <div className="py-6">
          <h1 className="text-3xl font-bold mb-6">Team Dashboard</h1>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
              <TabsTrigger value="projects">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Projects
                </span>
              </TabsTrigger>
              <TabsTrigger value="feedback">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Feedback
                </span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="projects">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : projects.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {projects.map((project, index) => (
                    <Card key={project.project.id} className={selectedProjectIndex === index ? 'border-primary' : ''}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-xl">{project.project.title}</CardTitle>
                            <CardDescription>
                              Client: {project.client.companyName}
                            </CardDescription>
                          </div>
                          <Badge variant={getBadgeVariant(project.project.status)}>
                            {formatStatus(project.project.status)}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div>
                            <h3 className="text-sm font-medium mb-1 flex items-center">
                              <Calendar className="h-4 w-4 mr-1 text-muted-foreground" />
                              Project Status
                            </h3>
                            <p className="text-sm">
                              {getProjectStatusDescription(project.project.status)}
                            </p>
                          </div>
                          
                          <div>
                            <h3 className="text-sm font-medium mb-1 flex items-center">
                              <Users className="h-4 w-4 mr-1 text-muted-foreground" />
                              Directors
                            </h3>
                            {project.shortlists.length > 0 ? (
                              <div className="space-y-2">
                                {project.shortlists.slice(0, 3).map((shortlist) => (
                                  <div 
                                    key={shortlist.id} 
                                    className={`flex items-center justify-between p-2 rounded-md hover:bg-accent/50 cursor-pointer ${
                                      selectedDirectorId === shortlist.director.id ? 'bg-accent' : ''
                                    }`}
                                    onClick={() => loadDirectorFeedback(shortlist.director.id, project.project.id)}
                                  >
                                    <div className="flex items-center">
                                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center mr-2">
                                        {shortlist.director.profileImageUrl ? (
                                          <img 
                                            src={shortlist.director.profileImageUrl} 
                                            alt={shortlist.director.name}
                                            className="w-6 h-6 rounded-full object-cover" 
                                          />
                                        ) : (
                                          <Users className="h-3 w-3 text-primary" />
                                        )}
                                      </div>
                                      <span className="text-sm">{shortlist.director.name}</span>
                                    </div>
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        loadDirectorFeedback(shortlist.director.id, project.project.id);
                                      }}
                                    >
                                      <Film className="h-4 w-4 text-primary" />
                                    </Button>
                                  </div>
                                ))}
                                {project.shortlists.length > 3 && (
                                  <p className="text-xs text-muted-foreground text-center">
                                    +{project.shortlists.length - 3} more directors
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">No directors shortlisted yet</p>
                            )}
                          </div>
                          
                          <div>
                            <h3 className="text-sm font-medium mb-1 flex items-center">
                              <FileText className="h-4 w-4 mr-1 text-muted-foreground" />
                              Treatments
                            </h3>
                            {project.treatments.length > 0 ? (
                              <div className="space-y-2">
                                {project.treatments.slice(0, 3).map((treatment) => (
                                  <div 
                                    key={treatment.id} 
                                    className={`flex items-center justify-between p-2 rounded-md hover:bg-accent/50 cursor-pointer ${
                                      selectedTreatmentId === treatment.id ? 'bg-accent' : ''
                                    }`}
                                    onClick={() => loadTreatmentFeedback(treatment.id)}
                                  >
                                    <div className="flex items-center">
                                      <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                                      <span className="text-sm">Treatment #{treatment.id}</span>
                                    </div>
                                    <Badge variant={getTreatmentBadgeVariant(treatment.status)} className="text-xs">
                                      {formatTreatmentStatus(treatment.status)}
                                    </Badge>
                                  </div>
                                ))}
                                {project.treatments.length > 3 && (
                                  <p className="text-xs text-muted-foreground text-center">
                                    +{project.treatments.length - 3} more treatments
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">No treatments submitted yet</p>
                            )}
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter>
                        <Button 
                          variant="outline" 
                          className="w-full"
                          onClick={() => setSelectedProjectIndex(selectedProjectIndex === index ? null : index)}
                        >
                          {selectedProjectIndex === index ? 'Collapse Details' : 'View Details'}
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center p-12 border rounded-md bg-muted/20">
                  <AlertCircle className="h-12 w-12 mb-4 text-muted-foreground mx-auto" />
                  <h3 className="text-lg font-medium mb-2">No projects found</h3>
                  <p className="text-muted-foreground">
                    You don't have any projects assigned to you yet.
                  </p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="feedback">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                  <Card>
                    <CardHeader>
                      <CardTitle>Selected Item</CardTitle>
                      <CardDescription>
                        Select a director or treatment to provide feedback
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {selectedDirectorId ? (
                        <div className="space-y-4">
                          <div>
                            <Label>Director ID</Label>
                            <p className="text-sm">{selectedDirectorId}</p>
                          </div>
                          <div>
                            <Label>Feedback Type</Label>
                            <div className="flex space-x-2 mt-2">
                              <Button 
                                variant={feedbackType === "thumbs_up" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("thumbs_up")}
                                className={feedbackType === "thumbs_up" ? "bg-green-600 hover:bg-green-700" : ""}
                              >
                                <ThumbsUp className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                              <Button 
                                variant={feedbackType === "neutral" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("neutral")}
                              >
                                Neutral
                              </Button>
                              <Button 
                                variant={feedbackType === "thumbs_down" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("thumbs_down")}
                                className={feedbackType === "thumbs_down" ? "bg-red-600 hover:bg-red-700" : ""}
                              >
                                <ThumbsDown className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="feedback">Your Feedback</Label>
                            <Textarea 
                              id="feedback" 
                              placeholder="Share your thoughts on this director's reel"
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                              className="mt-2"
                              rows={4}
                            />
                          </div>
                          <Button 
                            className="w-full"
                            disabled={!selectedDirectorId}
                            onClick={() => {
                              const projectData = projects[selectedProjectIndex || 0];
                              handleReelFeedbackSubmit(selectedDirectorId, projectData.project.id);
                            }}
                          >
                            Submit Feedback
                          </Button>
                        </div>
                      ) : selectedTreatmentId ? (
                        <div className="space-y-4">
                          <div>
                            <Label>Treatment ID</Label>
                            <p className="text-sm">{selectedTreatmentId}</p>
                          </div>
                          <div>
                            <Label>Feedback Type</Label>
                            <div className="flex space-x-2 mt-2">
                              <Button 
                                variant={feedbackType === "thumbs_up" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("thumbs_up")}
                                className={feedbackType === "thumbs_up" ? "bg-green-600 hover:bg-green-700" : ""}
                              >
                                <ThumbsUp className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                              <Button 
                                variant={feedbackType === "neutral" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("neutral")}
                              >
                                Neutral
                              </Button>
                              <Button 
                                variant={feedbackType === "thumbs_down" ? "default" : "outline"}
                                size="sm"
                                onClick={() => setFeedbackType("thumbs_down")}
                                className={feedbackType === "thumbs_down" ? "bg-red-600 hover:bg-red-700" : ""}
                              >
                                <ThumbsDown className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="feedback">Your Feedback</Label>
                            <Textarea 
                              id="feedback" 
                              placeholder="Share your thoughts on this treatment"
                              value={feedback}
                              onChange={(e) => setFeedback(e.target.value)}
                              className="mt-2"
                              rows={4}
                            />
                          </div>
                          <Button 
                            className="w-full"
                            disabled={!selectedTreatmentId}
                            onClick={() => handleTreatmentFeedbackSubmit(selectedTreatmentId)}
                          >
                            Submit Feedback
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground space-y-2">
                          <AlertCircle className="h-8 w-8 mb-2" />
                          <p>Select a director or treatment from a project to provide feedback</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                
                <div className="md:col-span-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Feedback History</CardTitle>
                      <CardDescription>
                        {selectedDirectorId 
                          ? "Previous feedback for this director" 
                          : selectedTreatmentId 
                          ? "Previous feedback for this treatment" 
                          : "Select a director or treatment to view feedback"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {(selectedDirectorId && isLoadingReelFeedback) || (selectedTreatmentId && isLoadingTreatmentFeedback) ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                      ) : selectedDirectorId ? (
                        reelFeedback && reelFeedback.length > 0 ? (
                          <div className="space-y-4">
                            {reelFeedback.map((feedback) => (
                              <div key={feedback.id} className="p-4 border rounded-lg space-y-2">
                                <div className="flex justify-between items-center">
                                  <Badge variant={getFeedbackBadgeVariant(feedback.feedbackType)}>
                                    {formatFeedbackType(feedback.feedbackType)}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(feedback.timestamp).toLocaleString()}
                                  </span>
                                </div>
                                <Separator />
                                <p className="text-sm">{feedback.notes || "No additional comments"}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-center py-12 text-muted-foreground">No feedback yet for this director</p>
                        )
                      ) : selectedTreatmentId ? (
                        treatmentFeedback && treatmentFeedback.length > 0 ? (
                          <div className="space-y-4">
                            {treatmentFeedback.map((feedback) => (
                              <div key={feedback.id} className="p-4 border rounded-lg space-y-2">
                                <div className="flex justify-between items-center">
                                  <Badge variant={getFeedbackBadgeVariant(feedback.feedbackType)}>
                                    {formatFeedbackType(feedback.feedbackType)}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(feedback.timestamp).toLocaleString()}
                                  </span>
                                </div>
                                <Separator />
                                <p className="text-sm">{feedback.notes || "No additional comments"}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-center py-12 text-muted-foreground">No feedback yet for this treatment</p>
                        )
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground space-y-2">
                          <AlertCircle className="h-12 w-12 mb-4" />
                          <p>Select a director or treatment to view feedback history</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </Container>
    </>
  );
}

// Helper functions
function formatStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
}

function getBadgeVariant(status: string) {
  switch (status) {
    case 'draft': return 'outline';
    case 'matching': return 'secondary';
    case 'shortlisting': return 'default';
    case 'selection': return 'primary';
    case 'completed': return 'secondary';
    case 'cancelled': return 'destructive';
    case 'pending_review': return 'secondary';
    case 'availability_check': return 'secondary';
    default: return 'outline';
  }
}

function getTreatmentBadgeVariant(status: string) {
  switch (status) {
    case 'submitted': return 'secondary';
    case 'reviewed': return 'default';
    case 'approved': return 'secondary';
    case 'rejected': return 'destructive';
    case 'selected': return 'secondary';
    default: return 'outline';
  }
}

function getFeedbackBadgeVariant(type: string) {
  switch (type) {
    case 'thumbs_up': return 'secondary';
    case 'thumbs_down': return 'destructive';
    case 'neutral': return 'secondary';
    default: return 'outline';
  }
}

function formatTreatmentStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatFeedbackType(type: string) {
  switch (type) {
    case 'thumbs_up': return '👍 Approved';
    case 'thumbs_down': return '👎 Rejected';
    case 'neutral': return '😐 Neutral';
    default: return type;
  }
}

function getProjectStatusDescription(status: string) {
  switch (status) {
    case 'draft': return 'Project is being created';
    case 'pending_review': return 'This project is awaiting admin review before matching with directors.';
    case 'matching': return 'Finding and matching directors';
    case 'availability_check': return 'Directors are being contacted to confirm their availability.';
    case 'shortlisting': return 'Reviewing shortlisted directors';
    case 'selection': return 'Final selection of director';
    case 'completed': return 'Project has been completed';
    case 'cancelled': return 'Project was cancelled';
    default: return 'Unknown status';
  }
}

// Wrapper component that provides TeamProvider context
export default function TeamDashboard() {
  return (
    <TeamProvider>
      <TeamDashboardContent />
    </TeamProvider>
  );
}