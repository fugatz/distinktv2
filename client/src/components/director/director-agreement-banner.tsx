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
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['/api/directors', directorId, 'agreement-status'],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/directors/${directorId}/agreement-status`);
      return await res.json();
    },
    enabled: !!directorId,
  });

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