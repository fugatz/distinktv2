import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface EmbeddedSigningProps {
  signingUrl: string;
  onComplete?: () => void;
  onError?: (error: string) => void;
}

export function EmbeddedSigning({ signingUrl, onComplete, onError }: EmbeddedSigningProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Listen for messages from the iframe to detect completion
    const handleMessage = (event: MessageEvent) => {
      // BoldSign sends completion messages
      if (event.origin === 'https://app.boldsign.com') {
        if (event.data.type === 'documentSigned' || event.data.status === 'completed') {
          onComplete?.();
        } else if (event.data.type === 'error') {
          const errorMsg = 'Signing process encountered an error';
          setError(errorMsg);
          onError?.(errorMsg);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onComplete, onError]);

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  const handleIframeError = () => {
    const errorMsg = 'Failed to load signing document';
    setError(errorMsg);
    setIsLoading(false);
    onError?.(errorMsg);
  };

  if (error) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-red-500" />
            Signing Error
          </CardTitle>
          <CardDescription>
            There was an issue loading the document for signing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto">
      {isLoading && (
        <Card className="mb-4">
          <CardContent className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Loading document for signing...</span>
          </CardContent>
        </Card>
      )}
      
      <div className="relative w-full" style={{ height: isLoading ? '0px' : '800px' }}>
        <iframe
          src={signingUrl}
          width="100%"
          height="800px"
          style={{ 
            border: 'none',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
            display: isLoading ? 'none' : 'block'
          }}
          allow="camera; microphone"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
          title="Document Signing"
        />
      </div>
      
      <Card className="mt-4">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
            <div>
              <p className="font-medium">Secure Document Signing</p>
              <p className="text-sm text-gray-600">
                This document is powered by BoldSign's secure e-signature platform. 
                Your signature is legally binding and encrypted.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface TalentAgreementSigningProps {
  talentName: string;
  talentEmail: string;
  onSigningComplete?: () => void;
}

export function TalentAgreementSigning({ 
  talentName, 
  talentEmail, 
  onSigningComplete 
}: TalentAgreementSigningProps) {
  const [signingData, setSigningData] = useState<{
    signingUrl: string;
    documentId: string;
  } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSigningUrl = async () => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch('/api/boldsign/test-embedded-signing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: talentName,
          email: talentEmail
        })
      });

      const result = await response.json();

      if (result.success && result.sendUrl) {
        setSigningData({
          signingUrl: result.sendUrl,
          documentId: result.documentId
        });
      } else {
        throw new Error(result.error || 'Failed to create signing URL');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleSigningComplete = () => {
    console.log('Talent agreement signed successfully');
    onSigningComplete?.();
  };

  if (error) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Agreement Signing Error</CardTitle>
          <CardDescription>
            Unable to prepare the talent agreement for signing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <Button onClick={createSigningUrl} disabled={isCreating}>
            {isCreating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!signingData) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Talent Agreement</CardTitle>
          <CardDescription>
            Welcome {talentName}! Please sign your talent agreement to complete your registration.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-2">What you'll be signing:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Standard talent representation agreement</li>
                <li>• Project collaboration terms</li>
                <li>• Payment and commission structure</li>
                <li>• Intellectual property guidelines</li>
              </ul>
            </div>
            
            <Button 
              onClick={createSigningUrl} 
              disabled={isCreating}
              className="w-full"
            >
              {isCreating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Prepare Agreement for Signing
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Talent Agreement - {talentName}</CardTitle>
          <CardDescription>
            Please review and sign the agreement below to complete your registration.
          </CardDescription>
        </CardHeader>
      </Card>
      
      <EmbeddedSigning
        signingUrl={signingData.signingUrl}
        onComplete={handleSigningComplete}
        onError={setError}
      />
    </div>
  );
}