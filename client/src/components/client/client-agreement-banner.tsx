import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { ClientAgreementDialog } from "./client-agreement-dialog";

interface ClientAgreementBannerProps {
  clientId: number;
  isAdmin?: boolean;
}

export function ClientAgreementBanner({ clientId, isAdmin = false }: ClientAgreementBannerProps) {
  const [showDialog, setShowDialog] = useState(false);

  // Query to check if client has accepted the agreement
  const { data: agreementStatus, isLoading } = useQuery<{ agreementAccepted: boolean }>({
    queryKey: ['/api/client-agreement-status', clientId],
    enabled: !!clientId,
  });

  // Don't show banner if loading or if agreement is already accepted
  if (isLoading || agreementStatus?.agreementAccepted) {
    return null;
  }

  return (
    <>
      <Alert className="mb-6 border-amber-300 bg-amber-50">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800">Client Agreement Required</AlertTitle>
        <AlertDescription className="text-amber-700">
          <p>
            You need to accept the Client Agreement before your account can post projects and engage talent.
            This is required to ensure all clients understand the terms of working through our platform.
          </p>
          <Button
            variant="outline"
            className="mt-2 border-amber-600 text-amber-800 hover:bg-amber-100"
            onClick={() => setShowDialog(true)}
          >
            {isAdmin ? "Accept Agreement (Admin)" : "Review & Accept Agreement"}
          </Button>
        </AlertDescription>
      </Alert>

      <ClientAgreementDialog
        open={showDialog}
        onOpenChange={setShowDialog}
        clientId={clientId}
        isAdmin={isAdmin}
        onAccepted={() => {
          // The query will automatically refetch and hide the banner
        }}
      />
    </>
  );
}