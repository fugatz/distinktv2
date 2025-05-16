import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, Clock, FileText, AlertTriangle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import PandaDocFormEmbed from '../pandadoc/form-embed';
import EmbeddedSigner from '../pandadoc/embedded-signer';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';

interface DirectorAgreementCardProps {
  directorId: number;
  className?: string;
}

export default function PandaDocAgreementCard({ directorId, className }: DirectorAgreementCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEmbedOpen, setIsEmbedOpen] = useState(false);
  const [isEmbeddedSignerOpen, setIsEmbeddedSignerOpen] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(null);
  
  // Define types for our API responses
  interface SignatureStatusResponse {
    agreementAccepted: boolean;
    signatureStatus?: string;
    agreementAcceptedDate?: string;
    agreementVersion?: string;
    signatureRequestId?: string;
    signingUrl?: string;
  }
  
  interface AgreementStatusResponse {
    hasNewerVersion: boolean;
    currentVersion?: string;
    latestVersion?: string;
  }
  
  // Query to get current signature status
  const { data: signatureStatus, isLoading, refetch } = useQuery<SignatureStatusResponse>({
    queryKey: [`/api/directors/${directorId}/signature-status`],
    refetchInterval: isEmbedOpen ? 10000 : false, // Poll if the embed is open
  });
  
  // Query to check if there are version updates needed
  const { data: agreementStatus } = useQuery<AgreementStatusResponse>({
    queryKey: [`/api/directors/${directorId}/agreement-status`],
  });
  
  // Mutation to create a signature with PandaDoc
  const createPandaDocMutation = useMutation({
    mutationFn: async () => {
      console.log('Initiating signature request for director ID:', directorId);
      try {
        // Step 1: Create the document first
        const response = await fetch(`/api/directors/${directorId}/signature`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        // Check if response is ok
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}: ${response.statusText}`);
        }
        
        // Safely parse the JSON
        const data = await response.json().catch(err => {
          console.log('Response parsing failed:', err);
          return {}; 
        });

        // Step 2: Send the document to get it out of draft status
        if (data && data.signatureRequestId) {
          const sendResponse = await fetch(`/api/pandadoc/documents/${data.signatureRequestId}/send`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              silent: true // Don't send email notifications
            })
          });

          if (!sendResponse.ok) {
            console.warn('Could not send document, but continuing with embed flow anyway');
          }
        }
        
        return data;
      } catch (error) {
        console.error('Error creating signature:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      try {
        console.log('Response data:', data);
        
        // Check for document ID in either PandaDoc or our custom format
        if (data && (data.signatureRequestId || data.id || data.documentId)) {
          const docId = data.signatureRequestId || data.id || data.documentId;
          setDocumentId(docId);
          
          // Use the embedded signer instead of the iframe embed
          setIsEmbeddedSignerOpen(true);
          
          toast({
            title: "Agreement created",
            description: "Please complete the signature process.",
          });
          
          // Invalidate queries to refresh data
          queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/signature-status`] });
        } else {
          console.error('Invalid document response:', data);
          // Still open the dialog if we have a cached documentId
          if (signatureStatus?.signatureRequestId) {
            setDocumentId(signatureStatus.signatureRequestId);
            setIsEmbeddedSignerOpen(true);
            
            toast({
              title: "Using existing agreement",
              description: "Opening your existing agreement document.",
            });
          } else {
            toast({
              title: "Error",
              description: "Failed to create document. Missing document ID in response.",
              variant: "destructive",
            });
          }
        }
      } catch (error) {
        console.error('Error handling signature response:', error);
        toast({
          title: "Error",
          description: "There was a problem with the signature process. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      console.error('Failed to create PandaDoc document:', error);
      
      // Display detailed error information
      if (error instanceof Error) {
        console.log('Error message:', error.message);
        console.log('Error name:', error.name);
        console.log('Error stack:', error.stack);
      }
      
      toast({
        title: "Error",
        description: "Failed to create agreement document. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  // Handler for signature request creation
  const handleCreateSignature = useCallback(() => {
    console.log('Initiating signature request for director ID:', directorId);
    
    // Determine if we need a version update for this document
    const needsVersionUpdate = agreementStatus?.hasNewerVersion === true;
    
    // If there's already a signature request ID, use that instead of creating a new one
    if (signatureStatus?.signatureRequestId && !needsVersionUpdate) {
      console.log('Using existing signature request:', signatureStatus.signatureRequestId);
      setDocumentId(signatureStatus.signatureRequestId);
      setIsEmbeddedSignerOpen(true);
      
      toast({
        title: "Opening existing agreement",
        description: "Your agreement document is ready for viewing or signing.",
      });
    } else {
      // Create a new document only if there isn't an existing one
      // or if a version update is needed
      createPandaDocMutation.mutate();
    }
  }, [directorId, createPandaDocMutation, signatureStatus, agreementStatus, toast]);
  
  // Handle embed completion
  const handleEmbedComplete = useCallback(() => {
    setIsEmbedOpen(false);
    refetch();
    
    toast({
      title: "Agreement signed",
      description: "Thank you for signing the agreement!",
    });
  }, [refetch, toast]);
  
  // Handle embed closing
  const handleEmbedClose = useCallback(() => {
    setIsEmbedOpen(false);
  }, []);
  
  // This variable declaration is now handled inside the handleCreateSignature callback
  
  // Render the component
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center">
          <FileText className="h-5 w-5 mr-2" />
          Director Agreement
        </CardTitle>
        <CardDescription>
          Review and sign your Director Agreement
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-20 flex items-center justify-center">
            <p className="text-muted-foreground">Loading agreement status...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center">
              {signatureStatus?.agreementAccepted === true ? (
                <div className="flex items-center text-green-600">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  <span>Agreement signed</span>
                </div>
              ) : signatureStatus?.signatureStatus === 'in_progress' ? (
                <div className="flex items-center text-amber-600">
                  <Clock className="h-5 w-5 mr-2" />
                  <span>Signature in progress</span>
                </div>
              ) : (
                <div className="flex items-center text-amber-600">
                  <AlertTriangle className="h-5 w-5 mr-2" />
                  <span>Agreement not signed</span>
                </div>
              )}
            </div>
            
            {signatureStatus?.agreementAccepted === true && (
              <div className="text-sm text-muted-foreground">
                <p>Signed on: {signatureStatus.agreementAcceptedDate ? formatDate(signatureStatus.agreementAcceptedDate) : 'Unknown date'}</p>
                <p>Version: {signatureStatus.agreementVersion || '1.0'}</p>
              </div>
            )}
            
            {agreementStatus?.hasNewerVersion === true && signatureStatus?.agreementAccepted === true && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 text-sm">
                <p className="font-medium text-yellow-800">Agreement update available</p>
                <p className="text-yellow-700 mt-1">
                  A new version of the Director Agreement is available. Please sign the updated agreement.
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button
          onClick={handleCreateSignature}
          disabled={createPandaDocMutation.isPending || isLoading}
          className="w-full"
        >
          {createPandaDocMutation.isPending ? 'Creating document...' : (
            signatureStatus?.agreementAccepted === true
              ? (agreementStatus?.hasNewerVersion === true ? 'Sign updated agreement' : 'View agreement')
              : 'Sign agreement'
          )}
        </Button>
      </CardFooter>
      
      {/* Legacy Dialog for PandaDoc Embed (keeping as fallback) */}
      <Dialog open={isEmbedOpen} onOpenChange={setIsEmbedOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>View and Sign Director Agreement</DialogTitle>
            <DialogDescription>
              Your Director Agreement document is ready for review and signature.
            </DialogDescription>
          </DialogHeader>
          
          {documentId && (
            <div className="py-4">
              <PandaDocFormEmbed
                documentId={documentId}
                onComplete={handleEmbedComplete}
                onClose={handleEmbedClose}
              />
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEmbedOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* New PandaDoc Embedded Signer with optimized experience */}
      {documentId && (
        <EmbeddedSigner
          documentId={documentId}
          isOpen={isEmbeddedSignerOpen}
          onClose={() => setIsEmbeddedSignerOpen(false)}
          onComplete={() => {
            setIsEmbeddedSignerOpen(false);
            refetch();
            toast({
              title: "Agreement signed",
              description: "Thank you for signing the agreement!",
            });
          }}
        />
      )}
    </Card>
  );
}