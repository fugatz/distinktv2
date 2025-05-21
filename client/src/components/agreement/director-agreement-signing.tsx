import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { AlertCircle, CheckCircle2, FileText, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import EmbeddedSigningView from './embedded-signing-view';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface DirectorAgreementSigningProps {
  profileId?: number;
  onSuccess?: () => void;
}

const DirectorAgreementSigning: React.FC<DirectorAgreementSigningProps> = ({ 
  profileId,
  onSuccess
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [signingDialogOpen, setSigningDialogOpen] = useState(false);
  const [signingUrl, setSigningUrl] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);

  // Get director profile agreement status
  const { 
    data: profile,
    isLoading: isLoadingProfile,
    error: profileError
  } = useQuery({
    queryKey: ['/api/directors/profile', profileId],
    queryFn: async () => {
      const response = await apiRequest('GET', `/api/directors/${profileId || 'profile'}`);
      return response.json();
    },
    enabled: !!user
  });

  // Create signature request mutation
  const createSignatureMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      const response = await apiRequest('POST', '/api/esignature/director', {
        userId: user.id,
        redirectUrl: `${window.location.origin}/agreement-signed`
      });

      return response.json();
    },
    onSuccess: (data) => {
      if (data.embeddedSigningUrl && data.documentId) {
        setSigningUrl(data.embeddedSigningUrl);
        setDocumentId(data.documentId);
        setSigningDialogOpen(true);
        
        toast({
          title: 'Agreement Ready for Signing',
          description: 'Please review and sign the agreement',
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to prepare agreement for signing',
        });
      }
    },
    onError: (error: Error) => {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to process agreement signing request',
      });
    }
  });

  // Handle signing complete
  const handleSigningComplete = () => {
    // Close the dialog
    setSigningDialogOpen(false);
    
    // Invalidate director profile query to refresh status
    queryClient.invalidateQueries({ queryKey: ['/api/directors/profile', profileId] });
    
    // Show success message
    toast({
      title: 'Agreement Signed',
      description: 'Thank you for signing the agreement!',
    });
    
    // Call success callback if provided
    if (onSuccess) {
      onSuccess();
    }
  };

  // Handle initiating signing process
  const handleSignNow = () => {
    createSignatureMutation.mutate();
  };

  // View agreement status
  const renderAgreementStatus = () => {
    if (!profile) return null;

    const hasSignedAgreement = profile.agreementAccepted;
    
    return (
      <div className="mt-2">
        {hasSignedAgreement ? (
          <div className="flex items-center text-green-600">
            <CheckCircle2 className="h-5 w-5 mr-2" />
            <span>
              Agreement signed on {new Date(profile.agreementAcceptedDate).toLocaleDateString()}
            </span>
          </div>
        ) : (
          <div className="flex items-center text-amber-600">
            <AlertCircle className="h-5 w-5 mr-2" />
            <span>Agreement not yet signed</span>
          </div>
        )}
      </div>
    );
  };

  // If loading profile
  if (isLoadingProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement</CardTitle>
          <CardDescription>Loading agreement status...</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // If error loading profile
  if (profileError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement</CardTitle>
          <CardDescription>
            There was a problem loading your agreement status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="p-4 border rounded-md bg-red-50 text-red-800">
            <p>{profileError instanceof Error ? profileError.message : 'Unknown error'}</p>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            variant="outline" 
            onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/directors/profile', profileId] })}
          >
            Try Again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Agreement already signed
  if (profile?.agreementAccepted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement</CardTitle>
          <CardDescription>Your agreement status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="p-4 border rounded-md bg-green-50">
            <div className="flex items-center text-green-700 mb-2">
              <CheckCircle2 className="h-5 w-5 mr-2" />
              <span className="font-medium">Agreement Signed</span>
            </div>
            <p className="text-sm text-green-700">
              You signed the agreement on {new Date(profile.agreementAcceptedDate).toLocaleDateString()}.
            </p>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => setShowAgreement(true)}>
            <FileText className="h-4 w-4 mr-2" />
            View Agreement
          </Button>
          
          {profile.signatureRequestId && (
            <Button 
              variant="secondary"
              onClick={() => window.open(`/api/esignature/download/${profile.signatureRequestId}`, '_blank')}
            >
              Download Signed Copy
            </Button>
          )}
        </CardFooter>
      </Card>
    );
  }

  // Agreement not yet signed
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Director Agreement</CardTitle>
          <CardDescription>
            Please review and sign our director agreement
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {renderAgreementStatus()}

            <div className="p-4 border rounded-md bg-blue-50 text-blue-800">
              <p>
                Before proceeding, please review and sign our director agreement. This document 
                outlines the terms of our engagement, including rights, responsibilities, and 
                payment terms.
              </p>
            </div>

            <div className="flex items-start space-x-2 mt-4">
              <Checkbox 
                id="accept-terms" 
                checked={acceptTerms}
                onCheckedChange={(checked) => setAcceptTerms(checked === true)}
              />
              <div className="grid gap-1.5 leading-none">
                <Label
                  htmlFor="accept-terms"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  I have read and agree to the terms of the director agreement
                </Label>
                <p className="text-sm text-muted-foreground">
                  You must agree to the terms before proceeding
                </p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button variant="outline" onClick={() => setShowAgreement(true)}>
            <FileText className="h-4 w-4 mr-2" />
            View Agreement
          </Button>
          
          <Button 
            onClick={handleSignNow}
            disabled={!acceptTerms || createSignatureMutation.isPending}
          >
            {createSignatureMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Preparing...
              </>
            ) : (
              "Sign Agreement"
            )}
          </Button>
        </CardFooter>
      </Card>

      {/* Agreement Preview Dialog */}
      <Dialog open={showAgreement} onOpenChange={setShowAgreement}>
        <DialogContent className="max-w-5xl h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Director Agreement</DialogTitle>
            <DialogDescription>
              Please review the agreement terms carefully
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-4 border rounded-md mt-4">
            <iframe 
              src="/agreements/director/agreement-v1.0.pdf"
              className="w-full h-full border-0"
              title="Director Agreement"
            />
          </div>
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => setShowAgreement(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Signing Dialog */}
      <Dialog open={signingDialogOpen} onOpenChange={setSigningDialogOpen}>
        <DialogContent className="max-w-6xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Sign Agreement</DialogTitle>
            <DialogDescription>
              Please review and sign the agreement
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 mt-4">
            {signingUrl && (
              <EmbeddedSigningView 
                signingUrl={signingUrl} 
                documentId={documentId || undefined}
                signerEmail={user?.email}
                onSigningComplete={handleSigningComplete}
                onCancel={() => setSigningDialogOpen(false)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default DirectorAgreementSigning;