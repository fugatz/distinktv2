import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, FileText, ExternalLink, Download } from 'lucide-react';

interface ClientAgreementPreviewProps {
  onClose?: () => void;
  onAgree?: () => void;
  showActions?: boolean;
}

export default function ClientAgreementPreview({ 
  onClose, 
  onAgree,
  showActions = true 
}: ClientAgreementPreviewProps) {
  const [agreement, setAgreement] = useState<{
    content: string;
    version: string;
    format: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Fetch the current client agreement
    const fetchAgreement = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/agreements/client/current');
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('No current client agreement is available.');
          } else {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to load client agreement');
          }
          setLoading(false);
          return;
        }
        
        const data = await response.json();
        setAgreement({
          content: data.content,
          version: data.version,
          format: data.format || 'txt'
        });
      } catch (err) {
        console.error('Error fetching client agreement:', err);
        setError(err instanceof Error ? err.message : 'Failed to load client agreement');
        toast({
          title: 'Error',
          description: err instanceof Error ? err.message : 'Failed to load agreement',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchAgreement();
  }, [toast]);

  // Handle client agreement acceptance
  const handleAgree = async () => {
    if (onAgree) {
      onAgree();
    } else {
      // Default behavior if no onAgree handler is provided
      try {
        const response = await fetch('/api/agreements/client/accept', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ version: agreement?.version })
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Failed to accept agreement');
        }
        
        toast({
          title: 'Agreement Accepted',
          description: 'You have successfully accepted the client agreement.',
        });
        
        if (onClose) onClose();
      } catch (err) {
        console.error('Error accepting agreement:', err);
        toast({
          title: 'Error',
          description: err instanceof Error ? err.message : 'Failed to accept agreement',
          variant: 'destructive',
        });
      }
    }
  };
  
  // Handle download of the agreement
  const handleDownload = async () => {
    if (!agreement) return;
    
    try {
      const response = await fetch(`/api/agreements/client/download/${agreement.version}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to download agreement');
      }
      
      // Get the blob from the response
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `client_agreement_v${agreement.version}.${agreement.format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading agreement:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to download agreement',
        variant: 'destructive',
      });
    }
  };

  // Determine the content display format based on the agreement format
  const getFormattedContent = () => {
    if (!agreement?.content) return '';
    
    switch (agreement.format.toLowerCase()) {
      case 'html':
        return <div dangerouslySetInnerHTML={{ __html: agreement.content }} />;
      case 'md':
        // For markdown, a simple rendering - consider using a markdown library for better rendering
        return <div className="whitespace-pre-wrap font-mono">{agreement.content}</div>;
      case 'pdf':
        // For PDF, provide a download link only as we can't easily render PDF content
        return (
          <div className="flex flex-col items-center justify-center p-10 bg-muted/30 rounded-md">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium mb-2">PDF Agreement</p>
            <p className="text-sm text-muted-foreground mb-4">This agreement is in PDF format and cannot be displayed directly.</p>
            <Button onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        );
      case 'txt':
      default:
        return <pre className="whitespace-pre-wrap text-sm font-mono bg-muted p-4 rounded-md overflow-auto max-h-[60vh]">{agreement.content}</pre>;
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>
          Client Agreement
          {agreement && <span className="ml-2 text-sm font-normal text-muted-foreground">v{agreement.version}</span>}
        </CardTitle>
        <CardDescription>
          Please review this agreement carefully before proceeding.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-5/6" />
            <Skeleton className="h-6 w-4/6" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-3/6" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-2/6" />
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-muted-foreground">{error}</p>
            <p className="text-sm text-muted-foreground mt-2">
              Please contact support if you believe this is an error.
            </p>
          </div>
        ) : agreement ? (
          <div className="space-y-6">
            <Tabs defaultValue="preview">
              <TabsList>
                <TabsTrigger value="preview">Preview</TabsTrigger>
                <TabsTrigger value="pandadoc" disabled={!agreement.version}>PandaDoc</TabsTrigger>
              </TabsList>
              
              <TabsContent value="preview" className="pt-4">
                {getFormattedContent()}
              </TabsContent>
              
              <TabsContent value="pandadoc" className="pt-4">
                <div className="flex flex-col items-center justify-center p-10 bg-muted/30 rounded-md">
                  <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-lg font-medium mb-2">PandaDoc Agreement</p>
                  <p className="text-sm text-muted-foreground mb-4">View this agreement in PandaDoc for a better experience.</p>
                  <Button asChild>
                    <a href="/api/agreements/client/pandadoc" target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open in PandaDoc
                    </a>
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-muted-foreground">No agreement content available.</p>
          </div>
        )}
      </CardContent>
      
      {showActions && (
        <CardFooter className="flex justify-end gap-2">
          {onClose && (
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          
          {agreement && (
            <>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              
              <Button onClick={handleAgree} disabled={loading || !!error}>
                Accept Agreement
              </Button>
            </>
          )}
        </CardFooter>
      )}
    </Card>
  );
}