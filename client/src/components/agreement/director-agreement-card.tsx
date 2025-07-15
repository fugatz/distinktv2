import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";
import { Loader2, ExternalLink, CheckCircle, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { marked } from "marked";

interface DirectorAgreementStatus {
  hasCurrentVersion: boolean;
  currentVersion: string | null;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
}

export default function DirectorAgreementCard({ directorId }: { directorId: number }) {
  const { toast } = useToast();
  const [isAgreementOpen, setIsAgreementOpen] = useState(false);
  const [agreementContent, setAgreementContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOpen, setIsSigningOpen] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string>("");
  const [signingStartTime, setSigningStartTime] = useState<number | null>(null);

  // Set up BoldSign PostMessage handler with redirect handling
  useBoldSignHandler({
    directorId,
    userRole: 'director',
    enableRedirectHandling: true,
    enableAutoRedirect: true,
    onSuccess: (data) => {
      console.log('BoldSign agreement signed successfully:', data);
      setIsSigningOpen(false);
      setSigningUrl("");
      // Refresh status queries
      refetchSignature();
      refetchStatus();
      // Show success toast
      toast({
        title: "Agreement Signed Successfully!",
        description: "Your director agreement has been completed.",
      });
    },
    onError: (data) => {
      console.error('BoldSign signing error:', data);
      toast({
        title: "Signing Error",
        description: "There was an error signing the agreement. Please try again.",
        variant: "destructive",
      });
    },
    onDeclined: (data) => {
      console.log('BoldSign agreement declined:', data);
      setIsSigningOpen(false);
      setSigningUrl("");
      // Refresh status queries
      refetchSignature();
      refetchStatus();
      toast({
        title: "Agreement Declined",
        description: "You have declined the agreement.",
        variant: "destructive",
      });
    }
  });

  // Fetch agreement status
  const { data: agreementStatus, isLoading: isStatusLoading, refetch: refetchStatus } = useQuery<DirectorAgreementStatus>({
    queryKey: [`/api/directors/${directorId}/agreement-version-status`],
  });

  // Fetch signature status
  const { data: signatureStatus, isLoading: isSignatureLoading, refetch: refetchSignature } = useQuery({
    queryKey: [`/api/directors/${directorId}/signature-status`],
  });

  // Poll for signature completion while dialog is open
  useEffect(() => {
    if (!isSigningOpen || !signingStartTime) return;

    const pollInterval = setInterval(async () => {
      console.log("Polling signature status...");
      
      try {
        const signatureResult = await refetchSignature();
        const agreementResult = await refetchStatus();
        
        // Check if signing is complete
        if (signatureResult.data?.signatureStatus === 'completed' || 
            agreementResult.data?.hasAcceptedAgreement === true) {
          console.log("Signature completed - closing dialog");
          
          setIsSigningOpen(false);
          setSigningUrl("");
          setSigningStartTime(null);
          
          toast({
            title: "Agreement Signed Successfully!",
            description: "Your director agreement has been completed.",
          });
          
          clearInterval(pollInterval);
        } else {
          console.log("Signature status:", signatureResult.data?.signatureStatus, 
                     "Agreement accepted:", agreementResult.data?.hasAcceptedAgreement);
        }
      } catch (error) {
        console.error("Error polling signature status:", error);
      }
    }, 10000); // Poll every 10 seconds

    // Clean up interval on unmount or when dialog closes
    return () => clearInterval(pollInterval);
  }, [isSigningOpen, signingStartTime, refetchSignature, refetchStatus, toast]);

  const loadAgreementContent = async () => {
    try {
      setIsLoading(true);
      // Load the agreement content from a markdown file
      const response = await fetch('/agreements/director/agreement-v1.0.md');
      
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
      const response = await fetch(`/api/directors/${directorId}/create-talent-agreement`, {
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
          setSigningStartTime(Date.now());
          
          console.log("Dialog state set - isSigningOpen:", true, "signingUrl:", data.signingUrl);
          
          toast({
            title: "Signing Interface Ready",
            description: "Please complete the agreement signing below.",
          });
        } else if (data.fallback) {
          toast({
            title: "Agreement Initiated",
            description: data.message || "Please contact support for signing assistance.",
          });
        } else {
          toast({
            title: "Success", 
            description: data.message || "Agreement process initiated successfully.",
          });
        }
      }
      
      // Refresh the data
      refetchSignature();
      refetchStatus();
      
    } catch (error) {
      console.error("Talent agreement error:", error);
      toast({
        title: "Error",
        description: "Failed to create talent agreement. Please try again later.",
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
          <CardTitle>Director Agreement</CardTitle>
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
            Director Agreement
          </CardTitle>
          <CardDescription>
            Your director agreement (v{agreementStatus.currentVersion}) has been accepted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You have accepted the most recent version of our director agreement. Thank you!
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

  // Agreement needs to be updated to a new version
  if (agreementStatus?.hasAcceptedAgreement && agreementStatus?.needsToAcceptNewVersion) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Director Agreement Update Required
          </CardTitle>
          <CardDescription>
            A new version of our director agreement (v{agreementStatus.latestVersion}) is available.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You have previously accepted version {agreementStatus.currentVersion}, but we've updated our terms.
            Please review and accept the latest version to continue using our platform.
          </p>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2 items-stretch sm:flex-row sm:space-y-0 sm:space-x-2">
          <Button variant="outline" onClick={loadAgreementContent}>
            View New Agreement
          </Button>
          <Button onClick={handleRequestSignature} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Sign New Version
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Agreement not yet accepted
  return (
    <Card>
      <CardHeader>
        <CardTitle>Director Agreement</CardTitle>
        <CardDescription>
          Please accept our director agreement to continue using the platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Before you can fully use our platform, you need to review and accept our director agreement.
          This agreement outlines the terms of our working relationship.
        </p>
      </CardContent>
      <CardFooter className="flex flex-col space-y-2 items-stretch sm:flex-row sm:space-y-0 sm:space-x-2">
        <Button variant="outline" onClick={loadAgreementContent}>
          View Agreement
        </Button>
        <Button onClick={handleRequestSignature} disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Sign Agreement
        </Button>
      </CardFooter>
      
      {/* Agreement content dialog */}
      <Dialog open={isAgreementOpen} onOpenChange={setIsAgreementOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Director Agreement</DialogTitle>
          </DialogHeader>
          
          <ScrollArea className="h-[500px] w-full border rounded-md p-4 bg-white">
            <div 
              className="prose prose-sm max-w-none" 
              dangerouslySetInnerHTML={{ __html: marked.parse(agreementContent) }} 
            />
          </ScrollArea>
          
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setIsAgreementOpen(false)}>
              Close
            </Button>
            <Button onClick={handleRequestSignature} disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Sign Agreement
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* BoldSign embedded signing dialog */}
      <Dialog open={isSigningOpen} onOpenChange={setIsSigningOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>Complete Agreement Signing</DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 min-h-[600px] p-6 pt-0">
            {signingUrl && (
              <iframe
                src={signingUrl}
                className="w-full h-[600px] border rounded-md"
                title="BoldSign Agreement Signing"
                allow="camera; microphone; geolocation"
                sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox allow-top-navigation"
                onLoad={() => {
                  console.log('BoldSign iframe loaded successfully');
                }}
              />
            )}
          </div>
          
          <div className="flex justify-end space-x-2 p-6 pt-0">
            <Button variant="outline" onClick={async () => {
              // Check if signing is complete before closing
              await refetchSignature();
              const currentStatus = await refetchStatus();
              
              // Log the current status for debugging
              console.log("Current signature status on close:", signatureStatus);
              console.log("Current agreement status on close:", agreementStatus);
              
              setIsSigningOpen(false);
              setSigningUrl("");
              setSigningStartTime(null);
              
              // Show appropriate message based on status
              if (signatureStatus?.signatureStatus === 'completed' || 
                  agreementStatus?.hasAcceptedAgreement) {
                toast({
                  title: "Agreement Completed",
                  description: "Your agreement has been successfully signed.",
                });
              } else {
                toast({
                  title: "Dialog Closed",
                  description: "You can reopen the signing dialog anytime.",
                });
              }
            }}>
              Close & Check Status
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}