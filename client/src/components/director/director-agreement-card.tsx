import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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

interface DirectorData {
  questionnaire: {
    directorId: number;
  };
}

export function DirectorAgreementCard({ user }: DirectorAgreementCardProps) {
  const [_, setLocation] = useLocation();
  const [showDialog, setShowDialog] = useState(false);
  
  // Fetch the director profile to get the director ID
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
  });
  
  // Extract the director profile ID from the questionnaire data
  const directorId = directorData?.questionnaire?.directorId;
  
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
    refetchInterval: (data) => {
      // Refetch every 5 seconds if signature request is in progress
      return data?.signatureRequestId && !data.isComplete ? 5000 : false;
    }
  });

  // If we're still loading or don't have a user, just return a loading state
  if (isStatusLoading || !user) {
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

  // If agreement is accepted, show a success card
  if (agreementStatus?.agreementAccepted) {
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
                {agreementStatus.agreementAcceptedByAdmin 
                  ? "This agreement was accepted by an administrator on your behalf." 
                  : "You have accepted the Director Agreement."
                }
                {agreementStatus.agreementAcceptedDate && 
                  ` Date: ${new Date(agreementStatus.agreementAcceptedDate).toLocaleDateString()}`
                }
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
              >
                View Agreement
              </Button>
              <Button
                variant="default" 
                size="sm"
                onClick={() => setShowDialog(true)}
              >
                Accept Agreement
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