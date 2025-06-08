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

interface TermsOfServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAccepted?: () => void;
}

export function TermsOfServiceDialog({ 
  open, 
  onOpenChange, 
  onAccepted 
}: TermsOfServiceDialogProps) {
  const { toast } = useToast();

  const handlePrintTerms = () => {
    const documentContent = document.getElementById('terms-content')?.innerHTML || '';
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Distinkt.co Terms of Service</title>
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
              <h1>Distinkt.co Terms of Service</h1>
              <div>${documentContent}</div>
              <div class="no-print" style="text-align: center; margin-top: 30px;">
                <button onclick="window.print()">Print Terms</button>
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

  const handleDownloadTerms = () => {
    const documentContent = document.getElementById('terms-content')?.innerHTML || '';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Distinkt.co Terms of Service</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; margin: 20px; max-width: 800px; }
            h1 { text-align: center; margin-bottom: 30px; }
            h2, h3, h4, h5 { margin-top: 20px; margin-bottom: 10px; }
            p { margin-bottom: 10px; }
            ul { margin-left: 20px; }
          </style>
        </head>
        <body>
          <h1>Distinkt.co Terms of Service</h1>
          <div>${documentContent}</div>
        </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Distinkt_Terms_of_Service.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    try {
      toast({
        title: "Download Started",
        description: "The Terms of Service has been downloaded to your device.",
      });
    } catch (error) {
      toast({
        title: "Download Error",
        description: "There was an issue downloading the terms.",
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
          <DialogTitle>Distinkt.co Terms of Service</DialogTitle>
          <DialogDescription>
            Please read our Terms of Service carefully. These terms govern your use of the Distinkt.co platform.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="h-[500px] rounded-md border p-4">
          <div id="terms-content">
            <div className="text-center mb-6">
              <p className="text-sm text-gray-600"><strong>Last Updated: June 7, 2025</strong></p>
              <p className="text-sm font-medium text-amber-700 bg-amber-50 p-2 rounded mt-2">
                <strong>IMPORTANT NOTICE FOR INTERNATIONAL USERS:</strong> This Platform is operated from the United States and governed by US law. By using this Platform from outside the US, you accept US jurisdiction and waive claims under your local laws. See Section 12.7 for details.
              </p>
            </div>

            <p className="mb-4">Welcome to Distinkt.co ("we," "us," "our," "Distinkt.co"), an AI-powered platform that connects creative professionals ("Talent") including directors, photographers, editors, and other creative professionals with clients ("Clients") such as agencies, brands, and production companies. These Terms of Service ("Terms") govern your access to and use of Distinkt.co's website, applications, and services (collectively, the "Platform").</p>

            <p className="mb-6 font-semibold text-red-700 bg-red-50 p-3 rounded">
              <strong>PLEASE READ THESE TERMS CAREFULLY BEFORE USING THE PLATFORM. BY ACCESSING OR USING THE PLATFORM, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THESE TERMS. IF YOU DO NOT AGREE TO THESE TERMS, YOU MAY NOT ACCESS OR USE THE PLATFORM.</strong>
            </p>

            <h2 className="text-xl font-bold mt-6 mb-3">1. ACCOUNT REGISTRATION AND ELIGIBILITY</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">1.1 Account Creation</h3>
            <p className="mb-4">To access certain features of the Platform, you must register for an account. You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">1.2 Eligibility</h3>
            <p className="mb-4">You must be at least 18 years old and able to form legally binding contracts to use the Platform. By using the Platform, you represent and warrant that you meet these requirements.</p>
            <p className="mb-4"><strong>Additional Restrictions:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>You must not be located in a US-embargoed country or be on any US prohibited parties list</li>
              <li>You must not be accessing the Platform from jurisdictions where such access is illegal</li>
              <li>You must have the legal right to share any content you upload under both US law and your local law</li>
              <li>Corporate users must be validly formed entities in good standing</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">1.3 Account Security</h3>
            <p className="mb-4">You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">1.4 Account Authorization Required</h3>
            <p className="mb-4 font-semibold text-amber-700 bg-amber-50 p-3 rounded">
              <strong>Creating an account does not guarantee access to Platform services.</strong> All accounts must be authorized by Distinkt.co before accessing Platform features beyond basic browsing. We maintain sole discretion to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Approve or deny account authorization</li>
              <li>Set different authorization levels for different users</li>
              <li>Revoke authorization at any time</li>
              <li>Require additional verification or information before granting authorization</li>
            </ul>
            <p className="mb-4">You acknowledge that:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Account registration is only the first step</li>
              <li>Full Platform access requires our explicit authorization</li>
              <li>We may maintain a waitlist or selective approval process</li>
              <li>Authorization decisions are final and at our sole discretion</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">2. PLATFORM SERVICES</h2>
            
            <p className="mb-4 font-medium text-blue-700 bg-blue-50 p-3 rounded">
              <strong>Note:</strong> All Platform services beyond basic browsing require account authorization from Distinkt.co. Account creation alone does not grant access to these features.
            </p>

            <h3 className="text-lg font-semibold mt-4 mb-2">2.1 For Talent</h3>
            <p className="mb-4">Approved Talent may access features including:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Professional profile creation and maintenance</li>
              <li>Portfolio showcase capabilities</li>
              <li>Project matching and recommendations</li>
              <li>Communication tools with potential Clients</li>
              <li>Proposal and treatment submission systems</li>
            </ul>
            <p className="mb-4"><strong>Important:</strong> Talent must sign a separate Talent Agency Agreement to participate in project opportunities and receive Platform benefits.</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">2.2 For Clients</h3>
            <p className="mb-4">Approved Clients may access features including:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Project brief creation and posting</li>
              <li>Talent search and discovery tools</li>
              <li>AI-powered Talent recommendations</li>
              <li>Portfolio and proposal review systems</li>
              <li>Communication tools with Talent</li>
            </ul>
            <p className="mb-4"><strong>Important:</strong> Clients must sign a separate Client Agreement to post projects and engage Talent through the Platform.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">3. ACCEPTABLE USE POLICY</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">3.1 Prohibited Conduct</h3>
            <p className="mb-4">You agree not to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Violate any applicable laws or regulations</li>
              <li>Infringe on others' intellectual property rights</li>
              <li>Submit false or misleading information</li>
              <li>Harass, abuse, or harm other users</li>
              <li>Attempt to circumvent Platform fees or processes</li>
              <li>Use automated systems to access the Platform without permission</li>
              <li>Interfere with Platform security or functionality</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">3.2 International Compliance</h3>
            <p className="mb-4">If you access the Platform from outside the United States, you:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Are solely responsible for compliance with local laws</li>
              <li>Will not hold us liable for any local law violations</li>
              <li>Indemnify us for any claims arising from your local law violations</li>
              <li>Will not use the Platform for any purpose illegal in your jurisdiction</li>
              <li>Acknowledge we have not reviewed or approved the Platform for use in your location</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">4. FEES AND PAYMENTS</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">4.1 Platform Access</h3>
            <p className="mb-4">Basic Platform access may be free, but certain features may require payment or be subject to commission structures.</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">4.2 Commission Structure</h3>
            <p className="mb-4">Talent and Clients engaging in commercial transactions through the Platform are subject to commission terms outlined in their respective agreements (Talent Agency Agreement or Client Agreement).</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">4.3 Currency and International Payments</h3>
            <ul className="list-disc pl-6 mb-4">
              <li>All transactions are in US Dollars unless explicitly stated otherwise</li>
              <li>You are responsible for any currency conversion fees</li>
              <li>You are responsible for any international transaction fees</li>
              <li>We are not responsible for exchange rate fluctuations</li>
              <li>International users must ensure payments comply with their local laws</li>
              <li>We may restrict payment methods based on your location</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">5. PRIVACY AND DATA USAGE</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">5.1 AI Processing</h3>
            <p className="mb-4">You acknowledge that Platform content may be processed by AI systems to:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>Improve Talent-Client matching</li>
              <li>Enhance search and recommendation features</li>
              <li>Optimize Platform functionality</li>
              <li>Generate anonymized insights for service improvement</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">5.2 International Data Protection</h3>
            <p className="mb-4"><strong>For users subject to GDPR or other non-US data protection laws:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>You explicitly consent to data transfer to the United States</li>
              <li>You acknowledge the US may not provide equivalent data protection</li>
              <li>You waive any claims under GDPR or local data protection laws beyond what US law provides</li>
              <li>Our Privacy Policy provides information about data rights, but enforcement is limited to US law</li>
              <li>By using the Platform, you agree that any data protection claims must be brought in US courts</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">6. DISCLAIMERS</h2>
            
            <p className="mb-4">We strive for continuous availability but don't guarantee uninterrupted access. The Platform is provided "as is" and "as available." We don't guarantee the quality, safety, or legality of user interactions or project outcomes. Users are responsible for evaluating other users and opportunities.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">7. LIMITATION OF LIABILITY</h2>
            
            <p className="mb-4">To the maximum extent permitted by law:</p>
            <ul className="list-disc pl-6 mb-4">
              <li>We're not liable for indirect, incidental, special, or consequential damages</li>
              <li>Our total liability is limited to the greater of $100 or amounts paid by you to us in the past 12 months</li>
              <li>These limitations apply regardless of legal theory</li>
            </ul>

            <h2 className="text-xl font-bold mt-6 mb-3">8. DISPUTE RESOLUTION</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">8.1 Mandatory Arbitration</h3>
            <p className="mb-4 font-semibold text-red-700 bg-red-50 p-3 rounded">
              <strong>All disputes must be resolved through binding arbitration in Los Angeles, California, USA:</strong>
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Arbitration will be conducted by JAMS under its Comprehensive Arbitration Rules</li>
              <li>Arbitration will be in English</li>
              <li>US law applies regardless of conflict of law principles</li>
              <li>The arbitrator cannot award relief beyond what these Terms allow</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">8.2 International Arbitration</h3>
            <p className="mb-4"><strong>For users outside the United States:</strong></p>
            <ul className="list-disc pl-6 mb-4">
              <li>You waive any right to bring claims in your home country</li>
              <li>You consent to online/remote arbitration proceedings</li>
              <li>You agree to pay your own costs for participating in US arbitration</li>
              <li>Any arbitration award is final and binding worldwide</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">8.3 Limited Time to Bring Claims</h3>
            <p className="mb-4">Any claim must be brought within one (1) year of when it arose, or it is permanently barred.</p>

            <h2 className="text-xl font-bold mt-6 mb-3">9. GENERAL TERMS</h2>
            
            <h3 className="text-lg font-semibold mt-4 mb-2">9.1 Governing Law</h3>
            <p className="mb-4">These Terms are governed by California law, excluding conflict of law principles.</p>

            <h3 className="text-lg font-semibold mt-4 mb-2">9.2 Jurisdiction and International Users</h3>
            <p className="mb-4 font-semibold text-red-700 bg-red-50 p-3 rounded">
              <strong>By using the Platform from outside the United States, you:</strong>
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Consent to exclusive jurisdiction of courts in Los Angeles, California, USA</li>
              <li>Waive any claims under your local consumer protection, data protection, or other laws</li>
              <li>Acknowledge that your use is governed solely by US law</li>
              <li>Accept that we make no representations that the Platform is appropriate or legal in your jurisdiction</li>
              <li>Agree not to use the Platform if doing so violates your local laws</li>
            </ul>

            <h3 className="text-lg font-semibold mt-4 mb-2">9.3 Contact Information</h3>
            <p className="mb-4">For questions about these Terms:</p>
            <div className="bg-gray-50 p-4 rounded mb-4">
              <p><strong>Distinkt.co</strong><br />
              Los Angeles, CA, USA<br />
              Email: legal@distinkt.co<br />
              Phone: (310) 555-1234</p>
              <p className="mt-2">For support issues: support@distinkt.co</p>
              <p>For notices regarding profile removal or data correction: privacy@distinkt.co</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 p-4 rounded mt-6">
              <p className="font-semibold text-center">
                <strong>By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.</strong>
              </p>
            </div>
          </div>
        </ScrollArea>
        
        <DialogFooter>
          <div className="flex justify-between w-full">
            <div>
              <Button variant="outline" size="sm" className="mr-2" onClick={handlePrintTerms}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownloadTerms}>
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
                  Accept Terms
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}