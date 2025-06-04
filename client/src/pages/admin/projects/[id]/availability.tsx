import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/layout";
import { WorkflowNavigation } from "@/components/admin/workflow-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CheckCircle, XCircle, Clock, Send, RefreshCw, Users, Calendar, MessageSquare, AlertCircle } from "lucide-react";

interface Director {
  id: number;
  name: string;
  profileImageUrl?: string;
  email?: string;
  location?: string;
}

interface AvailabilityResponse {
  id: number;
  projectId: number;
  directorId: number;
  status: "pending" | "available" | "unavailable" | "no_response";
  response?: string;
  responseDate?: string;
  followUpCount: number;
  lastContactDate?: string;
  director: Director;
}

interface Project {
  id: number;
  title: string;
  description: string;
  deadline?: string;
  status: string;
}

export default function AdminProjectAvailabilityPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("overview");
  const [isMessageDialogOpen, setIsMessageDialogOpen] = useState(false);
  const [selectedDirector, setSelectedDirector] = useState<Director | null>(null);
  const [customMessage, setCustomMessage] = useState("");

  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Fetch availability responses
  const { 
    data: availabilityResponses = [], 
    isLoading: isLoadingResponses,
    refetch: refetchResponses 
  } = useQuery<AvailabilityResponse[]>({
    queryKey: [`/api/projects/${projectId}/availability-responses`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Send availability request mutation
  const sendAvailabilityRequestMutation = useMutation({
    mutationFn: async (data: { directorIds?: number[], message?: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/send-availability-requests`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Availability requests sent",
        description: "Directors will be notified about the project opportunity",
      });
      refetchResponses();
      setIsMessageDialogOpen(false);
      setCustomMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error sending requests",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Send follow-up mutation
  const sendFollowUpMutation = useMutation({
    mutationFn: async (directorId: number) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/send-follow-up/${directorId}`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Follow-up sent",
        description: "Reminder sent to director",
      });
      refetchResponses();
    },
    onError: (error: Error) => {
      toast({
        title: "Error sending follow-up",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update availability status mutation
  const updateAvailabilityMutation = useMutation({
    mutationFn: async (data: { directorId: number, status: string, adminNotes?: string }) => {
      return await apiRequest(
        'PUT',
        `/api/projects/${projectId}/availability/${data.directorId}`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Status updated",
        description: "Director availability status has been updated",
      });
      refetchResponses();
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating status",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Move to prospects mutation
  const moveToProspectsMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/move-to-prospects`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Moved to prospects",
        description: "Available directors have been moved to prospects list",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error moving to prospects",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendCustomMessage = (director: Director) => {
    setSelectedDirector(director);
    setIsMessageDialogOpen(true);
  };

  const handleSendMessage = () => {
    if (selectedDirector) {
      sendAvailabilityRequestMutation.mutate({
        directorIds: [selectedDirector.id],
        message: customMessage
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "available":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Available</Badge>;
      case "unavailable":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Unavailable</Badge>;
      case "no_response":
        return <Badge className="bg-gray-100 text-gray-800 border-gray-200">No Response</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
    }
  };

  const pendingResponses = availabilityResponses.filter(r => r.status === "pending");
  const availableDirectors = availabilityResponses.filter(r => r.status === "available");
  const unavailableDirectors = availabilityResponses.filter(r => r.status === "unavailable");
  const noResponseDirectors = availabilityResponses.filter(r => r.status === "no_response");

  if (isLoadingProject) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="h-12 bg-gray-200 rounded animate-pulse" />
          <div className="h-64 bg-gray-200 rounded animate-pulse" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Workflow Navigation */}
        <WorkflowNavigation 
          projectId={projectId}
          currentStep="availability"
          projectStatus={project?.status || "draft"}
        />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Availability Check</h1>
            <p className="text-gray-600 mt-1">
              Manage director availability for {project?.title}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => refetchResponses()}
              disabled={isLoadingResponses}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            {availableDirectors.length > 0 && (
              <Button
                onClick={() => moveToProspectsMutation.mutate()}
                disabled={moveToProspectsMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                <Users className="mr-2 h-4 w-4" />
                Move to Prospects ({availableDirectors.length})
              </Button>
            )}
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{pendingResponses.length}</p>
                  <p className="text-gray-600">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{availableDirectors.length}</p>
                  <p className="text-gray-600">Available</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <XCircle className="h-8 w-8 text-red-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{unavailableDirectors.length}</p>
                  <p className="text-gray-600">Unavailable</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <AlertCircle className="h-8 w-8 text-gray-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{noResponseDirectors.length}</p>
                  <p className="text-gray-600">No Response</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different status views */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="pending">Pending ({pendingResponses.length})</TabsTrigger>
            <TabsTrigger value="available">Available ({availableDirectors.length})</TabsTrigger>
            <TabsTrigger value="unavailable">Unavailable ({unavailableDirectors.length})</TabsTrigger>
            <TabsTrigger value="no_response">No Response ({noResponseDirectors.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Availability Check Overview</CardTitle>
                <CardDescription>
                  Track the status of availability requests sent to curated directors
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-medium mb-2">Project Timeline</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Deadline:</span>
                          <span>{project?.deadline ? new Date(project.deadline).toLocaleDateString() : "Not set"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Status:</span>
                          <Badge variant="outline">{project?.status}</Badge>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="font-medium mb-2">Response Summary</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Total Contacted:</span>
                          <span>{availabilityResponses.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Response Rate:</span>
                          <span>
                            {availabilityResponses.length > 0 
                              ? Math.round(((availableDirectors.length + unavailableDirectors.length) / availabilityResponses.length) * 100)
                              : 0}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {[
            { key: "pending", directors: pendingResponses, title: "Pending Responses" },
            { key: "available", directors: availableDirectors, title: "Available Directors" },
            { key: "unavailable", directors: unavailableDirectors, title: "Unavailable Directors" },
            { key: "no_response", directors: noResponseDirectors, title: "No Response" }
          ].map(({ key, directors, title }) => (
            <TabsContent key={key} value={key}>
              <Card>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>
                    {directors.length} director{directors.length !== 1 ? 's' : ''} in this category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {directors.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No directors in this category</p>
                    ) : (
                      directors.map((response) => (
                        <div key={response.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={response.director.profileImageUrl} />
                              <AvatarFallback>
                                {response.director.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-medium">{response.director.name}</h3>
                              <p className="text-sm text-gray-600">
                                {response.director.location || "Location not specified"}
                              </p>
                              {response.lastContactDate && (
                                <p className="text-xs text-gray-500">
                                  Last contacted: {new Date(response.lastContactDate).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(response.status)}
                            <div className="flex space-x-2">
                              {response.status === "pending" && response.followUpCount < 2 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => sendFollowUpMutation.mutate(response.directorId)}
                                  disabled={sendFollowUpMutation.isPending}
                                >
                                  <Send className="h-4 w-4 mr-1" />
                                  Follow Up
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleSendCustomMessage(response.director)}
                              >
                                <MessageSquare className="h-4 w-4 mr-1" />
                                Message
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Custom Message Dialog */}
        <Dialog open={isMessageDialogOpen} onOpenChange={setIsMessageDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Custom Message</DialogTitle>
              <DialogDescription>
                Send a personalized message to {selectedDirector?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Enter your custom message..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsMessageDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSendMessage}
                disabled={!customMessage.trim() || sendAvailabilityRequestMutation.isPending}
              >
                <Send className="h-4 w-4 mr-1" />
                Send Message
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}