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
          
          <p className="text-gray-500 dark:text-gray-400 mb-6"><strong>Last Updated: October 12, 2025</strong></p>
          
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <p className="font-bold text-yellow-800">
              IMPORTANT NOTICE FOR INTERNATIONAL USERS: This Platform is operated from the United States and governed by US law. By using this Platform from outside the US, you accept US jurisdiction and waive claims under your local laws. See Section 12.7 for details.
            </p>
          </div>
          
          <p className="mb-6">
            Welcome to Distinkt.co ("we," "us," "our," "Distinkt.co"), an AI-powered platform that connects creative professionals ("Talent") including creators, photographers, directors, editors, and other creative professionals with clients ("Clients") such as agencies, brands, and production companies. These Terms of Service ("Terms") govern your access to and use of Distinkt.co's website, applications, and services (collectively, the "Platform").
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
            <strong>Important:</strong> Clients must complete a separate acknowledgement to post projects and engage Talent through the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.3 General Platform Features</h3>
          <p className="mb-4">All users may:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Browse public profiles and portfolios (subject to approval status)</li>
            <li>Access educational resources and industry insights</li>
            <li>Use basic search functionality</li>
            <li>Contact support for assistance</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.4 Additional Requirements for Commercial Activities</h3>
          <p className="mb-4">
            These Terms govern general Platform access. To engage in commercial activities (hiring Talent or being hired as Talent), users must complete additional requirements:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Talent Agency Agreement:</strong> Required for Talent to receive project opportunities</li>
            <li><strong>Client Acknowledgement:</strong> Required for Clients to post projects and hire Talent</li>
          </ul>
          
          <p className="mb-4">
            The Talent Agency Agreement contains specific terms regarding payments, commissions, intellectual property, and project-specific obligations. The Client Acknowledgement confirms understanding of the platform's terms for project posting and talent hiring.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">2.5 Platform Role</h3>
          <p className="mb-4">
            Distinkt.co facilitates connections between Talent and Clients. We are not a party to any agreement between Talent and Clients, nor are we an employer, joint venturer, or partner of any user.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">3. ACCEPTABLE USE POLICY</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.1 Prohibited Conduct</h3>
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
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.2 Content Standards</h3>
          <p className="mb-4">All content submitted must:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Be accurate and not misleading</li>
            <li>Be appropriate for a professional environment</li>
            <li>Not contain harmful or malicious code</li>
            <li>Respect others' privacy and confidentiality</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.3 International Compliance</h3>
          <p className="mb-4">If you access the Platform from outside the United States, you:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Are solely responsible for compliance with local laws</li>
            <li>Will not hold us liable for any local law violations</li>
            <li>Indemnify us for any claims arising from your local law violations</li>
            <li>Will not use the Platform for any purpose illegal in your jurisdiction</li>
            <li>Acknowledge we have not reviewed or approved the Platform for use in your location</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">3.4 Identity Verification Requirement</h3>
          <p className="mb-4">
            To be eligible for Platform Engagements and to receive payment, Talent must complete identity verification through Persona, the Agency's designated third-party verification provider.
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Persona may request identifying information such as a government-issued ID and a selfie to confirm identity.</li>
            <li>Distinkt.co does not collect or store copies of identification documents or biometric data.</li>
            <li>Persona performs verification on our behalf and provides only a verification reference and status to confirm compliance.</li>
            <li>Failure to complete or maintain verification status may result in suspension of Platform access or delay of payment processing.</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">4. INTELLECTUAL PROPERTY AND CONTENT LICENSING</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.1 Platform Content</h3>
          <p className="mb-4">
            The Platform's design, features, functionality, and content (excluding user-submitted content) are owned by Distinkt.co and protected by intellectual property laws.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.2 Your Content License to Distinkt.co</h3>
          <p className="mb-4">
            By submitting content to the Platform, you retain ownership but grant Distinkt.co a non-exclusive, worldwide, royalty-free license to:
          </p>
          <ul className="list-disc pl-6 mb-4">
            <li>Display and distribute your content on the Platform</li>
            <li>Share relevant content with other users as part of Platform services</li>
            <li>Process content through AI systems for matching and recommendations</li>
            <li>Create anonymized data for Platform improvements</li>
            <li>Store and technically process content as needed for operations</li>
          </ul>
          
          <p className="mb-4">
            This license is limited to Platform-related purposes and employment facilitation. See applicable Talent or Client agreements for specific terms.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">4.3 Representations</h3>
          <p className="mb-4">
            You represent that you have the right to grant the above license and that your content doesn't infringe on others' rights.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">5. PRIVACY AND DATA USAGE</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.1 Privacy Policy</h3>
          <p className="mb-4">
            Our Privacy Policy, available at <a href="/privacy-policy" className="text-primary hover:underline">https://distinkt.co/privacy</a>, is incorporated into these Terms by reference.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.2 AI Processing</h3>
          <p className="mb-4">You acknowledge that Platform content may be processed by AI systems to:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Improve Talent-Client matching</li>
            <li>Enhance search and recommendation features</li>
            <li>Optimize Platform functionality</li>
            <li>Generate anonymized insights for service improvement</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.3 Data Use Limitations</h3>
          <p className="mb-4">
            We use your data only for Platform operations, service improvement, and facilitating connections between users. We do not sell personal data to third parties.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.4 International Data Protection</h3>
          <p className="mb-4"><strong>For users subject to GDPR or other non-US data protection laws:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>You explicitly consent to data transfer to the United States</li>
            <li>You acknowledge the US may not provide equivalent data protection</li>
            <li>You waive any claims under GDPR or local data protection laws beyond what US law provides</li>
            <li>Our Privacy Policy provides information about data rights, but enforcement is limited to US law</li>
            <li>By using the Platform, you agree that any data protection claims must be brought in US courts</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">5.5 Electronic Communications and Email Consent</h3>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.1 Consent to Electronic Communications</h4>
          <p className="mb-4">By creating an account or using our Platform, you:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Consent to receive electronic communications from us at the email address you provide</li>
            <li>Agree that all agreements, notices, disclosures, and other communications we provide electronically satisfy any legal requirement for written communications</li>
            <li>Are responsible for maintaining a valid email address and updating it promptly if it changes</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.2 Types of Email Communications</h4>
          <p className="mb-4">You understand and agree that we may send you:</p>
          
          <p className="mb-2"><strong>Service Emails (Required):</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Account verification and security notices</li>
            <li>Legal notices and Terms updates</li>
            <li>Payment confirmations and invoices</li>
            <li>Critical Platform updates affecting your account</li>
            <li>Responses to your support requests</li>
            <li>Job opportunities and project notifications</li>
            <li>Client communications and project-related messages</li>
          </ul>
          
          <p className="mb-4">These emails are essential for Platform operation and cannot be opted out of while maintaining an account.</p>
          
          <p className="mb-2"><strong>Marketing Emails (Optional):</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Platform feature announcements</li>
            <li>Opportunity notifications matching your profile</li>
            <li>Industry insights and newsletters</li>
            <li>Educational content and tips</li>
            <li>Promotional offers</li>
          </ul>
          
          <p className="mb-4">Marketing emails require your explicit opt-in consent and can be unsubscribed from at any time.</p>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.3 Email Consent and Management</h4>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Opt-in Process:</strong> Marketing emails require explicit consent through an unchecked box or active subscription</li>
            <li><strong>Double Opt-in:</strong> Newsletter subscriptions require email verification</li>
            <li><strong>Unsubscribe Rights:</strong> You can unsubscribe from marketing emails at any time through:
              <ul className="list-disc pl-6 mt-2">
                <li>The unsubscribe link in any marketing email</li>
                <li>Your account preferences</li>
                <li>Contacting privacy@distinkt.co</li>
              </ul>
            </li>
            <li><strong>Processing Time:</strong> Unsubscribe requests are processed immediately for automated systems and within 48 hours for manual requests</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.4 Email Service Provider</h4>
          <p className="mb-4">We use OneSignal as our email service provider. By consenting to receive emails, you acknowledge that:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your email address and engagement data will be processed by OneSignal</li>
            <li>OneSignal will process data according to our instructions and their privacy policy</li>
            <li>Email delivery is subject to technical factors beyond our control</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.5 International Email Delivery</h4>
          <p className="mb-4">For users outside the United States:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Emails are sent from US servers</li>
            <li>You are responsible for any data charges or restrictions in your country</li>
            <li>We are not responsible for email blocking by local ISPs or governments</li>
            <li>Email times are based on US time zones unless otherwise specified</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.6 Email Address Requirements</h4>
          <p className="mb-4">You agree to:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Provide a valid, working email address</li>
            <li>Not use temporary or disposable email services</li>
            <li>Update your email address promptly if it changes</li>
            <li>Check your spam folder for important communications</li>
            <li>Add our email domains to your safe sender list</li>
          </ul>
          
          <h4 className="text-lg font-semibold mt-4 mb-2">5.5.7 Consequences of Invalid Email</h4>
          <p className="mb-4">If your email address becomes invalid or bounces repeatedly:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>We may suspend your account until a valid email is provided</li>
            <li>You may miss critical Platform notices</li>
            <li>We are not responsible for any consequences of missed communications</li>
            <li>Your account may be subject to termination after extended communication failures</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">6. FEES AND PAYMENTS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.1 Platform Access</h3>
          <p className="mb-4">
            Basic Platform access may be free, but certain features may require payment or be subject to commission structures.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.2 Commission Structure</h3>
          <p className="mb-4">
            Talent and Clients engaging in commercial transactions through the Platform are subject to commission terms outlined in their respective agreements (Talent Agency Agreement or Client Agreement).
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.3 Payment Processing</h3>
          <p className="mb-4">
            We may use third-party payment processors. You agree to their terms when making payments through the Platform.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">6.4 Currency and International Payments</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>All transactions are in US Dollars unless explicitly stated otherwise</li>
            <li>You are responsible for any currency conversion fees</li>
            <li>You are responsible for any international transaction fees</li>
            <li>We are not responsible for exchange rate fluctuations</li>
            <li>International users must ensure payments comply with their local laws</li>
            <li>We may restrict payment methods based on your location</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">7. ACCOUNT SUSPENSION AND TERMINATION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.1 Voluntary Account Closure</h3>
          <p className="mb-4">
            You may close your account at any time through account settings or by contacting support.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.2 Authorization Revocation</h3>
          <p className="mb-4">
            We may revoke account authorization at any time, which will limit your access to basic browsing only. This is separate from account termination and may occur for various business reasons at our discretion.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.3 Suspension or Termination by Distinkt.co</h3>
          <p className="mb-4">We may suspend or terminate accounts that:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Violate these Terms or other Platform policies</li>
            <li>Engage in fraudulent or harmful activity</li>
            <li>Remain inactive for extended periods</li>
            <li>As required by law or legal process</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.4 Effect of Account Termination</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>We will use commercially reasonable efforts to remove your public profile within a reasonable timeframe</li>
            <li>You'll lose access to Platform features</li>
            <li>Obligations under separate agreements (Talent Agency Agreement, Client Agreement) remain in effect</li>
            <li>We may retain certain data as required by law or legitimate business purposes</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">7.5 Cure Period for Profile Removal</h3>
          <p className="mb-4">If you notify us that your profile or data remains visible after account termination:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>We will have thirty (30) days from receipt of written notice to address the issue ("Cure Period")</li>
            <li>During the Cure Period, we will use commercially reasonable efforts to remove or correct the identified content</li>
            <li>You agree that the Cure Period is a reasonable time for us to address such issues</li>
            <li>Our sole obligation is to use commercially reasonable efforts during the Cure Period</li>
            <li>You waive any claims related to content that is removed within the Cure Period</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">8. DISCLAIMERS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.1 Platform Availability</h3>
          <p className="mb-4">
            We strive for continuous availability but don't guarantee uninterrupted access. The Platform is provided "as is" and "as available."
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.2 User Interactions</h3>
          <p className="mb-4">
            We don't guarantee the quality, safety, or legality of user interactions or project outcomes. Users are responsible for evaluating other users and opportunities.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.3 Third-Party Services</h3>
          <p className="mb-4">
            The Platform may integrate with third-party services. We're not responsible for their content or practices.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">8.4 Commercially Reasonable Efforts</h3>
          <p className="mb-4">
            Where these Terms reference "commercially reasonable efforts," this means efforts consistent with industry standards for similar platforms, taking into account factors such as technical feasibility, cost, and business priorities. This standard does not require us to take every possible action or incur unreasonable expense.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">9. LIMITATION OF LIABILITY</h2>
          
          <p className="mb-4">To the maximum extent permitted by law:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>We're not liable for indirect, incidental, special, or consequential damages</li>
            <li>Our total liability is limited to the greater of $100 or amounts paid by you to us in the past 12 months</li>
            <li>These limitations apply regardless of legal theory</li>
          </ul>
          
          <p className="mb-4">Some jurisdictions don't allow certain limitations, so these may not apply to you.</p>

          <h2 className="text-2xl font-bold mt-8 mb-4">10. INDEMNIFICATION</h2>
          
          <p className="mb-4">You agree to indemnify and hold harmless Distinkt.co from claims arising from:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your use of the Platform</li>
            <li>Your violation of these Terms</li>
            <li>Your violation of others' rights</li>
            <li>Content you submit to the Platform</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">11. DISPUTE RESOLUTION</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.1 Informal Resolution</h3>
          <p className="mb-4">
            We encourage users to contact us first to resolve disputes informally.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.2 Mandatory Arbitration</h3>
          <p className="mb-4"><strong>All disputes must be resolved through binding arbitration in Los Angeles, California, USA:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Arbitration will be conducted by JAMS under its Comprehensive Arbitration Rules</li>
            <li>Arbitration will be in English</li>
            <li>US law applies regardless of conflict of law principles</li>
            <li>The arbitrator cannot award relief beyond what these Terms allow</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.3 Class Action Waiver</h3>
          <p className="mb-4">
            You waive the right to participate in class actions against us, except where prohibited by law.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.4 International Arbitration</h3>
          <p className="mb-4"><strong>For users outside the United States:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>You waive any right to bring claims in your home country</li>
            <li>You consent to online/remote arbitration proceedings</li>
            <li>You agree to pay your own costs for participating in US arbitration</li>
            <li>Any arbitration award is final and binding worldwide</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.5 Limited Time to Bring Claims</h3>
          <p className="mb-4">
            Any claim must be brought within one (1) year of when it arose, or it is permanently barred.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">11.6 No Foreign Enforcement</h3>
          <p className="mb-4">
            You agree not to seek enforcement of any judgment or arbitration award outside the United States.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">12. GENERAL TERMS</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.1 Modifications</h3>
          <p className="mb-4">
            We may update these Terms with notice through the Platform or via email. <strong>Email notice will be sent to the address associated with your account, and you are responsible for ensuring this email remains valid and checked regularly.</strong> Continued use after updates indicates acceptance. We will provide at least 30 days notice for material changes unless required sooner by law or urgent circumstances.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.2 Governing Law</h3>
          <p className="mb-4">
            These Terms are governed by California law, excluding conflict of law principles.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.3 Severability</h3>
          <p className="mb-4">
            If any provision is invalid, the remainder of these Terms remain in effect.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.4 Entire Agreement</h3>
          <p className="mb-4">
            These Terms, along with the Privacy Policy and any applicable separate agreements, constitute the entire agreement for Platform use.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.5 Assignment</h3>
          <p className="mb-4">
            You can't assign your rights under these Terms. We may assign our rights without restriction.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.6 International Use</h3>
          <p className="mb-4">
            The Platform is operated from the United States. Users accessing from other locations do so at their own risk and are responsible for compliance with local laws.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.7 Jurisdiction and International Users</h3>
          <p className="mb-4"><strong>By using the Platform from outside the United States, you:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Consent to exclusive jurisdiction of courts in Los Angeles, California, USA</li>
            <li>Waive any claims under your local consumer protection, data protection, or other laws</li>
            <li>Acknowledge that your use is governed solely by US law</li>
            <li>Accept that we make no representations that the Platform is appropriate or legal in your jurisdiction</li>
            <li>Agree not to use the Platform if doing so violates your local laws</li>
          </ul>
          
          <p className="mb-4"><strong>We expressly disclaim:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Any obligation to comply with foreign laws or regulations</li>
            <li>Liability for your violation of local laws</li>
            <li>Any duty to respond to foreign legal process</li>
            <li>Responsibility for taxes or duties in your jurisdiction</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.8 Service Restrictions</h3>
          <p className="mb-4">We reserve the right to:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Restrict or terminate service to any country or region</li>
            <li>Implement geo-blocking at our discretion</li>
            <li>Refuse service based on user location</li>
            <li>Require additional terms for users from specific jurisdictions</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.9 Language</h3>
          <p className="mb-4">
            These Terms are written in English. Any translations are for convenience only. In case of conflicts, the English version controls. All communications with us must be in English.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.10 No Local Presence</h3>
          <p className="mb-4">We have no offices, assets, or representatives outside the United States. You acknowledge that:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>We cannot be sued in foreign courts for lack of presence</li>
            <li>Foreign judgments may not be enforceable against us</li>
            <li>You must bring any claims in Los Angeles, California</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">12.11 Export Controls</h3>
          <p className="mb-4">
            You agree not to use the Platform in violation of US export laws and regulations. You represent that you are not on any US government restricted parties list.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">13. CONTACT INFORMATION</h2>
          
          <p className="mb-4">For questions about these Terms:</p>
          
          <p className="mb-4">
            <strong>Distinkt.co</strong><br />
            Los Angeles, CA, USA<br />
            Email: legal@distinkt.co
          </p>
          
          <p className="mb-4">For support issues: support@distinkt.co</p>
          
          <p className="mb-4">For notices regarding profile removal or data correction: privacy@distinkt.co</p>
          
          <p className="mb-4">For email and privacy-related inquiries: privacy@distinkt.co<br />
          To update email preferences: Use your account settings or contact privacy@distinkt.co</p>
          
          <p className="mb-4">All formal notices must be sent via email with clear subject lines indicating the nature of the request.</p>
          
          <hr className="my-8" />
          
          <p className="font-bold">
            By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}