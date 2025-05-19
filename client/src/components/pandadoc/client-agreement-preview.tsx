import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClientAgreementPreviewProps {
  onAgree?: () => void;
  onClose?: () => void;
  showActions?: boolean;
}

const ClientAgreementPreview: React.FC<ClientAgreementPreviewProps> = ({ 
  onAgree, 
  onClose,
  showActions = true
}) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Use the static agreement content for now
  useEffect(() => {
    const fetchAgreement = async () => {
      try {
        setLoading(true);
        
        // For development, we'll use the hardcoded content since the static file may not be accessible
        // In production, this would be fetched from an API endpoint or static file
        const agreementContent = `# CLIENT AGREEMENT

This Client Agreement (the "Agreement") is entered into between Distinkt.co, a talent agency with its principal place of business in Los Angeles, California ("Agency"), and the undersigned Client ("Client").

## 1. DEFINITIONS

For purposes of this Agreement, the following terms shall have the meanings set forth below:

### 1.1 "Platform"
Means the Distinkt.co website, mobile application, and all related digital services, tools, and technologies used to connect Clients with Directors.

### 1.2 "Director"
Means any individual professional director registered on the Platform who provides creative direction services including but not limited to video production, advertising campaigns, commercials, and other multimedia content.

### 1.3 "Platform Engagements"
Means any work engagement, project, or assignment with a Director that is initially introduced, sourced, or facilitated through the Platform, regardless of where the final contract negotiations occur or where the work is ultimately performed.

### 1.4 "Follow-on Work"
Means any additional projects, contract extensions, related assignments, or subsequent engagements with the same Director that arise from or are related to an initial Platform Engagement, including but not limited to additional campaigns, sequels, or expanded project scope.

### 1.5 "Material Breach"
Means a violation of this Agreement that substantially affects the benefits that either party expected to receive, including but not limited to failure to pay fees, circumventing the Platform to avoid Agency fees, engaging in conduct that damages the other party's reputation, or violating confidentiality obligations.

### 1.6 "Confidential Information"
Means all non-public, proprietary information disclosed by Agency or Directors, including but not limited to director portfolios, contact information, creative concepts, business strategies, platform technology, and any other information marked as confidential or that would reasonably be considered confidential.

### 1.7 "Project Fee"
Means all forms of compensation paid for a Platform Engagement, including but not limited to director fees, production costs managed through the Platform, licensing fees, and any other monetary consideration related to the engagement.

## 2. AGENCY SERVICES

### 2.1 Services Provided
Agency agrees to provide the following services to Client:

a) AI-powered matching system that analyzes project briefs to identify suitable Directors
b) Curate and present qualified Directors based on Client's project requirements
c) Facilitate introductions between Client and potential Directors
d) Provide access to Director portfolios, reels, and previous work samples
e) Assist with project scoping and requirements definition
f) Support contract negotiations between Client and Director when requested
g) Provide administrative support for contracting and payment processing
h) Offer project management tools and communications systems
i) Provide portfolio management capabilities for ongoing relationship tracking
j) Offer consultation on creative direction and industry best practices

*Important Note: Agency operates exclusively as a talent agency and platform for connecting Clients with Directors. Agency is NOT a production company and does not provide production services, equipment, insurance, or assume any responsibility for the actual production process, safety, or logistics of any project.*

### 2.2 Platform Access
Agency will provide Client with access to the Platform, allowing Client to:

a) Create and maintain a company profile
b) Post project briefs and requirements
c) Browse Director portfolios and capabilities
d) Send project invitations to Directors
e) Review Director treatments and proposals
f) Communicate with potential Directors through the Platform
g) Manage ongoing projects and deliverables

### 2.3 Director Vetting
Agency represents that all Directors on the Platform have been vetted for:

a) Professional experience and portfolio quality
b) Industry reputation and references
c) Technical capabilities and equipment access
d) Availability and reliability
e) Legal compliance and proper documentation

## 3. CLIENT OBLIGATIONS

### 3.1 Project Information
Client agrees to provide:

a) Clear and accurate project briefs and requirements
b) Timely responses to Director proposals and communications
c) Necessary project materials, assets, and approvals
d) Feedback and direction throughout the creative process
e) Final approval or rejection decisions within agreed timeframes

### 3.2 Professional Conduct
Client agrees to:

a) Maintain professional standards in all interactions with Directors
b) Respect Director's creative process and intellectual property rights
c) Not engage in discriminatory practices in Director selection
d) Provide constructive feedback in a professional manner
e) Honor all commitments made to Directors through the Platform

### 3.3 Platform Communication
Client agrees to:

a) Conduct all initial project communications through the Platform to ensure proper documentation and protection for all parties
b) Use the Platform's messaging and project management tools for transparency and record-keeping
c) May transition to direct communication with Directors after initial engagement, but must notify Agency of any material changes to project scope or terms

### 3.4 Platform Usage and Conduct
Client agrees to:

a) Use the Platform solely for legitimate commercial business purposes
b) Maintain current and accurate account information
c) Not attempt to circumvent the Platform to avoid Agency fees
d) Report any technical issues or disputes promptly to Agency
e) Not share Platform access credentials with unauthorized parties

### 3.5 Prohibited Conduct
Client expressly agrees not to:

a) Upload or transmit any content that infringes upon intellectual property rights
b) Use the service for any illegal purpose or fraudulent activity
c) Impersonate any person, entity, or Director
d) Interfere with, disrupt, or attempt to reverse engineer the Platform
e) Attempt to gain unauthorized access to any portion of the Platform or other user accounts
f) Engage in any conduct that could damage Agency's reputation or business relationships
g) Harass, abuse, or discriminate against Directors or other Platform users

## 4. PAYMENT TERMS

### 4.1 Payment Structure
For all Platform Engagements:

a) Client will pay the full Project Fee to Agency
b) Agency will deduct its service fee and remit payment to the Director
c) All payments shall be processed through Agency's designated payment systems
d) Agency will provide detailed invoicing and payment tracking

### 4.2 Service Fees
Client acknowledges that Agency's service fee is included in the total Project Fee quoted to Client. The specific fee structure will be disclosed during the project matching process and confirmed before engagement.

### 4.3 Payment Schedule
Unless otherwise agreed in writing:

a) Payment for Director's fee is due in full before physical production begins
b) Agency will invoice Client upon Director selection and contract finalization
c) Payment must be received and processed before Director commences work
d) For production costs and additional expenses, separate payment terms may apply
e) For projects exceeding 60 days, Agency may request milestone payments for extended engagements
f) Late payments may incur a service charge of 1.5% per month and may result in project suspension

### 4.4 Additional Costs and Production Responsibilities
Client acknowledges and agrees that:

a) Agency is a talent agency, not a production company
b) Client is solely responsible for all production-related matters including but not limited to:
  - Production insurance and liability coverage
  - Equipment rental and technical support
  - Location permits and releases
  - Crew hiring (beyond the Director)
  - Safety protocols and risk management
  - Travel and accommodation arrangements
  - Any third-party licensing or location fees
  - Applicable taxes not included in the Director's fee
c) Agency assumes no responsibility or liability for production logistics, insurance, or safety

## 5. INTELLECTUAL PROPERTY

### 5.1 Work Product Ownership
Unless otherwise agreed in the specific engagement contract:

a) Client will own all rights to the final delivered work product
b) Director retains rights to use the work for portfolio and promotional purposes
c) Agency may use project information for case studies and marketing materials with Client's consent

### 5.2 Pre-Existing Materials
Client warrants that any materials provided to Directors:

a) Do not infringe on third-party intellectual property rights
b) Are properly licensed for the intended use
c) Include appropriate usage rights for the Director's work

### 5.3 Derivative Works
Rights to any derivative works or Follow-on Work shall be negotiated separately between Client and Director, with Agency facilitating as needed.

## 6. CONFIDENTIALITY

### 6.1 Mutual Confidentiality
Both parties agree to maintain confidentiality of all proprietary information shared during the engagement, including:

a) Project concepts and creative briefs
b) Business strategies and marketing plans
c) Financial information and budgets
d) Director capabilities and availability
e) Platform technology and processes

### 6.2 Non-Disclosure
Neither party shall disclose Confidential Information to third parties without prior written consent, except as required by law or court order.

### 6.3 Director Confidentiality
Agency will ensure that Directors agree to appropriate confidentiality terms for each engagement.

## 7. REPRESENTATIONS AND WARRANTIES

### 7.1 Client Representations
Client represents and warrants that:

a) Client has the legal authority to enter into this Agreement
b) All project information and materials provided are accurate
c) Client has the right to license any materials provided to Directors
d) Client will comply with all applicable laws and regulations
e) Client has adequate budget and authority to complete proposed engagements

### 7.2 Agency Representations
Agency represents and warrants that:

a) Agency is properly licensed to operate as a talent agency
b) All Directors have been properly vetted and are in good standing
c) Agency will use commercially reasonable efforts to match suitable Directors
d) Agency will comply with all applicable laws and industry regulations

## 8. LIMITATION OF LIABILITY

### 8.1 No Guarantee of Results
Agency does not guarantee:

a) That any particular Director will be available for engagement
b) The creative outcome or commercial success of any project
c) That all project deadlines will be met (subject to Director performance)
d) That no creative differences will arise during the project

### 8.2 Production Disclaimer
Client explicitly acknowledges that:

a) Agency is not a production company and provides no production services
b) Agency assumes no responsibility for production logistics, equipment, crew, locations, or safety
c) Client is solely responsible for securing all necessary production insurance
d) Agency is not liable for any production-related incidents, delays, or issues
e) All production risks and liabilities rest exclusively with Client and/or Director as independent contractors

### 8.3 Limitation of Damages
Neither party shall be liable for indirect, incidental, special, exemplary, or consequential damages, including but not limited to lost profits, even if advised of the possibility of such damages.

### 8.4 Cap on Liability
Agency's total liability under this Agreement shall not exceed the amount of fees actually received by Agency from Client for the specific engagement giving rise to the claim.

### 8.5 Creative Industry Acknowledgments
Client acknowledges that creative projects involve subjective elements and that Agency's liability is limited to the matching and introduction services provided, not the creative outcomes achieved.

## 9. TERM AND TERMINATION

### 9.1 Term
This Agreement shall remain in effect until terminated by either party in accordance with these terms.

### 9.2 Termination by Client
Client may terminate this Agreement with thirty (30) days' written notice. Termination shall not affect ongoing Platform Engagements or payment obligations.

### 9.3 Termination by Agency
Agency may terminate this Agreement:

a) With thirty (30) days' written notice
b) Immediately for Material Breach by Client
c) Immediately for non-payment after appropriate notice
d) Immediately if Client engages in conduct damaging to Agency's reputation

### 9.4 Post-Termination
Following termination:

a) All ongoing Platform Engagements shall continue under existing terms
b) Payment obligations for completed work remain in effect
c) Confidentiality obligations survive termination
d) Platform access will be revoked within five (5) business days

## 10. DISPUTE RESOLUTION

### 10.1 Informal Resolution
The parties shall attempt to resolve disputes through good faith negotiation before pursuing formal procedures.

### 10.2 Mediation
If informal resolution fails, disputes shall be submitted to mediation before resorting to arbitration or litigation.

### 10.3 Arbitration
For claims under $250,000, parties agree to binding arbitration through the American Arbitration Association under Commercial Arbitration Rules.

### 10.4 JAMS Arbitration
For claims of $250,000 or more, arbitration shall be administered by JAMS under its Comprehensive Arbitration Rules.

### 10.5 Location and Costs
Arbitration shall take place in Los Angeles, California. The prevailing party shall recover reasonable attorneys' fees and costs.

## 11. GENERAL PROVISIONS

### 11.1 Governing Law
This Agreement is governed by California law without regard to conflict of law principles.

### 11.2 Entire Agreement
This Agreement constitutes the complete understanding between parties and supersedes all prior agreements.

### 11.3 Modification
Modifications must be in writing and signed by both parties.

### 11.4 Assignment
Client may not assign this Agreement without Agency's written consent. Agency may assign to successors in interest.

### 11.5 Severability
Invalid provisions shall not affect the enforceability of remaining terms.

### 11.6 Independent Contractor
Directors engaged through the Platform are independent contractors, not employees of Client or Agency.

### 11.7 Force Majeure
Neither party shall be liable for any failure or delay in performance due to circumstances beyond their reasonable control, including but not limited to acts of God, natural disasters, pandemic, war, terrorism, riots, embargoes, or strikes.

By clicking "I Accept", you acknowledge that you have read, understood, and agree to be bound by all terms and conditions of this Agreement.`;
        
        setContent(agreementContent);
        setLoading(false);
      } catch (err) {
        console.error('Error loading agreement:', err);
        setError(err instanceof Error ? err.message : 'Failed to load agreement');
        toast({
          title: 'Error',
          description: 'Could not load the client agreement. Please try again later.',
          variant: 'destructive',
        });
        setLoading(false);
      }
    };

    fetchAgreement();
  }, [toast]);

  // Simple markdown renderer
  const renderMarkdown = (markdown: string) => {
    return (
      <div className="prose prose-slate max-w-none dark:prose-invert">
        {markdown.split('\n').map((line, index) => {
          if (line.startsWith('# ')) {
            return <h1 key={index} className="text-2xl font-bold mt-6 mb-4">{line.substring(2)}</h1>;
          } else if (line.startsWith('## ')) {
            return <h2 key={index} className="text-xl font-bold mt-5 mb-3">{line.substring(3)}</h2>;
          } else if (line.startsWith('### ')) {
            return <h3 key={index} className="text-lg font-bold mt-4 mb-2">{line.substring(4)}</h3>;
          } else if (line.startsWith('*') && line.endsWith('*')) {
            return <p key={index} className="italic my-2">{line.substring(1, line.length - 1)}</p>;
          } else if (line.startsWith('a) ') || line.startsWith('b) ') || line.startsWith('c) ') || 
                     line.startsWith('d) ') || line.startsWith('e) ')) {
            return <li key={index} className="ml-8 my-1">{line}</li>;
          } else if (line.trim() === '') {
            return <div key={index} className="h-4"></div>;
          } else {
            return <p key={index} className="my-2">{line}</p>;
          }
        })}
      </div>
    );
  };

  const handleDownload = () => {
    // Create a Blob from the content
    const blob = new Blob([content], { type: 'text/markdown' });
    
    // Create a URL for the Blob
    const url = URL.createObjectURL(blob);
    
    // Create a download link
    const a = document.createElement('a');
    a.href = url;
    a.download = 'client_agreement.md';
    document.body.appendChild(a);
    
    // Trigger the download
    a.click();
    
    // Clean up
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Loading client agreement...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center p-8 border rounded-md bg-destructive/5">
          <p className="text-destructive">{error}</p>
          <Button variant="outline" onClick={onClose} className="mt-4">
            Close
          </Button>
        </div>
      ) : (
        <>
          <Card>
            <CardContent className="p-6 max-h-[60vh] overflow-y-auto">
              {renderMarkdown(content)}
            </CardContent>
          </Card>
          
          {showActions && (
            <div className="flex justify-between items-center">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download Agreement
              </Button>
              <div className="space-x-2">
                {onClose && (
                  <Button variant="outline" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                )}
                {onAgree && (
                  <Button size="sm" onClick={onAgree}>
                    I Accept
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ClientAgreementPreview;