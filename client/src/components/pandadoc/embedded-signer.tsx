import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface EmbeddedSignerProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

export default function EmbeddedSigner({
  documentId,
  isOpen,
  onClose,
  onComplete
}: EmbeddedSignerProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [directUrl, setDirectUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { toast } = useToast();

  // Load the PandaDoc SDK script
  useEffect(() => {
    if (!isOpen) return;

    // Create the script if it doesn't exist
    const existingScript = document.getElementById('pandadoc-sdk');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'pandadoc-sdk';
      script.src = 'https://cdn.pandadoc.com/pandadoc-js-sdk/v1/pandadoc-sdk.js';
      script.async = true;
      document.body.appendChild(script);
    }
    
    // Clean up on unmount
    return () => {
      // We don't remove the script as it might be needed again
    };
  }, [isOpen]);

  // Create a session for the document
  useEffect(() => {
    if (!isOpen || !documentId) return;
    
    const createSession = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Use POST method to match our updated server endpoint
        const response = await fetch(`/api/pandadoc/documents/${documentId}/session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            // The user email will be taken from the authenticated session on the server
            // We're sending an empty object here as the body is required for a POST request
          })
        });
        
        const data = await response.json();
        
        // Check if we got a session ID - this is the ideal case for embedded signing
        if (data && data.id) {
          console.log('Successfully created PandaDoc session:', data.id);
          setSessionId(data.id);
        } 
        // Check if we got a directUrl - this happens with demo accounts
        else if (data && data.directUrl) {
          console.log('Using direct URL instead of embedded signing:', data.directUrl);
          setDirectUrl(data.directUrl);
          setStatusMessage(data.message || 'Using direct PandaDoc access');
          setLoading(false);
          
          toast({
            title: 'Document Ready',
            description: data.message || 'Your document is ready to be viewed in PandaDoc',
          });
        } 
        // Handle legacy fallbackUrl format
        else if (data && data.fallbackUrl) {
          console.log('Using fallback URL instead of embedded signing:', data.fallbackUrl);
          // Open fallback URL in a new tab and close the modal
          window.open(data.fallbackUrl, '_blank');
          onClose();
          toast({
            title: 'Document Ready',
            description: 'Your document has opened in a new tab for signing.',
          });
        } else {
          throw new Error('No session ID or direct URL was returned from the server');
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to create session';
        setError(errorMessage);
        console.error('Session creation error:', err);
        
        toast({
          title: 'Error',
          description: errorMessage,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    
    createSession();
  }, [documentId, isOpen, toast]);

  // Initialize PandaDoc SDK when session is available
  useEffect(() => {
    if (!isOpen || !sessionId || !iframeRef.current) return;
    
    // Check if PandaDoc SDK is loaded
    if (typeof window.PandaDoc === 'undefined') {
      const checkSDK = setInterval(() => {
        if (typeof window.PandaDoc !== 'undefined') {
          clearInterval(checkSDK);
          initPandaDoc();
        }
      }, 500);
      
      return () => clearInterval(checkSDK);
    } else {
      initPandaDoc();
    }

    function initPandaDoc() {
      // Initialize the PandaDoc document viewer
      try {
        const viewer = new window.PandaDoc.Viewer({
          sessionId,
          containerElement: iframeRef.current,
          onLoad: () => {
            setLoading(false);
            console.log('PandaDoc document loaded successfully');
          },
          onError: (error: any) => {
            console.error('PandaDoc viewer error:', error);
            setError(`PandaDoc error: ${error.message || 'Unknown error'}`);
            toast({
              title: 'Error',
              description: `Failed to load document: ${error.message || 'Unknown error'}`,
              variant: 'destructive',
            });
          },
          onSaveState: () => console.log('Document state saved'),
          onSessionEnd: () => {
            console.log('PandaDoc session ended');
            onClose();
          },
          onCompleted: () => {
            console.log('Document completed!');
            toast({
              title: 'Success',
              description: 'Document signed successfully!',
            });
            if (onComplete) onComplete();
            onClose();
          }
        });
        
        // Store viewer in ref for cleanup
        return () => {
          if (viewer && typeof viewer.destroy === 'function') {
            viewer.destroy();
          }
        };
      } catch (error) {
        console.error('Error initializing PandaDoc viewer:', error);
        setError(`Failed to initialize document viewer: ${error instanceof Error ? error.message : 'Unknown error'}`);
        setLoading(false);
      }
    }
  }, [sessionId, isOpen, toast, onClose, onComplete]);

  // Function to open direct URL in new tab
  const openDirectUrl = () => {
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      
      // Show success message and close dialog
      toast({
        title: 'Document Opened',
        description: 'Your document has opened in a new tab for signing.',
      });
      
      // Close dialog after a short delay to ensure tab opens
      setTimeout(() => onClose(), 500);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh] h-[90vh]">
        <DialogHeader>
          <DialogTitle>Sign Document</DialogTitle>
          <DialogDescription>
            Please review and sign the document below
          </DialogDescription>
        </DialogHeader>
        
        {loading && !directUrl && (
          <div className="flex items-center justify-center h-[calc(90vh-8rem)]">
            <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
            <span className="ml-2">Loading document...</span>
          </div>
        )}
        
        {error && (
          <div className="flex flex-col items-center justify-center h-[calc(90vh-8rem)]">
            <p className="text-red-500 mb-4">{error}</p>
            <Button onClick={onClose}>Close</Button>
          </div>
        )}
        
        {directUrl && !error && (
          <div className="flex flex-col items-center justify-center h-[calc(90vh-8rem)]">
            {statusMessage && <p className="text-muted-foreground mb-6">{statusMessage}</p>}
            <p className="mb-6">Your document is ready to be signed in PandaDoc</p>
            <Button onClick={openDirectUrl} className="mb-4">
              Open Document in PandaDoc
            </Button>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
        
        <div
          ref={iframeRef} 
          className={`w-full h-[calc(90vh-8rem)] ${loading || error || directUrl ? 'hidden' : 'block'}`}
        />
      </DialogContent>
    </Dialog>
  );
}

// Add type definition for PandaDoc global object
declare global {
  interface Window {
    PandaDoc: any;
  }
}