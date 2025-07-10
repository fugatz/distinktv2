import { useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';

interface BoldSignPostMessageData {
  action: 'onDocumentSigned' | 'onDocumentSigningFailed' | 'onDocumentDeclined' | 'onDocumentDecliningFailed' | 'onDocumentReassigned' | 'onDocumentReassigningFailed';
  documentId?: string;
  signerEmail?: string;
  status?: string;
  message?: string;
}

interface BoldSignHandlerOptions {
  onSuccess?: (data: BoldSignPostMessageData) => void;
  onError?: (data: BoldSignPostMessageData) => void;
  onDeclined?: (data: BoldSignPostMessageData) => void;
  enableRedirectHandling?: boolean;
  enableAutoRedirect?: boolean;
  directorId?: number;
  userRole?: string;
}

export function useBoldSignHandler(options: BoldSignHandlerOptions = {}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();
  
  const {
    onSuccess,
    onError,
    onDeclined,
    enableRedirectHandling = true,
    enableAutoRedirect = true,
    directorId,
    userRole = 'director'
  } = options;

  // Handle PostMessage events from BoldSign iframe
  const handlePostMessage = useCallback((event: MessageEvent) => {
    // Verify origin for security
    if (event.origin !== "https://app.boldsign.com") {
      return;
    }

    const data = event.data as BoldSignPostMessageData;
    
    console.log('BoldSign PostMessage received:', data);

    switch (data.action) {
      case 'onDocumentSigned':
        toast({
          title: "✅ Agreement Signed Successfully!",
          description: "Your agreement has been completed. Redirecting to your dashboard...",
        });
        
        // Update signature status in database
        if (directorId) {
          updateSignatureStatus(directorId, 'completed', userRole);
        }
        
        // Invalidate relevant queries to refresh data with specific talent type endpoints
        if (directorId) {
          if (userRole === 'photographer') {
            queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/signature-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/agreement-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/agreement-version-status`] });
          } else if (userRole === 'creator') {
            queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/signature-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/agreement-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/agreement-version-status`] });
          } else if (userRole === 'editor') {
            queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/signature-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/agreement-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/agreement-version-status`] });
          } else {
            // Default to director endpoints
            queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/signature-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/agreement-status`] });
            queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/agreement-version-status`] });
          }
        }
        
        // Auto-redirect to dashboard after successful signing
        if (enableAutoRedirect) {
          setTimeout(() => {
            const dashboardPath = getDashboardPath(userRole);
            navigate(dashboardPath);
          }, 1500); // Short delay to allow user to see the success message
        }
        
        onSuccess?.(data);
        break;
        
      case 'onDocumentSigningFailed':
        toast({
          title: "Signing Failed",
          description: data.message || "There was an issue completing the signature. Please try again.",
          variant: "destructive",
        });
        
        onError?.(data);
        break;
        
      case 'onDocumentDeclined':
        toast({
          title: "Agreement Declined",
          description: "The agreement was declined. Please contact support if you need assistance.",
          variant: "destructive",
        });
        
        if (directorId) {
          updateSignatureStatus(directorId, 'declined', userRole);
        }
        
        onDeclined?.(data);
        break;
        
      case 'onDocumentDecliningFailed':
        toast({
          title: "Decline Failed",
          description: "There was an issue declining the agreement. Please try again.",
          variant: "destructive",
        });
        
        onError?.(data);
        break;
        
      case 'onDocumentReassigned':
        toast({
          title: "Agreement Reassigned",
          description: "The agreement has been reassigned successfully.",
        });
        break;
        
      case 'onDocumentReassigningFailed':
        toast({
          title: "Reassignment Failed", 
          description: "There was an issue reassigning the agreement. Please try again.",
          variant: "destructive",
        });
        
        onError?.(data);
        break;
        
      default:
        console.log('Unknown BoldSign action:', data.action);
    }
  }, [toast, queryClient, onSuccess, onError, onDeclined, directorId, navigate, enableAutoRedirect, userRole]);

  // Handle redirect URL parameters (backup mechanism)
  useEffect(() => {
    if (!enableRedirectHandling) return;
    
    const urlParams = new URLSearchParams(location.split('?')[1] || '');
    const agreementParam = urlParams.get('agreement');
    const documentId = urlParams.get('documentId');
    const signerEmail = urlParams.get('signerEmail');
    
    if (agreementParam) {
      // Clean up URL parameters
      const cleanUrl = location.split('?')[0];
      window.history.replaceState({}, document.title, cleanUrl);
      
      switch (agreementParam) {
        case 'completed':
          toast({
            title: "✅ Agreement Completed!",
            description: "Your agreement has been signed successfully via redirect.",
          });
          
          if (directorId) {
            updateSignatureStatus(directorId, 'completed', userRole);
          }
          
          // Invalidate queries to refresh data with specific talent type endpoints
          if (directorId) {
            if (userRole === 'photographer') {
              queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/signature-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/agreement-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/photographers/${directorId}/agreement-version-status`] });
            } else if (userRole === 'creator') {
              queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/signature-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/agreement-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/creators/${directorId}/agreement-version-status`] });
            } else if (userRole === 'editor') {
              queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/signature-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/agreement-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/editors/${directorId}/agreement-version-status`] });
            } else {
              // Default to director endpoints
              queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/signature-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/agreement-status`] });
              queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/agreement-version-status`] });
            }
          }
          break;
          
        case 'declined':
          toast({
            title: "Agreement Declined",
            description: "The agreement was declined.",
            variant: "destructive",
          });
          
          if (directorId) {
            updateSignatureStatus(directorId, 'declined', userRole);
          }
          break;
          
        case 'expired':
          toast({
            title: "Agreement Expired",
            description: "The agreement link has expired. Please request a new one.",
            variant: "destructive",
          });
          break;
      }
    }
  }, [location, toast, queryClient, enableRedirectHandling, directorId]);

  // Set up PostMessage event listener
  useEffect(() => {
    window.addEventListener('message', handlePostMessage);
    
    return () => {
      window.removeEventListener('message', handlePostMessage);
    };
  }, [handlePostMessage]);

  return {
    // Helper function to manually trigger status updates
    updateSignatureStatus: (id: number, status: string) => updateSignatureStatus(id, status, userRole)
  };
}

// Helper function to determine dashboard path based on user role
function getDashboardPath(userRole: string): string {
  switch (userRole) {
    case 'director':
      return '/director/dashboard';
    case 'creator':
      return '/creator/dashboard';
    case 'editor':
      return '/editor/dashboard';
    case 'photographer':
      return '/photographer/dashboard';
    case 'client':
      return '/client/dashboard';
    default:
      return '/director/dashboard';
  }
}

// Helper function to update signature status in the database
async function updateSignatureStatus(talentId: number, status: string, userRole: string = 'director') {
  try {
    // Determine the correct endpoint based on user role
    let endpoint = '';
    switch (userRole) {
      case 'director':
        endpoint = `/api/directors/${talentId}/signature-status`;
        break;
      case 'creator':
        endpoint = `/api/creators/${talentId}/signature-status`;
        break;
      case 'editor':
        endpoint = `/api/editors/${talentId}/signature-status`;
        break;
      case 'photographer':
        endpoint = `/api/photographers/${talentId}/signature-status`;
        break;
      default:
        endpoint = `/api/directors/${talentId}/signature-status`;
    }
    
    const response = await fetch(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        signatureStatus: status,
        completedAt: new Date().toISOString()
      }),
    });
    
    if (!response.ok) {
      throw new Error(`Failed to update signature status for ${userRole}`);
    }
    
    console.log(`${userRole} signature status updated to: ${status}`);
  } catch (error) {
    console.error(`Error updating ${userRole} signature status:`, error);
  }
}