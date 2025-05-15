import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, ExternalLink, Loader2, FileCheck } from 'lucide-react';

// Define the props for the PandaDocFormEmbed component
interface PandaDocFormEmbedProps {
  documentId: string;
  onComplete?: () => void;
  onClose?: () => void;
  height?: string | number;
  width?: string | number;
}

// We're now using direct URLs instead of the embed approach
export default function PandaDocFormEmbed({ 
  documentId, 
  onComplete, 
  onClose,
  height = '800px',
  width = '100%'
}: PandaDocFormEmbedProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [documentInfo, setDocumentInfo] = useState<{
    id: string;
    status: string;
    signingUrl: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  
  useEffect(() => {
    const fetchDocumentInfo = async () => {
      try {
        setIsLoading(true);
        
        // Get document status from our backend
        const response = await fetch(`/api/pandadoc/status/${documentId}`);
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to get document information');
        }
        
        const data = await response.json();
        setDocumentInfo(data);
        
      } catch (err) {
        console.error('Error fetching PandaDoc document info:', err);
        setError(err instanceof Error ? err.message : 'Failed to load document information');
        toast({
          title: 'Error loading document',
          description: err instanceof Error ? err.message : 'Failed to load document',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDocumentInfo();
  }, [documentId, toast]);
  
  const handleOpenDocument = () => {
    if (!documentInfo?.signingUrl) return;
    
    // Open document in a new tab
    window.open(documentInfo.signingUrl, '_blank', 'noopener,noreferrer');
    
    // Notify the parent component
    toast({
      title: 'Document opened',
      description: 'The document has been opened in a new tab.',
    });
    
    if (onComplete) {
      onComplete();
    }
  };
  
  const getStatusDisplay = (status: string) => {
    // Convert "document.draft" to just "Draft" for display
    return status.replace('document.', '').charAt(0).toUpperCase() + 
           status.replace('document.', '').slice(1);
  };
  
  if (error) {
    return (
      <Card className="w-full">
        <CardContent className="p-6 flex flex-col items-center justify-center">
          <p className="text-red-500 mb-4">{error}</p>
          {onClose && (
            <Button onClick={onClose} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-medium">PandaDoc Document</h3>
          {onClose && (
            <Button onClick={onClose} variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          )}
        </div>
        
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mb-4" />
            <p className="text-muted-foreground">Loading document information...</p>
          </div>
        ) : documentInfo ? (
          <div className="flex flex-col items-center justify-center">
            <div className="mb-6 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <FileCheck className="h-8 w-8 text-primary" />
            </div>
            
            <h4 className="text-lg font-medium mb-2">Document Ready</h4>
            <p className="text-muted-foreground mb-6 text-center">
              Your document has been created and is ready to view or sign.
            </p>
            
            <div className="w-full max-w-md bg-muted/30 rounded-lg p-4 mb-6">
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Document ID:</span>
                <span className="text-sm">{documentInfo.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Status:</span>
                <span className="text-sm">{getStatusDisplay(documentInfo.status)}</span>
              </div>
            </div>
            
            <Button
              className="w-full max-w-md"
              onClick={handleOpenDocument}
              disabled={!documentInfo.signingUrl}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Open Document in PandaDoc
            </Button>
            
            <p className="text-xs text-muted-foreground mt-4 text-center max-w-md">
              Note: The document will open in a new browser tab.
              In demo mode, documents will display a watermark.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">No document information available.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}