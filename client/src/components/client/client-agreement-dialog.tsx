import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogClose 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Check, Info, Printer, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ClientAgreementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId?: number;
  isAdmin?: boolean;
  isRegistrationFlow?: boolean;
  onAccepted?: () => void;
}

interface AgreementStatus {
  agreementAccepted: boolean;
  agreementAcceptedDate?: string;
  agreementAcceptedByAdmin?: boolean;
}

export function ClientAgreementDialog({ 
  open, 
  onOpenChange, 
  clientId, 
  isAdmin = false, 
  isRegistrationFlow = false,
  onAccepted 
}: ClientAgreementDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Query to check agreement status
  const { 
    data: agreementStatus, 
    isLoading: isStatusLoading,
    refetch: refetchStatus 
  } = useQuery<AgreementStatus>({
    queryKey: ['/api/client-agreement-status', clientId],
    enabled: !!clientId && open,
  });

  // Mutation to accept agreement
  const acceptAgreementMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/accept-client-agreement', {
        clientId,
        acceptedByAdmin: isAdmin
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-agreement-status'] });
      toast({
        title: "Agreement Accepted",
        description: isAdmin 
          ? "You have accepted the agreement on behalf of the client." 
          : "Thank you for accepting the Client Agreement.",
      });
      onAccepted?.();
      onOpenChange(false);
    },
    onError: (error) => {
      console.error('Error accepting agreement:', error);
      toast({
        title: "Error",
        description: "Failed to accept agreement. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleAcceptAgreement = async () => {
    if (isRegistrationFlow) {
      // In registration flow, just close the dialog
      onOpenChange(false);
      return;
    }

    setIsSubmitting(true);
    try {
      await acceptAgreementMutation.mutateAsync();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintAgreement = () => {
    const documentContent = document.getElementById('client-agreement-content')?.innerHTML || '';
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Distinkt.co Client Agreement</title>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                line-height: 1.6; 
                margin: 20px;
                max-width: 800px;
              }
              h1 { text-align: center; margin-bottom: 30px; }
              h3, h4, h5 { margin-top: 20px; margin-bottom: 10px; }
              p { margin-bottom: 10px; }
              ul { margin-left: 20px; }
              .no-print { display: none; }
              @media print {
                .no-print { display: none !important; }
                body { margin: 0; }
              }
            </style>
          </head>
          <body>
            <div class="content">
              <h1>Distinkt.co Client Agreement</h1>
              <div>${documentContent}</div>
              <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()">Print Agreement</button>
              </div>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    }
  };

  const handleDownloadAgreement = () => {
    const documentContent = document.getElementById('client-agreement-content')?.innerHTML || '';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Distinkt.co Client Agreement</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; margin: 20px; max-width: 800px; }
            h1 { text-align: center; margin-bottom: 30px; }
            h3, h4, h5 { margin-top: 20px; margin-bottom: 10px; }
            p { margin-bottom: 10px; }
            ul { margin-left: 20px; }
          </style>
        </head>
        <body>
          <h1>Distinkt.co Client Agreement</h1>
          <div>${documentContent}</div>
        </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Distinkt_Client_Agreement.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    try {
      toast({
        title: "Download Started",
        description: "The Client Agreement has been downloaded to your device.",
      });
    } catch (error) {
      toast({
        title: "Download Error",
        description: "There was an issue downloading the agreement.",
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
    const acceptedDate = agreementStatus.agreementAcceptedDate 
      ? new Date(agreementStatus.agreementAcceptedDate).toLocaleDateString()
      : 'Unknown';
    const acceptedByAdmin = agreementStatus.agreementAcceptedByAdmin;
    
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[750px]">
          <DialogHeader>
            <DialogTitle>Agreement Already Accepted</DialogTitle>
            <DialogDescription>
              {isAdmin ? (
                acceptedByAdmin ? 
                  `This agreement was accepted by an admin on ${acceptedDate}.` :
                  `This agreement was accepted by the client on ${acceptedDate}.`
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
              The client account is ready to post projects and engage talent.
            </p>
            
            {acceptedByAdmin && (
              <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-2 rounded-md mt-2">
                <Info className="h-4 w-4" />
                <span className="text-sm">
                  This agreement was accepted by an admin on behalf of the client.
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
          <DialogTitle>Distinkt.co Client Agreement</DialogTitle>
          <DialogDescription>
            {isRegistrationFlow ? 
              "Please review our Client Agreement. You'll be asked to officially sign this agreement after completing registration." : 
              "Please read the following agreement carefully before accepting. This agreement outlines the terms and conditions for clients on the Distinkt.co platform."}
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[400px] rounded-md border p-4">
          <div id="client-agreement-content">
            <h3 className="text-lg font-bold mb-4 text-center">CLIENT AGREEMENT</h3>
            <p className="mb-4">This Client Agreement (the "Agreement") is entered into between Distinkt.co, a talent agency with its principal place of business in Los Angeles, California ("Agency"), and the undersigned Client ("Client").</p>

            <h4 className="font-bold mt-6 mb-2">1. DEFINITIONS</h4>
            <p className="mb-4">For purposes of this Agreement, the following terms shall have the meanings set forth below:</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.1 "Platform"</h5>
            <p className="mb-4">Means the Distinkt.co website, mobile application, and all related digital services, tools, and technologies used to connect Clients with Talent.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.2 "Talent"</h5>
            <p className="mb-4">Means any creative professional registered on the Platform who provides creative services including but not limited to directors, photographers, cinematographers, editors, post-production professionals, motion graphics artists, visual effects artists, sound designers, color graders, creative directors, art directors, and any other creative or technical professionals in the media and entertainment industries.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.3 "Platform Engagements"</h5>
            <p className="mb-4">Means any work engagement, project, or assignment with Talent that is initially introduced, sourced, or facilitated through the Platform, regardless of where the final contract negotiations occur or where the work is ultimately performed.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.4 "Follow-on Work"</h5>
            <p className="mb-4">Means any additional projects, contract extensions, related assignments, or subsequent engagements with the same Talent that arise from or are related to an initial Platform Engagement, including but not limited to additional campaigns, sequels, expanded project scope, or ongoing retainer relationships.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.5 "Material Breach"</h5>
            <p className="mb-4">Means a violation of this Agreement that substantially affects the benefits that either party expected to receive, including but not limited to failure to pay fees, circumventing the Platform to avoid Agency fees, engaging in conduct that damages the other party's reputation, or violating confidentiality obligations.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.6 "Confidential Information"</h5>
            <p className="mb-4">Means all non-public, proprietary information disclosed by Agency or Talent, including but not limited to talent portfolios, contact information, creative concepts, business strategies, platform technology, and any other information marked as confidential or that would reasonably be considered confidential.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.7 "Project Fee"</h5>
            <p className="mb-4">Means the total compensation for creative services on a Platform Engagement, including but not limited to talent fees, usage rights, licensing fees, and any other monetary consideration. Project Fees are typically paid based on services rendered rather than in full upfront, with payment schedules varying by project type (installments, milestones, time-based billing, etc.). Project Fee expressly excludes verified third-party expense reimbursements as defined in Section 4.5.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.8 "Loan Out Company"</h5>
            <p className="mb-4">Means a corporation, limited liability company, or other business entity wholly owned or controlled by Talent through which Talent provides creative services.</p>
            
            <h5 className="font-semibold mt-4 mb-2">1.9 "Creative Services"</h5>
            <p className="mb-4">Means the professional services offered by Talent as described in Section 1.2.</p>

            <h4 className="font-bold mt-6 mb-2">2. AGENCY SERVICES</h4>
            
            <h5 className="font-semibold mt-4 mb-2">2.1 Services Provided</h5>
            <p className="mb-4">Agency agrees to provide the following services to Client:</p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>AI-powered matching system</strong> that analyzes project briefs to identify suitable Talent</li>
              <li>Curate and present qualified Talent based on Client's project requirements</li>
              <li>Facilitate introductions between Client and potential Talent</li>
              <li>Provide access to Talent portfolios, reels, and previous work samples</li>
              <li>Assist with project scoping and requirements definition</li>
              <li>Support contract negotiations between Client and Talent when requested</li>
              <li>Provide administrative support for contracting and payment processing</li>
              <li>Offer <strong>project management tools</strong> and communications systems</li>
              <li>Provide <strong>portfolio management capabilities</strong> for ongoing relationship tracking</li>
              <li>Offer consultation on creative direction and industry best practices</li>
            </ul>
            <p className="mb-4"><strong>Important Note:</strong> Agency operates exclusively as a talent agency and platform for connecting Clients with Talent. Agency is NOT a production company and does not provide production services, equipment, insurance, or assume any responsibility for the actual production process, safety, or logistics of any project.</p>
            
            <h5 className="font-semibold mt-4 mb-2">2.2 Platform Access</h5>
            <p className="mb-4"><strong>Subject to account authorization as described in Section 2.4</strong>, Agency will provide Client with access to the Platform, allowing Client to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Create and maintain a company profile</li>
              <li>Post project briefs and requirements</li>
              <li>Browse Talent portfolios and capabilities</li>
              <li>Send project invitations to Talent</li>
              <li>Review Talent proposals and treatments</li>
              <li>Communicate with potential Talent through the Platform</li>
              <li>Manage ongoing projects and deliverables</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">2.3 Talent Vetting</h5>
            <p className="mb-4">Agency represents that all Talent on the Platform have been vetted for:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Professional experience and portfolio quality</li>
              <li>Industry reputation and references</li>
              <li>Technical capabilities and expertise</li>
              <li>Availability and reliability</li>
              <li>Legal compliance and proper documentation</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">2.4 Account Authorization Required</h5>
            <p className="mb-4"><strong>Creating an account does not guarantee access to Platform services.</strong> All Client accounts must be authorized by Agency before accessing Platform features beyond basic browsing. Agency maintains sole discretion to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Approve or deny account authorization</li>
              <li>Set different authorization levels for different Clients</li>
              <li>Revoke authorization at any time</li>
              <li>Require additional verification or information before granting authorization</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">2.5 Data Usage and AI Processing</h5>
            <p className="mb-4">Client acknowledges and agrees that:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Information shared on the Platform may be processed by artificial intelligence systems for matching Clients with Talent</li>
              <li>Client data will be used for AI training purposes exclusively to enhance matching algorithms and Platform functionality</li>
              <li>Usage patterns may be analyzed to improve employment facilitation services</li>
              <li>Content patterns may be studied to enhance matching accuracy</li>
              <li>All AI training and data usage will be limited to employment facilitation purposes</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">3. CLIENT OBLIGATIONS</h4>
            
            <h5 className="font-semibold mt-4 mb-2">3.1 Project Information</h5>
            <p className="mb-4">Client agrees to provide:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Clear and accurate project briefs and requirements</li>
              <li>Timely responses to Talent proposals and communications</li>
              <li>Necessary project materials, assets, and approvals</li>
              <li>Feedback and direction throughout the creative process</li>
              <li>Final approval or rejection decisions within agreed timeframes</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">3.2 Professional Conduct</h5>
            <p className="mb-4">Client agrees to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Maintain professional standards in all interactions with Talent</li>
              <li>Respect Talent's creative process and intellectual property rights</li>
              <li>Not engage in discriminatory practices in Talent selection</li>
              <li>Provide constructive feedback in a professional manner</li>
              <li>Honor all commitments made to Talent through the Platform</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">3.3 Platform Communication</h5>
            <p className="mb-4">Client agrees to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Conduct all initial project communications through the Platform to ensure proper documentation and protection for all parties</li>
              <li>Use the Platform's messaging and project management tools for transparency and record-keeping</li>
              <li>May transition to direct communication with Talent after initial engagement, but must notify Agency of any material changes to project scope or terms</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">4. PAYMENT TERMS</h4>
            <p className="mb-4"><strong>Note: The following are general payment terms. Specific payment schedules, amounts, and milestones for each project will be detailed in the individual engagement contract between Client and Talent, with Agency facilitating payment processing.</strong></p>
            
            <h5 className="font-semibold mt-4 mb-2">4.1 Payment Structure</h5>
            <p className="mb-4">For all Platform Engagements:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Client will pay Agency based on services rendered according to the agreed payment schedule</li>
              <li>Agency will deduct its service fee (10% of amounts paid) and remit payment to Talent</li>
              <li>All payments shall be processed through Agency's designated payment systems</li>
              <li>Agency will provide detailed invoicing and payment tracking</li>
              <li>For milestone-based projects, Client pays for each completed phase of work</li>
              <li>Client is only obligated to pay for services actually rendered, not the entire project fee if work is not completed</li>
            </ul>
            
            <h5 className="font-semibold mt-4 mb-2">4.2 Service Fees</h5>
            <p className="mb-4">Client acknowledges that Agency's service fee of ten percent (10%) is included in all amounts quoted to Client. This fee is calculated on each payment for Talent services as it is made (excluding verified expense reimbursements). For example:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>If a project total is $100,000 paid in two installments</li>
              <li>First payment of $50,000: Agency retains $5,000 (10%), Talent receives $45,000</li>
              <li>Second payment of $50,000: Agency retains $5,000 (10%), Talent receives $45,000</li>
              <li>This structure applies to all payment schedules and milestone payments</li>
              <li>Commission is calculated on gross creative fees, not including expense reimbursements covered in Section 4.5</li>
            </ul>

            <h4 className="font-bold mt-6 mb-2">5. INTELLECTUAL PROPERTY</h4>
            
            <h5 className="font-semibold mt-4 mb-2">5.1 Client Content</h5>
            <p className="mb-4">Client retains all intellectual property rights to their project briefs, brand materials, and proprietary content. Client grants Agency a limited license to use such materials for matching and Platform functionality purposes.</p>
            
            <h5 className="font-semibold mt-4 mb-2">5.2 Creative Work</h5>
            <p className="mb-4">Intellectual property rights with respect to work created by Talent for Client shall be governed by the specific agreements between Client and Talent. Agency will not claim any ownership interest in such work.</p>

            <h4 className="font-bold mt-6 mb-2">6. CONFIDENTIALITY</h4>
            <p className="mb-4">Client agrees to maintain the confidentiality of all Confidential Information disclosed by Agency or Talent, and shall not disclose such information to any third party without prior written consent.</p>

            <h4 className="font-bold mt-6 mb-2">7. TERM AND TERMINATION</h4>
            <p className="mb-4">This Agreement shall remain in effect until terminated by either party with thirty (30) days' written notice. Termination shall not affect obligations for ongoing Platform Engagements or commission payments due.</p>

            <h4 className="font-bold mt-6 mb-2">8. GOVERNING LAW</h4>
            <p className="mb-4">This Agreement shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law principles.</p>

            <h4 className="font-bold mt-6 mb-2">9. ACKNOWLEDGMENT</h4>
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
                ) : isRegistrationFlow ? (
                  "Continue"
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