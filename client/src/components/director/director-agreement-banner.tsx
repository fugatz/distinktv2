import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { DirectorAgreementDialog } from "./director-agreement-dialog";
import { apiRequest } from "@/lib/queryClient";
import { API_ROUTES } from "@/lib/constants";

interface DirectorAgreementBannerProps {
  directorId: number;
}

export function DirectorAgreementBanner({ directorId }: DirectorAgreementBannerProps) {
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  
  // Fetch the agreement status
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)],
    queryFn: async () => {
      try {
        console.log("Fetching agreement status for director ID:", directorId);
        // apiRequest already returns the parsed JSON response, so we don't need to call .json() again
        const data = await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId));
        console.log("Agreement status response:", data);
        return data;
      } catch (err) {
        console.error("Error fetching agreement status:", err);
        throw err; // Throw the error instead of swallowing it
      }
    },
    enabled: !!directorId,
    retry: 1, // Retry once
    staleTime: 0, // Always refetch
    refetchOnWindowFocus: true,
  });
  
  // Use an effect to ensure agreement status is up-to-date whenever dialog is closed
  useEffect(() => {
    if (!showDialog) {
      // Force a refresh whenever the dialog is closed
      queryClient.invalidateQueries({
        queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)],
      });
    }
  }, [showDialog, directorId, queryClient]);
  
  // Also invalidate cache on component mount to ensure we have fresh data
  useEffect(() => {
    queryClient.invalidateQueries({
      queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)],
    });
  }, [directorId, queryClient]);
  
  // Log any errors
  if (error) {
    console.error("Agreement status query error:", error);
    
    // If there's an authentication error, it's likely because the user isn't logged in
    // or the session has expired. In this case, don't show the banner.
    if (error instanceof Error && error.message.includes('401')) {
      console.log("Authentication error, not showing banner");
      return null;
    }
  }

  // If loading, don't show anything
  if (isLoading) {
    return null;
  }
  
  // If agreement is accepted, don't show the banner
  if (data && data.agreementAccepted === true) {
    console.log("Agreement accepted, not showing banner");
    return null;
  }
  
  // If there's no data (due to an error), don't show the banner
  if (!data) {
    console.log("No agreement data available, not showing banner");
    return null;
  }

  return (
    <>
      <Alert className="mb-6 border-amber-300 bg-amber-50">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800">Director Agreement Required</AlertTitle>
        <AlertDescription className="text-amber-700">
          <p>
            You need to accept the Director Agreement before your profile can be matched with clients.
            This is required to ensure all directors understand the terms of working through our platform.
          </p>
          <Button
            variant="outline"
            className="mt-2 border-amber-600 text-amber-800 hover:bg-amber-100"
            onClick={() => setShowDialog(true)}
          >
            Review & Accept Agreement
          </Button>
        </AlertDescription>
      </Alert>

      <DirectorAgreementDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        directorId={directorId}
        onAccept={() => refetch()}
      />
    </>
  );
}