import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { InfoIcon } from 'lucide-react';

export default function PandadocTester() {
  const { toast } = useToast();
  const [directorId, setDirectorId] = useState<string>('');
  const [documentId, setDocumentId] = useState<string>('');
  const [responseData, setResponseData] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch system settings to get template IDs
  const { data: systemSettings } = useQuery({
    queryKey: ['/api/admin/system-settings'],
  });

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const handleCreateSignature = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    addLog(`Creating signature request for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}/signature`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.text();
      
      try {
        // Try to parse as JSON
        const jsonData = JSON.parse(data);
        setResponseData(jsonData);
        addLog(`Response status: ${response.status}`);
        addLog(`Response data: ${JSON.stringify(jsonData, null, 2)}`);

        if (jsonData.signatureRequestId) {
          setDocumentId(jsonData.signatureRequestId);
          addLog(`Document ID: ${jsonData.signatureRequestId}`);
        }

        toast({
          title: response.ok ? "Success" : "Error",
          description: response.ok ? "Signature request created" : jsonData.message || "Failed to create signature",
          variant: response.ok ? "default" : "destructive",
        });
      } catch (e) {
        // If parsing fails, display as text
        setResponseData({ raw: data });
        addLog(`Response status: ${response.status}`);
        addLog(`Raw response: ${data}`);

        toast({
          title: response.ok ? "Success" : "Error",
          description: "Received non-JSON response",
          variant: "default",
        });
      }
    } catch (error) {
      console.error("Error creating signature:", error);
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`);
      
      toast({
        title: "Error",
        description: "Failed to create signature request",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    const id = documentId || directorId;
    if (!id) {
      toast({
        title: "Error",
        description: "Please enter a director ID or document ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // If we have a document ID, check its status directly
      if (documentId) {
        addLog(`Checking status for document ID: ${documentId}`);
        const response = await fetch(`/api/pandadoc/documents/${documentId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        setResponseData(data);
        addLog(`Response status: ${response.status}`);
        addLog(`Document status: ${data.status || 'unknown'}`);

        toast({
          title: response.ok ? "Success" : "Error",
          description: response.ok ? `Document status: ${data.status || 'unknown'}` : "Failed to get document status",
          variant: response.ok ? "default" : "destructive",
        });
      } else {
        // Otherwise check the director's signature status
        addLog(`Checking signature status for director ID: ${directorId}`);
        const response = await fetch(`/api/directors/${directorId}/signature-status`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        setResponseData(data);
        addLog(`Response status: ${response.status}`);
        addLog(`Signature status: ${data.signatureStatus || 'No status'}`);
        addLog(`Agreement accepted: ${data.agreementAccepted ? 'Yes' : 'No'}`);
        
        if (data.signatureRequestId) {
          setDocumentId(data.signatureRequestId);
          addLog(`Document ID: ${data.signatureRequestId}`);
        }

        toast({
          title: response.ok ? "Success" : "Error",
          description: response.ok ? `Signature status: ${data.signatureStatus || 'No status'}` : "Failed to get signature status",
          variant: response.ok ? "default" : "destructive",
        });
      }
    } catch (error) {
      console.error("Error checking status:", error);
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`);
      
      toast({
        title: "Error",
        description: "Failed to check status",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetSignature = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    addLog(`Resetting signature for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}/reset-signature`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      setResponseData(data);
      addLog(`Response status: ${response.status}`);
      addLog(`Response data: ${JSON.stringify(data, null, 2)}`);

      toast({
        title: response.ok ? "Success" : "Error",
        description: response.ok ? "Signature reset successfully" : "Failed to reset signature",
        variant: response.ok ? "default" : "destructive",
      });

      if (response.ok) {
        setDocumentId('');
      }
    } catch (error) {
      console.error("Error resetting signature:", error);
      addLog(`Error: ${error instanceof Error ? error.message : String(error)}`);
      
      toast({
        title: "Error",
        description: "Failed to reset signature",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">PandaDoc API Tester</h1>
          <p className="text-muted-foreground">
            Test PandaDoc integration and view API responses
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Test Controls</CardTitle>
            <CardDescription>Create and check signature requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="directorId">Director ID</Label>
                <Input
                  id="directorId"
                  value={directorId}
                  onChange={(e) => setDirectorId(e.target.value)}
                  placeholder="Enter director ID"
                />
              </div>
              <div>
                <Label htmlFor="documentId">Document ID (optional)</Label>
                <Input
                  id="documentId"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  placeholder="PandaDoc document ID"
                />
              </div>
            </div>

            {systemSettings && (
              <Alert>
                <InfoIcon className="h-4 w-4" />
                <AlertTitle>Template Information</AlertTitle>
                <AlertDescription>
                  <p>Template ID: {systemSettings ? (systemSettings['pandadoc.directorAgreementTemplateId'] || 'Not configured') : 'Not configured'}</p>
                  <p>Agreement Version: {systemSettings ? (systemSettings.directorAgreementVersion || '1.0') : '1.0'}</p>
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleCreateSignature} disabled={loading || !directorId}>
              {loading ? 'Loading...' : 'Create Signature Request'}
            </Button>
            <Button 
              onClick={handleCheckStatus} 
              disabled={loading || (!directorId && !documentId)} 
              variant="secondary"
            >
              Check Status
            </Button>
            <Button 
              onClick={handleResetSignature} 
              disabled={loading || !directorId} 
              variant="destructive"
            >
              Reset Signature
            </Button>
          </CardFooter>
        </Card>

        <Tabs defaultValue="logs">
          <TabsList>
            <TabsTrigger value="logs">Action Logs</TabsTrigger>
            <TabsTrigger value="response">Response Data</TabsTrigger>
          </TabsList>
          
          <TabsContent value="logs">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Action Logs</CardTitle>
                <Button variant="outline" size="sm" onClick={clearLogs}>
                  Clear Logs
                </Button>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] w-full rounded-md border p-4">
                  <div className="space-y-2 font-mono text-sm">
                    {logs.length === 0 ? (
                      <p className="text-muted-foreground">No logs yet. Actions will be logged here.</p>
                    ) : (
                      logs.map((log, index) => (
                        <div key={index}>{log}</div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="response">
            <Card>
              <CardHeader>
                <CardTitle>Response Data</CardTitle>
                <CardDescription>The raw API response data</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  readOnly
                  className="font-mono h-[400px] text-sm"
                  value={responseData ? JSON.stringify(responseData, null, 2) : 'No response data yet'}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}