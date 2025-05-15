import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, Clock, FileText, AlertTriangle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import PandaDocFormEmbed from '../pandadoc/form-embed';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatDate } from '@/lib/utils';

interface DirectorAgreementCardProps {
  directorId: number;
  className?: string;
}

export default function PandaDocAgreementCard({ directorId, className }: DirectorAgreementCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEmbedOpen, setIsEmbedOpen] = useState(false);
  const [documentId, setDocumentId] = useState<string | null>(null);
  
  // Query to get current signature status
  const { data: signatureStatus, isLoading, refetch } = useQuery({
    queryKey: [`/api/directors/${directorId}/signature-status`],
    refetchInterval: isEmbedOpen ? 10000 : false, // Poll if the embed is open
  });
  
  // Query to check if there are version updates needed
  const { data: agreementStatus } = useQuery({
    queryKey: [`/api/directors/${directorId}/agreement-status`],
  });
  
  // No longer trying to fetch system settings directly in component
  
  // Mutation to create a new signature request
  const createSignatureMutation = useMutation({
    mutationFn: async ({ forceNew = false }: { forceNew?: boolean } = {}) => {
      const queryParams = new URLSearchParams();
      if (forceNew) queryParams.append('forceNew', 'true');
      
      const timestamp = Date.now();
      queryParams.append('timestamp', timestamp.toString());
      queryParams.append('uniqueId', Math.random().toString(36).substring(2, 15));
      
      const url = `/api/directors/${directorId}/signature-request?${queryParams.toString()}`;
      console.log('Using endpoint:', url);
      
      return apiRequest('POST', url);
    },
    onSuccess: async (response) => {
      const data = await response.json();
      
      if (data.id) {
        setDocumentId(data.id);
        setIsEmbedOpen(true);
        
        toast({
          title: "Signature request created",
          description: "Please complete the signature process.",
        });
        
        // Invalidate queries to refresh data
        queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/signature-status`] });
      } else {
        console.error('Invalid signature request response:', data);
        toast({
          title: "Error",
          description: "Failed to create signature request. Please try again.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      console.error('Failed to create signature request:', error);
      toast({
        title: "Error",
        description: "Failed to create signature request. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  // Mutation to create a document directly via PandaDoc
  const createPandaDocMutation = useMutation({
    mutationFn: async () => {
      // First get user info
      const userResponse = await apiRequest('GET', '/api/auth/me');
      const userData = await userResponse.json();
      
      // Next create a document from the template - use the Director Agreement template
      const response = await apiRequest('POST', '/api/pandadoc/documents', {
        templateId: 'MTCVZJbz9jmdHaSYZzW7fZ', // Director Agreement Template
        name: 'Director Agreement',
        recipients: [
          {
            email: userData.email,
            first_name: userData.name.split(' ')[0] || 'Director',
            last_name: userData.name.split(' ').slice(1).join(' ') || '',
            role: 'Director'
          },
          {
            email: 'admin@distinkt.co',
            first_name: 'Distinkt.co',
            last_name: 'Admin',
            role: 'Agency'
          }
        ],
        fields: {},
        metadata: {
          directorId: directorId.toString(),
          userEmail: userData.email,
          userId: userData.id.toString()
        },
        tags: ['director-agreement']
      });
      
      const data = await response.json();
      
      // Once document is created, send it
      if (data.id) {
        await apiRequest('POST', `/api/pandadoc/documents/${data.id}/send`, {
          subject: 'Please sign your Director Agreement',
          message: 'Please sign this agreement to formalize your relationship with Distinkt.co.'
        });
        
        return data.id;
      } else {
        throw new Error('Failed to create document');
      }
    },
    onSuccess: (documentId) => {
      setDocumentId(documentId);
      setIsEmbedOpen(true);
      
      toast({
        title: "Agreement created",
        description: "Please complete the signature process.",
      });
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/signature-status`] });
    },
    onError: (error) => {
      console.error('Failed to create PandaDoc document:', error);
      
      // Display detailed error information
      if (error instanceof Error) {
        console.log('Error message:', error.message);
        console.log('Error name:', error.name);
        console.log('Error stack:', error.stack);
        
        // Try to extract any additional data
        const anyError = error as any;
        if (anyError.data) {
          console.log('Error data:', anyError.data);
        }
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
    
    // Use PandaDoc integration
    createPandaDocMutation.mutate();
    
  }, [directorId, createPandaDocMutation]);
  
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
  
  // Determine if we should show a version update notice
  const showVersionUpdate = agreementStatus?.hasNewerVersion && signatureStatus?.agreementAccepted;
  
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
              {signatureStatus?.agreementAccepted ? (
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
            
            {signatureStatus?.agreementAccepted && (
              <div className="text-sm text-muted-foreground">
                <p>Signed on: {formatDate(signatureStatus.agreementAcceptedDate)}</p>
                <p>Version: {signatureStatus.agreementVersion || '1.0'}</p>
              </div>
            )}
            
            {showVersionUpdate && (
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
            signatureStatus?.agreementAccepted
              ? (showVersionUpdate ? 'Sign updated agreement' : 'View agreement')
              : 'Sign agreement'
          )}
        </Button>
      </CardFooter>
      
      {/* Dialog for PandaDoc Embed */}
      <Dialog open={isEmbedOpen} onOpenChange={setIsEmbedOpen}>
        <DialogContent className="sm:max-w-[900px] h-[800px] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Sign your Director Agreement</DialogTitle>
            <DialogDescription>
              Please review and sign the agreement below.
            </DialogDescription>
          </DialogHeader>
          
          {documentId && (
            <div className="h-full">
              <PandaDocFormEmbed
                documentId={documentId}
                onComplete={handleEmbedComplete}
                onClose={handleEmbedClose}
                height="600px"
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
    </Card>
  );
}