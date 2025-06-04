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
import { Trophy, FileText, Eye, Send, Calendar, CheckCircle, XCircle, Clock, Star, Award } from "lucide-react";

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

interface Treatment {
  id: number;
  directorId: number;
  projectId: number;
  title: string;
  description?: string;
  submittedAt: string;
  fileUrl?: string;
  status: "submitted" | "reviewed" | "approved" | "rejected";
  clientFeedback?: string;
  adminNotes?: string;
  director: Director;
}

interface FinalSelection {
  id: number;
  projectId: number;
  directorId: number;
  selectedAt: string;
  selectionReason?: string;
  contractStatus: "pending" | "sent" | "signed" | "completed";
  awardDate?: string;
  director: Director;
  treatment?: Treatment;
}

interface Project {
  id: number;
  title: string;
  description: string;
  deadline?: string;
  status: string;
  budgetMin?: number;
  budgetMax?: number;
  client?: {
    id: number;
    name: string;
    email: string;
  };
}

export default function AdminFinalSelectionPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("overview");
  const [isSelectionDialogOpen, setIsSelectionDialogOpen] = useState(false);
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null);
  const [selectionReason, setSelectionReason] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Fetch treatments
  const { 
    data: treatments = [], 
    isLoading: isLoadingTreatments,
    refetch: refetchTreatments 
  } = useQuery<Treatment[]>({
    queryKey: [`/api/projects/${projectId}/treatments`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Fetch final selection
  const { 
    data: finalSelection, 
    isLoading: isLoadingFinalSelection,
    refetch: refetchFinalSelection 
  } = useQuery<FinalSelection>({
    queryKey: [`/api/projects/${projectId}/final-selection`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Make final selection mutation
  const makeFinalSelectionMutation = useMutation({
    mutationFn: async (data: { treatmentId: number, reason?: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/make-final-selection`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Final selection made",
        description: "Director has been selected for the project",
      });
      refetchFinalSelection();
      refetchTreatments();
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setIsSelectionDialogOpen(false);
      setSelectionReason("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error making selection",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update treatment status mutation
  const updateTreatmentMutation = useMutation({
    mutationFn: async (data: { treatmentId: number, status: string, feedback?: string }) => {
      return await apiRequest(
        'PUT',
        `/api/projects/${projectId}/treatments/${data.treatmentId}`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Treatment updated",
        description: "Treatment status has been updated",
      });
      refetchTreatments();
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating treatment",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Send contract mutation
  const sendContractMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/send-contract`,
        {}
      );
    },
    onSuccess: () => {
      toast({
        title: "Contract sent",
        description: "Contract has been sent to the selected director",
      });
      refetchFinalSelection();
    },
    onError: (error: Error) => {
      toast({
        title: "Error sending contract",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Notify all directors mutation
  const notifyDirectorsMutation = useMutation({
    mutationFn: async (data: { message: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/notify-final-selection`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Directors notified",
        description: "All directors have been notified about the final selection",
      });
      setIsNotificationDialogOpen(false);
      setNotificationMessage("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error notifying directors",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSelectWinner = (treatment: Treatment) => {
    setSelectedTreatment(treatment);
    setIsSelectionDialogOpen(true);
  };

  const handleConfirmSelection = () => {
    if (selectedTreatment) {
      makeFinalSelectionMutation.mutate({
        treatmentId: selectedTreatment.id,
        reason: selectionReason
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Rejected</Badge>;
      case "reviewed":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Reviewed</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Submitted</Badge>;
    }
  };

  const getContractStatusBadge = (status: string) => {
    switch (status) {
      case "signed":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Signed</Badge>;
      case "sent":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Sent</Badge>;
      case "completed":
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200">Completed</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
    }
  };

  const submittedTreatments = treatments.filter(t => t.status === "submitted");
  const reviewedTreatments = treatments.filter(t => t.status === "reviewed");
  const approvedTreatments = treatments.filter(t => t.status === "approved");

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
          currentStep="final-selection"
          projectStatus={project?.status || "draft"}
        />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Final Selection</h1>
            <p className="text-gray-600 mt-1">
              Review treatments and make the final director selection for {project?.title}
            </p>
          </div>
          <div className="flex gap-2">
            {finalSelection && finalSelection.contractStatus === "pending" && (
              <Button
                onClick={() => sendContractMutation.mutate()}
                disabled={sendContractMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <FileText className="mr-2 h-4 w-4" />
                Send Contract
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => setIsNotificationDialogOpen(true)}
              disabled={treatments.length === 0}
            >
              <Send className="mr-2 h-4 w-4" />
              Notify Directors
            </Button>
          </div>
        </div>

        {/* Final Selection Summary */}
        {finalSelection && (
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="flex items-center text-green-800">
                <Trophy className="mr-2 h-5 w-5" />
                Final Selection Made
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={finalSelection.director.profileImageUrl} />
                    <AvatarFallback>
                      {finalSelection.director.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-green-800">{finalSelection.director.name}</h3>
                    <p className="text-sm text-green-600">
                      Selected on {new Date(finalSelection.selectedAt).toLocaleDateString()}
                    </p>
                    {finalSelection.selectionReason && (
                      <p className="text-xs text-green-600 mt-1">
                        Reason: {finalSelection.selectionReason}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className="mb-2">
                    {getContractStatusBadge(finalSelection.contractStatus)}
                  </div>
                  {finalSelection.awardDate && (
                    <p className="text-xs text-green-600">
                      Awarded: {new Date(finalSelection.awardDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{treatments.length}</p>
                  <p className="text-gray-600">Total Treatments</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{submittedTreatments.length}</p>
                  <p className="text-gray-600">Pending Review</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{approvedTreatments.length}</p>
                  <p className="text-gray-600">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Award className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{finalSelection ? 1 : 0}</p>
                  <p className="text-gray-600">Selected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different views */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="submitted">Submitted ({submittedTreatments.length})</TabsTrigger>
            <TabsTrigger value="reviewed">Reviewed ({reviewedTreatments.length})</TabsTrigger>
            <TabsTrigger value="approved">Approved ({approvedTreatments.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Treatment Review Overview</CardTitle>
                <CardDescription>
                  Review submitted treatments and make the final director selection
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {treatments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No treatments submitted yet</p>
                      <p className="text-sm">Treatments will appear here once directors submit them</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {treatments.map((treatment) => (
                        <div key={treatment.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={treatment.director.profileImageUrl} />
                              <AvatarFallback>
                                {treatment.director.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-medium">{treatment.director.name}</h3>
                              <p className="text-sm text-gray-600">{treatment.title}</p>
                              <p className="text-xs text-gray-500">
                                Submitted: {new Date(treatment.submittedAt).toLocaleDateString()}
                              </p>
                              {treatment.description && (
                                <p className="text-xs text-gray-500 mt-1 max-w-md truncate">
                                  {treatment.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(treatment.status)}
                            <div className="flex space-x-2">
                              {treatment.fileUrl && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => window.open(treatment.fileUrl, '_blank')}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View
                                </Button>
                              )}
                              {treatment.status === "submitted" && (
                                <Select
                                  onValueChange={(value) => updateTreatmentMutation.mutate({
                                    treatmentId: treatment.id,
                                    status: value
                                  })}
                                >
                                  <SelectTrigger className="w-32">
                                    <SelectValue placeholder="Review" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="reviewed">Mark Reviewed</SelectItem>
                                    <SelectItem value="approved">Approve</SelectItem>
                                    <SelectItem value="rejected">Reject</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                              {treatment.status === "approved" && !finalSelection && (
                                <Button
                                  size="sm"
                                  onClick={() => handleSelectWinner(treatment)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <Trophy className="h-4 w-4 mr-1" />
                                  Select Winner
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {[
            { key: "submitted", treatments: submittedTreatments, title: "Submitted Treatments" },
            { key: "reviewed", treatments: reviewedTreatments, title: "Reviewed Treatments" },
            { key: "approved", treatments: approvedTreatments, title: "Approved Treatments" }
          ].map(({ key, treatments: tabTreatments, title }) => (
            <TabsContent key={key} value={key}>
              <Card>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>
                    {tabTreatments.length} treatment{tabTreatments.length !== 1 ? 's' : ''} in this category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tabTreatments.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No treatments in this category</p>
                    ) : (
                      tabTreatments.map((treatment) => (
                        <div key={treatment.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={treatment.director.profileImageUrl} />
                              <AvatarFallback>
                                {treatment.director.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-medium">{treatment.director.name}</h3>
                              <p className="text-sm text-gray-600">{treatment.title}</p>
                              <p className="text-xs text-gray-500">
                                Submitted: {new Date(treatment.submittedAt).toLocaleDateString()}
                              </p>
                              {treatment.clientFeedback && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Client feedback: "{treatment.clientFeedback}"
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(treatment.status)}
                            <div className="flex space-x-2">
                              {treatment.fileUrl && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => window.open(treatment.fileUrl, '_blank')}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View
                                </Button>
                              )}
                              {key === "approved" && !finalSelection && (
                                <Button
                                  size="sm"
                                  onClick={() => handleSelectWinner(treatment)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <Trophy className="h-4 w-4 mr-1" />
                                  Select Winner
                                </Button>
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

        {/* Final Selection Dialog */}
        <Dialog open={isSelectionDialogOpen} onOpenChange={setIsSelectionDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Make Final Selection</DialogTitle>
              <DialogDescription>
                Select {selectedTreatment?.director.name} as the winning director for this project
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="selection-reason">Selection Reason (Optional)</Label>
                <Textarea
                  id="selection-reason"
                  placeholder="Enter the reason for this selection..."
                  value={selectionReason}
                  onChange={(e) => setSelectionReason(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsSelectionDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmSelection}
                disabled={makeFinalSelectionMutation.isPending}
                className="bg-green-600 hover:bg-green-700"
              >
                <Trophy className="h-4 w-4 mr-1" />
                Confirm Selection
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Notification Dialog */}
        <Dialog open={isNotificationDialogOpen} onOpenChange={setIsNotificationDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Notify Directors</DialogTitle>
              <DialogDescription>
                Send notification to all directors about the final selection outcome
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="notification-message">Message</Label>
                <Textarea
                  id="notification-message"
                  placeholder="Enter your message to directors..."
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
                onClick={() => notifyDirectorsMutation.mutate({ message: notificationMessage })}
                disabled={!notificationMessage.trim() || notifyDirectorsMutation.isPending}
              >
                <Send className="h-4 w-4 mr-1" />
                Send Notifications
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}