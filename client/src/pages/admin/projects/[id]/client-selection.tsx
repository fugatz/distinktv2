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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CheckCircle, XCircle, Clock, Send, Users, Eye, MessageSquare, Calendar, Award } from "lucide-react";

interface Director {
  id: number;
  name: string;
  profileImageUrl?: string;
  email?: string;
  location?: string;
  experienceLevel?: string;
  reelUrl?: string;
  bio?: string;
}

interface ClientSelection {
  id: number;
  projectId: number;
  directorId: number;
  status: "pending" | "selected" | "rejected";
  clientFeedback?: string;
  selectionDate?: string;
  priority: number;
  treatmentRequested: boolean;
  treatmentDeadline?: string;
  director: Director;
}

interface Project {
  id: number;
  title: string;
  description: string;
  deadline?: string;
  status: string;
  client?: {
    id: number;
    name: string;
    email: string;
  };
}

export default function AdminClientSelectionPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("overview");
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false);
  const [isTreatmentDialogOpen, setIsTreatmentDialogOpen] = useState(false);
  const [selectedDirector, setSelectedDirector] = useState<Director | null>(null);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [treatmentDeadline, setTreatmentDeadline] = useState("");

  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Fetch client selections
  const { 
    data: clientSelections = [], 
    isLoading: isLoadingSelections,
    refetch: refetchSelections 
  } = useQuery<ClientSelection[]>({
    queryKey: [`/api/projects/${projectId}/client-selections`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Send treatment request mutation
  const requestTreatmentMutation = useMutation({
    mutationFn: async (data: { directorId: number, deadline: string, message?: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/request-treatment`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Treatment requested",
        description: "Director has been notified about treatment requirements",
      });
      refetchSelections();
      setIsTreatmentDialogOpen(false);
      setTreatmentDeadline("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error requesting treatment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Send notification to client mutation
  const notifyClientMutation = useMutation({
    mutationFn: async (data: { message: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/notify-client-selection`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Client notified",
        description: "Client has been updated about selection status",
      });
      setIsNotificationDialogOpen(false);
      setNotificationMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error notifying client",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Move to final selection mutation
  const moveToFinalSelectionMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/move-to-final-selection`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Moved to final selection",
        description: "Project status updated to final selection phase",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error moving to final selection",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRequestTreatment = (director: Director) => {
    setSelectedDirector(director);
    setIsTreatmentDialogOpen(true);
  };

  const handleConfirmTreatmentRequest = () => {
    if (selectedDirector && treatmentDeadline) {
      requestTreatmentMutation.mutate({
        directorId: selectedDirector.id,
        deadline: treatmentDeadline,
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "selected":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Selected</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
    }
  };

  const pendingSelections = clientSelections.filter(s => s.status === "pending");
  const selectedDirectors = clientSelections.filter(s => s.status === "selected");
  const rejectedDirectors = clientSelections.filter(s => s.status === "rejected");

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
          currentStep="client-selection"
          projectStatus={project?.status || "draft"}
        />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Client Selection</h1>
            <p className="text-gray-600 mt-1">
              Monitor client shortlist decisions for {project?.title}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsNotificationDialogOpen(true)}
              disabled={clientSelections.length === 0}
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              Notify Client
            </Button>
            {selectedDirectors.length > 0 && (
              <Button
                onClick={() => moveToFinalSelectionMutation.mutate()}
                disabled={moveToFinalSelectionMutation.isPending}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <Award className="mr-2 h-4 w-4" />
                Move to Final Selection
              </Button>
            )}
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{clientSelections.length}</p>
                  <p className="text-gray-600">Total Submitted</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{selectedDirectors.length}</p>
                  <p className="text-gray-600">Selected</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{pendingSelections.length}</p>
                  <p className="text-gray-600">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <XCircle className="h-8 w-8 text-red-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{rejectedDirectors.length}</p>
                  <p className="text-gray-600">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Client Information */}
        {project?.client && (
          <Card>
            <CardHeader>
              <CardTitle>Client Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                <div>
                  <h3 className="font-medium">{project.client.name}</h3>
                  <p className="text-sm text-gray-600">{project.client.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs for different status views */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="selected">Selected ({selectedDirectors.length})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({pendingSelections.length})</TabsTrigger>
            <TabsTrigger value="rejected">Rejected ({rejectedDirectors.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Selection Overview</CardTitle>
                <CardDescription>
                  Track client decisions on the submitted prospects list
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {clientSelections.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No client selections available yet</p>
                      <p className="text-sm">Send prospects to client first</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h3 className="font-medium mb-2">Selection Timeline</h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Project Deadline:</span>
                              <span>{project?.deadline ? new Date(project.deadline).toLocaleDateString() : "Not set"}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Status:</span>
                              <Badge variant="outline">{project?.status}</Badge>
                            </div>
                          </div>
                        </div>
                        <div>
                          <h3 className="font-medium mb-2">Selection Summary</h3>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Response Rate:</span>
                              <span>
                                {clientSelections.length > 0 
                                  ? Math.round(((selectedDirectors.length + rejectedDirectors.length) / clientSelections.length) * 100)
                                  : 0}%
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Selection Rate:</span>
                              <span>
                                {clientSelections.length > 0 
                                  ? Math.round((selectedDirectors.length / clientSelections.length) * 100)
                                  : 0}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {[
            { key: "selected", selections: selectedDirectors, title: "Selected Directors" },
            { key: "pending", selections: pendingSelections, title: "Pending Decisions" },
            { key: "rejected", selections: rejectedDirectors, title: "Rejected Directors" }
          ].map(({ key, selections, title }) => (
            <TabsContent key={key} value={key}>
              <Card>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>
                    {selections.length} director{selections.length !== 1 ? 's' : ''} in this category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selections.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No directors in this category</p>
                    ) : (
                      selections.map((selection) => (
                        <div key={selection.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={selection.director.profileImageUrl} />
                              <AvatarFallback>
                                {selection.director.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-medium">{selection.director.name}</h3>
                              <p className="text-sm text-gray-600">
                                {selection.director.location || "Location not specified"}
                              </p>
                              {selection.selectionDate && (
                                <p className="text-xs text-gray-500">
                                  Decision: {new Date(selection.selectionDate).toLocaleDateString()}
                                </p>
                              )}
                              {selection.clientFeedback && (
                                <p className="text-xs text-gray-500 mt-1 max-w-md truncate">
                                  Feedback: "{selection.clientFeedback}"
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(selection.status)}
                            <div className="flex space-x-2">
                              {selection.director.reelUrl && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => window.open(selection.director.reelUrl, '_blank')}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View Reel
                                </Button>
                              )}
                              {selection.status === "selected" && !selection.treatmentRequested && (
                                <Button
                                  size="sm"
                                  onClick={() => handleRequestTreatment(selection.director)}
                                  className="bg-purple-600 hover:bg-purple-700"
                                >
                                  <Send className="h-4 w-4 mr-1" />
                                  Request Treatment
                                </Button>
                              )}
                              {selection.treatmentRequested && (
                                <Badge className="bg-purple-100 text-purple-800">Treatment Requested</Badge>
                              )}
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

        {/* Treatment Request Dialog */}
        <Dialog open={isTreatmentDialogOpen} onOpenChange={setIsTreatmentDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request Treatment</DialogTitle>
              <DialogDescription>
                Request a treatment/pitch from {selectedDirector?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="deadline">Treatment Deadline</Label>
                <input
                  type="date"
                  id="deadline"
                  value={treatmentDeadline}
                  onChange={(e) => setTreatmentDeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsTreatmentDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmTreatmentRequest}
                disabled={!treatmentDeadline || requestTreatmentMutation.isPending}
              >
                <Calendar className="h-4 w-4 mr-1" />
                Request Treatment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Client Notification Dialog */}
        <Dialog open={isNotificationDialogOpen} onOpenChange={setIsNotificationDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Notify Client</DialogTitle>
              <DialogDescription>
                Send an update to the client about the selection status
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="notification-message">Message</Label>
                <Textarea
                  id="notification-message"
                  placeholder="Enter your message to the client..."
                  value={notificationMessage}
                  onChange={(e) => setNotificationMessage(e.target.value)}
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsNotificationDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => notifyClientMutation.mutate({ message: notificationMessage })}
                disabled={!notificationMessage.trim() || notifyClientMutation.isPending}
              >
                <Send className="h-4 w-4 mr-1" />
                Send Notification
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}