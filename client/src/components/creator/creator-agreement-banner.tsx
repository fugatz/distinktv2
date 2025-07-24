import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import CreatorAgreementCard from "@/components/agreement/creator-agreement-card";

interface CreatorAgreementBannerProps {
  creatorId: number;
}

export function CreatorAgreementBanner({ creatorId }: CreatorAgreementBannerProps) {
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  
  // Fetch the agreement status
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: [`/api/creators/${creatorId}/agreement-status`],
    queryFn: async () => {
      try {
        console.log("Fetching agreement status for creator ID:", creatorId);
        const data = await apiRequest("GET", `/api/creators/${creatorId}/agreement-status`);
        console.log("Creator agreement status response:", data);
        return data;
      } catch (err) {
        console.error("Error fetching creator agreement status:", err);
        throw err;
      }
    },
    enabled: !!creatorId,
    retry: 1,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });
  
  // Use an effect to ensure agreement status is up-to-date whenever dialog is closed
  useEffect(() => {
    if (!showDialog) {
      // Force a refresh whenever the dialog is closed
      queryClient.invalidateQueries({
        queryKey: [`/api/creators/${creatorId}/agreement-status`],
      });
      // Also invalidate dashboard cache to update the Profile Status section
      queryClient.invalidateQueries({
        queryKey: ['/api/creators/dashboard'],
      });
    }
  }, [showDialog, creatorId, queryClient]);
  
  // Also invalidate cache on component mount to ensure we have fresh data
  useEffect(() => {
    queryClient.invalidateQueries({
      queryKey: [`/api/creators/${creatorId}/agreement-status`],
    });
  }, [creatorId, queryClient]);

  // If loading, don't show anything
  if (isLoading) {
    return null;
  }
  
  // If agreement is accepted, don't show the banner
  if (data && data.agreementAccepted === true) {
    console.log("Creator agreement accepted, not showing banner");
    return null;
  }
  
  // If there's no data (due to an error), don't show the banner
  if (!data) {
    console.log("No creator agreement data available, not showing banner");
    return null;
  }

  return (
    <>
      <Alert className="mb-6 border-amber-300 bg-amber-50">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800">Creator Agreement Required</AlertTitle>
        <AlertDescription className="text-amber-700">
          <p>
            You need to accept the Creator Agreement before your profile can be matched with clients.
            This is required to ensure all creators understand the terms of working through our platform.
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

      {showDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl max-h-[90vh] w-full overflow-hidden">
            <div className="p-6 border-b">
              <h2 className="text-xl font-semibold">Creator Agreement</h2>
              <Button
                variant="ghost"
                className="absolute top-4 right-4"
                onClick={() => setShowDialog(false)}
              >
                ×
              </Button>
            </div>
            <div className="p-6">
              <CreatorAgreementCard creatorId={creatorId} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}