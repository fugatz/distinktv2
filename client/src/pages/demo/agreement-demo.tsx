import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

interface SigningURLResponse {
  documentId: string;
  embeddedSigningUrl: string;
}

const AgreementDemo = () => {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string | null>(null);
  const [agreementType, setAgreementType] = useState<'client' | 'director' | null>(null);
  const [success, setSuccess] = useState(false);

  const initiateSigningProcess = async (type: 'client' | 'director') => {
    try {
      setLoading(true);
      setError(null);
      setSigningUrl(null);
      setAgreementType(type);
      setSuccess(false);

      // Sample user data for testing
      const userData = {
        userId: 1, // This would be the actual user ID in a real scenario
        name: 'Test User',
        email: 'test@example.com'
      };

      // Request signing URL from the server
      const response = await axios.post<SigningURLResponse>(
        `/api/signature/${type === 'client' ? 'client' : 'director'}`,
        userData
      );

      if (response.data && response.data.embeddedSigningUrl) {
        setSigningUrl(response.data.embeddedSigningUrl);
      } else {
        throw new Error('Failed to get signing URL');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSigningComplete = () => {
    setSuccess(true);
    setSigningUrl(null);
  };

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">E-Signature Demo</h1>
      
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Client Agreement</CardTitle>
            <CardDescription>
              Test the client agreement signing process
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => initiateSigningProcess('client')}
              disabled={loading}
              className="w-full"
            >
              {loading && agreementType === 'client' ? 'Loading...' : 'Sign Client Agreement'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Director Agreement</CardTitle>
            <CardDescription>
              Test the director agreement signing process
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => initiateSigningProcess('director')}
              disabled={loading}
              className="w-full"
            >
              {loading && agreementType === 'director' ? 'Loading...' : 'Sign Director Agreement'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-6 bg-green-50 border-green-500">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <AlertTitle className="text-green-700">Success!</AlertTitle>
          <AlertDescription className="text-green-600">
            Agreement signing completed successfully.
          </AlertDescription>
        </Alert>
      )}

      {signingUrl && (
        <div className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Sign {agreementType === 'client' ? 'Client' : 'Director'} Agreement</CardTitle>
              <CardDescription>
                Please review and sign the agreement below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md overflow-hidden h-[600px]">
                <iframe 
                  src={signingUrl}
                  width="100%"
                  height="100%"
                  onLoad={() => console.log("Signing iframe loaded")}
                  className="border-0"
                ></iframe>
              </div>
              <div className="mt-4">
                <Button onClick={handleSigningComplete} className="w-full">
                  Mark as Completed (Testing Only)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default AgreementDemo;