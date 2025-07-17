import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CheckCircle, AlertTriangle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";
import { marked } from "marked";

interface CreatorAgreementStatus {
  hasCurrentVersion: boolean;
  currentVersion: string | null;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
}

export default function CreatorAgreementCard({ creatorId }: { creatorId: number }) {
  const { toast } = useToast();
  const [isAgreementOpen, setIsAgreementOpen] = useState(false);
  const [agreementContent, setAgreementContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOpen, setIsSigningOpen] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string>("");

  // Set up BoldSign PostMessage handler with redirect handling
  useBoldSignHandler({
    directorId: creatorId, // Using directorId parameter for the creator ID
    userRole: 'creator',
    enableRedirectHandling: true,
    enableAutoRedirect: false, // Disable auto-redirect to prevent dialog closing issues
    onSuccess: (data) => {
      console.log('BoldSign agreement signed successfully:', data);
      // Immediately close the dialog
      setTimeout(() => {
        setIsSigningOpen(false);
        setSigningUrl("");
        // Refresh status queries
        refetchSignature();
        refetchStatus();
      }, 100); // Small delay to ensure state propagation
    },
    onError: (data) => {
      console.error('BoldSign signing error:', data);
      // Close dialog on error too
      setIsSigningOpen(false);
      setSigningUrl("");
    },
    onDeclined: (data) => {
      console.log('BoldSign agreement declined:', data);
      // Close dialog when declined
      setIsSigningOpen(false);
      setSigningUrl("");
      // Refresh status queries
      refetchSignature();
      refetchStatus();
    }
  });

  // Fetch agreement status
  const { data: agreementStatus, isLoading: isStatusLoading, refetch: refetchStatus } = useQuery<CreatorAgreementStatus>({
    queryKey: [`/api/creators/${creatorId}/agreement-version-status`],
  });

  // Fetch signature status
  const { data: signatureStatus, isLoading: isSignatureLoading, refetch: refetchSignature } = useQuery({
    queryKey: [`/api/creators/${creatorId}/signature-status`],
  });

  const loadAgreementContent = async () => {
    try {
      setIsLoading(true);
      
      // For now, use the default creator agreement content until we have the actual file
      const defaultAgreementContent = `# Creator Agreement

## Terms and Conditions for Content Creators

### 1. Introduction
This Creator Agreement ("Agreement") is entered into between Distinkt.co ("Platform") and you, the content creator ("Creator").

### 2. Creator Responsibilities
- Create original, high-quality content as specified in project briefs
- Meet all agreed-upon deadlines and deliverables
- Maintain professional communication with clients
- Ensure all content complies with platform guidelines and applicable laws

### 3. Intellectual Property
- Creators retain rights to their original creative work
- Clients receive usage rights as specified in individual project agreements
- Platform maintains non-exclusive rights to showcase work for marketing purposes

### 4. Payment Terms
- Payments processed within 7-14 business days of project completion
- Platform fee: 10% of project value
- Creators responsible for their own tax obligations

### 5. Content Standards
- All content must be original and not infringe on third-party rights
- No prohibited content (explicit, harmful, or illegal material)
- Professional quality standards must be maintained

### 6. Termination
- Either party may terminate with 30 days notice
- Immediate termination for violations of agreement terms
- All pending projects must be completed before termination

### 7. Limitation of Liability
Platform is not liable for disputes between creators and clients beyond reasonable mediation efforts.

### 8. Agreement Updates
This agreement may be updated periodically with 30 days notice to creators.

By signing below, you agree to these terms and conditions.`;

      setAgreementContent(defaultAgreementContent);
      setIsAgreementOpen(true);
    } catch (error) {
      console.error("Error loading agreement:", error);
      toast({
        title: "Error",
        description: "Failed to load the agreement content. Please try again later.",
        variant: "destructive",
        duration: 3000, // Shorter duration
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestSignature = async () => {
    try {
      setIsLoading(true);
      
      // Create BoldSign creator agreement using the creator template
      const response = await fetch(`/api/creators/${creatorId}/create-creator-agreement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create creator agreement');
      }
      
      const data = await response.json();
      
      if (data.success) {
        // If we got a signing URL, open it in an embedded iframe
        if (data.signingUrl) {
          console.log("Opening BoldSign embedded signing interface:", data.signingUrl);
          
          setSigningUrl(data.signingUrl);
          setIsSigningOpen(true);
          
          toast({
            title: "Signing Interface Ready",
            description: "Please complete the agreement signing below.",
            duration: 2000, // Short duration to avoid covering buttons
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
      console.error("Creator agreement error:", error);
      toast({
        title: "Error",
        description: "Failed to create creator agreement. Please try again.",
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
          <CardTitle>Creator Agreement</CardTitle>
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
            Creator Agreement
          </CardTitle>
          <CardDescription>
            Your creator agreement (v{agreementStatus.currentVersion}) has been accepted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You have accepted the most recent version of our creator agreement. Thank you!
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

  // If needs to accept new version
  if (agreementStatus?.needsToAcceptNewVersion) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            New Agreement Version
          </CardTitle>
          <CardDescription>
            An updated creator agreement is available. Please review and sign the new version.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Current version: v{agreementStatus.currentVersion} → New version: v{agreementStatus.latestVersion}
          </p>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button variant="outline" onClick={loadAgreementContent}>
            Review Agreement
          </Button>
          <Button onClick={handleRequestSignature} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign Agreement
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
          <CardTitle>Creator Agreement</CardTitle>
          <CardDescription>
            Review and sign our creator agreement to start receiving brand collaboration opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            This agreement outlines the terms of our partnership, including rights, responsibilities, and collaboration terms.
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

      {/* Agreement Content Modal */}
      <Dialog open={isAgreementOpen} onOpenChange={setIsAgreementOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Creator Agreement</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[calc(90vh-120px)] mt-4">
            <div 
              className="prose prose-sm max-w-none px-6" 
              dangerouslySetInnerHTML={{ __html: marked(agreementContent) }}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* BoldSign Embedded Signing Modal */}
      <Dialog open={isSigningOpen} onOpenChange={setIsSigningOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>Sign Creator Agreement</DialogTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Please complete the electronic signature process below.
            </p>
          </DialogHeader>
          <div className="flex-1 p-6 pt-4">
            {signingUrl && (
              <iframe
                src={signingUrl}
                className="w-full h-[70vh] border rounded-md"
                title="BoldSign Document Signing"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}