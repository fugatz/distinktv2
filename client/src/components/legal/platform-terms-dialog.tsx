import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Download, Printer } from "lucide-react";

interface PlatformTermsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PlatformTermsDialog({ open, onOpenChange }: PlatformTermsDialogProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const content = document.getElementById('platform-terms-content');
    if (content) {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Distinkt.co Platform Use Policy</title>
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; padding: 20px; max-width: 800px; margin: 0 auto; }
                h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
                h2 { color: #555; margin-top: 30px; }
                h3 { color: #666; margin-top: 20px; }
                ul { margin-left: 20px; }
                p { margin-bottom: 15px; }
                .effective-date { font-style: italic; color: #666; }
              </style>
            </head>
            <body>
              ${content.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Distinkt.co Platform Use Policy</DialogTitle>
          <DialogDescription>
            Platform-specific terms explaining how our talent matchmaking service operates and your responsibilities as a client.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div id="platform-terms-content" className="space-y-6 text-sm">
            <section>
              <p className="text-muted-foreground mb-4">
                <em>Effective Date: [Date]</em>
              </p>
              
              <p className="mb-4">
                Welcome to Distinkt.co. By creating an account and using our platform, you acknowledge that you have read, understood, and agree to operate under these Terms of Service ("Terms"). These Terms explain how our platform works and the responsibilities of all parties involved.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">How Our Platform Works</h3>
              <p className="mb-4">
                Distinkt.co is a talent agency platform that connects clients with creative professionals. We facilitate introductions and handle payment processing, but we are not a production company. Understanding this distinction is important for using our platform successfully.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Key Platform Features</h3>
              
              <h4 className="font-semibold mb-2">1. What We Provide</h4>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>AI-powered matching with qualified creative professionals</li>
                <li>Access to talent portfolios and work samples</li>
                <li>Communication tools for project coordination</li>
                <li>Payment processing and administrative support</li>
                <li>Licensing guidance for creative work</li>
              </ul>

              <h4 className="font-semibold mb-2">2. What We Don't Provide</h4>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Production services or equipment</li>
                <li>Production insurance or liability coverage</li>
                <li>Safety protocols or risk management</li>
                <li>Location permits or crew hiring</li>
                <li>Any services beyond talent matching and payment processing</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Platform Operations</h3>
              
              <h4 className="font-semibold mb-2">Account Authorization</h4>
              <p className="mb-4">
                Creating an account does not guarantee immediate access to all platform features. We review and authorize accounts to maintain quality standards. We may approve, deny, or revoke authorization at our discretion.
              </p>

              <h4 className="font-semibold mb-2">Finding Talent</h4>
              <p className="mb-2">
                When you post a project, our platform uses AI technology to match you with suitable talent. By using the platform, you understand that:
              </p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Your project information will be processed by our matching algorithms</li>
                <li>Usage patterns help us improve our matching capabilities</li>
                <li>All data usage is limited to employment facilitation purposes</li>
              </ul>

              <h4 className="font-semibold mb-2">Working with Talent</h4>
              <p className="mb-2">
                All creative professionals on our platform are independent contractors who have been vetted for:
              </p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Professional experience and portfolio quality</li>
                <li>Technical capabilities</li>
                <li>Understanding of licensing and usage rights</li>
                <li>Industry reputation</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Payment Processing</h3>
              
              <h4 className="font-semibold mb-2">How Payments Work</h4>
              <p className="mb-2">
                Our platform includes a 10% service fee in all quoted amounts. Here's how it works:
              </p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>You pay the full quoted amount through our platform</li>
                <li>We retain 10% as our service fee</li>
                <li>Talent receives 90% of the payment</li>
                <li>This applies to all payments, including licensing fees</li>
              </ul>

              <h4 className="font-semibold mb-2">Payment Timing</h4>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Payments are processed based on services rendered</li>
                <li>Work begins after payment clears</li>
                <li>Specific payment schedules are set for each project</li>
                <li>Late payments may incur fees and delay work</li>
              </ul>

              <h4 className="font-semibold mb-2">What's Not Included</h4>
              <p className="mb-2">You remain responsible for:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Production costs and equipment</li>
                <li>Insurance and permits</li>
                <li>Travel and accommodation</li>
                <li>Third-party licensing fees</li>
                <li>Any expenses beyond talent fees</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Intellectual Property</h3>
              
              <h4 className="font-semibold mb-2">Default Approach</h4>
              <p className="mb-2">Unless otherwise specified in your agreement with talent:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>For most creative work, talent retains copyright and grants you usage rights</li>
                <li>For photography and similar work, you receive a license for specific uses</li>
                <li>Additional usage requires additional licensing and payment</li>
                <li>Talent retains portfolio rights for all work created</li>
              </ul>

              <h4 className="font-semibold mb-2">Your Content</h4>
              <p className="mb-2">By using our platform, you grant us permission to:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Display your project information to relevant talent</li>
                <li>Process your content through our matching systems</li>
                <li>Use anonymized data to improve our platform</li>
                <li>Store content as needed for operations</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Platform Guidelines</h3>
              
              <h4 className="font-semibold mb-2">Professional Standards</h4>
              <p className="mb-2">Users of our platform are expected to:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Provide accurate project information</li>
                <li>Communicate professionally with talent</li>
                <li>Respect agreed timelines and deliverables</li>
                <li>Honor licensing terms and usage rights</li>
                <li>Use the platform for legitimate business purposes only</li>
              </ul>

              <h4 className="font-semibold mb-2">Prohibited Activities</h4>
              <p className="mb-2">The platform may not be used for:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Circumventing fees</li>
                <li>Illegal purposes</li>
                <li>Harassment or discrimination</li>
                <li>Copyright infringement</li>
                <li>Attempting to damage or reverse-engineer the platform</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Important Limitations</h3>
              
              <h4 className="font-semibold mb-2">No Production Liability</h4>
              <p className="mb-2">
                We are a talent agency, not a production company. We assume no responsibility for:
              </p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Production safety or logistics</li>
                <li>Equipment or technical issues</li>
                <li>Project outcomes or creative results</li>
                <li>Disputes about deliverable quality</li>
              </ul>

              <h4 className="font-semibold mb-2">Service Limitations</h4>
              <p className="mb-2">We cannot guarantee:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Specific talent availability</li>
                <li>Project success or outcomes</li>
                <li>That creative visions will align</li>
                <li>Specific turnaround times</li>
              </ul>

              <h4 className="font-semibold mb-2">Financial Limits</h4>
              <p className="mb-4">
                Our maximum liability for any claim is limited to the service fees we actually earned from the specific engagement.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">International Users</h3>
              <p className="mb-2">If you're accessing our platform from outside the United States:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>You're responsible for complying with local laws</li>
                <li>Our platform operates under US law</li>
                <li>Disputes must be resolved in Los Angeles, California</li>
                <li>We make no guarantees about legality in your jurisdiction</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Dispute Resolution</h3>
              <p className="mb-2">We prefer to resolve issues informally, but if needed:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Disputes under $250,000 go to AAA arbitration</li>
                <li>Disputes over $250,000 go to JAMS arbitration</li>
                <li>All arbitration occurs in Los Angeles, California</li>
                <li>Arbitration decisions are final and binding</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Termination</h3>
              
              <h4 className="font-semibold mb-2">Ending Platform Access</h4>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Either party may end platform access with 30 days' notice</li>
                <li>Immediate termination may occur for violations of these terms</li>
                <li>Ongoing projects continue under existing terms</li>
                <li>Payment obligations remain for work completed</li>
              </ul>

              <h4 className="font-semibold mb-2">After Termination</h4>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Complete any ongoing projects</li>
                <li>Fulfill payment obligations</li>
                <li>Platform access ends within 5 business days</li>
                <li>Confidentiality obligations continue</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">General Terms</h3>
              
              <h4 className="font-semibold mb-2">Governing Law</h4>
              <p className="mb-4">
                These Terms are governed by California law. By using our platform from any location, you consent to California jurisdiction.
              </p>

              <h4 className="font-semibold mb-2">Changes to Terms</h4>
              <p className="mb-4">
                We may update these Terms periodically. Continued use of the platform after changes constitutes acceptance of the new terms.
              </p>

              <h4 className="font-semibold mb-2">Survival</h4>
              <p className="mb-4">
                Certain provisions survive termination, including those related to payments, intellectual property, confidentiality, and dispute resolution.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold mb-3">Questions?</h3>
              <p className="mb-2">For questions about these Terms or our platform:</p>
              <ul className="list-disc pl-6 mb-4 space-y-1">
                <li>Email: support@distinkt.co</li>
                <li>Address: Distinkt.co, Los Angeles, CA, USA</li>
              </ul>
            </section>

            <section className="border-t pt-4">
              <p className="font-semibold mb-2">
                By creating an account and using the Distinkt.co platform, you acknowledge that you have read and understood these Terms of Service and agree to operate within them. These Terms are effective immediately upon account creation.
              </p>
              <p className="text-muted-foreground">
                <em>Last Updated: [Date]</em>
              </p>
            </section>
          </div>
        </ScrollArea>
        
        <DialogFooter className="flex justify-between">
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
          <Button onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}