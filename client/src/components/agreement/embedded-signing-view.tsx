import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/queryClient';

interface EmbeddedSigningViewProps {
  documentId?: string;
  signingUrl?: string;
  signerEmail?: string;
  onSigningComplete?: () => void;
  onCancel?: () => void;
}

const EmbeddedSigningView: React.FC<EmbeddedSigningViewProps> = ({
  documentId,
  signingUrl,
  signerEmail,
  onSigningComplete,
  onCancel
}) => {
  const [url, setUrl] = useState<string | null>(signingUrl || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // If signing URL is provided directly, use it
    if (signingUrl) {
      setUrl(signingUrl);
      return;
    }

    // If no URL and no document ID, show error
    if (!documentId) {
      setError('No signing URL or document ID provided');
      return;
    }

    // If we have a document ID but no URL, try to refresh the signing URL
    const refreshSigningUrl = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await apiRequest('POST', `/api/esignature/refresh/${documentId}`, {
          userEmail: signerEmail
        });
        
        const data = await response.json();
        
        if (data.embeddedSigningUrl) {
          setUrl(data.embeddedSigningUrl);
        } else {
          setError('Could not get signing URL');
        }
      } catch (err) {
        console.error('Failed to refresh signing URL:', err);
        setError('Failed to get signing URL. Please try again.');
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Could not load the signing page. Please try again.'
        });
      } finally {
        setLoading(false);
      }
    };

    refreshSigningUrl();
  }, [documentId, signingUrl, signerEmail, toast]);

  // Function to handle document signing completion
  const checkSigningStatus = async () => {
    if (!documentId) return;
    
    try {
      const response = await apiRequest('GET', `/api/esignature/status/${documentId}`);
      const data = await response.json();
      
      if (data.status === 'Completed') {
        toast({
          title: 'Agreement Signed',
          description: 'Thank you for signing the agreement.',
        });
        
        if (onSigningComplete) {
          onSigningComplete();
        }
      }
    } catch (err) {
      console.error('Failed to check signing status:', err);
    }
  };

  // Handle messages from the iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Check if the message is from BoldSign (this depends on their implementation)
      if (event.data && event.data.source === 'boldsign-signing-complete') {
        checkSigningStatus();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [documentId]);

  // Handle cancellation
  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-10 min-h-[500px] bg-gray-50 rounded-lg border">
        <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
        <p className="text-lg text-center">Loading signing page...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-10 min-h-[400px] bg-gray-50 rounded-lg border">
        <div className="mb-6 text-red-500">
          <svg className="h-16 w-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-center mb-2">Error Loading Agreement</h3>
        <p className="text-gray-600 text-center mb-6">{error}</p>
        <div className="flex space-x-4">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="flex flex-col items-center justify-center p-10 min-h-[400px] bg-gray-50 rounded-lg border">
        <p className="text-lg text-center">No signing URL available</p>
        <Button className="mt-4" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col">
      <div className="relative w-full" style={{ height: '700px' }}>
        <iframe
          src={url}
          className="absolute inset-0 w-full h-full border-0 rounded-md"
          title="Document Signing"
          allow="camera"
        />
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="outline" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default EmbeddedSigningView;