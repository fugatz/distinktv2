import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { ClientAgreementSigning, DirectorAgreementSigning } from '@/components/agreement';

export default function AgreementDemo() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('client');
  const [signingComplete, setSigningComplete] = useState(false);

  const handleSigningComplete = () => {
    setSigningComplete(true);
  };

  return (
    <div className="container max-w-5xl mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">BoldSign E-Signature Demo</h1>
        <p className="text-muted-foreground mt-2">
          Test the agreement signing workflow for clients and directors
        </p>
      </div>

      {signingComplete && (
        <Alert className="mb-6 bg-green-50 text-green-800 border-green-200">
          <CheckCircle2 className="h-5 w-5" />
          <AlertTitle>Signing Completed</AlertTitle>
          <AlertDescription>
            Thank you for signing the agreement. Your agreement has been successfully processed.
          </AlertDescription>
        </Alert>
      )}

      {!user ? (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              You need to be logged in to test the agreement signing process.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Not Authenticated</AlertTitle>
              <AlertDescription>
                Please log in to access the agreement signing demo.
              </AlertDescription>
            </Alert>
          </CardContent>
          <CardFooter>
            <Button variant="default" onClick={() => window.location.href = '/auth'}>
              Go to Login
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="client">Client Agreement</TabsTrigger>
            <TabsTrigger value="director">Director Agreement</TabsTrigger>
          </TabsList>
          <TabsContent value="client" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Client Agreement Demo</CardTitle>
                <CardDescription>
                  Test the client agreement signing process
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-blue-50 p-4 rounded-md mb-4">
                  <p className="text-blue-800">
                    <strong>Test User:</strong> {user.name} ({user.email})
                  </p>
                  <p className="text-blue-800 mt-1">
                    <strong>Role:</strong> {user.role}
                  </p>
                </div>
                <ClientAgreementSigning onSuccess={handleSigningComplete} />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="director" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Director Agreement Demo</CardTitle>
                <CardDescription>
                  Test the director agreement signing process
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-blue-50 p-4 rounded-md mb-4">
                  <p className="text-blue-800">
                    <strong>Test User:</strong> {user.name} ({user.email})
                  </p>
                  <p className="text-blue-800 mt-1">
                    <strong>Role:</strong> {user.role}
                  </p>
                </div>
                <DirectorAgreementSigning onSuccess={handleSigningComplete} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Implementation Details</CardTitle>
          <CardDescription>
            How the BoldSign integration works
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium text-lg">Components Created</h3>
              <ul className="list-disc ml-6 mt-2 space-y-1">
                <li>EmbeddedSigningView - Displays the BoldSign embedded signing widget</li>
                <li>ClientAgreementSigning - Handles client agreement signing workflow</li>
                <li>DirectorAgreementSigning - Handles director agreement signing workflow</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-medium text-lg">Server-Side Implementation</h3>
              <ul className="list-disc ml-6 mt-2 space-y-1">
                <li>E-signature service for BoldSign API integration</li>
                <li>Controllers for handling signature requests</li>
                <li>API routes for client and director agreements</li>
                <li>Database schema for tracking signature requests</li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-medium text-lg">Signature Flow</h3>
              <ol className="list-decimal ml-6 mt-2 space-y-1">
                <li>User initiates signing process</li>
                <li>Server creates a signature request with BoldSign</li>
                <li>User reviews and signs document in embedded frame</li>
                <li>BoldSign notifies application of completed signature</li>
                <li>Profile updated with agreement status</li>
              </ol>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}