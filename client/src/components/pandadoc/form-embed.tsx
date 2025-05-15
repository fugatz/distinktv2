import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';

// Define the props for the PandaDocFormEmbed component
interface PandaDocFormEmbedProps {
  documentId: string;
  onComplete?: () => void;
  onClose?: () => void;
  height?: string | number;
  width?: string | number;
}

declare global {
  interface Window {
    PandaDoc?: {
      embed: (options: {
        url: string;
        container: HTMLElement;
        events?: {
          onLoad?: () => void;
          onDocumentComplete?: () => void;
          onTokenExpired?: () => void;
        };
      }) => {
        destroy: () => void;
      };
    };
  }
}

const loadPandaDocScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (window.PandaDoc) {
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.pandadoc.com/pdsign/v1/pdsign.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = (error) => reject(error);
    document.body.appendChild(script);
  });
};

export default function PandaDocFormEmbed({ 
  documentId, 
  onComplete, 
  onClose,
  height = '800px',
  width = '100%'
}: PandaDocFormEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionUrl, setSessionUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  
  // Clean up function to destroy the embed instance
  const embedRef = useRef<{ destroy: () => void } | null>(null);
  
  useEffect(() => {
    const fetchSessionUrl = async () => {
      try {
        setIsLoading(true);
        
        // Make an API call to our backend to get the session URL for this document
        const response = await fetch(`/api/pandadoc/session/${documentId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to get document session URL');
        }
        
        const data = await response.json();
        setSessionUrl(data.url);
        
      } catch (err) {
        console.error('Error fetching PandaDoc session URL:', err);
        setError(err instanceof Error ? err.message : 'Failed to load document');
        toast({
          title: 'Error loading document',
          description: err instanceof Error ? err.message : 'Failed to load document',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchSessionUrl();
    
    // Cleanup function
    return () => {
      if (embedRef.current) {
        embedRef.current.destroy();
        embedRef.current = null;
      }
    };
  }, [documentId, toast]);
  
  useEffect(() => {
    if (!sessionUrl || !containerRef.current) return;
    
    const initEmbed = async () => {
      try {
        await loadPandaDocScript();
        
        if (!window.PandaDoc) {
          throw new Error('PandaDoc script failed to load');
        }
        
        if (containerRef.current) {
          embedRef.current = window.PandaDoc.embed({
            url: sessionUrl,
            container: containerRef.current,
            events: {
              onLoad: () => {
                console.log('PandaDoc form loaded');
                setIsLoading(false);
              },
              onDocumentComplete: () => {
                console.log('Document completed');
                toast({
                  title: 'Document signed',
                  description: 'Thank you for signing the document.',
                });
                if (onComplete) onComplete();
              },
              onTokenExpired: () => {
                console.log('Token expired');
                toast({
                  title: 'Session expired',
                  description: 'Your signing session has expired. Please refresh the page to continue.',
                  variant: 'destructive',
                });
              }
            }
          });
        }
      } catch (err) {
        console.error('Error initializing PandaDoc embed:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize document viewer');
        toast({
          title: 'Error loading document viewer',
          description: err instanceof Error ? err.message : 'Failed to initialize document viewer',
          variant: 'destructive',
        });
        setIsLoading(false);
      }
    };
    
    initEmbed();
  }, [sessionUrl, onComplete, toast]);
  
  if (error) {
    return (
      <Card className="w-full">
        <CardContent className="p-6 flex flex-col items-center justify-center">
          <p className="text-red-500 mb-4">{error}</p>
          <Button onClick={onClose} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <div className="w-full flex flex-col">
      <div className="mb-4 flex justify-between">
        {onClose && (
          <Button onClick={onClose} variant="outline" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.open(`https://app.pandadoc.com/document/${documentId}`, '_blank')}
        >
          Open in PandaDoc
          <ExternalLink className="ml-2 h-4 w-4" />
        </Button>
      </div>
      
      {isLoading && (
        <div className="flex flex-col items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin mb-4" />
          <Skeleton className="h-[800px] w-full" />
          <p className="text-muted-foreground mt-4">Loading document...</p>
        </div>
      )}
      
      <div
        ref={containerRef}
        style={{ 
          height: height,
          width: width,
          display: isLoading ? 'none' : 'block',
          border: '1px solid #e2e8f0',
          borderRadius: '0.5rem',
          overflow: 'hidden'
        }}
      />
    </div>
  );
}