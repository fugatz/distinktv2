import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";
import { Loader2, ExternalLink, CheckCircle, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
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

  // Debug state changes and modal rendering
  useEffect(() => {
    console.log("🔍 MODAL DEBUG:");
    console.log("  - isSigningOpen:", isSigningOpen);
    console.log("  - signingUrl:", signingUrl);
    console.log("  - Component re-render triggered");
    
    // Check if modal DOM exists
    setTimeout(() => {
      const testModal = document.querySelector('[data-modal="test-modal"]');
      console.log("  - Test modal (hardcoded) exists:", !!testModal);
      
      const modalElement = document.querySelector('[data-modal="director-agreement"]');
      console.log("  - Director agreement modal exists:", !!modalElement);
      
      const iframe = document.querySelector('iframe[title="Director Agreement Signing"]');
      console.log("  - Iframe element exists:", !!iframe);
      console.log("  - Iframe src:", iframe?.getAttribute('src'));
      
      // Test if hardcoded modal would show
      console.log("  - Condition check: isSigningOpen =", isSigningOpen);
      console.log("  - JSX should render:", isSigningOpen && signingUrl);
    }, 100);
  }, [isSigningOpen, signingUrl]);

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
          console.log("Setting isSigningOpen to true");
          
          setSigningUrl(data.signingUrl);
          setIsSigningOpen(true);
          
          // Additional debugging
          console.log("SigningUrl set to:", data.signingUrl);
          console.log("IsSigningOpen should be true now");
          
          toast({
            title: "Agreement Ready",
            description: "Your talent agreement is ready for signing. Please complete the signing process.",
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
      <>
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

        {/* TEST: Hardcoded modal to verify rendering works */}
        {true && (
          <div 
            data-modal="test-modal"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              background: 'rgba(255,0,0,0.5)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div style={{
              background: 'white',
              color: 'black',
              padding: '2rem',
              borderRadius: '8px',
              maxWidth: '500px'
            }}>
              <h2>TEST MODAL - This should be visible</h2>
              <p>If you can see this, modal rendering works</p>
              <button onClick={() => setIsSigningOpen(false)}>Close</button>
            </div>
          </div>
        )}

        {/* BoldSign embedded signing dialog - Using manual modal instead of Dialog component */}
        {isSigningOpen && (
          <div 
            data-modal="director-agreement"
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              background: 'rgba(0,0,0,0.5)',
              color: 'white'
            }}
          >
            <div className="fixed inset-0 flex items-center justify-center p-4">
              <div className="bg-white rounded-lg shadow-lg max-w-5xl w-full max-h-[90vh] overflow-hidden">
                <div className="p-6 pb-2 border-b">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="text-lg font-semibold">Sign Director Agreement</h2>
                      <p className="text-sm text-muted-foreground">Complete your signature using the secure signing interface below</p>
                    </div>
                    <button 
                      onClick={() => setIsSigningOpen(false)}
                      className="p-2 hover:bg-gray-100 rounded-full"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                
                {signingUrl && (
                  <div className="px-6 pb-6">
                    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center gap-2">
                        <ExternalLink className="h-4 w-4" />
                        <span className="text-sm">Your agreement is ready for signing. Please review and sign the document below.</span>
                      </div>
                    </div>
                    
                    <div className="border rounded-lg overflow-hidden" style={{ height: '70vh' }}>
                      <iframe
                        src={signingUrl}
                        className="w-full h-full border-0"
                        title="Director Agreement Signing"
                        allow="camera; microphone; fullscreen; display-capture"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </>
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

      {/* TEST: Hardcoded modal to verify rendering works */}
      {true && (
        <div 
          data-modal="test-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            background: 'rgba(255,0,0,0.5)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div style={{
            background: 'white',
            color: 'black',
            padding: '2rem',
            borderRadius: '8px',
            maxWidth: '500px'
          }}>
            <h2>TEST MODAL - This should be visible</h2>
            <p>If you can see this, modal rendering works</p>
            <button onClick={() => setIsSigningOpen(false)}>Close</button>
          </div>
        </div>
      )}

      {/* BoldSign embedded signing dialog - Using manual modal instead of Dialog component */}
      {isSigningOpen && (
        <div 
          data-modal="director-agreement"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.5)',
            color: 'white'
          }}
        >
          <div className="fixed inset-0 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-lg max-w-5xl w-full max-h-[90vh] overflow-hidden">
              <div className="p-6 pb-2 border-b">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold">Sign Director Agreement</h2>
                    <p className="text-sm text-muted-foreground">Complete your signature using the secure signing interface below</p>
                  </div>
                  <button 
                    onClick={() => setIsSigningOpen(false)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                  >
                    ✕
                  </button>
                </div>
              </div>
              
              {signingUrl && (
                <div className="px-6 pb-6">
                  <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <ExternalLink className="h-4 w-4" />
                      <span className="text-sm">Your agreement is ready for signing. Please review and sign the document below.</span>
                    </div>
                  </div>
                  
                  <div className="border rounded-lg overflow-hidden" style={{ height: '70vh' }}>
                    <iframe
                      src={signingUrl}
                      className="w-full h-full border-0"
                      title="Director Agreement Signing"
                      allow="camera; microphone; fullscreen; display-capture"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}