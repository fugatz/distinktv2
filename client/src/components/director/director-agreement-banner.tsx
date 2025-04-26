import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { DirectorAgreementDialog } from "./director-agreement-dialog";
import { apiRequest } from "@/lib/queryClient";

interface DirectorAgreementBannerProps {
  directorId: number;
}

export function DirectorAgreementBanner({ directorId }: DirectorAgreementBannerProps) {
  const [showDialog, setShowDialog] = useState(false);
  
  // Fetch the agreement status
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ['/api/directors', directorId, 'agreement-status'],
    queryFn: async () => {
      try {
        console.log("Fetching agreement status for director ID:", directorId);
        const res = await apiRequest("GET", `/api/directors/${directorId}/agreement-status`);
        const data = await res.json();
        console.log("Agreement status response:", data);
        return data;
      } catch (err) {
        console.error("Error fetching agreement status:", err);
        // Return a default value to prevent UI errors
        return { agreementAccepted: false, agreementAcceptedDate: null };
      }
    },
    enabled: !!directorId,
    retry: false, // Don't retry if the request fails
  });
  
  // Log any errors
  if (error) {
    console.error("Agreement status query error:", error);
  }

  // If loading or the agreement is accepted, don't show the banner
  if (isLoading || (data && data.agreementAccepted)) {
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
        onAgreementAccepted={() => refetch()}
      />
    </>
  );
}