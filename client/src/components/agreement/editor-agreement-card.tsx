import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, ExternalLink, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";

interface EditorAgreementStatus {
  hasCurrentVersion: boolean;
  currentVersion: string | null;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
}

export default function EditorAgreementCard({ editorId }: { editorId: number }) {
  const { toast } = useToast();
  const [isAgreementOpen, setIsAgreementOpen] = useState(false);
  const [agreementContent, setAgreementContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOpen, setIsSigningOpen] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string>("");

  // Set up BoldSign PostMessage handler with redirect handling
  useBoldSignHandler({
    directorId: editorId, // Using directorId parameter for the editor ID
    userRole: 'editor',
    enableRedirectHandling: true,
    enableAutoRedirect: true,
    onSuccess: (data) => {
      console.log('BoldSign agreement signed successfully:', data);
      setIsSigningOpen(false);
      setSigningUrl("");
      // Refresh status queries
      refetchSignature();
      refetchStatus();
    },
    onError: (data) => {
      console.error('BoldSign signing error:', data);
    },
    onDeclined: (data) => {
      console.log('BoldSign agreement declined:', data);
      setIsSigningOpen(false);
      setSigningUrl("");
      // Refresh status queries
      refetchSignature();
      refetchStatus();
    }
  });

  // Fetch agreement status
  const { data: agreementStatus, isLoading: isStatusLoading, refetch: refetchStatus } = useQuery<EditorAgreementStatus>({
    queryKey: [`/api/editors/${editorId}/agreement-version-status`],
  });

  // Fetch signature status
  const { data: signatureStatus, isLoading: isSignatureLoading, refetch: refetchSignature } = useQuery({
    queryKey: [`/api/editors/${editorId}/signature-status`],
  });

  const loadAgreementContent = async () => {
    try {
      setIsLoading(true);
      // Load the agreement content from a markdown file
      const response = await fetch('/agreements/talent/agreement-v1.0.md');
      
      if (!response.ok) {
        throw new Error(`Failed to load agreement: ${response.status}`);
      }
      
      const text = await response.text();
      
      // Check if we got HTML instead of markdown
      if (text.includes('<script') || text.includes('<html')) {
        throw new Error('Received HTML instead of agreement content');
      }
      
      setAgreementContent(text);
      setIsAgreementOpen(true);
    } catch (error) {
      console.error("Error loading agreement:", error);
      toast({
        title: "Error",
        description: "Failed to load the agreement content. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestSignature = async () => {
    try {
      setIsLoading(true);
      
      // Create BoldSign talent agreement using the template
      const response = await fetch(`/api/editors/${editorId}/create-talent-agreement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create talent agreement');
      }
      
      const data = await response.json();
      
      if (data.success) {
        // If we got a signing URL, open it in an embedded iframe
        if (data.signingUrl) {
          console.log("Opening BoldSign embedded signing interface:", data.signingUrl);
          
          setSigningUrl(data.signingUrl);
          setIsSigningOpen(true);
          
          toast({
            title: "Agreement Ready",
            description: "Your talent agreement is ready for signing. Please complete the signing process.",
          });
        } else {
          throw new Error('No signing URL received');
        }
      } else {
        throw new Error(data.message || 'Failed to create agreement');
      }
    } catch (error) {
      console.error("Error requesting signature:", error);
      toast({
        title: "Error",
        description: "Failed to prepare the agreement for signing. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state
  if (isStatusLoading || isSignatureLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Editor Agreement</CardTitle>
          <CardDescription>Loading agreement status...</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // Agreement is accepted and current
  if (agreementStatus?.hasAcceptedAgreement && agreementStatus?.hasCurrentVersion) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            Editor Agreement
          </CardTitle>
          <CardDescription>
            Your editor agreement (v{agreementStatus.currentVersion}) has been accepted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You have accepted the most recent version of our talent agreement. Thank you!
          </p>
        </CardContent>
        <CardFooter>
          <Button variant="outline" onClick={loadAgreementContent}>
            View Agreement
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Default state - agreement needs to be signed
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Editor Agreement</CardTitle>
          <CardDescription>
            Review and sign our talent agreement to start receiving project opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            This agreement outlines the terms of our partnership, including rights, responsibilities, and project collaboration terms.
          </p>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button variant="outline" onClick={loadAgreementContent}>
            View Agreement
          </Button>
          <Button onClick={handleRequestSignature} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign Agreement
          </Button>
        </CardFooter>
      </Card>

      {/* Agreement Content Dialog */}
      <Dialog open={isAgreementOpen} onOpenChange={setIsAgreementOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Editor Agreement</DialogTitle>
            <DialogDescription>
              Please review the complete agreement below
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto max-h-[60vh] prose prose-sm max-w-none">
            <pre className="whitespace-pre-wrap text-sm">{agreementContent}</pre>
          </div>
        </DialogContent>
      </Dialog>

      {/* BoldSign Embedded Signing Dialog */}
      <Dialog open={isSigningOpen} onOpenChange={setIsSigningOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-2">
            <DialogTitle>Sign Editor Agreement</DialogTitle>
            <DialogDescription>
              Complete your signature using the secure signing interface below
            </DialogDescription>
          </DialogHeader>
          
          {signingUrl && (
            <div className="px-6 pb-6">
              <Alert className="mb-4">
                <ExternalLink className="h-4 w-4" />
                <AlertDescription>
                  Your agreement is ready for signing. Please review and sign the document below.
                </AlertDescription>
              </Alert>
              
              <div className="border rounded-lg overflow-hidden" style={{ height: '70vh' }}>
                <iframe
                  src={signingUrl}
                  className="w-full h-full border-0"
                  title="Editor Agreement Signing"
                  allow="camera; microphone; fullscreen; display-capture"
                />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}