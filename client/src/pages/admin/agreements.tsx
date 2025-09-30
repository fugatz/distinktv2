import { useEffect, useState, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/constants";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Loader2, Upload, FileText, Download, Trash2, Plus, RefreshCw } from "lucide-react";

export default function AgreementsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const directorAgreementFileRef = useRef<HTMLInputElement>(null);
  const clientAgreementFileRef = useRef<HTMLInputElement>(null);
  
  // For adding new agreements
  const [newAgreementVersion, setNewAgreementVersion] = useState("");
  const [newAgreementType, setNewAgreementType] = useState<"director" | "client">("director");
  
  // Redirect if not admin
  useEffect(() => {
    if (!authLoading && user?.role !== "admin") {
      navigate(ROUTES.HOME);
    }
  }, [user, authLoading, navigate]);
  
  // Fetch system settings
  const { data: systemSettings, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['/api/admin/system-settings'],
    queryFn: async () => {
      const response = await fetch('/api/admin/system-settings');
      if (!response.ok) throw new Error('Failed to load system settings');
      return response.json();
    }
  });
  
  // Fetch available agreement versions
  const { data: directorAgreements, isLoading: isLoadingDirectorAgreements, refetch: refetchDirectorAgreements } = useQuery({
    queryKey: ['/api/admin/agreements/director/versions'],
    queryFn: async () => {
      const response = await fetch('/api/admin/agreements/director/versions');
      if (!response.ok) throw new Error('Failed to load director agreement versions');
      return response.json();
    }
  });
  
  const { data: clientAgreements, isLoading: isLoadingClientAgreements, refetch: refetchClientAgreements } = useQuery({
    queryKey: ['/api/admin/agreements/client/versions'],
    queryFn: async () => {
      const response = await fetch('/api/admin/agreements/client/versions');
      if (!response.ok) throw new Error('Failed to load client agreement versions');
      return response.json();
    }
  });
  
  // Agreement file upload mutation
  const uploadAgreementFileMutation = useMutation({
    mutationFn: async ({ type, version, file }: { type: 'director' | 'client', version: string, file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('version', version);
      formData.append('type', type);
      
      const response = await fetch('/api/admin/agreements/upload', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload agreement file');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Agreement Uploaded",
        description: `The agreement file for version ${data.version} has been uploaded successfully.`,
      });
      
      // Refresh the list of agreements
      if (data.type === 'director') {
        refetchDirectorAgreements();
      } else {
        refetchClientAgreements();
      }
      
      // Reset form
      setNewAgreementVersion("");
      if (newAgreementType === 'director') {
        if (directorAgreementFileRef.current) {
          directorAgreementFileRef.current.value = "";
        }
      } else {
        if (clientAgreementFileRef.current) {
          clientAgreementFileRef.current.value = "";
        }
      }
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Update system settings mutation
  const updateSystemSettingsMutation = useMutation({
    mutationFn: async ({ key, value }: { key: string, value: any }) => {
      const response = await fetch(`/api/admin/system-settings/${key}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ value }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update system setting');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/system-settings'] });
      toast({
        title: "Setting Updated",
        description: `The ${data.key} has been updated to ${data.value}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Handle agreement file upload
  const handleAgreementFileUpload = (type: 'director' | 'client') => {
    const fileInput = type === 'director' ? directorAgreementFileRef.current : clientAgreementFileRef.current;
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      toast({
        title: "No File Selected",
        description: "Please select a file to upload.",
        variant: "destructive"
      });
      return;
    }
    
    if (!newAgreementVersion) {
      toast({
        title: "Version Required",
        description: "Please enter a version number for the new agreement.",
        variant: "destructive"
      });
      return;
    }
    
    const file = fileInput.files[0];
    uploadAgreementFileMutation.mutate({ type, version: newAgreementVersion, file });
  };
  
  // Handle setting current version
  const handleSetCurrentVersion = (type: 'director' | 'client', version: string) => {
    const key = type === 'director' ? 'directorAgreementVersion' : 'clientAgreementVersion';
    updateSystemSettingsMutation.mutate({ key, value: version });
  };
  
  // Download agreement file
  const handleDownloadAgreement = async (type: 'director' | 'client', version: string, format: string) => {
    try {
      const response = await fetch(`/api/admin/agreements/${type}/${version}`);
      if (!response.ok) {
        throw new Error('Failed to download agreement');
      }
      
      const data = await response.json();
      
      // Create a download link with appropriate MIME type
      let mimeType = 'text/plain';
      if (format === 'html') mimeType = 'text/html';
      else if (format === 'pdf') mimeType = 'application/pdf';
      else if (format === 'md') mimeType = 'text/markdown';
      
      const blob = new Blob([data.content], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `agreement-${type}-v${version}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      });
    }
  };
  
  if (authLoading || isLoadingSettings) {
    return (
      <AdminLayout title="Agreement Management">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }
  
  // If not an admin, don't render the content
  if (user?.role !== "admin") {
    return null;
  }
  
  const currentDirectorVersion = systemSettings?.directorAgreementVersion || "1.0";
  const currentClientVersion = systemSettings?.clientAgreementVersion || "1.0";
  
  const directorVersions = directorAgreements?.versions || [];
  const clientVersions = clientAgreements?.versions || [];
  
  return (
    <AdminLayout title="Agreement Management">
      <div className="space-y-6">
        
        <Separator />
        
        <Tabs defaultValue="director" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="director">
              <FileText className="h-4 w-4 mr-2" />
              Director Agreements
            </TabsTrigger>
            <TabsTrigger value="client">
              <FileText className="h-4 w-4 mr-2" />
              Client Agreements
            </TabsTrigger>
            <TabsTrigger value="signed">
              <Download className="h-4 w-4 mr-2" />
              Signed Agreements
            </TabsTrigger>
          </TabsList>
          
          {/* Director Agreements */}
          <TabsContent value="director" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add New Director Agreement</CardTitle>
                <CardDescription>
                  Upload a new version of the director agreement.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="directorAgreementVersion">Version Number</Label>
                    <Input 
                      id="directorAgreementVersion" 
                      value={newAgreementVersion}
                      onChange={(e) => setNewAgreementVersion(e.target.value)}
                      placeholder="e.g., 1.0, 1.1, 2.0"
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter the version number for the new agreement.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="directorAgreementFile">Agreement File</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        id="directorAgreementFile"
                        type="file"
                        ref={directorAgreementFileRef}
                        accept=".txt,.html,.pdf,.md"
                      />
                      <Button 
                        onClick={() => handleAgreementFileUpload('director')}
                        variant="outline"
                        disabled={uploadAgreementFileMutation.isPending}
                        size="sm"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        {uploadAgreementFileMutation.isPending ? 'Uploading...' : 'Upload'}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Upload the agreement document (.txt, .html, .pdf, or .md)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Manage Talent Agreements</CardTitle>
                <CardDescription>
                  View and manage existing talent agreement versions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingDirectorAgreements ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : directorVersions.length > 0 ? (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-medium">All Director Agreements</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Current Version: <span className="font-semibold text-primary">v{currentDirectorVersion}</span>
                        </span>
                        <Button 
                          variant="outline" 
                          onClick={() => refetchDirectorAgreements()}
                          size="sm"
                          className="h-8"
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Refresh
                        </Button>
                      </div>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-3 px-4">Version</th>
                            <th className="text-left py-3 px-4">Status</th>
                            <th className="text-left py-3 px-4">Format</th>
                            <th className="text-left py-3 px-4">Date Uploaded</th>
                            <th className="text-left py-3 px-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {directorVersions.map((version: any, index: number) => {
                            // For demo purposes, generate a date
                            // In production, you should store this in the database
                            const uploadDate = new Date();
                            uploadDate.setDate(uploadDate.getDate() - (index * 15)); // Just for demo - older versions have earlier dates
                            
                            return (
                              <tr key={index} className="border-b hover:bg-gray-50">
                                <td className="py-3 px-4 font-medium">v{version.version}</td>
                                <td className="py-3 px-4">
                                  {version.version === currentDirectorVersion ? (
                                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                      <span className="h-1.5 w-1.5 rounded-full bg-green-800"></span>
                                      Current
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                      <span className="h-1.5 w-1.5 rounded-full bg-gray-800"></span>
                                      Archived
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 uppercase">{version.format}</td>
                                <td className="py-3 px-4 text-muted-foreground text-sm">
                                  {uploadDate.toLocaleDateString("en-US", {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDownloadAgreement('director', version.version, version.format)}
                                    >
                                      <Download className="h-4 w-4 mr-2" />
                                      Download
                                    </Button>
                                    
                                    {version.version !== currentDirectorVersion && (
                                      <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleSetCurrentVersion('director', version.version)}
                                      >
                                        Set as Current
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-medium">All Director Agreements</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Current Version: <span className="font-semibold text-primary">v{currentDirectorVersion}</span>
                        </span>
                        <Button 
                          variant="outline" 
                          onClick={() => refetchDirectorAgreements()}
                          size="sm"
                          className="h-8"
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Refresh
                        </Button>
                      </div>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-3 px-4">Version</th>
                            <th className="text-left py-3 px-4">Status</th>
                            <th className="text-left py-3 px-4">Format</th>
                            <th className="text-left py-3 px-4">Date Uploaded</th>
                            <th className="text-left py-3 px-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td colSpan={5} className="text-center py-8">
                              <p className="text-muted-foreground">No director agreements found.</p>
                              <p className="text-sm text-muted-foreground mt-1">Upload a new agreement using the form above.</p>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => refetchDirectorAgreements()}
                  size="sm"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh List
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          {/* Client Agreements */}
          <TabsContent value="client" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add New Client Agreement</CardTitle>
                <CardDescription>
                  Upload a new version of the client agreement.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientAgreementVersion">Version Number</Label>
                    <Input 
                      id="clientAgreementVersion" 
                      value={newAgreementVersion}
                      onChange={(e) => setNewAgreementVersion(e.target.value)}
                      placeholder="e.g., 1.0, 1.1, 2.0"
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter the version number for the new agreement.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="clientAgreementFile">Agreement File</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        id="clientAgreementFile"
                        type="file"
                        ref={clientAgreementFileRef}
                        accept=".txt,.html,.pdf,.md"
                      />
                      <Button 
                        onClick={() => handleAgreementFileUpload('client')}
                        variant="outline"
                        disabled={uploadAgreementFileMutation.isPending}
                        size="sm"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        {uploadAgreementFileMutation.isPending ? 'Uploading...' : 'Upload'}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Upload the agreement document (.txt, .html, .pdf, or .md)
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Manage Brand Agreements</CardTitle>
                <CardDescription>
                  View and manage existing brand agreement versions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingClientAgreements ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : clientVersions.length > 0 ? (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-medium">All Client Agreements</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Current Version: <span className="font-semibold text-primary">v{currentClientVersion}</span>
                        </span>
                        <Button 
                          variant="outline" 
                          onClick={() => refetchClientAgreements()}
                          size="sm"
                          className="h-8"
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Refresh
                        </Button>
                      </div>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-3 px-4">Version</th>
                            <th className="text-left py-3 px-4">Status</th>
                            <th className="text-left py-3 px-4">Format</th>
                            <th className="text-left py-3 px-4">Date Uploaded</th>
                            <th className="text-left py-3 px-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {clientVersions.map((version: any, index: number) => {
                            // For demo purposes, generate a date
                            // In production, you should store this in the database
                            const uploadDate = new Date();
                            uploadDate.setDate(uploadDate.getDate() - (index * 15)); // Just for demo - older versions have earlier dates
                            
                            return (
                              <tr key={index} className="border-b hover:bg-gray-50">
                                <td className="py-3 px-4 font-medium">v{version.version}</td>
                                <td className="py-3 px-4">
                                  {version.version === currentClientVersion ? (
                                    <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                      <span className="h-1.5 w-1.5 rounded-full bg-green-800"></span>
                                      Current
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                      <span className="h-1.5 w-1.5 rounded-full bg-gray-800"></span>
                                      Archived
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 uppercase">{version.format}</td>
                                <td className="py-3 px-4 text-muted-foreground text-sm">
                                  {uploadDate.toLocaleDateString("en-US", {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric'
                                  })}
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDownloadAgreement('client', version.version, version.format)}
                                    >
                                      <Download className="h-4 w-4 mr-2" />
                                      Download
                                    </Button>
                                    
                                    {version.version !== currentClientVersion && (
                                      <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleSetCurrentVersion('client', version.version)}
                                      >
                                        Set as Current
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-medium">All Client Agreements</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          Current Version: <span className="font-semibold text-primary">v{currentClientVersion}</span>
                        </span>
                        <Button 
                          variant="outline" 
                          onClick={() => refetchClientAgreements()}
                          size="sm"
                          className="h-8"
                        >
                          <RefreshCw className="h-3.5 w-3.5 mr-1" />
                          Refresh
                        </Button>
                      </div>
                    </div>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left py-3 px-4">Version</th>
                            <th className="text-left py-3 px-4">Status</th>
                            <th className="text-left py-3 px-4">Format</th>
                            <th className="text-left py-3 px-4">Date Uploaded</th>
                            <th className="text-left py-3 px-4">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td colSpan={5} className="text-center py-8">
                              <p className="text-muted-foreground">No client agreements found.</p>
                              <p className="text-sm text-muted-foreground mt-1">Upload a new agreement using the form above.</p>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => refetchClientAgreements()}
                  size="sm"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh List
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Signed Agreements */}
          <TabsContent value="signed" className="space-y-4">
            <SignedAgreementsList />
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

// Signed Agreements List Component
function SignedAgreementsList() {
  const { toast } = useToast();

  // Fetch signed agreements from BoldSign API
  const { data: signedAgreementsData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/admin/agreements/signed'],
    queryFn: async () => {
      console.log('🔍 Fetching signed agreements from BoldSign API...');
      const response = await fetch('/api/admin/agreements/signed?pageSize=100');
      console.log('📥 Response status:', response.status);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Failed to fetch signed agreements:', errorData);
        throw new Error(errorData.error || 'Failed to load signed agreements');
      }
      const data = await response.json();
      console.log('✅ Signed agreements data:', data);
      return data;
    },
    retry: 1
  });

  // Show error message if query failed
  if (error) {
    console.error('Query error:', error);
    toast({
      title: "Error Loading Signed Agreements",
      description: error instanceof Error ? error.message : "Failed to fetch from BoldSign API",
      variant: "destructive"
    });
  }

  const signedAgreements = signedAgreementsData?.agreements || [];
  const pageDetails = signedAgreementsData?.pageDetails;

  // Handle download of signed PDF
  const handleDownloadSignedPDF = async (documentId: string, title: string) => {
    try {
      const response = await fetch(`/api/admin/agreements/signed/${documentId}/download`);
      if (!response.ok) throw new Error('Failed to download signed document');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${title.replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Download Started",
        description: "The signed agreement PDF is being downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Signed Agreements from BoldSign</CardTitle>
        <CardDescription>
          View and download all completed agreements signed through BoldSign.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : signedAgreements.length > 0 ? (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-medium">All Signed Agreements</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  Total: <span className="font-semibold text-primary">{pageDetails?.totalRecordsCount || signedAgreements.length}</span>
                </span>
                <Button 
                  variant="outline" 
                  onClick={() => refetch()}
                  size="sm"
                  className="h-8"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1" />
                  Refresh
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Agreement Title</th>
                    <th className="text-left py-3 px-4">Signer</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Date Signed</th>
                    <th className="text-left py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {signedAgreements.map((agreement: any) => {
                    const signedDate = agreement.activityDate 
                      ? new Date(agreement.activityDate * 1000).toLocaleDateString("en-US", {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'N/A';

                    // Get first signer details
                    const firstSigner = agreement.signerDetails && agreement.signerDetails.length > 0 
                      ? agreement.signerDetails[0] 
                      : null;

                    return (
                      <tr key={agreement.documentId} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium">{agreement.messageTitle || 'Untitled Agreement'}</td>
                        <td className="py-3 px-4">
                          {firstSigner ? (
                            <div className="flex flex-col">
                              <span className="font-medium">{firstSigner.signerName}</span>
                              <span className="text-xs text-muted-foreground">{firstSigner.signerEmail}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">No signer info</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                            <span className="h-1.5 w-1.5 rounded-full bg-green-800"></span>
                            {agreement.status || 'Completed'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-muted-foreground text-sm">
                          {signedDate}
                        </td>
                        <td className="py-3 px-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadSignedPDF(agreement.documentId, agreement.messageTitle)}
                            data-testid={`download-signed-agreement-${agreement.documentId}`}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download PDF
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-medium">All Signed Agreements</h3>
              <Button 
                variant="outline" 
                onClick={() => refetch()}
                size="sm"
                className="h-8"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Refresh
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Agreement Title</th>
                    <th className="text-left py-3 px-4">Signer</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Date Signed</th>
                    <th className="text-left py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={5} className="text-center py-8">
                      <p className="text-muted-foreground">No signed agreements found.</p>
                      <p className="text-sm text-muted-foreground mt-1">Signed agreements will appear here once completed in BoldSign.</p>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-end">
        <Button 
          variant="outline" 
          onClick={() => refetch()}
          size="sm"
        >
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh List
        </Button>
      </CardFooter>
    </Card>
  );
}