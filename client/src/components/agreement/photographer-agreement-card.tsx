import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertTriangle, FileText, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useBoldSignHandler } from "@/hooks/useBoldSignHandler";

interface PhotographerAgreementStatus {
  hasCurrentVersion: boolean;
  currentVersion: string | null;
  latestVersion: string;
  hasAcceptedAgreement: boolean;
  needsToAcceptNewVersion: boolean;
}

export default function PhotographerAgreementCard({ photographerId }: { photographerId: number }) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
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

  const handleViewAgreement = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/photographer-agreement`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch agreement');
      }
      
      const data = await response.json();
      
      if (data.content) {
        // Check if content is HTML or markdown
        if (data.content.includes('<html>') || data.content.includes('<!DOCTYPE')) {
          toast({
            title: "Invalid Content",
            description: "Agreement content appears to be HTML. Please contact support.",
            variant: "destructive",
          });
          return;
        }
        
        setAgreementContent(data.content);
        setIsAgreementOpen(true);
      } else {
        toast({
          title: "No Agreement Available",
          description: "The photographer agreement is not yet available. Please contact support.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error fetching agreement:", error);
      toast({
        title: "Error",
        description: "Failed to load agreement. Please try again.",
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
      const response = await fetch(`/api/photographers/${photographerId}/create-talent-agreement`, {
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
        description: "Failed to create talent agreement. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSigningComplete = () => {
    setIsSigningOpen(false);
    setSigningUrl("");
    
    // Refresh data after signing
    refetchSignature();
    refetchStatus();
    
    toast({
      title: "Agreement Signed",
      description: "Your photographer agreement has been successfully signed.",
    });
  };

  // If agreement is accepted or signature is complete, show a success card
  if (agreementStatus?.hasAcceptedAgreement || signatureStatus?.isComplete) {
    return (
      <Card className="bg-green-50 border-green-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Photographer Agreement Accepted</h3>
              <p className="text-sm text-muted-foreground">
                {signatureStatus?.isComplete
                  ? "You have electronically signed the Photographer Agreement."
                  : "You have accepted the Photographer Agreement."
                }
                {agreementStatus?.currentVersion && 
                  ` (Version ${agreementStatus.currentVersion})`}
              </p>
            </div>
            <Button
              variant="outline" 
              size="sm"
              onClick={handleViewAgreement}
              disabled={isLoading}
            >
              View Agreement
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If needs to accept new version
  if (agreementStatus?.needsToAcceptNewVersion) {
    return (
      <Card className="bg-amber-50 border-amber-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            New Agreement Version Available
          </CardTitle>
          <CardDescription>
            A new version of the photographer agreement is available and requires your acceptance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm">
                Current Version: <Badge variant="outline">{agreementStatus.currentVersion}</Badge>
              </p>
              <p className="text-sm">
                Latest Version: <Badge variant="default">{agreementStatus.latestVersion}</Badge>
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleViewAgreement} disabled={isLoading}>
                <FileText className="h-4 w-4 mr-2" />
                Review
              </Button>
              <Button onClick={handleRequestSignature} disabled={isLoading}>
                Sign Agreement
              </Button>
            </div>
          </div>
        </CardContent>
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
            Please review and sign our photographer agreement to activate your profile
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 border rounded-md bg-blue-50 text-blue-800">
              <p>
                Before you can receive project opportunities, please review and sign our photographer agreement. 
                This document outlines the terms of our engagement, including rights, responsibilities, and payment terms.
              </p>
            </div>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={handleViewAgreement}
                disabled={isLoading}
              >
                <FileText className="h-4 w-4 mr-2" />
                {isLoading ? "Loading..." : "Review Agreement"}
              </Button>
              
              <Button 
                onClick={handleRequestSignature}
                disabled={isLoading}
              >
                Sign Agreement
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agreement Content Modal */}
      <Dialog open={isAgreementOpen} onOpenChange={setIsAgreementOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Photographer Agreement</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <div className="prose prose-sm max-w-none whitespace-pre-wrap">
              {agreementContent}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* BoldSign Embedded Signing Modal */}
      <Dialog open={isSigningOpen} onOpenChange={setIsSigningOpen}>
        <DialogContent className="max-w-6xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-0">
            <DialogTitle>Sign Photographer Agreement</DialogTitle>
          </DialogHeader>
          <div className="flex-1 p-6 pt-0">
            {signingUrl && (
              <iframe
                src={signingUrl}
                className="w-full h-[70vh] border rounded-md"
                title="BoldSign Document Signing"
                onLoad={() => {
                  // Listen for completion messages from BoldSign
                  const handleMessage = (event: MessageEvent) => {
                    if (event.data && event.data.type === 'BOLDSIGN_SIGNING_COMPLETE') {
                      handleSigningComplete();
                    }
                  };
                  window.addEventListener('message', handleMessage);
                  return () => window.removeEventListener('message', handleMessage);
                }}
              />
            )}
            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={() => setIsSigningOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}