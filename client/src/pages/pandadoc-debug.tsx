import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery } from '@tanstack/react-query';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { FileText, Info, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

export default function PandaDocDebugPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [directorId, setDirectorId] = useState<string>('');
  const [logs, setLogs] = useState<string[]>([]);
  const [apiResponses, setApiResponses] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [currentDocumentId, setCurrentDocumentId] = useState<string | null>(null);
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Add a log entry with timestamp
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  // Add an API response
  const addApiResponse = (endpoint: string, status: number, data: any) => {
    setApiResponses(prev => [
      ...prev,
      {
        timestamp: new Date().toLocaleTimeString(),
        endpoint,
        status,
        data
      }
    ]);
  };

  // Scroll to bottom of logs when new entries added
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  // Fetch system settings for PandaDoc templates
  const { data: systemSettings } = useQuery({
    queryKey: ['/api/admin/system-settings'],
    enabled: !!user && user.role === 'admin',
  });

  // Create a test document
  const createTestDocument = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    addLog(`Creating test signature document for director ID: ${directorId}`);

    try {
      // Make the request with detailed logging
      addLog('Sending POST request to /api/directors/:id/signature');
      const startTime = performance.now();
      
      const response = await fetch(`/api/directors/${directorId}/signature`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Debug-Mode': 'true'
        }
      });
      
      const endTime = performance.now();
      addLog(`Request completed in ${(endTime - startTime).toFixed(2)}ms with status ${response.status}`);

      // Try to parse response as JSON
      let responseData;
      try {
        responseData = await response.json();
        addLog('Successfully parsed response JSON');
      } catch (parseError) {
        addLog(`Error parsing response: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
        responseData = { error: 'Failed to parse response' };
      }

      // Log the response
      addApiResponse(`/api/directors/${directorId}/signature`, response.status, responseData);

      if (response.ok) {
        addLog('Signature request created successfully');
        
        if (responseData && (responseData.signatureRequestId || responseData.id || responseData.documentId)) {
          const docId = responseData.signatureRequestId || responseData.id || responseData.documentId;
          setCurrentDocumentId(docId);
          
          // Try to get a signing URL if available
          const signingUrl = responseData.signingUrl || responseData.url || 
            `https://app.pandadoc.com/document/${docId}`;
          
          setDocumentUrl(signingUrl);
          addLog(`Document ID: ${docId}`);
          addLog(`Signing URL: ${signingUrl}`);
          
          toast({
            title: "Success",
            description: "Document created successfully",
          });
        } else {
          addLog('Warning: Document created but no document ID was returned');
          toast({
            title: "Warning",
            description: "Document created but no document ID was returned",
            variant: "default",
          });
        }
      } else {
        addLog(`Error creating document: ${response.status} ${response.statusText}`);
        toast({
          title: "Error",
          description: `Failed to create document: ${response.status} ${response.statusText}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      addLog(`Exception: ${error instanceof Error ? error.message : String(error)}`);
      console.error('Document creation error:', error);
      toast({
        title: "Error",
        description: "An exception occurred while creating the document",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  // Check document status
  const checkDocumentStatus = async () => {
    if (!currentDocumentId) {
      toast({
        title: "Error",
        description: "No document ID available",
        variant: "destructive",
      });
      return;
    }

    addLog(`Checking status for document ID: ${currentDocumentId}`);

    try {
      const response = await fetch(`/api/pandadoc/documents/${currentDocumentId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseData = await response.json().catch(() => ({}));
      addApiResponse(`/api/pandadoc/documents/${currentDocumentId}`, response.status, responseData);

      if (response.ok) {
        addLog(`Document status: ${responseData.status || 'unknown'}`);
        toast({
          title: "Status Retrieved",
          description: `Document status: ${responseData.status || 'unknown'}`,
        });
      } else {
        addLog(`Error getting document status: ${response.status} ${response.statusText}`);
        toast({
          title: "Error",
          description: "Failed to get document status",
          variant: "destructive",
        });
      }
    } catch (error) {
      addLog(`Exception when checking status: ${error instanceof Error ? error.message : String(error)}`);
      console.error('Status check error:', error);
      toast({
        title: "Error",
        description: "An exception occurred while checking document status",
        variant: "destructive",
      });
    }
  };

  // Check for director profile
  const checkDirectorProfile = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    addLog(`Checking profile for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseData = await response.json().catch(() => ({}));
      addApiResponse(`/api/directors/${directorId}`, response.status, responseData);

      if (response.ok) {
        addLog(`Director profile found: ${responseData.firstName} ${responseData.lastName}`);
        toast({
          title: "Success",
          description: "Director profile found",
        });
      } else {
        addLog(`Error getting director profile: ${response.status} ${response.statusText}`);
        toast({
          title: "Error",
          description: "Failed to get director profile",
          variant: "destructive",
        });
      }
    } catch (error) {
      addLog(`Exception: ${error instanceof Error ? error.message : String(error)}`);
      console.error('Profile check error:', error);
      toast({
        title: "Error",
        description: "An exception occurred while checking director profile",
        variant: "destructive",
      });
    }
  };

  // View signature status
  const checkSignatureStatus = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    addLog(`Checking signature status for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}/signature-status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseData = await response.json().catch(() => ({}));
      addApiResponse(`/api/directors/${directorId}/signature-status`, response.status, responseData);

      if (response.ok) {
        if (responseData.signatureRequestId) {
          setCurrentDocumentId(responseData.signatureRequestId);
          setDocumentUrl(responseData.signingUrl || `https://app.pandadoc.com/document/${responseData.signatureRequestId}`);
        }
        
        addLog(`Signature status: ${responseData.signatureStatus || 'No status'}`);
        addLog(`Agreement accepted: ${responseData.agreementAccepted ? 'Yes' : 'No'}`);
        if (responseData.agreementVersion) {
          addLog(`Agreement version: ${responseData.agreementVersion}`);
        }
        
        toast({
          title: "Status Retrieved",
          description: `Signature status: ${responseData.signatureStatus || 'No status'}`,
        });
      } else {
        addLog(`Error getting signature status: ${response.status} ${response.statusText}`);
        toast({
          title: "Error",
          description: "Failed to get signature status",
          variant: "destructive",
        });
      }
    } catch (error) {
      addLog(`Exception: ${error instanceof Error ? error.message : String(error)}`);
      console.error('Signature status check error:', error);
      toast({
        title: "Error",
        description: "An exception occurred while checking signature status",
        variant: "destructive",
      });
    }
  };

  // Reset director's signature
  const resetSignature = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    addLog(`Resetting signature for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}/reset-signature`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const responseData = await response.json().catch(() => ({}));
      addApiResponse(`/api/directors/${directorId}/reset-signature`, response.status, responseData);

      if (response.ok) {
        addLog('Signature reset successfully');
        setCurrentDocumentId(null);
        setDocumentUrl(null);
        toast({
          title: "Success",
          description: "Signature reset successfully",
        });
      } else {
        addLog(`Error resetting signature: ${response.status} ${response.statusText}`);
        toast({
          title: "Error",
          description: "Failed to reset signature",
          variant: "destructive",
        });
      }
    } catch (error) {
      addLog(`Exception: ${error instanceof Error ? error.message : String(error)}`);
      console.error('Signature reset error:', error);
      toast({
        title: "Error",
        description: "An exception occurred while resetting signature",
        variant: "destructive",
      });
    }
  };

  // Clear logs
  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared');
  };

  // Clear API responses
  const clearApiResponses = () => {
    setApiResponses([]);
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container mx-auto py-10">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            This debugging tool is only available to administrators.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-3xl font-bold">PandaDoc Integration Debug Tool</h1>
      <p className="text-muted-foreground">
        Use this tool to debug the PandaDoc integration with detailed logs and API response tracking.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Director Agreement Test</CardTitle>
          <CardDescription>Create and manage test agreements</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="directorId">Director ID</Label>
              <Input
                id="directorId"
                value={directorId}
                onChange={(e) => setDirectorId(e.target.value)}
                placeholder="Enter director ID"
                className="mt-1"
              />
            </div>
            <div className="md:col-span-2">
              <Label>Current Document ID</Label>
              <div className="mt-1 p-2 border rounded-md bg-muted truncate">
                {currentDocumentId || 'No document created'}
              </div>
            </div>
          </div>

          {systemSettings && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Template Information</AlertTitle>
              <AlertDescription>
                <div className="text-sm">
                  <p>Template ID: {systemSettings?.["pandadoc.directorAgreementTemplateId"] || "Not configured"}</p>
                  <p>Latest Agreement Version: {systemSettings?.directorAgreementVersion || "1.0"}</p>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {documentUrl && (
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertTitle>Document URL</AlertTitle>
              <AlertDescription>
                <a 
                  href={documentUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-blue-600 hover:underline break-all"
                >
                  {documentUrl}
                </a>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
          <Button onClick={checkDirectorProfile}>Check Director Profile</Button>
          <Button onClick={checkSignatureStatus}>Check Signature Status</Button>
          <Button onClick={createTestDocument} disabled={isCreating}>
            {isCreating ? 'Creating...' : 'Create Test Document'}
          </Button>
          <Button onClick={checkDocumentStatus} disabled={!currentDocumentId}>
            Check Document Status
          </Button>
          <Button variant="destructive" onClick={resetSignature}>
            Reset Signature
          </Button>
        </CardFooter>
      </Card>

      <Tabs defaultValue="logs">
        <TabsList>
          <TabsTrigger value="logs">Debug Logs</TabsTrigger>
          <TabsTrigger value="responses">API Responses</TabsTrigger>
        </TabsList>
        <TabsContent value="logs">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Debug Logs</CardTitle>
              <Button variant="outline" onClick={clearLogs}>Clear Logs</Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80 border rounded-md p-4 bg-slate-50 dark:bg-slate-900">
                <div className="font-mono text-sm whitespace-pre-wrap">
                  {logs.length === 0 ? (
                    <p className="text-muted-foreground italic">No logs yet. Actions will be logged here.</p>
                  ) : (
                    logs.map((log, index) => (
                      <div key={index} className="py-1">{log}</div>
                    ))
                  )}
                  <div ref={logsEndRef} />
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="responses">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>API Responses</CardTitle>
              <Button variant="outline" onClick={clearApiResponses}>Clear Responses</Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-80 space-y-4">
                {apiResponses.length === 0 ? (
                  <p className="text-muted-foreground italic">No API responses recorded yet.</p>
                ) : (
                  apiResponses.map((resp, index) => (
                    <div key={index} className="mb-4 border rounded-md overflow-hidden">
                      <div className="bg-slate-100 dark:bg-slate-800 p-3 flex justify-between items-center">
                        <div>
                          <span className="font-medium">{resp.endpoint}</span>
                          <span className="text-xs text-muted-foreground ml-2">{resp.timestamp}</span>
                        </div>
                        <div className="flex items-center">
                          {resp.status >= 200 && resp.status < 300 ? (
                            <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 mr-1" />
                          )}
                          <span className={`text-sm ${
                            resp.status >= 200 && resp.status < 300 
                              ? 'text-green-600' 
                              : 'text-red-600'
                          }`}>
                            Status: {resp.status}
                          </span>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-900">
                        <Textarea
                          readOnly
                          className="font-mono text-sm"
                          value={JSON.stringify(resp.data, null, 2)}
                          rows={10}
                        />
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}