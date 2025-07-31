import React from "react";
import PageContainer from "@/components/layout/page-container";

export default function TermsPage() {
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
          <h1 className="text-4xl font-bold mb-6">DISTINKT.CO PLATFORM TERMS AND CONDITIONS</h1>
          
          <p className="text-gray-500 dark:text-gray-400 mb-6"><strong>Last Updated: January 29, 2025</strong></p>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <p className="font-bold text-yellow-800">
              IMPORTANT NOTICE FOR INTERNATIONAL USERS: This Platform is operated from the United States and governed by US law. By using this Platform from outside the US, you accept US jurisdiction and waive claims under your local laws. See Section 12.7 for details.
            </p>
          </div>
          
          <p className="mb-6">
            Welcome to Distinkt.co ("we," "us," "our," "Distinkt.co"), an AI-powered platform that connects creative professionals ("Talent") including directors, photographers, editors, and other creative professionals with clients ("Clients") such as agencies, brands, and production companies. These Terms of Service ("Terms") govern your access to and use of Distinkt.co's website, applications, and services (collectively, the "Platform").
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
          
          <p className="mb-4"><strong>Additional Restrictions:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>You must not be located in a US-embargoed country or be on any US prohibited parties list</li>
            <li>You must not be accessing the Platform from jurisdictions where such access is illegal</li>
            <li>You must have the legal right to share any content you upload under both US law and your local law</li>
            <li>Corporate users must be validly formed entities in good standing</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.3 Account Security</h3>
          <p className="mb-4">
            You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.4 Account Authorization Required</h3>
          <p className="mb-4">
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
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.5 Application and Approval Process</h3>
          <p className="mb-4">
            Certain Platform features require application and approval. Distinkt.co maintains sole discretion to approve or deny access to these features.
          </p>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">1.5.1 Talent Application Process</h4>
          <p className="mb-4">
            Creative professionals seeking to offer services must submit:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>A complete professional profile</li>
            <li>A comprehensive portfolio demonstrating their expertise</li>
            <li>Relevant professional credentials and experience</li>
          </ul>
          
          <p className="mb-4">
            All Talent applications undergo quality assessment. We evaluate creative skills, production quality, professional experience, and alignment with our platform standards.
          </p>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">1.5.2 Client Application Process</h4>
          <p className="mb-4">
            Clients seeking to post projects must provide:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Valid business information</li>
            <li>Proof of legitimate commercial operations</li>
            <li>Industry references or credentials as requested</li>
          </ul>
          
          <p className="mb-4">
            All Client applications are subject to verification to confirm they represent legitimate businesses seeking creative services.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.6 Approval Discretion</h3>
          <p className="mb-4">
            Distinkt.co maintains absolute discretion regarding all approval decisions. Approval decisions are final, though rejected applicants may reapply after addressing any identified concerns.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">2. PLATFORM SERVICES</h2>
          
          <p className="mb-4">
            <strong>Note:</strong> All Platform services beyond basic browsing require account authorization from Distinkt.co. Account creation alone does not grant access to these features.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.1 For Talent</h3>
          <p className="mb-4">Approved Talent may access features including:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Professional profile creation and maintenance</li>
            <li>Portfolio showcase capabilities</li>
            <li>Project matching and recommendations</li>
            <li>Communication tools with potential Clients</li>
            <li>Proposal and treatment submission systems</li>
          </ul>
          
          <p className="mb-4">
            <strong>Important:</strong> Talent must sign a separate Talent Agency Agreement to participate in project opportunities and receive Platform benefits.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.2 For Clients</h3>
          <p className="mb-4">Approved Clients may access features including:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Project brief creation and posting</li>
            <li>Talent search and discovery tools</li>
            <li>AI-powered Talent recommendations</li>
            <li>Portfolio and proposal review systems</li>
            <li>Communication tools with Talent</li>
          </ul>
          
          <p className="mb-4">
            <strong>Important:</strong> Clients must sign a separate Client Agreement to post projects and engage Talent through the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.3 General Platform Features</h3>
          <p className="mb-4">All users may:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Browse public profiles and portfolios (subject to approval status)</li>
            <li>Access educational resources and industry insights</li>
            <li>Use basic search functionality</li>
            <li>Contact support for assistance</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.4 Separate Agreements Required</h3>
          <p className="mb-4">
            These Terms govern general Platform access. To engage in commercial activities (hiring Talent or being hired as Talent), users must execute applicable agreements:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Talent Agency Agreement:</strong> Required for Talent to receive project opportunities</li>
            <li><strong>Client Agreement:</strong> Required for Clients to post projects and hire Talent</li>
          </ul>
          
          <p className="mb-4">
            These separate agreements contain specific terms regarding payments, commissions, intellectual property, and project-specific obligations.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.5 Platform Role</h3>
          <p className="mb-4">
            Distinkt.co facilitates connections between Talent and Clients. We are not a party to any agreement between Talent and Clients, nor are we an employer, joint venturer, or partner of any user.
          </p>
            <li>Valid business information</li>
            <li>Proof of legitimate commercial operations</li>
            <li>Industry references or credentials</li>
          </ul>
          <p className="mb-4">
            All Client applications are subject to verification to confirm they represent legitimate brands, production companies, or commercial producers. Distinkt.co reserves the right to request additional documentation or information to verify Client legitimacy before granting access to the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">1.5 Approval Discretion</h3>
          <p className="mb-4">
            Distinkt.co maintains absolute discretion regarding all approval decisions. We are under no obligation to provide specific reasons for application denials, though we may provide feedback at our discretion. Approval decisions are final, though rejected applicants may reapply after addressing any identified deficiencies.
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
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.5 Curated Platform</h3>
          <p className="mb-4">
            Distinkt.co operates as a curated platform with selective membership. Our vetting processes ensure that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Directors represent exceptional creative talent with demonstrated professional capabilities</li>
            <li>Clients are verified commercial entities with legitimate project needs</li>
            <li>All Platform participants maintain professional standards that align with our quality requirements</li>
          </ul>
          <p className="mb-4">
            This selective approach enables us to maintain a high-quality experience for all approved users and to facilitate meaningful professional connections between vetted Directors and legitimate Clients.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">3. DATA USAGE AND AI PROCESSING</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.1 Data Collection and Processing</h3>
          <p className="mb-4">
            By using the Platform, you acknowledge and agree that:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>We collect and process personal and professional information you provide, including but not limited to your identity, contact information, portfolio materials, project briefs, and communications</li>
            <li>Information you share on the Platform may be processed by artificial intelligence systems specifically for the purpose of matching Directors with Client projects and improving our employment facilitation services</li>
            <li>The data you provide will be used for AI training purposes exclusively to enhance our matching algorithms and Platform functionality related to job placement</li>
            <li>Your information may be analyzed to generate insights about Director-Client compatibility and project matching optimization</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.2 Limited AI Training Purposes</h3>
          <p className="mb-4">
            You expressly grant Distinkt.co permission to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Use your content for training AI systems specifically related to employment facilitation</li>
            <li>Analyze your usage patterns to improve job-matching functionality</li>
            <li>Develop and enhance the accuracy of our Director-Client matching algorithms</li>
            <li>Generate anonymized data sets for improving employment-related recommendations</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">4. CONTENT RIGHTS ASSIGNMENT FOR EMPLOYMENT FACILITATION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.1 Limited Purpose Assignment by Directors</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.1.1 Scope of Assignment</h4>
          <p className="mb-4">
            In consideration for access to job opportunities and employment facilitation services, each Director hereby assigns to Distinkt.co limited rights to their submitted content <strong>exclusively for the following purposes</strong>:
          </p>
          
          <p className="font-semibold mb-2">A. Employment Facilitation:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Displaying Director profiles to potential Clients</li>
            <li>Matching Directors with suitable projects and opportunities</li>
            <li>Facilitating communication between Directors and Clients</li>
            <li>Showcasing Director work to prospective employers</li>
            <li>Creating curated recommendations for specific projects</li>
          </ul>
          
          <p className="font-semibold mb-2">B. AI Training and System Improvement:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Training machine learning algorithms for improved director-client matching</li>
            <li>Developing automated recommendation systems</li>
            <li>Creating style recognition and categorization models</li>
            <li>Analyzing content patterns to enhance matching accuracy</li>
            <li>Building predictive analytics for project compatibility</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.1.2 Content Covered by Assignment</h4>
          <p className="mb-4">
            The assignment specifically covers:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Portfolio Materials</strong>: Videos, images, reels, and work samples submitted for job-matching purposes</li>
            <li><strong>Professional Information</strong>: Skills, experience, and specializations relevant to employment</li>
            <li><strong>Profile Content</strong>: Professional bio and career-related information</li>
            <li><strong>Project Proposals</strong>: Treatments and pitches submitted for specific opportunities</li>
            <li><strong>Communication Data</strong>: Messages between Directors and Clients for matching optimization</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.1.3 Assigned Rights for Permitted Purposes</h4>
          <p className="mb-4">
            Within the limited scope above, Director assigns:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Rights to display content to Clients seeking Directors</li>
            <li>Rights to process content through AI matching systems</li>
            <li>Rights to analyze content patterns for improved recommendations</li>
            <li>Rights to share relevant portfolio pieces with prospective Clients</li>
            <li>Rights to use content for training AI systems that facilitate employment</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.1.4 Explicit Exclusions</h4>
          <p className="mb-4">
            This assignment does <strong>NOT</strong> include rights for:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>General marketing or advertising unrelated to job-matching</li>
            <li>Commercial licensing of content to third parties</li>
            <li>Use in contexts unrelated to Director employment</li>
            <li>Selling or sublicensing content for non-employment purposes</li>
            <li>Public display beyond what's necessary for job-matching</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.2 Purpose-Limited AI Training</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.2.1 Specific AI Training Uses</h4>
          <p className="mb-4">
            Content may be used to train AI systems specifically for:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Director-Client compatibility assessment</li>
            <li>Automated project matching algorithms</li>
            <li>Style and genre recognition for better job fits</li>
            <li>Workload and availability prediction</li>
            <li>Success rate optimization for Director-Client pairings</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.2.2 AI Training Limitations</h4>
          <p className="mb-4">
            AI training is limited to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Employment-related pattern recognition</li>
            <li>Job-matching algorithm improvement</li>
            <li>Director portfolio optimization suggestions</li>
            <li>Client preference learning for better matches</li>
            <li><strong>NOT for general AI development unrelated to employment</strong></li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.3 Client Project Brief Assignment</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.3.1 Limited Rights for Matching</h4>
          <p className="mb-4">
            Clients assign limited rights to project briefs exclusively for:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Matching appropriate Directors to projects</li>
            <li>Training AI to understand project requirements</li>
            <li>Improving automatic Director recommendations</li>
            <li>Analyzing project patterns for better future matches</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.3.2 Client Brief Protection</h4>
          <p className="mb-4">
            Client content cannot be:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Shared beyond matched Directors</li>
            <li>Used for competitor analysis</li>
            <li>Employed for general marketing</li>
            <li>Developed into separate commercial products</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.4 Value Exchange and Consideration</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.4.1 Specific Benefits Provided</h4>
          <p className="mb-4">
            In exchange for these limited rights, Distinkt.co provides:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Access to exclusive commercial directing opportunities</li>
            <li>AI-powered job matching tailored to Director skills</li>
            <li>Direct connection with potential Clients</li>
            <li>Professional profile hosting for employment purposes</li>
            <li>Enhanced visibility to relevant industry contacts</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.5 Use Limitations and Safeguards</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.5.1 Purpose Binding</h4>
          <p className="mb-4">
            Distinkt.co is legally bound to use assigned content only for:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Employment facilitation between Directors and Clients</li>
            <li>AI improvement specifically related to job-matching</li>
            <li>Communication and interaction facilitation for work opportunities</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.5.2 Prohibition on Other Uses</h4>
          <p className="mb-4">
            Distinkt.co explicitly cannot use assigned content for:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Creating competing commercial products</li>
            <li>General marketing unrelated to job-matching</li>
            <li>Training AI for non-employment purposes</li>
            <li>Licensing to third parties for their commercial use</li>
            <li>Any purpose not directly related to facilitating Director employment</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.6 Employment-Focused Representations</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.6.1 Director Warranties</h4>
          <p className="mb-4">
            Director warrants that submitted content:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Accurately represents their professional capabilities</li>
            <li>Is owned by them or properly licensed for job-seeking use</li>
            <li>Does not misrepresent their skills or experience</li>
            <li>Is appropriate for professional employment contexts</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.6.2 Client Warranties</h4>
          <p className="mb-4">
            Client warrants that project briefs:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Accurately describe legitimate employment opportunities</li>
            <li>Do not contain confidential information beyond what's necessary for Director selection</li>
            <li>Represent actual available projects or positions</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.7 International Compliance for Employment Data</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.7.1 GDPR Compliance</h4>
          <p className="mb-4">
            Under GDPR, this limited assignment operates under:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Legal basis: Legitimate interest for employment facilitation</li>
            <li>Purpose limitation: Use only for job-matching and related AI training</li>
            <li>Data minimization: Only employment-relevant content is processed</li>
            <li>Right to rectification for employment-related information</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">4.7.2 Employment Law Compliance</h4>
          <p className="mb-4">
            This agreement respects:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Local employment law restrictions on worker classification</li>
            <li>Jurisdictional requirements for job placement services</li>
            <li>Anti-discrimination laws in Director-Client matching</li>
            <li>Privacy requirements for employment-related data</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.8 Termination and Employment Data</h3>
          <p className="mb-4">
            Upon account termination:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Profile information will be retained only as required for compliance with employment regulations</li>
            <li>Active projects and communications will be maintained until project completion</li>
            <li>Usage data may be retained in anonymized form for employment matching improvements</li>
            <li>Users may request deletion of job-seeking data subject to legal employment records requirements</li>
          </ul>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">5. PRIVACY POLICY</h2>
          <p className="mb-4">
            Our Privacy Policy, available at <a href="/privacy" className="text-primary hover:text-primary/80">https://distinkt.co/privacy</a>, is incorporated into these Terms by reference. By using the Platform, you agree to the collection, use, and sharing of your information as set forth in the Privacy Policy.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">6. INTELLECTUAL PROPERTY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.1 Platform Content</h3>
          <p className="mb-4">
            The Platform and all content, features, and functionality thereof, including but not limited to all information, software, text, displays, images, video, audio, design, selection, arrangement, and look and feel (collectively, "Platform Content"), are owned by Distinkt.co, its licensors, or other providers and are protected by copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.2 User Content</h3>
          <p className="mb-4">
            By submitting, posting, or displaying content on or through the Platform ("User Content"), you grant Distinkt.co the rights specified in Section 4 (Content Rights Assignment for Employment Facilitation) subject to the limitations outlined therein.
          </p>
          
          <p className="mb-4">
            You represent and warrant that you own or have the necessary rights, licenses, consents, and permissions to grant the rights specified in these Terms with respect to your User Content.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">7. TERM AND TERMINATION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.1 Term</h3>
          <p className="mb-4">
            These Terms shall remain in full force and effect while you use the Platform or maintain an account.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.2 Termination by You</h3>
          <p className="mb-4">
            You may terminate your account at any time by following the instructions on the Platform or by contacting us. Upon termination of your account, your profile will no longer be accessible to other users, subject to the provisions of Section 4.8 (Termination and Employment Data).
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.3 Termination by Distinkt.co</h3>
          <p className="mb-4">
            Distinkt.co may terminate or suspend your account and access to the Platform at any time, without prior notice or liability, for any reason, including, without limitation, if you breach these Terms.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.4 Effect of Termination</h3>
          <p className="mb-4">
            Upon termination, your right to use the Platform will immediately cease. All provisions of these Terms which by their nature should survive termination shall survive, including, without limitation, ownership provisions, warranty disclaimers, indemnity, and limitations of liability.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">8. DISCLAIMERS AND LIMITATIONS OF LIABILITY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.1 Disclaimer of Warranties</h3>
          <p className="mb-4">
            THE PLATFORM AND ALL CONTENT THEREON ARE PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS, WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. DISTINKT.CO EXPRESSLY DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.2 Limitation of Liability</h3>
          <p className="mb-4">
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, DISTINKT.CO SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM YOUR ACCESS TO OR USE OF OR INABILITY TO ACCESS OR USE THE PLATFORM.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.3 Exclusions</h3>
          <p className="mb-4">
            SOME JURISDICTIONS DO NOT ALLOW THE EXCLUSION OF CERTAIN WARRANTIES OR THE LIMITATION OR EXCLUSION OF LIABILITY FOR INCIDENTAL OR CONSEQUENTIAL DAMAGES. ACCORDINGLY, SOME OF THE ABOVE LIMITATIONS MAY NOT APPLY TO YOU.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">9. INDEMNIFICATION</h2>
          <p className="mb-4">
            You agree to indemnify, defend, and hold harmless Distinkt.co, its affiliates, officers, directors, employees, agents, and licensors from and against all losses, expenses, damages, and costs, including reasonable attorneys' fees, resulting from any violation of these Terms by you or any activity related to your account (including negligent or wrongful conduct).
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">10. DISPUTE RESOLUTION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.1 Governing Law</h3>
          <p className="mb-4">
            These Terms and your use of the Platform shall be governed by and construed in accordance with the laws of the State of California, without giving effect to any principles of conflicts of law.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.2 Arbitration</h3>
          <p className="mb-4">
            Any dispute arising from or relating to these Terms or your use of the Platform shall be resolved by final and binding arbitration in Los Angeles, California, under the rules of the American Arbitration Association. The arbitration shall be conducted by a single arbitrator, and judgment on the award may be entered in any court having jurisdiction thereof.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.3 Exceptions</h3>
          <p className="mb-4">
            Nothing in this section shall prevent Distinkt.co from seeking injunctive relief in any court of competent jurisdiction to protect its intellectual property rights.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">10.4 Class Action Waiver</h3>
          <p className="mb-4">
            ANY ARBITRATION SHALL PROCEED ON AN INDIVIDUAL BASIS ONLY. YOU AND DISTINKT.CO AGREE TO WAIVE THE RIGHT TO A TRIAL BY JURY AND THE RIGHT TO PARTICIPATE IN A CLASS ACTION OR REPRESENTATIVE ACTION.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">11. CHANGES TO TERMS</h2>
          <p className="mb-4">
            Distinkt.co reserves the right to modify or update these Terms at any time. We will notify you of any material changes by posting the updated Terms on the Platform, sending you an email, or displaying a notice on the Platform. Your continued use of the Platform after such modifications will constitute your acknowledgment and agreement to the modified Terms. If you do not agree to the modified Terms, you must stop using the Platform.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">12. GENERAL REPORTING</h2>
          <p className="mb-4">
            If you encounter any content or users that violate these Terms, please report them to us at support@distinkt.co.
          </p>
          
          <h2 className="text-2xl font-bold mt-8 mb-4">13. MISCELLANEOUS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.1 Entire Agreement</h3>
          <p className="mb-4">
            These Terms, together with the Privacy Policy and any other agreements expressly incorporated by reference herein, constitute the entire agreement between you and Distinkt.co concerning your use of the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.2 Severability</h3>
          <p className="mb-4">
            If any provision of these Terms is found to be unenforceable or invalid, that provision shall be limited or eliminated to the minimum extent necessary so that these Terms shall otherwise remain in full force and effect and enforceable.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">13.3 No Waiver</h3>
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
          </div>
          
          <p className="font-semibold mt-8 mb-4">
            By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}