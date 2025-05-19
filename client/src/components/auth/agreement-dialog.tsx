import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, FileText, Download } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

interface AgreementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept: () => void;
  isLoading?: boolean;
}

export function AgreementDialog({
  open,
  onOpenChange,
  onAccept,
  isLoading = false
}: AgreementDialogProps) {
  const [agreementContent, setAgreementContent] = React.useState<string | null>(null);
  const [agreementVersion, setAgreementVersion] = React.useState<string>('');
  const [agreementFormat, setAgreementFormat] = React.useState<string>('md');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const { toast } = useToast();

  // Fetch the agreement content when dialog opens
  React.useEffect(() => {
    if (open) {
      fetchAgreement();
    }
  }, [open]);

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
      setAgreementContent(data.content);
      setAgreementVersion(data.version);
      setAgreementFormat(data.format || 'md');
      setLoading(false);
    } catch (err) {
      console.error('Error fetching agreement:', err);
      setError(err instanceof Error ? err.message : 'Failed to load agreement');
      setLoading(false);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to load agreement',
        variant: 'destructive',
      });
    }
  };

  // Handle downloading the agreement
  const handleDownload = async () => {
    if (!agreementVersion) return;
    
    try {
      const response = await fetch(`/api/agreements/client/download/${agreementVersion}`);
      
      if (!response.ok) {
        throw new Error('Failed to download agreement');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `client_agreement_v${agreementVersion}.${agreementFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        title: 'Download Failed',
        description: err instanceof Error ? err.message : 'Failed to download agreement',
        variant: 'destructive',
      });
    }
  };

  // Format the agreement content based on the agreement format
  const getFormattedContent = () => {
    if (!agreementContent) return null;

    switch (agreementFormat.toLowerCase()) {
      case 'html':
        return <div dangerouslySetInnerHTML={{ __html: agreementContent }} />;
      case 'md':
        // Simple markdown rendering
        return (
          <div className="prose prose-sm max-w-none dark:prose-invert">
            {agreementContent.split('\n').map((line, index) => {
              if (line.startsWith('# ')) {
                return <h1 key={index} className="text-2xl font-bold mt-6 mb-4">{line.substring(2)}</h1>;
              } else if (line.startsWith('## ')) {
                return <h2 key={index} className="text-xl font-bold mt-5 mb-3">{line.substring(3)}</h2>;
              } else if (line.startsWith('### ')) {
                return <h3 key={index} className="text-lg font-bold mt-4 mb-2">{line.substring(4)}</h3>;
              } else if (line.trim() === '') {
                return <br key={index} />;
              } else {
                return <p key={index} className="my-2">{line}</p>;
              }
            })}
          </div>
        );
      case 'pdf':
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
        return <pre className="whitespace-pre-wrap text-sm font-mono bg-muted p-4 rounded-md overflow-auto max-h-[50vh]">{agreementContent}</pre>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Client Agreement</DialogTitle>
          <DialogDescription>
            Please review our client agreement before creating your account.
            {agreementVersion && <span className="ml-1">Version {agreementVersion}</span>}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto py-2">
          <Tabs defaultValue="agreement">
            <TabsList className="mb-4">
              <TabsTrigger value="agreement">Agreement</TabsTrigger>
              <TabsTrigger value="summary">Summary</TabsTrigger>
            </TabsList>
            
            <TabsContent value="agreement" className="min-h-[40vh]">
              {loading ? (
                <div className="space-y-4">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-5/6" />
                  <Skeleton className="h-6 w-4/6" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-3/6" />
                  <Skeleton className="h-6 w-full" />
                </div>
              ) : error ? (
                <div className="flex items-center justify-center h-[40vh]">
                  <p className="text-muted-foreground">{error}</p>
                </div>
              ) : (
                getFormattedContent()
              )}
            </TabsContent>
            
            <TabsContent value="summary" className="min-h-[40vh]">
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Key Points of the Agreement</h3>
                <ul className="list-disc pl-6 space-y-2">
                  <li>This agreement covers your access to and use of Distinkt.co's director matching services.</li>
                  <li>You maintain ownership of your project content and creative materials.</li>
                  <li>Distinkt.co facilitates connections but is not responsible for the quality of director work.</li>
                  <li>You agree to communicate professionally with directors on the platform.</li>
                  <li>The agreement can be terminated by either party with written notice.</li>
                  <li>Confidentiality provisions protect your project information.</li>
                </ul>
                <p className="text-sm text-muted-foreground italic mt-4">
                  This is a summary only. Please read the full agreement for complete details.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="flex justify-between items-center">
          <Button variant="outline" onClick={handleDownload} disabled={loading || !!error}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={onAccept} disabled={isLoading || loading || !!error}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'I Accept'
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}