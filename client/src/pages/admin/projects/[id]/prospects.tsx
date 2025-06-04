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
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Users, Send, FileText, Eye, Download, Mail, CheckCircle, Clock, Star } from "lucide-react";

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

interface Prospect {
  id: number;
  projectId: number;
  directorId: number;
  status: "confirmed" | "pending" | "declined";
  confirmedAt?: string;
  availabilityResponse?: string;
  treatmentDeadline?: string;
  priority: number;
  notes?: string;
  director: Director;
}

interface Project {
  id: number;
  title: string;
  description: string;
  deadline?: string;
  status: string;
  budgetMin?: number;
  budgetMax?: number;
}

export default function AdminProjectProspectsPage() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("overview");
  const [isClientPackageDialogOpen, setIsClientPackageDialogOpen] = useState(false);
  const [isNotesDialogOpen, setIsNotesDialogOpen] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [prospectNotes, setProspectNotes] = useState("");
  const [clientMessage, setClientMessage] = useState("");
  const [selectedProspects, setSelectedProspects] = useState<number[]>([]);

  // Fetch project details
  const { data: project, isLoading: isLoadingProject } = useQuery<Project>({
    queryKey: [`/api/admin/projects/${projectId}`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Fetch prospects
  const { 
    data: prospects = [], 
    isLoading: isLoadingProspects,
    refetch: refetchProspects 
  } = useQuery<Prospect[]>({
    queryKey: [`/api/projects/${projectId}/prospects`],
    enabled: !!projectId && !!user && user.role === 'admin',
  });

  // Update prospect priority mutation
  const updateProspectMutation = useMutation({
    mutationFn: async (data: { prospectId: number, priority?: number, notes?: string }) => {
      return await apiRequest(
        'PUT',
        `/api/projects/${projectId}/prospects/${data.prospectId}`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Prospect updated",
        description: "Prospect information has been updated",
      });
      refetchProspects();
      setIsNotesDialogOpen(false);
      setProspectNotes("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error updating prospect",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Send to client mutation
  const sendToClientMutation = useMutation({
    mutationFn: async (data: { prospectIds: number[], message?: string }) => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/send-prospects-to-client`,
        data
      );
    },
    onSuccess: () => {
      toast({
        title: "Prospects sent to client",
        description: "Client has been notified with the prospects list",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/admin/projects/${projectId}`] });
      setIsClientPackageDialogOpen(false);
      setClientMessage("");
      setSelectedProspects([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Error sending to client",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Generate prospects package mutation
  const generatePackageMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(
        'POST',
        `/api/projects/${projectId}/generate-prospects-package`,
        {}
      );
    },
    onSuccess: (data: any) => {
      toast({
        title: "Package generated",
        description: "Prospects package is ready for download",
      });
      // Trigger download
      window.open(data.downloadUrl, '_blank');
    },
    onError: (error: Error) => {
      toast({
        title: "Error generating package",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddNotes = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setProspectNotes(prospect.notes || "");
    setIsNotesDialogOpen(true);
  };

  const handleSaveNotes = () => {
    if (selectedProspect) {
      updateProspectMutation.mutate({
        prospectId: selectedProspect.id,
        notes: prospectNotes
      });
    }
  };

  const handleSendToClient = () => {
    if (selectedProspects.length === 0) {
      toast({
        title: "No prospects selected",
        description: "Please select at least one prospect to send to client",
        variant: "destructive",
      });
      return;
    }
    setIsClientPackageDialogOpen(true);
  };

  const handleConfirmSendToClient = () => {
    sendToClientMutation.mutate({
      prospectIds: selectedProspects,
      message: clientMessage
    });
  };

  const toggleProspectSelection = (prospectId: number) => {
    setSelectedProspects(prev => 
      prev.includes(prospectId) 
        ? prev.filter(id => id !== prospectId)
        : [...prev, prospectId]
    );
  };

  const selectAllProspects = () => {
    if (selectedProspects.length === prospects.length) {
      setSelectedProspects([]);
    } else {
      setSelectedProspects(prospects.map(p => p.id));
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "confirmed":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Confirmed</Badge>;
      case "declined":
        return <Badge className="bg-red-100 text-red-800 border-red-200">Declined</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
    }
  };

  const getPriorityBadge = (priority: number) => {
    if (priority <= 3) return <Badge className="bg-red-100 text-red-800">High</Badge>;
    if (priority <= 6) return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
    return <Badge className="bg-green-100 text-green-800">Low</Badge>;
  };

  const confirmedProspects = prospects.filter(p => p.status === "confirmed");
  const pendingProspects = prospects.filter(p => p.status === "pending");
  const declinedProspects = prospects.filter(p => p.status === "declined");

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
          currentStep="prospects"
          projectStatus={project?.status || "draft"}
        />
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Prospects List</h1>
            <p className="text-gray-600 mt-1">
              Manage confirmed available directors for {project?.title}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => generatePackageMutation.mutate()}
              disabled={generatePackageMutation.isPending || prospects.length === 0}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Package
            </Button>
            <Button
              onClick={handleSendToClient}
              disabled={prospects.length === 0}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="mr-2 h-4 w-4" />
              Send to Client ({selectedProspects.length})
            </Button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Users className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{prospects.length}</p>
                  <p className="text-gray-600">Total Prospects</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{confirmedProspects.length}</p>
                  <p className="text-gray-600">Confirmed</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{pendingProspects.length}</p>
                  <p className="text-gray-600">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Star className="h-8 w-8 text-purple-500" />
                <div className="ml-4">
                  <p className="text-2xl font-bold">{selectedProspects.length}</p>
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
            <TabsTrigger value="confirmed">Confirmed ({confirmedProspects.length})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({pendingProspects.length})</TabsTrigger>
            <TabsTrigger value="declined">Declined ({declinedProspects.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <Card>
              <CardHeader>
                <CardTitle>Prospects Overview</CardTitle>
                <CardDescription>
                  Directors who confirmed availability and are ready to be presented to the client
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {prospects.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No prospects available yet</p>
                      <p className="text-sm">Complete the availability check process first</p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id="select-all"
                            checked={selectedProspects.length === prospects.length}
                            onCheckedChange={selectAllProspects}
                          />
                          <Label htmlFor="select-all">Select All Prospects</Label>
                        </div>
                        <div className="text-sm text-gray-600">
                          {selectedProspects.length} of {prospects.length} selected
                        </div>
                      </div>
                      <div className="space-y-4">
                        {prospects.map((prospect) => (
                          <div key={prospect.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center space-x-4">
                              <Checkbox
                                checked={selectedProspects.includes(prospect.id)}
                                onCheckedChange={() => toggleProspectSelection(prospect.id)}
                              />
                              <Avatar>
                                <AvatarImage src={prospect.director.profileImageUrl} />
                                <AvatarFallback>
                                  {prospect.director.name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-medium">{prospect.director.name}</h3>
                                <p className="text-sm text-gray-600">
                                  {prospect.director.location || "Location not specified"} • {prospect.director.experienceLevel || "Experience level not specified"}
                                </p>
                                {prospect.director.bio && (
                                  <p className="text-xs text-gray-500 mt-1 max-w-md truncate">
                                    {prospect.director.bio}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-3">
                              {getStatusBadge(prospect.status)}
                              {getPriorityBadge(prospect.priority)}
                              <div className="flex space-x-2">
                                {prospect.director.reelUrl && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => window.open(prospect.director.reelUrl, '_blank')}
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    View Reel
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleAddNotes(prospect)}
                                >
                                  <FileText className="h-4 w-4 mr-1" />
                                  Notes
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {[
            { key: "confirmed", prospects: confirmedProspects, title: "Confirmed Prospects" },
            { key: "pending", prospects: pendingProspects, title: "Pending Prospects" },
            { key: "declined", prospects: declinedProspects, title: "Declined Prospects" }
          ].map(({ key, prospects: tabProspects, title }) => (
            <TabsContent key={key} value={key}>
              <Card>
                <CardHeader>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>
                    {tabProspects.length} prospect{tabProspects.length !== 1 ? 's' : ''} in this category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tabProspects.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">No prospects in this category</p>
                    ) : (
                      tabProspects.map((prospect) => (
                        <div key={prospect.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={prospect.director.profileImageUrl} />
                              <AvatarFallback>
                                {prospect.director.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-medium">{prospect.director.name}</h3>
                              <p className="text-sm text-gray-600">
                                {prospect.director.location || "Location not specified"}
                              </p>
                              {prospect.confirmedAt && (
                                <p className="text-xs text-gray-500">
                                  Confirmed: {new Date(prospect.confirmedAt).toLocaleDateString()}
                                </p>
                              )}
                              {prospect.availabilityResponse && (
                                <p className="text-xs text-gray-500 mt-1 max-w-md truncate">
                                  "{prospect.availabilityResponse}"
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {getStatusBadge(prospect.status)}
                            {getPriorityBadge(prospect.priority)}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleAddNotes(prospect)}
                            >
                              <FileText className="h-4 w-4 mr-1" />
                              Notes
                            </Button>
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

        {/* Notes Dialog */}
        <Dialog open={isNotesDialogOpen} onOpenChange={setIsNotesDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Notes</DialogTitle>
              <DialogDescription>
                Add internal notes for {selectedProspect?.director.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Enter notes about this prospect..."
                  value={prospectNotes}
                  onChange={(e) => setProspectNotes(e.target.value)}
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsNotesDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveNotes}
                disabled={updateProspectMutation.isPending}
              >
                Save Notes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Client Package Dialog */}
        <Dialog open={isClientPackageDialogOpen} onOpenChange={setIsClientPackageDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Prospects to Client</DialogTitle>
              <DialogDescription>
                Send {selectedProspects.length} selected prospects to the client for shortlist selection
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="client-message">Message to Client (Optional)</Label>
                <Textarea
                  id="client-message"
                  placeholder="Add a personal message to accompany the prospects list..."
                  value={clientMessage}
                  onChange={(e) => setClientMessage(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsClientPackageDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmSendToClient}
                disabled={sendToClientMutation.isPending}
              >
                <Mail className="h-4 w-4 mr-1" />
                Send to Client
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}