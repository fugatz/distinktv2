import React from "react";
import PageContainer from "@/components/layout/page-container";

export default function PrivacyPolicyPage() {
  return (
    <PageContainer>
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
          <h1 className="text-4xl font-bold mb-6">PRIVACY POLICY FOR DISTINKT.CO</h1>
          
          <p className="text-gray-500 dark:text-gray-400 mb-6"><strong>Last Updated: October 12, 2025</strong></p>

          <h2 className="text-2xl font-bold mt-8 mb-4">1. Personal Data We Collect</h2>
          
          <p className="mb-4">We collect personal data relating to you ("Personal Data") as follows:</p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Personal Data You Provide:</h3>
          
          <p className="mb-4">
            <strong>Account Information:</strong> When you create an account, we collect information including your name, contact information, account credentials, payment information, and transaction history.
          </p>
          
          <p className="mb-4"><strong>Profile Content:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>For Talent</strong> (including creators, photographers, directors, editors, and other creative professionals): We collect portfolio materials, work examples, professional experience, skills, availability, and rates.</li>
            <li><strong>For Clients</strong> (brands, agencies, and production companies): We collect project briefs, requirements, preferences, and company information.</li>
          </ul>
          
          <p className="mb-4">
            <strong>Communication Information:</strong> If you communicate with us via email or through the Platform, we may collect your name, contact information, and message contents.
          </p>
          
          <p className="mb-4">
            <strong>Verification Information:</strong> To authorize accounts and comply with our curated platform standards, we may collect professional references, work history, and verification documents.
          </p>
          
          <p className="mb-4"><strong>Identity Verification (Persona):</strong> To maintain a secure, trustworthy Platform and to comply with anti-fraud, payment, and tax regulations, Distinkt.co uses Persona Identities, Inc. ("Persona") to verify the identities of users who wish to participate in paid projects or receive compensation.</p>
          <ul className="list-disc pl-6 mb-4">
            <li>During verification, you may be asked to submit information such as your name, date of birth, a selfie, or a government-issued ID.</li>
            <li>Distinkt.co does not collect or store copies of your identification documents or biometric data.</li>
            <li>Persona performs the verification process directly and provides us only with a verification token, your verification status (e.g., "verified" or "pending"), and limited metadata such as the date and time of verification.</li>
            <li>We retain this verification status and reference token only for as long as your account remains active, to confirm eligibility for paid work and ensure compliance with applicable law.</li>
            <li>For information on how Persona processes your data, please review <a href="https://withpersona.com/legal/privacy-policy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Persona's Privacy Policy</a>.</li>
          </ul>
          
          <p className="mb-4"><strong>Email Communication Preferences:</strong> When you create an account or subscribe to our communications, we collect:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your email address and communication preferences</li>
            <li>Consent records including timestamp, IP address, and consent method</li>
            <li>Email engagement data (opens, clicks, unsubscribes)</li>
            <li>Communication frequency preferences</li>
            <li>Content category preferences (newsletters, opportunities, platform updates)</li>
          </ul>
          
          <p className="mb-4">
            <strong>Other Information:</strong> We collect other information you provide, such as when you participate in surveys or Platform features.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Personal Data We Receive from Your Use of the Services:</h3>
          
          <p className="mb-4">
            <strong>Log Data:</strong> Information your browser or device automatically sends when using our services, including IP address, browser type, operating system, date and time of requests.
          </p>
          
          <p className="mb-4">
            <strong>Usage Data:</strong> Information about how you use our services, including features used, actions taken, time spent, and interaction patterns.
          </p>
          
          <p className="mb-4">
            <strong>Device Information:</strong> Information about the device you use to access our services, including device type, operating system version, and browser type.
          </p>
          
          <p className="mb-4">
            <strong>Location Information:</strong> General location data based on IP address to help secure your account, comply with legal requirements, and improve service delivery.
          </p>
          
          <p className="mb-4">
            <strong>Cookies and Similar Technologies:</strong> Used to operate and administer our services, maintain security, and improve your experience. See our Cookie Policy for details.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">2. How We Use Personal Data</h2>
          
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
          
          <h3 className="text-xl font-semibold mt-6 mb-3">AI Training and Employment Facilitation</h3>
          
          <p className="mb-4">By using our Platform, you acknowledge and consent that:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Information you provide may be processed by AI systems specifically for employment matching purposes</li>
            <li>Your data will be used to train and improve our matching algorithms exclusively for connecting Talent with Clients</li>
            <li>Usage patterns will be analyzed to enhance employment facilitation services</li>
            <li>All AI training is limited to employment-related purposes as described in our Terms of Service</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Third-Party Information</h3>
          
          <p className="mb-4">To improve our matching service, we may:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Collect publicly available professional information from legitimate sources</li>
            <li>Verify credentials and experience through industry databases</li>
            <li>Combine this information with data you provide to create comprehensive profiles</li>
            <li>Allow you to review and request corrections to any third-party information</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">3. Disclosure of Personal Data</h2>
          
          <p className="mb-4">We may disclose your Personal Data in the following circumstances:</p>
          
          <p className="mb-4"><strong>Platform Operations:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Between matched Talent and Clients to facilitate employment opportunities</li>
            <li>To payment processors to handle transactions and commissions</li>
            <li>To authorized Platform administrators for account management</li>
            <li>To Persona Identities, Inc. for identity verification purposes</li>
          </ul>
          
          <p className="mb-4"><strong>Service Providers:</strong> To vendors who assist with business operations, always under confidentiality agreements</p>
          
          <p className="mb-4"><strong>Legal Compliance:</strong> To government authorities when required by law or to protect rights and safety</p>
          
          <p className="mb-4"><strong>Business Transfers:</strong> In connection with mergers, acquisitions, or asset sales</p>
          
          <p className="mb-4"><strong>Account Authorization:</strong> To verify professional credentials and maintain platform quality standards</p>
          
          <p className="mb-4"><strong>With Your Consent:</strong> When you explicitly agree to specific disclosures</p>

          <h2 className="text-2xl font-bold mt-8 mb-4">4. International Data Transfers</h2>
          
          <p className="mb-4"><strong>For Users Outside the United States:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your Personal Data will be transferred to and processed in the United States</li>
            <li>By using our Platform, you explicitly consent to this transfer</li>
            <li>US privacy laws may differ from those in your country</li>
            <li>We implement appropriate safeguards for international transfers</li>
            <li>You acknowledge that US law governs all data processing</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">5. Data Retention</h2>
          
          <p className="mb-4">We retain Personal Data only as long as necessary for:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Providing our services and maintaining your account</li>
            <li>Complying with legal, accounting, and regulatory requirements</li>
            <li>Resolving disputes and enforcing agreements</li>
            <li>Maintaining records of Platform Engagements and payments</li>
            <li>Operating our business and improving our services</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">For Talent Who Leave Our Service:</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>Active profiles will be deactivated upon account termination</li>
            <li>Transaction records and payment history will be retained for legal and accounting purposes</li>
            <li>Portfolio materials licensed to us may be retained in anonymized form for AI training</li>
            <li>Contractual records for completed engagements will be maintained</li>
            <li>You may request deletion of specific personal information, subject to our legal obligations</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">For All Users:</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>Account data is retained while your account is active</li>
            <li>Financial records are retained for 7 years per legal requirements</li>
            <li>Communications are retained for 3 years or as legally required</li>
            <li>Anonymized data may be retained indefinitely for analytics</li>
            <li>Identity verification status and tokens are retained only while your account is active</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email Communication Records:</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>Consent records: Retained indefinitely for compliance</li>
            <li>Email engagement history: 24 months</li>
            <li>Unsubscribe records: Retained permanently to honor your preferences</li>
            <li>Email content: 12 months for customer service purposes</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">6. Your Rights</h2>
          
          <p className="mb-4">Depending on your location, you may have rights including:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Access your Personal Data and information about processing</li>
            <li>Correct inaccurate or incomplete Personal Data</li>
            <li>Delete Personal Data, subject to legal obligations</li>
            <li>Export your Personal Data (data portability)</li>
            <li>Restrict certain processing activities</li>
            <li>Object to specific uses of your data</li>
            <li>Withdraw consent for consent-based processing</li>
            <li>Appeal decisions regarding your rights requests</li>
          </ul>
          
          <p className="mb-4"><strong>To exercise these rights:</strong> Contact privacy@distinkt.co with your specific request.</p>
          
          <p className="mb-4"><strong>Verification:</strong> We may require identity verification before processing requests.</p>
          
          <p className="mb-4"><strong>Response Time:</strong> We will respond within 30 days, or as required by applicable law.</p>

          <h2 className="text-2xl font-bold mt-8 mb-4">7. Financial Data and Commissions</h2>
          
          <p className="mb-4">We want to be transparent about financial data:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Payment information is used solely for processing Platform transactions</li>
            <li>Commission structures (10% for Talent engagements) are business terms, not sale of personal data</li>
            <li>We do not sell, rent, or trade your personal financial information</li>
            <li>Financial data is shared only with authorized payment processors</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">8. Children's Privacy</h2>
          
          <p className="mb-4">
            Our services are not directed to children under 18. We do not knowingly collect Personal Data from anyone under 18. If you are under 18, you must have parental consent to use our Platform.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">9. Security Measures</h2>
          
          <p className="mb-4">We implement industry-standard security measures including:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Encryption of data in transit and at rest</li>
            <li>Regular security assessments and updates</li>
            <li>Access controls and authentication requirements</li>
            <li>Employee training on data protection</li>
            <li>Incident response procedures</li>
          </ul>
          
          <p className="mb-4">
            However, no system is completely secure. You are responsible for maintaining the confidentiality of your account credentials.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">10. Cookies and Tracking Technologies</h2>
          
          <p className="mb-4">We use cookies and similar technologies to:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Maintain your session and preferences</li>
            <li>Analyze Platform usage and performance</li>
            <li>Prevent fraud and enhance security</li>
            <li>Remember your settings and authentication</li>
          </ul>
          
          <p className="mb-4">
            You can manage cookie preferences through your browser settings, though some features may not function properly without cookies.
          </p>

          <h2 className="text-2xl font-bold mt-8 mb-4">11. Content Licensing</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Limited License for Employment Facilitation</h3>
          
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

          <h2 className="text-2xl font-bold mt-8 mb-4">12. Your California Privacy Rights</h2>
          
          <p className="mb-4">California residents have additional rights under the CCPA:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Right to know what personal information we collect, use, and disclose</li>
            <li>Right to delete personal information (subject to exceptions)</li>
            <li>Right to opt-out of the sale of personal information (we do not sell personal information)</li>
            <li>Right to non-discrimination for exercising privacy rights</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email-Specific Rights:</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>Right to know what email data we collect and how we use it</li>
            <li>Right to opt-out of marketing emails at any time</li>
            <li>Right to access your email consent and engagement history</li>
            <li>Right to delete email engagement data (subject to legal requirements)</li>
          </ul>
          
          <p className="mb-4"><strong>To exercise these rights:</strong> Submit a request to privacy@distinkt.co</p>

          <h2 className="text-2xl font-bold mt-8 mb-4">13. European Privacy Rights</h2>
          
          <p className="mb-4">If you are in the European Economic Area, UK, or Switzerland:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>We process data based on contract performance, legitimate interests, and consent</li>
            <li>You have rights under GDPR including access, rectification, erasure, and portability</li>
            <li>You may lodge complaints with your local data protection authority</li>
            <li>For data transfers, we rely on your explicit consent to US processing</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email Communications under GDPR:</h3>
          <ul className="list-disc pl-6 mb-4">
            <li>We process email communications based on your explicit consent</li>
            <li>You can withdraw consent at any time via unsubscribe links</li>
            <li>We maintain detailed records of consent as required by GDPR</li>
            <li>Email preferences are granular, allowing specific consent management</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">14. Email Communications and Marketing</h2>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Types of Emails We Send</h3>
          
          <p className="mb-4"><strong>Service Communications (Transactional):</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Account creation confirmations</li>
            <li>Password reset requests</li>
            <li>Payment confirmations and invoices</li>
            <li>Important platform updates and security notices</li>
            <li>Engagement confirmations and status updates</li>
          </ul>
          <p className="mb-4 italic">
            These are essential for platform operation and cannot be opted out of while maintaining an account.
          </p>
          
          <p className="mb-4"><strong>Marketing Communications (Promotional):</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Platform feature announcements and updates</li>
            <li>Opportunity notifications matching your profile</li>
            <li>Industry insights and newsletters</li>
            <li>Tips for optimizing your profile and engagements</li>
            <li>Special offers and platform events</li>
          </ul>
          <p className="mb-4 italic">
            These require your explicit consent and can be opted out of at any time.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email Consent and Subscription</h3>
          
          <p className="mb-4"><strong>How We Obtain Consent:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Explicit Opt-in:</strong> You must actively check a box or click a button to subscribe to marketing emails</li>
            <li><strong>Account Creation:</strong> During registration, we present a clear, unchecked option to receive marketing communications</li>
            <li><strong>Double Opt-in:</strong> For newsletter subscriptions, we send a confirmation email requiring you to verify your subscription</li>
            <li><strong>Preference Center:</strong> You can manage your email preferences at any time through your account settings</li>
          </ul>
          
          <p className="mb-4"><strong>Your Consent Grants Us Permission To:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Send you emails based on your selected preferences</li>
            <li>Personalize email content based on your profile type (Talent or Client)</li>
            <li>Track email engagement to improve our communications</li>
            <li>Include you in relevant email campaigns and newsletters</li>
            <li>Process your email address through our email service provider (OneSignal)</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Unsubscribe and Opt-out Rights</h3>
          
          <p className="mb-4">You can unsubscribe from marketing emails at any time by:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Clicking the "Unsubscribe" link at the bottom of any marketing email</li>
            <li>Accessing your account settings and updating your email preferences</li>
            <li>Contacting us at privacy@distinkt.co with your unsubscribe request</li>
            <li>Using the "Update Preferences" link to modify rather than stop communications</li>
          </ul>
          
          <p className="mb-4"><strong>When You Unsubscribe:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Your request is processed immediately for one-click unsubscribe links</li>
            <li>Manual requests are processed within 48 hours</li>
            <li>You will receive a confirmation of your unsubscribe request</li>
            <li>You will continue to receive essential service communications</li>
            <li>Your email address is added to our suppression list to prevent accidental re-subscription</li>
            <li>You can re-subscribe at any time through your account settings</li>
          </ul>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email Data Processing</h3>
          
          <p className="mb-4">We process email-related data to:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Deliver requested communications</li>
            <li>Ensure emails reach your inbox (deliverability monitoring)</li>
            <li>Comply with anti-spam laws (CAN-SPAM, GDPR, CASL)</li>
            <li>Improve email relevance and engagement</li>
            <li>Maintain suppression lists and honor unsubscribe requests</li>
            <li>Track consent records for compliance purposes</li>
          </ul>
          
          <p className="mb-4">
            <strong>Email Service Provider:</strong> We use OneSignal as our email service provider. By subscribing to our emails, you acknowledge that your email address and engagement data will be processed by OneSignal in accordance with their privacy policy and our data processing agreement.
          </p>
          
          <h3 className="text-xl font-semibold mt-6 mb-3">Email Frequency and Controls</h3>
          
          <p className="mb-4"><strong>Default Frequency:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Weekly digest: Platform opportunities and updates</li>
            <li>Monthly newsletter: Industry insights and tips</li>
            <li>As-needed: Important service announcements</li>
          </ul>
          
          <p className="mb-4"><strong>You Control Your Email Experience:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li>Choose frequency: Daily, Weekly, Bi-weekly, or Monthly</li>
            <li>Select content types: Opportunities, Platform News, Industry Insights</li>
            <li>Pause emails: Temporarily stop emails without unsubscribing</li>
            <li>Set quiet hours: Choose when you want to receive emails</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">15. Third-Party Services</h2>
          
          <p className="mb-4">
            Our Platform may contain links to third-party services. We are not responsible for their privacy practices. Please review their privacy policies before providing them with personal information.
          </p>
          
          <p className="mb-4"><strong>Third-Party Service Providers:</strong></p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Persona Identities, Inc.:</strong> Identity verification services. See <a href="https://withpersona.com/legal/privacy-policy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">https://withpersona.com/legal/privacy-policy</a></li>
            <li><strong>OneSignal:</strong> Email service provider. See <a href="https://onesignal.com/privacy_policy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">https://onesignal.com/privacy_policy</a></li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">16. Changes to This Policy</h2>
          
          <p className="mb-4">We may update this Privacy Policy to reflect changes in our practices or applicable laws. We will:</p>
          <ul className="list-disc pl-6 mb-4">
            <li>Post the updated policy on this page</li>
            <li>Update the "Last Updated" date</li>
            <li>Obtain consent for material changes where required by law</li>
          </ul>

          <h2 className="text-2xl font-bold mt-8 mb-4">17. Contact Information</h2>
          
          <p className="mb-4">For privacy-related questions or requests:</p>
          <ul className="list-disc pl-6 mb-4">
            <li><strong>Email:</strong> privacy@distinkt.co</li>
            <li><strong>Mail:</strong> Distinkt.co, Attn: Privacy Team, Los Angeles, CA, USA</li>
            <li><strong>Data Protection Officer:</strong> dpo@distinkt.co</li>
          </ul>
          
          <p className="mb-4"><strong>For general support:</strong> support@distinkt.co</p>
          
          <p className="mt-8 mb-4 font-semibold">
            By using the Distinkt.co Platform, you acknowledge that you have read, understood, and agree to this Privacy Policy.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
