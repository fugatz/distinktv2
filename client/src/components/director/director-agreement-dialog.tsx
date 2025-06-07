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
                <h1>Distinkt.co Talent Agency Agreement</h1>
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
          <DialogTitle>Distinkt.co Talent Agency Agreement</DialogTitle>
          <DialogDescription>
            {isRegistrationFlow ? 
              "Please review our Talent Agency Agreement. You'll be asked to officially sign this agreement after completing registration." : 
              "Please read the following agreement carefully before accepting. This agreement outlines the terms and conditions for talent on the Distinkt.co platform."}
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[400px] rounded-md border p-4">
          <div id="agreement-content">
            <h3 className="text-lg font-bold mb-4 text-center">TALENT AGENCY AGREEMENT</h3>
            <p className="mb-4">This Talent Agency Agreement (the "Agreement") is entered into between Distinkt.co, a talent agency with its principal place of business in Los Angeles, California ("Agency"), and the undersigned creative professional ("Talent").</p>

            <h4 className="font-bold mt-6 mb-2">1. DEFINITIONS</h4>
            
            <h5 className="font-semibold mt-4 mb-2">1.1 "Platform"</h5>
            <p className="mb-4">Means the Distinkt.co website, mobile application, and all related digital services, tools, and technologies used to connect Talent with Clients.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.2 "Client"</h5>
            <p className="mb-4">Means any individual, company, or entity seeking creative professional services through the Platform, including but not limited to advertising agencies, production companies, brands, content creators, and other businesses requiring creative talent.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.3 "Platform Engagements"</h5>
            <p className="mb-4">Means any work engagement, project, or assignment that is initially introduced, sourced, or facilitated through the Platform, regardless of where the final contract negotiations occur or where the work is ultimately performed.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.4 "Follow-on Work"</h5>
            <p className="mb-4">Means any additional projects, contract extensions, related assignments, or subsequent engagements with the same Client that arise from or are related to an initial Platform Engagement, including but not limited to additional campaigns, sequels, expanded project scope, or ongoing retainer relationships.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.5 "Material Breach"</h5>
            <p className="mb-4">Means a violation of this Agreement that substantially affects the benefits that either party expected to receive, including but not limited to failure to pay commissions, circumventing the Platform to avoid fees, engaging in conduct that damages the other party's reputation, or violating confidentiality obligations.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.6 "Confidential Information"</h5>
            <p className="mb-4">Means all non-public, proprietary information disclosed by Agency or Clients, including but not limited to client lists, contact information, project briefs, creative concepts, business strategies, pricing information, platform technology, and any other information marked as confidential or that would reasonably be considered confidential.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.7 "Gross Compensation"</h5>
            <p className="mb-4">Means all forms of compensation received for a Platform Engagement, including but not limited to fees, royalties, residuals, deferred compensation, bonuses, usage rights, licensing fees, and any other monetary or valuable consideration. Gross Compensation expressly excludes verified third-party expense reimbursements for actual out-of-pocket costs incurred by Talent in connection with the Platform Engagement.</p>

            <h4 className="font-bold mt-6 mb-2">2. ENGAGEMENT</h4>
            
            <h5 className="font-semibold mt-4 mb-2">2.1 Appointment</h5>
            <p className="mb-4">Talent hereby appoints Agency as Talent's exclusive talent agency with respect to all Platform Engagements. This appointment grants Agency the exclusive right to negotiate and secure Platform Engagements on Talent's behalf.</p>
            
            <h5 className="font-semibold mt-4 mb-2">2.2 Scope of Exclusivity</h5>
            <p className="mb-4">This exclusivity applies only to Platform Engagements. Talent remains free to secure work through other channels and representation for engagements not sourced through the Platform.</p>
            
            <h5 className="font-semibold mt-4 mb-2">2.3 Term</h5>
            <p className="mb-4">This Agreement shall commence upon Talent's acceptance and shall continue until terminated pursuant to the terms herein.</p>

            <h4 className="font-bold mt-6 mb-2">3. AGENCY SERVICES</h4>
            
            <h5 className="font-semibold mt-4 mb-2">3.1 Representation Services</h5>
            <p className="mb-4">Agency agrees to provide the following services to Talent:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Market Talent's services to potential Clients through the Platform</li>
              <li>Match Talent with appropriate project opportunities based on skills, expertise, style, and availability</li>
              <li>Facilitate introductions to potential Clients</li>
              <li>Assist with negotiation of engagement terms when requested</li>
              <li>Provide administrative support for contracting and payment processing</li>
              <li>Offer curation and guidance to enhance Talent's marketability</li>
              <li>Maintain Talent's professional profile and portfolio on the Platform</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">4. COMPENSATION AND PAYMENT</h4>
            
            <h5 className="font-semibold mt-4 mb-2">4.1 Agency Commission</h5>
            <p className="mb-4">Talent agrees that Agency will deduct a commission equal to ten percent (10%) of all Gross Compensation earned by Talent for any Platform Engagement. Talent understands and acknowledges that this commission is deducted from Talent's compensation and is not added on top of the Client's payment.</p>
            
            <h5 className="font-semibold mt-4 mb-2">4.2 Payment Obligation</h5>
            <p className="mb-4">Talent explicitly acknowledges and agrees that:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>If Agency introduces Talent to a Client through the Platform and Talent is selected for an engagement, Talent is obligated to pay Agency the agreed-upon commission.</li>
              <li>This payment obligation applies even if the final contract negotiations occur outside the Platform or if the engagement extends beyond the initial project scope.</li>
              <li>The obligation to pay commission continues for any Follow-on Work with the same Client for a period of twenty-four (24) months following the initial introduction.</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">4.3 Payment Process</h5>
            <p className="mb-4">Unless otherwise agreed in writing:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Agency will invoice the Client directly for Talent's services.</li>
              <li>Upon receipt of payment from the Client, Agency will calculate Talent's compensation by deducting the ten percent (10%) commission from the total amount received.</li>
              <li>Agency will remit to Talent the remaining ninety percent (90%) of the payment received.</li>
              <li>Agency will provide Talent with a detailed accounting of all payments received and commissions deducted.</li>
              <li>Payment to Talent will be made within one (1) business day of the first day of production or service delivery, as applicable to the type of engagement.</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">5. TALENT OBLIGATIONS</h4>
            
            <h5 className="font-semibold mt-4 mb-2">5.1 Exclusive Agency Acknowledgment</h5>
            <p className="mb-4">Talent acknowledges that for all Platform Engagements, Agency acts as Talent's exclusive talent agency. Talent agrees not to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Negotiate Platform Engagements directly with Clients introduced through the Platform</li>
              <li>Engage other representatives to negotiate on Talent's behalf for Platform Engagements</li>
              <li>Attempt to circumvent Agency's commission by redirecting Platform Engagements outside the Platform</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">5.2 Professional Conduct</h5>
            <p className="mb-4">Talent agrees to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Maintain professional standards in all interactions with Clients</li>
              <li>Respond promptly to project invitations and communications</li>
              <li>Deliver work of professional quality consistent with Talent's portfolio and industry standards</li>
              <li>Adhere to agreed-upon project timelines, specifications, and technical requirements</li>
              <li>Notify Agency promptly of any issues or disputes with Clients</li>
              <li>Not engage in any conduct that would reflect negatively on Agency</li>
              <li>Maintain appropriate licenses, certifications, or credentials required for their services</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">6. INTELLECTUAL PROPERTY</h4>
            
            <h5 className="font-semibold mt-4 mb-2">6.1 Talent's Content</h5>
            <p className="mb-4">Talent retains all intellectual property rights to their portfolio materials, creative work samples, and proprietary techniques. Talent grants Agency a limited license to use such materials for marketing and matching purposes on the Platform.</p>
            
            <h5 className="font-semibold mt-4 mb-2">6.2 Client Engagements</h5>
            <p className="mb-4">Intellectual property rights with respect to work created for Clients shall be governed by the specific agreements between Talent and Clients. Agency will not claim any ownership interest in such work.</p>

            <h4 className="font-bold mt-6 mb-2">7. CONFIDENTIALITY</h4>
            
            <h5 className="font-semibold mt-4 mb-2">7.1 Confidential Information</h5>
            <p className="mb-4">Talent agrees to maintain the confidentiality of all Confidential Information disclosed by Agency or Clients.</p>
            
            <h5 className="font-semibold mt-4 mb-2">7.2 Non-Disclosure</h5>
            <p className="mb-4">Talent shall not disclose Confidential Information to any third party without prior written consent, except as required by law or court order.</p>

            <h4 className="font-bold mt-6 mb-2">8. TERM AND TERMINATION</h4>
            
            <h5 className="font-semibold mt-4 mb-2">8.1 Term</h5>
            <p className="mb-4">This Agreement shall remain in effect until terminated by either party in accordance with the terms herein.</p>
            
            <h5 className="font-semibold mt-4 mb-2">8.2 Termination by Talent</h5>
            <p className="mb-4">Talent may terminate this Agreement by providing thirty (30) days' written notice to Agency. Such termination shall not affect Talent's obligation to pay commissions on any Platform Engagements secured or introduced prior to the effective date of termination.</p>
            
            <h5 className="font-semibold mt-4 mb-2">8.3 Termination by Agency</h5>
            <p className="mb-4">Agency may terminate this Agreement:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>With thirty (30) days' written notice to Talent</li>
              <li>Immediately for Material Breach by Talent</li>
              <li>Immediately if Talent engages in conduct that could damage Agency's reputation</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">9. REPRESENTATIONS AND WARRANTIES</h4>
            
            <h5 className="font-semibold mt-4 mb-2">9.1 Talent Representations</h5>
            <p className="mb-4">Talent represents and warrants that:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Talent has the legal capacity to enter into this Agreement</li>
              <li>All information provided to Agency is accurate and complete</li>
              <li>Talent's portfolio materials do not infringe on any third-party rights</li>
              <li>Talent has the necessary rights to grant the license to Agency as specified in Section 6.1</li>
              <li>Talent has the necessary skills, experience, and equipment to perform the services offered</li>
              <li>Talent will comply with all applicable laws, regulations, and industry standards</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">10. GOVERNING LAW</h4>
            <p className="mb-4">This Agreement shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law principles.</p>

            <h4 className="font-bold mt-6 mb-2">11. ACKNOWLEDGMENT</h4>
            <p className="mb-4">By accepting this agreement during the registration process, you acknowledge that you have read, understood, and agree to be bound by all terms and conditions outlined above.</p>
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