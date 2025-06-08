import { useState } from "react";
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
import { Printer, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PrivacyPolicyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccepted?: () => void;
}

export function PrivacyPolicyDialog({ 
  open, 
  onOpenChange, 
  onAccepted 
}: PrivacyPolicyDialogProps) {
  const { toast } = useToast();

  const handlePrintPolicy = () => {
    const documentContent = document.getElementById('privacy-content')?.innerHTML || '';
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Distinkt.co Privacy Policy</title>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                line-height: 1.6; 
                margin: 20px;
                max-width: 800px;
              }
              h1 { text-align: center; margin-bottom: 30px; }
              h2, h3, h4, h5 { margin-top: 20px; margin-bottom: 10px; }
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
              <h1>Distinkt.co Privacy Policy</h1>
              <div>${documentContent}</div>
              <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()">Print Privacy Policy</button>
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

  const handleDownloadPolicy = () => {
    const documentContent = document.getElementById('privacy-content')?.innerHTML || '';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Distinkt.co Privacy Policy</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; margin: 20px; max-width: 800px; }
            h1 { text-align: center; margin-bottom: 30px; }
            h2, h3, h4, h5 { margin-top: 20px; margin-bottom: 10px; }
            p { margin-bottom: 10px; }
            ul { margin-left: 20px; }
          </style>
        </head>
        <body>
          <h1>Distinkt.co Privacy Policy</h1>
          <div>${documentContent}</div>
        </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Distinkt_Privacy_Policy.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    try {
      toast({
        title: "Download Started",
        description: "The Privacy Policy has been downloaded to your device.",
      });
    } catch (error) {
      toast({
        title: "Download Error",
        description: "There was an issue downloading the privacy policy.",
        variant: "destructive",
      });
    }
  };

  const handleAccept = () => {
    onAccepted?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Distinkt.co Privacy Policy</DialogTitle>
          <DialogDescription>
            Please review our Privacy Policy to understand how we collect, use, and protect your personal information.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[500px] rounded-md border p-4">
          <div id="privacy-content">
            <div className="text-center mb-6">
              <p className="text-sm text-gray-600"><strong>Last Updated: June 7, 2025</strong></p>
            </div>

            <h2 className="text-xl font-bold mt-6 mb-3">1. Personal Data We Collect</h2>
            
            <p className="mb-4">We collect personal data relating to you ("Personal Data") as follows:</p>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">Personal Data You Provide:</h3>
            
            <p className="mb-4"><strong>Account Information:</strong> When you create an account, we collect information including your name, contact information, account credentials, payment information, and transaction history.</p>
            
            <p className="mb-4"><strong>Profile Content:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>For <strong>Talent</strong> (including directors, photographers, editors, and other creative professionals): We collect portfolio materials, work examples, professional experience, skills, availability, and rates.</li>
              <li>For <strong>Clients</strong> (brands, agencies, and production companies): We collect project briefs, requirements, preferences, and company information.</li>
            </ul>
            
            <p className="mb-4"><strong>Communication Information:</strong> If you communicate with us via email or through the Platform, we may collect your name, contact information, and message contents.</p>
            
            <p className="mb-4"><strong>Verification Information:</strong> To authorize accounts and comply with our curated platform standards, we may collect professional references, work history, and verification documents.</p>
            
            <p className="mb-4"><strong>Other Information:</strong> We collect other information you provide, such as when you participate in surveys or Platform features.</p>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">Personal Data We Receive from Your Use of the Services:</h3>
            
            <p className="mb-4"><strong>Log Data:</strong> Information your browser or device automatically sends when using our services, including IP address, browser type, operating system, date and time of requests.</p>
            
            <p className="mb-4"><strong>Usage Data:</strong> Information about how you use our services, including features used, actions taken, time spent, and interaction patterns.</p>
            
            <p className="mb-4"><strong>Device Information:</strong> Information about the device you use to access our services, including device type, operating system version, and browser type.</p>
            
            <p className="mb-4"><strong>Location Information:</strong> General location data based on IP address to help secure your account, comply with legal requirements, and improve service delivery.</p>
            
            <p className="mb-4"><strong>Cookies and Similar Technologies:</strong> Used to operate and administer our services, maintain security, and improve your experience. See our Cookie Policy for details.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">2. How We Use Personal Data</h2>
            
            <p className="mb-4">We may use Personal Data for the following purposes:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>To provide, analyze, and maintain our Platform services</li>
              <li>To facilitate matches between Talent and Clients for employment opportunities</li>
              <li>To process payments and commissions as outlined in our agreements</li>
              <li>To verify account eligibility and maintain our curated platform standards</li>
              <li>To improve and develop our services and matching algorithms</li>
              <li>To communicate about services, opportunities, and Platform updates</li>
              <li>To prevent fraud, illegal activity, or misuses of our services</li>
              <li>To comply with legal obligations and protect rights, privacy, safety, or property</li>
              <li>To enforce our Terms of Service and other agreements</li>
            </ul>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">AI Training and Employment Facilitation</h3>
            <p className="mb-4 font-medium text-blue-700 bg-blue-50 p-3 rounded">
              By using our Platform, you acknowledge and consent that:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Information you provide may be processed by AI systems specifically for employment matching purposes</li>
              <li>Your data will be used to train and improve our matching algorithms exclusively for connecting Talent with Clients</li>
              <li>Usage patterns will be analyzed to enhance employment facilitation services</li>
              <li>All AI training is limited to employment-related purposes as described in our Terms of Service</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">3. Disclosure of Personal Data</h2>
            
            <p className="mb-4">We may disclose your Personal Data in the following circumstances:</p>
            
            <p className="mb-4"><strong>Platform Operations:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>Between matched Talent and Clients to facilitate employment opportunities</li>
              <li>To payment processors to handle transactions and commissions</li>
              <li>To authorized Platform administrators for account management</li>
            </ul>
            
            <p className="mb-4"><strong>Service Providers:</strong> To vendors who assist with business operations, always under confidentiality agreements</p>
            
            <p className="mb-4"><strong>Legal Compliance:</strong> To government authorities when required by law or to protect rights and safety</p>
            
            <p className="mb-4"><strong>Business Transfers:</strong> In connection with mergers, acquisitions, or asset sales</p>
            
            <p className="mb-4"><strong>Account Authorization:</strong> To verify professional credentials and maintain platform quality standards</p>
            
            <p className="mb-4"><strong>With Your Consent:</strong> When you explicitly agree to specific disclosures</p>

            <h2 className="text-xl font-bold mt-6 mb-3">4. International Data Transfers</h2>
            
            <p className="mb-4 font-semibold text-red-700 bg-red-50 p-3 rounded">
              <strong>For Users Outside the United States:</strong>
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Your Personal Data will be transferred to and processed in the United States</li>
              <li>By using our Platform, you explicitly consent to this transfer</li>
              <li>US privacy laws may differ from those in your country</li>
              <li>We implement appropriate safeguards for international transfers</li>
              <li>You acknowledge that US law governs all data processing</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">5. Data Retention</h2>
            
            <p className="mb-4">We retain Personal Data only as long as necessary for:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Providing our services and maintaining your account</li>
              <li>Complying with legal, accounting, and regulatory requirements</li>
              <li>Resolving disputes and enforcing agreements</li>
              <li>Maintaining records of Platform Engagements and payments</li>
              <li>Operating our business and improving our services</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">6. Your Rights</h2>
            
            <p className="mb-4">Depending on your location, you may have rights including:</p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Access</strong> your Personal Data and information about processing</li>
              <li><strong>Correct</strong> inaccurate or incomplete Personal Data</li>
              <li><strong>Delete</strong> Personal Data, subject to legal obligations</li>
              <li><strong>Export</strong> your Personal Data (data portability)</li>
              <li><strong>Restrict</strong> certain processing activities</li>
              <li><strong>Object</strong> to specific uses of your data</li>
              <li><strong>Withdraw consent</strong> for consent-based processing</li>
              <li><strong>Appeal</strong> decisions regarding your rights requests</li>
            </ul>
            
            <p className="mb-4"><strong>To exercise these rights:</strong> Contact privacy@distinkt.co with your specific request.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">7. Financial Data and Commissions</h2>
            
            <p className="mb-4">We want to be transparent about financial data:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Payment information is used solely for processing Platform transactions</li>
              <li>Commission structures (10% for Talent engagements) are business terms, not sale of personal data</li>
              <li>We do not sell, rent, or trade your personal financial information</li>
              <li>Financial data is shared only with authorized payment processors</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">8. Security Measures</h2>
            
            <p className="mb-4">We implement industry-standard security measures including:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Encryption of data in transit and at rest</li>
              <li>Regular security assessments and updates</li>
              <li>Access controls and authentication requirements</li>
              <li>Employee training on data protection</li>
              <li>Incident response procedures</li>
            </ul>
            
            <p className="mb-4">However, no system is completely secure. You are responsible for maintaining the confidentiality of your account credentials.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">9. Content Licensing</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">Limited License for Employment Facilitation</h3>
            <p className="mb-4">By submitting content to our Platform, you grant us a non-exclusive, worldwide, royalty-free license to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Display your content on the Platform for employment matching purposes</li>
              <li>Share relevant content with potential Clients or Talent</li>
              <li>Process content through AI systems specifically for employment facilitation</li>
              <li>Create anonymized derivatives solely for improving Platform matching</li>
              <li>Store and technically process content as needed for Platform operations</li>
            </ul>
            
            <p className="mb-4"><strong>This license:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>Is limited to employment facilitation purposes only</li>
              <li>Does not transfer ownership of your content</li>
              <li>Continues only as necessary after account termination for legal compliance</li>
              <li>Cannot be used for general marketing unrelated to Platform services</li>
              <li>Is subject to the specific terms in your Talent Agreement or Client Agreement</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">10. Your California Privacy Rights</h2>
            
            <p className="mb-4">California residents have additional rights under the CCPA:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Right to know what personal information we collect, use, and disclose</li>
              <li>Right to delete personal information (subject to exceptions)</li>
              <li>Right to opt-out of the sale of personal information (we do not sell personal information)</li>
              <li>Right to non-discrimination for exercising privacy rights</li>
            </ul>
            
            <p className="mb-4"><strong>To exercise these rights:</strong> Submit a request to privacy@distinkt.co</p>

            <h2 className="text-xl font-bold mt-6 mb-3">11. European Privacy Rights</h2>
            
            <p className="mb-4">If you are in the European Economic Area, UK, or Switzerland:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>We process data based on contract performance, legitimate interests, and consent</li>
              <li>You have rights under GDPR including access, rectification, erasure, and portability</li>
              <li>You may lodge complaints with your local data protection authority</li>
              <li>For data transfers, we rely on your explicit consent to US processing</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">12. Contact Information</h2>
            
            <p className="mb-4">For privacy-related questions or requests:</p>
            <div className="bg-gray-50 p-4 rounded mb-4">
              <p><strong>Email:</strong> privacy@distinkt.co<br />
              <strong>Mail:</strong> Distinkt.co, Attn: Privacy Team, Los Angeles, CA, USA<br />
              <strong>Data Protection Officer:</strong> dpo@distinkt.co</p>
              <p className="mt-2">For general support: support@distinkt.co</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 p-4 rounded mt-6">
              <p className="font-semibold text-center">
                <strong>By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to this Privacy Policy.</strong>
              </p>
            </div>
          </div>
        </ScrollArea>
        
        <DialogFooter>
          <div className="flex justify-between w-full">
            <div>
              <Button variant="outline" size="sm" className="mr-2" onClick={handlePrintPolicy}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadPolicy}>
                <FileText className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
            <div className="flex gap-2">
              <DialogClose asChild>
                <Button variant="outline">Close</Button>
              </DialogClose>
              {onAccepted && (
                <Button onClick={handleAccept}>
                  Accept Policy
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}