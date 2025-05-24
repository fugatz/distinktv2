import React, { useState } from "react";
import { useQuery, QueryObserverResult } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { API_ROUTES } from "@/lib/constants";
import { FileSignature, CheckCircle } from "lucide-react";
import { DirectorAgreementDialog } from "./director-agreement-dialog";
import { User } from "@shared/schema";

interface DirectorAgreementCardProps {
  user: User | null;
}

interface AgreementStatus {
  agreementAccepted: boolean;
  agreementAcceptedDate: string | null;
  agreementAcceptedByAdmin: boolean;
  signatureRequestId?: string | null;
  isComplete?: boolean;
  signingUrl?: string | null;
  _debug?: any;
}

interface AgreementVersionStatus {
  status: 'current' | 'outdated' | 'unsigned';
  hasSignedAgreement: boolean;
  signedVersion: string | null;
  currentVersion: string;
  needsUpdate: boolean;
  agreementAccepted: boolean;
  agreementAcceptedDate: string | null;
  signatureStatus: string | null;
  signatureCompletedAt: string | null;
}

interface DirectorData {
  questionnaire?: {
    directorId: number;
  };
  profile?: {
    id: number;
  };
}

export function DirectorAgreementCard({ user }: DirectorAgreementCardProps) {
  const [_, setLocation] = useLocation();
  const [showDialog, setShowDialog] = useState(false);
  const [isSignatureRequestLoading, setIsSignatureRequestLoading] = useState(false);
  
  // First try to fetch director profile directly
  const { data: profileData } = useQuery<{id: number}>({
    queryKey: ['/api/director/profile'],
    queryFn: async () => {
      if (!user || user.role !== "director") {
        throw new Error("User is not a director");
      }
      
      const res = await fetch('/api/director/profile', { credentials: "include" });
      
      if (!res.ok) {
        throw new Error("Failed to fetch director profile");
      }
      
      return await res.json();
    },
    enabled: !!user && user.role === "director",
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  // Fetch the director questionnaire to get the director ID as fallback
  const { data: directorData } = useQuery<DirectorData>({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user?.id || 0)],
    queryFn: async () => {
      if (!user || user.role !== "director") {
        throw new Error("User is not a director");
      }
      
      const res = await fetch(
        API_ROUTES.DIRECTOR_QUESTIONNAIRE(user.id), 
        { credentials: "include" }
      );
      
      if (!res.ok) {
        throw new Error("Failed to fetch director data");
      }
      
      return await res.json();
    },
    enabled: !!user && user.role === "director",
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
  
  // Extract the director profile ID - first try direct profile, then fallback to questionnaire
  const directorId = profileData?.id || directorData?.questionnaire?.directorId;
  
  // Fetch agreement status
  const { data: agreementStatus, isLoading: isStatusLoading } = useQuery<AgreementStatus>({
    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId || 0)],
    queryFn: async () => {
      if (!directorId) {
        throw new Error("Director ID not found");
      }
      
      return await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId));
    },
    enabled: !!directorId,
    staleTime: 30 * 1000, // Cache for 30 seconds
  });
  
  // Fetch agreement version status
  const { data: versionStatus, isLoading: isVersionLoading } = useQuery<AgreementVersionStatus>({
    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_VERSION_STATUS(directorId || 0)],
    queryFn: async () => {
      if (!directorId) {
        throw new Error("Director ID not found");
      }
      
      return await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_VERSION_STATUS(directorId));
    },
    enabled: !!directorId,
    staleTime: 30 * 1000, // Cache for 30 seconds
  });
  
  // Fetch electronic signature status if available
  const { data: signatureStatus, isLoading: isSignatureLoading } = useQuery<{
    signatureRequestId: string;
    isComplete: boolean;
    agreementAccepted: boolean;
    signingUrl: string | null;
  }>({
    queryKey: [API_ROUTES.DIRECTOR_SIGNATURE_STATUS(directorId || 0)],
    queryFn: async () => {
      if (!directorId) {
        throw new Error("Director ID not found");
      }
      
      return await apiRequest("GET", API_ROUTES.DIRECTOR_SIGNATURE_STATUS(directorId));
    },
    enabled: !!directorId && (agreementStatus?.signatureRequestId !== undefined || agreementStatus?.agreementAccepted === false),
    staleTime: 30 * 1000, // Cache for 30 seconds
    refetchInterval: 5000
  });

  // Function to initialize director profile
  const initializeDirectorProfile = async () => {
    if (!user || user.role !== "director") {
      console.error("Cannot initialize profile: User is not a director");
      return null;
    }
    
    try {
      console.log("Initializing director profile for user ID:", user.id);
      const response = await apiRequest("POST", `/api/directors/${user.id}/profile/init`);
      console.log("Profile initialization response:", response);
      return response.profile?.id;
    } catch (error) {
      console.error("Failed to initialize director profile:", error);
      return null;
    }
  };

  // Function to initiate a signature request
  const initializeSignatureRequest = async (forceNew = false, forVersionUpdate = false) => {
    // If we don't have a director ID yet, try to initialize the profile first
    let profileId = directorId;
    
    if (!profileId) {
      console.log("No director ID available, attempting to initialize profile");
      profileId = await initializeDirectorProfile();
      
      if (!profileId) {
        console.error("Cannot create signature request: Director ID is still missing after initialization");
        return;
      }
    }
    
    console.log("Initiating signature request for director ID:", profileId);
    
    try {
      // Build query parameters
      let params = new URLSearchParams();
      
      // Always force a new request to avoid reusing a closed/completed one
      params.append('forceNew', 'true');
      
      if (forVersionUpdate) {
        params.append('forVersionUpdate', 'true');
      }
      
      // Always add a unique timestamp to prevent caching and ensure a new request
      params.append('timestamp', Date.now().toString());
      params.append('uniqueId', Math.random().toString(36).substring(2, 15));
      
      // Construct the endpoint with appropriate query parameters
      const endpoint = `${API_ROUTES.DIRECTOR_SIGNATURE_REQUEST(profileId)}?${params.toString()}`;
      
      console.log("Using endpoint:", endpoint);
      
      const response = await apiRequest("POST", endpoint);
      
      console.log("Signature request response:", response);
      
      // Open the signature URL in a popup window if available
      if (response && response.signingUrl) {
        console.log("Opening signing URL in popup:", response.signingUrl);
        console.log("Full signature response:", JSON.stringify(response, null, 2));
        
        // Add a timestamp to the URL to prevent caching
        const timestampedUrl = response.signingUrl.includes('?') 
          ? `${response.signingUrl}&t=${Date.now()}` 
          : `${response.signingUrl}?t=${Date.now()}`;
        
        console.log("Opening timestamped URL:", timestampedUrl);
        
        // Open in a popup window with specific dimensions and features
        const popupWidth = 1000;
        const popupHeight = 800;
        const left = (window.screen.width - popupWidth) / 2;
        const top = (window.screen.height - popupHeight) / 2;
        
        const popup = window.open(
          timestampedUrl,
          "DirectorAgreementSignature",
          `width=${popupWidth},height=${popupHeight},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
        );
        
        // Focus the popup
        if (popup) {
          popup.focus();
        } else {
          // If popup was blocked, show a message
          alert("Please enable popups to complete the signature process");
        }
      } else {
        console.warn("No signing URL received in the response");
      }
      
      return response;
    } catch (error) {
      console.error("Failed to create signature request:", error);
      return null;
    }
  };
  
  // Function to reset the signature request
  const resetSignatureRequest = async () => {
    if (!directorId) {
      console.error("Cannot reset signature: Director ID is missing");
      return;
    }
    
    try {
      setIsSignatureRequestLoading(true);
      console.log("Resetting signature request for director ID:", directorId);
      
      await apiRequest("POST", API_ROUTES.DIRECTOR_RESET_SIGNATURE(directorId));
      
      // After reset, wait a moment before refetching to ensure the server has processed the changes
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Now refetch the statuses to update the UI
      try {
        // Refetch agreement status
        await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId));
        
        // Refetch signature status
        await apiRequest("GET", API_ROUTES.DIRECTOR_SIGNATURE_STATUS(directorId));
        
        // Refetch agreement version status
        await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_VERSION_STATUS(directorId));
        
        // Force refresh all queries in React Query
        const queryClient = await import('@/lib/queryClient').then(module => module.queryClient);
        queryClient.invalidateQueries({
          queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)]
        });
        queryClient.invalidateQueries({
          queryKey: [API_ROUTES.DIRECTOR_SIGNATURE_STATUS(directorId)]
        });
        queryClient.invalidateQueries({
          queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_VERSION_STATUS(directorId)]
        });
      } catch (error) {
        console.error("Error refetching status after reset:", error);
      }
      
      // Show success message
      console.log("Signature request reset successfully");
      return true;
    } catch (error) {
      console.error("Failed to reset signature request:", error);
      return false;
    } finally {
      // Add a slight delay before removing loading state for better UX
      setTimeout(() => setIsSignatureRequestLoading(false), 2000);
    }
  };

  // Modified signature request function with loading state
  const initiateSignatureRequestWithLoading = async (forceNew = false) => {
    if (isSignatureRequestLoading) return; // Prevent multiple clicks
    
    setIsSignatureRequestLoading(true);
    try {
      await initializeSignatureRequest(forceNew);
    } finally {
      // Add a slight delay before removing loading state for better UX
      setTimeout(() => setIsSignatureRequestLoading(false), 2000);
    }
  };
  
  // If we're still loading or don't have a user, just return a loading state
  if (isStatusLoading || isSignatureLoading || !user) {
    return (
      <Card className="bg-blue-50 border-blue-200 animate-pulse">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <FileSignature className="h-6 w-6 text-blue-300" />
            </div>
            <div className="flex-1">
              <div className="h-5 w-1/3 bg-blue-200 rounded mb-2"></div>
              <div className="h-4 w-full bg-blue-200 rounded mb-1"></div>
              <div className="h-4 w-2/3 bg-blue-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If agreement is outdated, show warning state
  if (versionStatus?.status === 'outdated' && versionStatus.signedVersion !== versionStatus.currentVersion) {
    return (
      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-amber-100 p-3 rounded-full">
              <FileSignature className="h-6 w-6 text-amber-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Agreement Update Required</h3>
              <p className="text-sm text-muted-foreground">
                Our Director Agreement has been updated. Your current version ({versionStatus.signedVersion || "unknown"}) needs 
                to be updated to the latest version ({versionStatus.currentVersion}).
              </p>
            </div>
            <Button
              variant="default" 
              size="sm"
              onClick={async () => {
                // First reset the signature to allow for a new one
                setIsSignatureRequestLoading(true);
                try {
                  console.log("Resetting signature before initiating new one");
                  
                  // Add a forceReset parameter to the reset API call
                  if (!directorId) {
                    throw new Error("Director ID not available");
                  }
                  
                  const resetEndpoint = `${API_ROUTES.DIRECTOR_RESET_SIGNATURE(directorId)}?forceReset=true`;
                  await apiRequest("POST", resetEndpoint);
                  
                  // After reset, wait a moment before refetching 
                  await new Promise(resolve => setTimeout(resolve, 1000));
                  
                  // Force refresh all queries
                  const queryClient = await import('@/lib/queryClient').then(module => module.queryClient);
                  queryClient.invalidateQueries({
                    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)]
                  });
                  queryClient.invalidateQueries({
                    queryKey: [API_ROUTES.DIRECTOR_SIGNATURE_STATUS(directorId)]
                  });
                  queryClient.invalidateQueries({
                    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_VERSION_STATUS(directorId)]
                  });
                  
                  // Small delay to ensure reset is processed
                  await new Promise(resolve => setTimeout(resolve, 1000));
                  
                  // Then initialize a new signature request with both flags
                  await initializeSignatureRequest(true, true);
                } catch (error) {
                  console.error("Error updating agreement:", error);
                } finally {
                  setIsSignatureRequestLoading(false);
                }
              }}
              disabled={isSignatureRequestLoading}
            >
              {isSignatureRequestLoading ? 'Preparing...' : 'Sign New Version'}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If agreement is accepted or signature is complete, show a success card
  if (agreementStatus?.agreementAccepted || signatureStatus?.isComplete) {
    return (
      <Card className="bg-green-50 border-green-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-full">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Director Agreement Accepted</h3>
              <p className="text-sm text-muted-foreground">
                {agreementStatus?.agreementAcceptedByAdmin 
                  ? "This agreement was accepted by an administrator on your behalf." 
                  : signatureStatus?.isComplete
                    ? "You have electronically signed the Director Agreement."
                    : "You have accepted the Director Agreement."
                }
                {agreementStatus?.agreementAcceptedDate && 
                  ` Date: ${new Date(agreementStatus.agreementAcceptedDate).toLocaleDateString()}`
                }
                {versionStatus?.currentVersion && 
                  ` (Version ${versionStatus.currentVersion})`}
              </p>
            </div>
            <Button
              variant="outline" 
              size="sm"
              onClick={() => setLocation("/director-agreement")}
            >
              View Agreement
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  // If a signature request is in progress but not completed
  if (signatureStatus?.signatureRequestId && !signatureStatus.isComplete) {
    return (
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <FileSignature className="h-6 w-6 text-blue-600 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Signature In Progress</h3>
              <p className="text-sm text-muted-foreground">
                Your Director Agreement
                {versionStatus?.currentVersion && ` (Version ${versionStatus.currentVersion})`} is ready to sign.
                {process.env.NODE_ENV !== 'production' ? 
                  ' Please click the "Sign Now" button below to open the signing interface.' : 
                  ' Please check your email and complete the signature process.'}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {signatureStatus.signingUrl ? (
                <>
                  <Button
                    variant="default" 
                    size="sm"
                    onClick={() => {
                      if (signatureStatus.signingUrl) {
                        // Open in a popup window with specific dimensions
                        const popupWidth = 1000;
                        const popupHeight = 800;
                        const left = (window.screen.width - popupWidth) / 2;
                        const top = (window.screen.height - popupHeight) / 2;
                        
                        const popup = window.open(
                          signatureStatus.signingUrl,
                          "DirectorAgreementSignature",
                          `width=${popupWidth},height=${popupHeight},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
                        );
                        
                        // Focus the popup
                        if (popup) {
                          popup.focus();
                        } else {
                          // If popup was blocked, show a message
                          alert("Please enable popups to complete the signature process");
                        }
                      }
                    }}
                  >
                    Sign Now
                  </Button>
                  <Button
                    variant="outline" 
                    size="sm"
                    onClick={resetSignatureRequest}
                    disabled={isSignatureRequestLoading}
                  >
                    {isSignatureRequestLoading ? (
                      <>
                        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></span>
                        Resetting...
                      </>
                    ) : 'Reset Request'}
                  </Button>
                </>
              ) : (
                <Button
                  variant="default" 
                  size="sm"
                  onClick={() => initiateSignatureRequestWithLoading(true) as unknown as React.MouseEventHandler<HTMLButtonElement>}
                  disabled={isSignatureRequestLoading}
                >
                  {isSignatureRequestLoading ? (
                    <>
                      <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                      Processing...
                    </>
                  ) : 'Create New Request'}
                </Button>
              )}
              <Button
                variant="outline" 
                size="sm"
                onClick={() => setLocation("/director-agreement")}
              >
                View Agreement
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  // If agreement is not accepted, show a prompt card
  return (
    <>
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <FileSignature className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium">Director Agreement Required</h3>
              <p className="text-sm text-muted-foreground">
                You need to accept the Director Agreement before your profile can be matched with clients.
                This agreement outlines the terms of working through our platform.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline" 
                size="sm"
                onClick={() => setLocation("/director-agreement")}
                disabled={isSignatureRequestLoading}
              >
                View Agreement
              </Button>
              <Button
                variant="default" 
                size="sm"
                onClick={() => initiateSignatureRequestWithLoading(true)}
                disabled={isSignatureRequestLoading}
              >
                {isSignatureRequestLoading ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                    Processing...
                  </>
                ) : 'Sign Electronically'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {directorId && (
        <DirectorAgreementDialog
          open={showDialog}
          onOpenChange={setShowDialog}
          directorId={directorId}
          onAccept={() => {}}
        />
      )}
    </>
  );
}