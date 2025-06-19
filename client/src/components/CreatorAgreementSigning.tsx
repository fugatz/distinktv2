import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';

interface CreatorAgreementSigningProps {
  creatorData: {
    name: string;
    email: string;
    socialHandles: string;
  };
  onComplete: () => void;
  onCancel: () => void;
}

export function CreatorAgreementSigning({ creatorData, onComplete, onCancel }: CreatorAgreementSigningProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [embeddedUrl, setEmbeddedUrl] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const createAgreement = async () => {
    setIsCreating(true);
    setError(null);

    try {
      const response = await fetch('/api/boldsign/creator-agreement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: creatorData.name,
          email: creatorData.email,
          socialHandles: creatorData.socialHandles
        })
      });
      
      const result = await response.json();

      if (result.success) {
        setEmbeddedUrl(result.embeddedSigningUrl);
        setDocumentId(result.documentId);
      } else {
        setError(result.message || 'Failed to create agreement');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create agreement');
    } finally {
      setIsCreating(false);
    }
  };

  // Handle iframe messages from BoldSign
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://app.boldsign.com' && event.origin !== 'https://api.boldsign.com') {
        return;
      }

      const data = event.data;
      
      if (data.action === 'document_completed') {
        setIsCompleted(true);
        setTimeout(() => {
          onComplete();
        }, 2000);
      }

      if (data.action === 'document_cancelled' || data.action === 'document_declined') {
        setError('Agreement signing was cancelled');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onComplete]);

  if (isCompleted) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <CardTitle className="text-2xl text-green-700">Agreement Completed!</CardTitle>
          <CardDescription>
            Your creator agreement has been successfully signed. Welcome to Distinkt.co!
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!embeddedUrl) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Creator Agency Agreement
          </CardTitle>
          <CardDescription>
            To complete your registration, please review and sign the creator agency agreement.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-2">Agreement Summary:</h3>
            <ul className="text-sm space-y-1 text-gray-600">
              <li>• 10% commission on platform engagements</li>
              <li>• Exclusive representation for platform-sourced projects</li>
              <li>• Professional support and guidance</li>
              <li>• FTC compliance assistance</li>
              <li>• Campaign management tools</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button 
              onClick={createAgreement} 
              disabled={isCreating}
              className="flex-1"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Agreement...
                </>
              ) : (
                'Review & Sign Agreement'
              )}
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>Sign Creator Agency Agreement</CardTitle>
        <CardDescription>
          Please review the agreement below and sign to complete your registration.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <iframe
            src={embeddedUrl}
            width="100%"
            height="600"
            frameBorder="0"
            title="Creator Agreement Signing"
            className="w-full"
            sandbox="allow-same-origin allow-scripts allow-forms allow-top-navigation"
          />
        </div>
        
        <div className="mt-4 flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Having trouble? Contact support at enquiries@distinkt.co
          </p>
          <Button variant="outline" onClick={onCancel}>
            Cancel Registration
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default CreatorAgreementSigning;