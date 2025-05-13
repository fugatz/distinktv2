import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Printer, FileText, Check, Info } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { Badge } from "@/components/ui/badge";
import { API_ROUTES } from "@/lib/constants";

export interface DirectorAgreementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccept?: () => void;
  directorId?: number; // Optional for registration flow
  isRegistrationFlow?: boolean;
}

export function DirectorAgreementDialog({ 
  open, 
  onOpenChange, 
  onAccept,
  directorId,
  isRegistrationFlow = false
}: DirectorAgreementDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Fetch the current user info to determine if they're an admin
  const { data: currentUser } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      try {
        // apiRequest already returns the parsed JSON response, so we don't need to call .json() again
        return await apiRequest("GET", "/api/auth/me");
      } catch (error) {
        console.error("Error fetching current user:", error);
        return null;
      }
    },
  });
  
  const isAdmin = currentUser?.role === 'admin';

  // Fetch agreement status (only for existing directors, not during registration)
  const { 
    data: agreementStatus,
    isLoading: isStatusLoading 
  } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId as number)],
    queryFn: async () => {
      try {
        console.log("Fetching agreement status for director ID:", directorId);
        // apiRequest already handles JSON parsing
        return await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId as number));
      } catch (error: any) {
        console.error("Error fetching agreement status:", error);
        
        // Check if this is our special error case for ID confusion
        if (error.response?.status === 404 && error.response?.data?.correctProfileId) {
          console.log("Found correct profile ID:", error.response.data.correctProfileId);
          const correctId = error.response.data.correctProfileId;
          
          // Update the query cache with the correct ID
          queryClient.setQueryData([API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId as number)], null);
          
          // If we have the correct profile ID, try again with that ID
          const correctResponse = await apiRequest("GET", API_ROUTES.DIRECTOR_AGREEMENT_STATUS(correctId));
          
          // Add helpful debug info
          return {
            ...correctResponse,
            _debug: {
              originalId: directorId,
              correctedId: correctId,
              message: "Using corrected profile ID instead of user ID"
            }
          };
        }
        
        return { 
          agreementAccepted: false, 
          agreementAcceptedDate: null,
          agreementAcceptedByAdmin: false
        };
      }
    },
    enabled: open && !!directorId && !isRegistrationFlow,
    retry: false // Don't retry if the request fails
  });
  
  // Mutation to accept agreement (only for existing directors)
  const acceptAgreement = useMutation({
    mutationFn: async () => {
      if (!directorId || isRegistrationFlow) {
        // For registration flow or without a directorId, we don't call the API
        return { success: true };
      }
      
      try {
        console.log("Sending agreement acceptance request for director ID:", directorId);
        // The apiRequest function already handles JSON parsing and error handling
        const response = await apiRequest("PATCH", API_ROUTES.DIRECTOR_ACCEPT_AGREEMENT(directorId as number));
        return response;
      } catch (error: any) {
        console.error("Error in agreement acceptance request:", error);
        // Check if this is our special error case for ID confusion
        if (error.response?.status === 404 && error.response?.data?.correctProfileId) {
          console.log("Found correct profile ID:", error.response.data.correctProfileId);
          // If we have the correct profile ID, try again with that ID
          return await apiRequest("PATCH", API_ROUTES.DIRECTOR_ACCEPT_AGREEMENT(error.response.data.correctProfileId));
        }
        throw error; // Re-throw to be caught by onError
      }
    },
    onSuccess: (data) => {
      if (directorId && !isRegistrationFlow) {
        // Invalidate ALL queries related to director agreement status
        // This ensures all components showing the banner will be updated
        queryClient.invalidateQueries({ 
          queryKey: [API_ROUTES.DIRECTORS] 
        });
        
        // Force refresh the specific director's agreement status
        queryClient.invalidateQueries({ 
          queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)]
        });
        
        // Also invalidate any director profile queries
        queryClient.invalidateQueries({ 
          queryKey: [API_ROUTES.DIRECTOR(directorId)]
        });
      }
      
      toast({
        title: "Agreement Accepted",
        description: isAdmin 
          ? "You have accepted the agreement on behalf of the director." 
          : "Thank you for accepting the Director Agreement.",
      });
      
      if (onAccept) {
        onAccept();
      }
      
      setIsSubmitting(false);
      onOpenChange(false);
      
      // Force refresh the banner components with a short delay
      setTimeout(() => {
        if (directorId) {
          queryClient.invalidateQueries({ 
            queryKey: [API_ROUTES.DIRECTOR_AGREEMENT_STATUS(directorId)]
          });
        }
      }, 500);
    },
    onError: (error) => {
      console.error("Error accepting agreement:", error);
      toast({
        title: "Error",
        description: error instanceof Error 
          ? `Failed to accept agreement: ${error.message}` 
          : "There was an error accepting the agreement. Please try again.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  });

  const handleAcceptAgreement = () => {
    setIsSubmitting(true);
    acceptAgreement.mutate();
  };

  const handlePrintAgreement = () => {
    try {
      // Get the content safely
      const contentElement = document.getElementById('agreement-content');
      if (!contentElement) {
        toast({
          title: "Error",
          description: "Could not find agreement content for printing.",
          variant: "destructive",
        });
        return;
      }
      
      const documentContent = contentElement.innerHTML;
      
      // Use a timeout to avoid browser popup blockers
      setTimeout(() => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
          toast({
            title: "Error",
            description: "Could not open print window. Please allow popups for this site.",
            variant: "destructive",
          });
          return;
        }
        
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Distinkt.co Director Agreement</title>
              <style>
                body {
                  font-family: Arial, sans-serif;
                  line-height: 1.6;
                  color: #333;
                  padding: 20px;
                }
                h1 {
                  text-align: center;
                  margin-bottom: 30px;
                }
                .content {
                  max-width: 800px;
                  margin: 0 auto;
                }
                @media print {
                  .no-print {
                    display: none;
                  }
                }
              </style>
            </head>
            <body>
              <div class="content">
                <h1>Distinkt.co Director Agreement</h1>
                <div>${documentContent}</div>
                <div class="no-print" style="text-align: center; margin-top: 30px;">
                  <button onclick="window.print()">Print Agreement</button>
                </div>
              </div>
            </body>
          </html>
        `);
        
        printWindow.document.close();
      }, 100);
    } catch (error) {
      console.error("Error printing agreement:", error);
      toast({
        title: "Error",
        description: "There was an error printing the agreement. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleDownloadAgreement = () => {
    try {
      // Get the content safely
      const contentElement = document.getElementById('agreement-content');
      if (!contentElement) {
        toast({
          title: "Error",
          description: "Could not find agreement content for download.",
          variant: "destructive",
        });
        return;
      }
      
      const agreementText = contentElement.innerText;
      
      // Create the downloadable file
      const file = new Blob([agreementText], {type: 'text/plain'});
      const element = document.createElement('a');
      element.href = URL.createObjectURL(file);
      element.download = 'distinkt-director-agreement.txt';
      
      // Append, click, and remove
      document.body.appendChild(element);
      element.click();
      
      // Use a timeout to ensure the click is processed
      setTimeout(() => {
        document.body.removeChild(element);
        URL.revokeObjectURL(element.href); // Clean up the object URL
      }, 100);
    } catch (error) {
      console.error("Error downloading agreement:", error);
      toast({
        title: "Error",
        description: "There was an error downloading the agreement. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isStatusLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[750px]">
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // If the agreement is already accepted, show a confirmation
  if (agreementStatus?.agreementAccepted) {
    const acceptedDate = new Date(agreementStatus.agreementAcceptedDate).toLocaleDateString();
    const acceptedByAdmin = agreementStatus.agreementAcceptedByAdmin;
    const wasIdCorrected = agreementStatus._debug?.correctedId !== undefined;
    
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[750px]">
          <DialogHeader>
            <DialogTitle>Agreement Already Accepted</DialogTitle>
            <DialogDescription>
              {isAdmin ? (
                acceptedByAdmin ? 
                  `This agreement was accepted by an admin on ${acceptedDate}.` :
                  `This agreement was accepted by the director on ${acceptedDate}.`
              ) : (
                acceptedByAdmin ?
                  `This agreement was accepted on your behalf by an admin on ${acceptedDate}.` :
                  `You accepted this agreement on ${acceptedDate}.`
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-6">
            <div className="rounded-full bg-green-100 p-3 mb-4">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <p className="text-center text-gray-600 mb-2">
              The director profile is ready to be matched with clients.
            </p>
            
            {acceptedByAdmin && (
              <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-2 rounded-md mt-2">
                <Info className="h-4 w-4" />
                <span className="text-sm">
                  This agreement was accepted by an admin on behalf of the director.
                </span>
              </div>
            )}
            
            {/* Show a message when we corrected an ID confusion */}
            {wasIdCorrected && (
              <div className="flex items-center gap-2 text-blue-600 bg-blue-50 p-2 rounded-md mt-2">
                <Info className="h-4 w-4" />
                <span className="text-sm">
                  Note: The correct director profile ID was automatically used ({agreementStatus._debug.correctedId} instead of {agreementStatus._debug.originalId}).
                </span>
              </div>
            )}
          </div>
          <DialogFooter>
            <div className="flex justify-between w-full">
              <div>
                <Button variant="outline" size="sm" className="mr-2" onClick={handlePrintAgreement}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadAgreement}>
                  <FileText className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
              <DialogClose asChild>
                <Button>Close</Button>
              </DialogClose>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[750px]">
        <DialogHeader>
          <DialogTitle>Distinkt.co Director Agreement</DialogTitle>
          <DialogDescription>
            {isRegistrationFlow ? 
              "Please review our Director Agreement. You'll be asked to officially sign this agreement after completing registration." : 
              "Please read the following agreement carefully before accepting. This agreement outlines the terms and conditions for directors on the Distinkt.co platform."}
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[400px] rounded-md border p-4">
          <div id="agreement-content">
            <h3 className="text-lg font-bold mb-4 text-center">DIRECTOR AGREEMENT</h3>
            <p className="mb-4">This Director Agreement (the "Agreement") is entered into between Distinkt.co ("Distinkt") and the Director ("you" or "Director") who registers for the Distinkt.co platform.</p>

            <h4 className="font-bold mt-6 mb-2">1. Services</h4>
            <p className="mb-4">Director agrees to provide commercial directing services to clients ("Clients") matched through the Distinkt.co platform, according to the specific project requirements and agreed-upon terms for each engagement.</p>

            <h4 className="font-bold mt-6 mb-2">2. Platform Participation</h4>
            <p className="mb-4">By registering as a Director on Distinkt.co, you agree to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Maintain an accurate and up-to-date profile on the platform</li>
              <li>Respond to project inquiries and communications in a timely manner</li>
              <li>Provide high-quality services consistent with the skills, experience, and portfolio presented on your profile</li>
              <li>Comply with all platform policies, terms of service, and applicable laws and regulations</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">3. Compensation</h4>
            <p className="mb-4">
              3.1 Director's compensation for services rendered will be negotiated directly with Clients for each project.
            </p>
            <p className="mb-4">
              3.2 Distinkt.co charges a platform fee of 15% of the total project budget, which will be transparently communicated during the project negotiation phase.
            </p>
            <p className="mb-4">
              3.3 Payment processing and disbursement will be handled through the platform's secure payment system, with payments released according to the agreed-upon project milestones.
            </p>

            <h4 className="font-bold mt-6 mb-2">4. Intellectual Property</h4>
            <p className="mb-4">
              4.1 Director retains ownership of all pre-existing intellectual property brought to any client project.
            </p>
            <p className="mb-4">
              4.2 Intellectual property rights for work created during a client project will be governed by the specific client agreement for each project.
            </p>
            <p className="mb-4">
              4.3 Director grants Distinkt.co a non-exclusive license to use Director's name, likeness, portfolio items, and project outcomes for promotional purposes on the platform and in Distinkt.co marketing materials.
            </p>

            <h4 className="font-bold mt-6 mb-2">5. Confidentiality</h4>
            <p className="mb-4">
              Director agrees to maintain strict confidentiality regarding client information, project details, and proprietary information accessed through the platform, both during and after project completion.
            </p>

            <h4 className="font-bold mt-6 mb-2">6. Term and Termination</h4>
            <p className="mb-4">
              6.1 This Agreement remains in effect as long as Director maintains an active account on the Distinkt.co platform.
            </p>
            <p className="mb-4">
              6.2 Either party may terminate this Agreement with 30 days' written notice.
            </p>
            <p className="mb-4">
              6.3 Distinkt.co reserves the right to suspend or terminate Director's account for violations of this Agreement, the platform's Terms of Service, or applicable laws.
            </p>
            <p className="mb-4">
              6.4 Upon termination, Director remains obligated to complete any active projects and maintain confidentiality obligations.
            </p>

            <h4 className="font-bold mt-6 mb-2">7. Independent Contractor Status</h4>
            <p className="mb-4">
              Director acknowledges that they are acting as an independent contractor and not an employee of Distinkt.co or its Clients. Director is responsible for their own taxes, insurance, and business expenses.
            </p>

            <h4 className="font-bold mt-6 mb-2">8. Dispute Resolution</h4>
            <p className="mb-4">
              Any disputes arising from this Agreement shall first be attempted to be resolved through good faith negotiation. If unsuccessful, disputes will be subject to binding arbitration in accordance with the rules of the American Arbitration Association.
            </p>

            <h4 className="font-bold mt-6 mb-2">9. Governing Law</h4>
            <p className="mb-4">
              This Agreement shall be governed by and construed in accordance with the laws of the State of Delaware, without giving effect to any choice of law or conflict of law provisions.
            </p>

            <h4 className="font-bold mt-6 mb-2">10. Acknowledgment</h4>
            <p className="mb-4">
              By accepting this Agreement, Director acknowledges that they have read, understood, and agree to be bound by all terms and conditions contained herein.
            </p>
          </div>
        </ScrollArea>
        
        <DialogFooter>
          <div className="flex justify-between w-full">
            <div>
              <Button variant="outline" size="sm" className="mr-2" onClick={handlePrintAgreement}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadAgreement}>
                <FileText className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
            <div>
              <Button 
                variant="default" 
                onClick={handleAcceptAgreement}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Accept Agreement"
                )}
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}