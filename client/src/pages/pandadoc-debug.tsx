import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { InfoIcon, CheckCircleIcon, XCircleIcon } from 'lucide-react';

export default function PandaDocDebugger() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [directorId, setDirectorId] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const testDirectorSignature = async () => {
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

      // Get the raw text first
      const rawText = await response.text();
      addLog(`Response status: ${response.status}`);

      // Try to parse as JSON, fallback to raw text
      try {
        const data = JSON.parse(rawText);
        setApiResponse(data);
        addLog(`Response parsed as JSON: ${JSON.stringify(data, null, 2)}`);
        
        if (data.signatureRequestId) {
          setDocumentId(data.signatureRequestId);
          addLog(`Document ID: ${data.signatureRequestId}`);
        }
        
        toast({
          title: response.ok ? "Success" : "Error",
          description: response.ok ? "Signature request created" : "Failed to create signature request",
          variant: response.ok ? "default" : "destructive",
        });
      } catch (e) {
        // If not valid JSON, show raw text
        setApiResponse({ text: rawText });
        addLog(`Response is not valid JSON. Raw content: ${rawText}`);
        
        toast({
          title: "Warning",
          description: "Response could not be parsed as JSON",
          variant: "default",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      addLog(`Error: ${errorMessage}`);
      setApiResponse({ error: errorMessage });
      
      toast({
        title: "Error",
        description: "Failed to make request",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    if (!directorId) {
      toast({
        title: "Error",
        description: "Please enter a director ID",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    addLog(`Checking signature status for director ID: ${directorId}`);

    try {
      const response = await fetch(`/api/directors/${directorId}/signature-status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const rawText = await response.text();
      addLog(`Response status: ${response.status}`);

      try {
        const data = JSON.parse(rawText);
        setApiResponse(data);
        addLog(`Status: ${data.signatureStatus || 'No status'}`);
        addLog(`Agreement accepted: ${data.agreementAccepted ? 'Yes' : 'No'}`);
        
        if (data.signatureRequestId) {
          setDocumentId(data.signatureRequestId);
          addLog(`Document ID: ${data.signatureRequestId}`);
        }
        
        toast({
          title: "Status Retrieved",
          description: `Status: ${data.signatureStatus || 'No status'}`,
        });
      } catch (e) {
        setApiResponse({ text: rawText });
        addLog(`Response is not valid JSON. Raw content: ${rawText}`);
        
        toast({
          title: "Warning",
          description: "Response could not be parsed as JSON",
          variant: "default",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      addLog(`Error: ${errorMessage}`);
      setApiResponse({ error: errorMessage });
      
      toast({
        title: "Error",
        description: "Failed to check status",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const resetSignature = async () => {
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

      const rawText = await response.text();
      addLog(`Response status: ${response.status}`);

      try {
        const data = JSON.parse(rawText);
        setApiResponse(data);
        addLog(`Response: ${JSON.stringify(data, null, 2)}`);
        
        if (response.ok) {
          setDocumentId('');
          toast({
            title: "Success",
            description: "Signature reset successfully",
          });
        } else {
          toast({
            title: "Error",
            description: data.message || "Failed to reset signature",
            variant: "destructive",
          });
        }
      } catch (e) {
        setApiResponse({ text: rawText });
        addLog(`Response is not valid JSON. Raw content: ${rawText}`);
        
        toast({
          title: response.ok ? "Success" : "Error",
          description: response.ok ? "Signature reset successfully" : "Failed to reset signature",
          variant: response.ok ? "default" : "destructive",
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      addLog(`Error: ${errorMessage}`);
      setApiResponse({ error: errorMessage });
      
      toast({
        title: "Error",
        description: "Failed to reset signature",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // If not an admin, show access denied
  if (!user || user.role !== 'admin') {
    return (
      <div className="container mx-auto p-8">
        <Alert variant="destructive">
          <XCircleIcon className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            This debugging tool is only available to administrators.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">PandaDoc Integration Debugger</h1>
      
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Test Controls</CardTitle>
            <CardDescription>Test PandaDoc integration and view responses</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <Label htmlFor="documentId">Document ID</Label>
                <Input
                  id="documentId"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  placeholder="PandaDoc document ID"
                  disabled={true}
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-2">
            <Button onClick={testDirectorSignature} disabled={loading || !directorId}>
              {loading ? 'Loading...' : 'Create Signature Request'}
            </Button>
            <Button 
              onClick={checkStatus} 
              disabled={loading || !directorId} 
              variant="secondary"
            >
              Check Status
            </Button>
            <Button 
              onClick={resetSignature} 
              disabled={loading || !directorId} 
              variant="destructive"
            >
              Reset Signature
            </Button>
          </CardFooter>
        </Card>

        <Tabs defaultValue="logs">
          <TabsList>
            <TabsTrigger value="logs">Debug Logs</TabsTrigger>
            <TabsTrigger value="response">API Response</TabsTrigger>
          </TabsList>
          <TabsContent value="logs">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Debug Logs</CardTitle>
                <Button variant="outline" size="sm" onClick={clearLogs}>
                  Clear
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
                <CardTitle>API Response</CardTitle>
                <CardDescription>Raw response from the API</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  readOnly
                  className="font-mono h-[400px] text-sm"
                  value={apiResponse ? JSON.stringify(apiResponse, null, 2) : 'No response data yet'}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}