import React from "react";
import PageContainer from "@/components/layout/page-container";

export default function TermsPage() {
  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  return (
    <PageContainer>
      {/* Page title will be handled by PageContainer */}
      
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex justify-end mb-4">
          <button 
            onClick={() => window.print()} 
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5 4v3H4a2 2 0 00-2 2v3a2 2 0 002 2h1v2a2 2 0 002 2h6a2 2 0 002-2v-2h1a2 2 0 002-2V9a2 2 0 00-2-2h-1V4a2 2 0 00-2-2H7a2 2 0 00-2 2zm8 0H7v3h6V4zm0 8H7v4h6v-4z" clipRule="evenodd" />
            </svg>
            Print
          </button>
        </div>
        <div className="prose prose-zinc dark:prose-invert max-w-none print:prose-sm">
          <h1 className="text-4xl font-bold mb-6">TERMS OF SERVICE</h1>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">DISTINKT.CO PLATFORM TERMS AND CONDITIONS</h2>
          
          <p className="text-gray-500 dark:text-gray-400 mb-6">Last Updated: {currentDate}</p>
          
          <p className="mb-6">
            Welcome to Distinkt.co ("we," "us," "our," "Distinkt.co"), an AI-powered platform that connects commercial directors ("Directors") with clients ("Clients") such as agencies, brands, and production companies. These Terms of Service ("Terms") govern your access to and use of Distinkt.co's website, applications, and services (collectively, the "Platform").
          </p>
          
          <p className="font-bold mb-6">
            PLEASE READ THESE TERMS CAREFULLY BEFORE USING THE PLATFORM. BY ACCESSING OR USING THE PLATFORM, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THESE TERMS. IF YOU DO NOT AGREE TO THESE TERMS, YOU MAY NOT ACCESS OR USE THE PLATFORM.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">1. ACCOUNT REGISTRATION AND ELIGIBILITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.1 Account Creation</h3>
          <p className="mb-4">
            To access certain features of the Platform, you must register for an account. You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.2 Eligibility</h3>
          <p className="mb-4">
            You must be at least 18 years old and able to form legally binding contracts to use the Platform. By using the Platform, you represent and warrant that you meet these requirements.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.3 Account Security</h3>
          <p className="mb-4">
            You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">2. PLATFORM SERVICES</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.1 Director Services</h3>
          <p className="mb-4">
            If you register as a Director, you may:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Create and maintain a professional profile</li>
            <li>Upload and showcase your portfolio and credentials</li>
            <li>Apply tags to describe your work and expertise</li>
            <li>Receive invitations to pitch for Client projects</li>
            <li>Submit treatments and proposals for Client consideration</li>
            <li>Communicate with Clients through the Platform</li>
          </ul>
          <p className="mb-4">
            Directors must sign a separate Director Agreement that will govern their specific relationship with Distinkt.co and outline additional terms regarding project participation, compensation, and representation.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.2 Client Services</h3>
          <p className="mb-4">
            If you register as a Client, you may:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Create and submit project briefs</li>
            <li>Review Director profiles and portfolios</li>
            <li>Receive AI-matched and curated Director recommendations</li>
            <li>Create shortlists of potential Directors</li>
            <li>Review Director treatments and proposals</li>
            <li>Select Directors for your projects</li>
            <li>Communicate with Directors through the Platform</li>
          </ul>
          <p className="mb-4">
            Clients must sign a separate Client Agreement that will govern their specific relationship with Distinkt.co and outline additional terms regarding project postings, director selection, and payment obligations.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.3 Separate Agreements Required</h3>
          <p className="mb-4">
            You acknowledge and understand that these Terms of Service constitute the general terms for Platform access and usage. However, to actively participate in the Platform's core services (posting projects as a Client or being considered for projects as a Director), you must review and sign the separate agreements applicable to your user type. These separate agreements contain specific provisions related to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Project engagement terms</li>
            <li>Payment and commission structures</li>
            <li>Intellectual property rights for produced content</li>
            <li>Confidentiality requirements for specific projects</li>
            <li>Service level expectations</li>
            <li>Dispute resolution for project-specific issues</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.4 Agency</h3>
          <p className="mb-4">
            You acknowledge and agree that Distinkt.co acts solely as an intermediary between Directors and Clients. We do not guarantee the quality, safety, or legality of any Director's work or any Client's project. Distinkt.co is not a party to any agreement between Directors and Clients, nor are we an agent, representative, or employer of either party.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">3. DATA USAGE AND AI PROCESSING</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.1 Data Collection and Processing</h3>
          <p className="mb-4">
            By using the Platform, you acknowledge and agree that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>We collect and process personal and professional information you provide, including but not limited to your identity, contact information, portfolio materials, project briefs, and communications.</li>
            <li>Information you share on the Platform may be processed by artificial intelligence systems for the purpose of matching Directors with Client projects and improving our services.</li>
            <li>The data you provide will be used for AI training purposes to enhance our matching algorithms and Platform functionality.</li>
            <li>Your information may be analyzed to generate insights about industry trends, creative preferences, and market conditions.</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.2 AI Training and Improvement</h3>
          <p className="mb-4">
            You expressly grant Distinkt.co permission to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Use your portfolio materials, project briefs, and other content for training our AI systems</li>
            <li>Analyze your usage patterns to improve Platform functionality</li>
            <li>Develop and enhance the accuracy of our matching algorithms based on your interactions and feedback</li>
            <li>Generate anonymized data sets for research and development purposes</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">4. CONTENT AND INTELLECTUAL PROPERTY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.1 Your Content</h3>
          <p className="mb-4">
            You retain all rights to the content you upload, share, or create on the Platform ("Your Content"). By uploading or sharing Your Content, you grant Distinkt.co a worldwide, non-exclusive, royalty-free license to use, reproduce, modify, distribute, and display Your Content for the purposes of:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Operating and improving the Platform</li>
            <li>Marketing your services to potential Clients</li>
            <li>Training and enhancing our AI systems</li>
            <li>Creating curated Director recommendations</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.2 Marketing and Promotion</h3>
          <p className="mb-4">
            You grant Distinkt.co permission to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Feature your profile and portfolio materials in search results</li>
            <li>Share your work with potential Clients as part of our curation service</li>
            <li>Include your information in marketing campaigns to promote the Platform</li>
            <li>Analyze and categorize your work to optimize matching capabilities</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.3 Platform Content</h3>
          <p className="mb-4">
            All content provided by Distinkt.co, including but not limited to text, graphics, logos, icons, images, audio clips, digital downloads, and software, is the property of Distinkt.co or its content suppliers and is protected by international copyright, trademark, and other intellectual property laws.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">5. ACCOUNT TERMINATION AND DATA RETENTION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.1 Voluntary Termination</h3>
          <p className="mb-4">
            You may request to terminate your account at any time by submitting a request through our contact form. Upon receiving your termination request:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>If you have not completed any projects through the Platform, we will deactivate your account and cease marketing your services.</li>
            <li>If you have completed one or more projects through the Platform, we will mark your account as inactive and cease marketing your services, but we will retain your records for legal, financial, and business purposes.</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.2 Data Retention After Termination</h3>
          <p className="mb-4">
            You acknowledge and agree that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>We cannot delete records of completed projects due to legal, tax, and business requirements.</li>
            <li>Information about your completed projects will be retained in our systems even after account termination.</li>
            <li>We may continue to use anonymized data derived from your account for AI training purposes even after termination.</li>
            <li>Copies of your content that have been shared with other users may remain accessible to those users.</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.3 Involuntary Termination</h3>
          <p className="mb-4">
            We reserve the right to suspend or terminate your account at any time for any reason, including but not limited to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Violation of these Terms</li>
            <li>Engaging in fraudulent or illegal activities</li>
            <li>Providing false or misleading information</li>
            <li>Failing to maintain professional standards</li>
            <li>Receiving consistent negative feedback</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">6. FEES AND PAYMENT</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.1 Commission Structure</h3>
          <p className="mb-4">
            Distinkt.co charges a commission on projects facilitated through the Platform. The specific commission rates will be disclosed before you enter into any project agreement.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.2 Payment Processing</h3>
          <p className="mb-4">
            We use third-party payment processors to facilitate payments between Directors and Clients. You agree to comply with the terms and conditions of these payment processors.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.3 Taxes</h3>
          <p className="mb-4">
            You are responsible for paying all taxes associated with your use of the Platform. Directors are considered independent contractors, and Distinkt.co does not withhold taxes on their behalf.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">7. CONFIDENTIALITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.1 Confidential Information</h3>
          <p className="mb-4">
            You may receive confidential information from other users, including project briefs, creative concepts, business strategies, and personal information. You agree to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Maintain the confidentiality of such information</li>
            <li>Use confidential information only for purposes related to the Platform</li>
            <li>Not disclose confidential information to third parties without express permission</li>
            <li>Implement reasonable measures to protect confidential information</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.2 Distinkt.co Confidentiality</h3>
          <p className="mb-4">
            We will protect the confidentiality of your information in accordance with our Privacy Policy. However, you acknowledge that we may share your information with:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Clients seeking Directors with your qualifications</li>
            <li>Directors who match a Client's project requirements</li>
            <li>Our staff for curation and matching purposes</li>
            <li>Our AI systems for processing and training purposes</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">8. PROHIBITED ACTIVITIES</h2>
          
          <p className="mb-4">
            You agree not to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Violate any applicable laws or regulations</li>
            <li>Infringe on the intellectual property rights of others</li>
            <li>Harass, abuse, or harm other users</li>
            <li>Impersonate any person or entity</li>
            <li>Upload viruses or malicious code</li>
            <li>Attempt to gain unauthorized access to the Platform</li>
            <li>Use the Platform for any illegal or unauthorized purpose</li>
            <li>Interfere with the proper functioning of the Platform</li>
            <li>Engage in false advertising or misrepresentation of your services or qualifications</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">9. DISCLAIMERS AND LIMITATIONS OF LIABILITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.1 Disclaimer of Warranties</h3>
          <p className="mb-4 uppercase">
            The Platform is provided "as is" and "as available" without warranties of any kind, either express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, and non-infringement.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.2 Limitation of Liability</h3>
          <p className="mb-4 uppercase">
            To the maximum extent permitted by law, Distinkt.co shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses, resulting from:
          </p>
          <ul className="list-disc pl-6 mb-4 uppercase">
            <li>Your access to or use of or inability to access or use the Platform</li>
            <li>Any conduct or content of any third party on the Platform</li>
            <li>Any content obtained from the Platform</li>
            <li>Unauthorized access, use, or alteration of your transmissions or content</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">9.3 Director-Client Disputes</h3>
          <p className="mb-4">
            Distinkt.co is not responsible for disputes between Directors and Clients. You release Distinkt.co from any claims, demands, and damages arising out of disputes with other users.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">10. INDEMNIFICATION</h2>
          
          <p className="mb-4">
            You agree to indemnify, defend, and hold harmless Distinkt.co and its officers, directors, employees, agents, and affiliates from and against any claims, liabilities, damages, losses, and expenses, including, without limitation, reasonable legal and accounting fees, arising out of or in any way connected with:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your access to or use of the Platform</li>
            <li>Your violation of these Terms</li>
            <li>Your violation of any third-party right</li>
            <li>Your conduct in connection with the Platform</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">11. MODIFICATIONS TO TERMS</h2>
          
          <p className="mb-4">
            We may modify these Terms at any time by posting the revised Terms on the Platform. Your continued use of the Platform after the posting of revised Terms constitutes your acceptance of such changes.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">12. GOVERNING LAW AND DISPUTE RESOLUTION</h2>
          
          <p className="mb-4">
            These Terms shall be governed by and construed in accordance with the laws of the State of California, without regard to its conflict of law provisions.
          </p>
          
          <p className="mb-4">
            Any dispute arising from or relating to these Terms or the Platform shall be resolved through binding arbitration in accordance with the rules of the American Arbitration Association in Los Angeles, CA, USA. The arbitration shall be conducted in English, and judgment on the award rendered by the arbitrator(s) may be entered in any court having jurisdiction thereof.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">13. MISCELLANEOUS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.1 Entire Agreement</h3>
          <p className="mb-4">
            These Terms constitute the entire agreement between you and Distinkt.co regarding the Platform and supersede all prior agreements and understandings.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.2 Severability</h3>
          <p className="mb-4">
            If any provision of these Terms is found to be unenforceable or invalid, that provision shall be limited or eliminated to the minimum extent necessary so that these Terms shall otherwise remain in full force and effect.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.3 Waiver</h3>
          <p className="mb-4">
            No waiver of any term of these Terms shall be deemed a further or continuing waiver of such term or any other term, and Distinkt.co's failure to assert any right or provision under these Terms shall not constitute a waiver of such right or provision.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.4 Assignment</h3>
          <p className="mb-4">
            You may not assign or transfer these Terms or your rights under these Terms, in whole or in part, by operation of law or otherwise, without our prior written consent. We may assign these Terms at any time without notice or consent.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.5 Contact Information</h3>
          <p className="mb-4">
            If you have any questions about these Terms, please contact us at:
          </p>
          <div className="mb-4 pl-4 border-l-4 border-slate-200 dark:border-slate-700">
            <p>Distinkt.co</p>
            <p>Los Angeles, CA, USA</p>
            <p>info@distinkt.co</p>
            <p>(310) 555-1234</p>
          </div>
          
          <p className="font-semibold mt-8 mb-4">
            By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}