import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClientAgreementPreviewProps {
  onAgree?: () => void;
  onClose?: () => void;
  showActions?: boolean;
}

const ClientAgreementPreview: React.FC<ClientAgreementPreviewProps> = ({ 
  onAgree, 
  onClose,
  showActions = true
}) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Simpler approach for the MVP - directly use the static markdown file
  useEffect(() => {
    const fetchAgreement = async () => {
      try {
        setLoading(true);
        const response = await fetch('/agreements/client/agreement-v1.0.md');
        
        if (!response.ok) {
          throw new Error(`Failed to load agreement: ${response.status}`);
        }
        
        const text = await response.text();
        setContent(text);
      } catch (err) {
        console.error('Error loading agreement:', err);
        setError(err instanceof Error ? err.message : 'Failed to load agreement');
        toast({
          title: 'Error',
          description: 'Could not load the client agreement. Please try again later.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAgreement();
  }, [toast]);

  // Simple markdown renderer
  const renderMarkdown = (markdown: string) => {
    return (
      <div className="prose prose-slate max-w-none dark:prose-invert">
        {markdown.split('\n').map((line, index) => {
          if (line.startsWith('# ')) {
            return <h1 key={index} className="text-2xl font-bold mt-6 mb-4">{line.substring(2)}</h1>;
          } else if (line.startsWith('## ')) {
            return <h2 key={index} className="text-xl font-bold mt-5 mb-3">{line.substring(3)}</h2>;
          } else if (line.startsWith('### ')) {
            return <h3 key={index} className="text-lg font-bold mt-4 mb-2">{line.substring(4)}</h3>;
          } else if (line.startsWith('*') && line.endsWith('*')) {
            return <p key={index} className="italic my-2">{line.substring(1, line.length - 1)}</p>;
          } else if (line.startsWith('a) ') || line.startsWith('b) ') || line.startsWith('c) ') || 
                     line.startsWith('d) ') || line.startsWith('e) ')) {
            return <li key={index} className="ml-8 my-1">{line}</li>;
          } else if (line.trim() === '') {
            return <div key={index} className="h-4"></div>;
          } else {
            return <p key={index} className="my-2">{line}</p>;
          }
        })}
      </div>
    );
  };

  const handleDownload = () => {
    // Create a Blob from the content
    const blob = new Blob([content], { type: 'text/markdown' });
    
    // Create a URL for the Blob
    const url = URL.createObjectURL(blob);
    
    // Create a download link
    const a = document.createElement('a');
    a.href = url;
    a.download = 'client_agreement.md';
    document.body.appendChild(a);
    
    // Trigger the download
    a.click();
    
    // Clean up
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Loading client agreement...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center p-8 border rounded-md bg-destructive/5">
          <p className="text-destructive">{error}</p>
          <Button variant="outline" onClick={onClose} className="mt-4">
            Close
          </Button>
        </div>
      ) : (
        <>
          <Card>
            <CardContent className="p-6 max-h-[60vh] overflow-y-auto">
              {renderMarkdown(content)}
            </CardContent>
          </Card>
          
          {showActions && (
            <div className="flex justify-between items-center">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download Agreement
              </Button>
              <div className="space-x-2">
                {onClose && (
                  <Button variant="outline" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                )}
                {onAgree && (
                  <Button size="sm" onClick={onAgree}>
                    I Accept
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ClientAgreementPreview;