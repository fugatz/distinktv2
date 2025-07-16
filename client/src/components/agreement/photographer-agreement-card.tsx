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

interface PhotographerAgreementStatus {
  hasCurrentVersion: boolean;
  currentVersion: string | null;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
}

export default function PhotographerAgreementCard({ photographerId }: { photographerId: number }) {
  const { toast } = useToast();
  const [isAgreementOpen, setIsAgreementOpen] = useState(false);
  const [agreementContent, setAgreementContent] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOpen, setIsSigningOpen] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string>("");

  // Set up BoldSign PostMessage handler with redirect handling
  useBoldSignHandler({
    directorId: photographerId, // Using directorId parameter for the photographer ID
    userRole: 'photographer',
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
  const { data: agreementStatus, isLoading: isStatusLoading, refetch: refetchStatus } = useQuery<PhotographerAgreementStatus>({
    queryKey: [`/api/photographers/${photographerId}/agreement-version-status`],
  });

  // Fetch signature status
  const { data: signatureStatus, isLoading: isSignatureLoading, refetch: refetchSignature } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/signature-status`],
  });

  const loadAgreementContent = async () => {
    try {
      setIsLoading(true);
      // Load the agreement content from a markdown file
      const response = await fetch('/agreements/photographer/agreement-v1.0.md');
      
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
      
      // Create BoldSign photographer agreement using the template
      const response = await fetch(`/api/photographers/${photographerId}/create-photographer-agreement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error('Failed to create photographer agreement');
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
      console.error("Photographer agreement error:", error);
      toast({
        title: "Error",
        description: "Failed to create photographer agreement. Please try again.",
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
          <CardTitle>Photographer Agreement</CardTitle>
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
            Photographer Agreement
          </CardTitle>
          <CardDescription>
            Your photographer agreement (v{agreementStatus.currentVersion}) has been accepted.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            You have accepted the most recent version of our photographer agreement. Thank you!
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
            An updated photographer agreement is available. Please review and sign the new version.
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
          <CardTitle>Photographer Agreement</CardTitle>
          <CardDescription>
            Review and sign our photographer agreement to start receiving project opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            This agreement outlines the terms of our engagement, including rights, responsibilities, and payment terms.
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
            <DialogTitle>Photographer Agreement</DialogTitle>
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
            <DialogTitle>Sign Photographer Agreement</DialogTitle>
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