import React from 'react';
import { Metadata } from "@/components/ui/metadata";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Container } from "@/components/ui/container";

export default function PrivacyPolicyPage() {
  return (
    <div className="h-full flex flex-col">
      <Metadata 
        title="Privacy Policy | Distinkt.co" 
        description="Privacy Policy for Distinkt.co - The platform that connects commercial directors with clients." 
      />
      
      <Container>
        <div className="max-w-4xl mx-auto py-8 px-4">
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
          <ScrollArea className="h-[calc(100vh-140px)] pr-4 print:h-auto print:overflow-visible">
            <div className="prose prose-slate max-w-none print:prose-sm">
              <h1 className="text-3xl font-bold tracking-tight mb-6">PRIVACY POLICY FOR DISTINKT.CO</h1>

              <h2 className="text-2xl font-semibold mt-8 mb-4">1. Personal Data We Collect</h2>
              <p>We collect personal data relating to you ("Personal Data") as follows:</p>

              <h3 className="text-xl font-medium mt-6 mb-3">Personal Data You Provide:</h3>
              <ul className="list-disc pl-6 mb-4">
                <li><strong>Account Information</strong>: When you create an account, we collect information including your name, contact information, account credentials, payment information, and transaction history.</li>
                <li><strong>Profile Content</strong>: For directors, we collect responses to our questionnaire, self-assigned tags, portfolio materials, and work examples. For brands and agencies, we collect project briefs, requirements, and preferences.</li>
                <li><strong>Communication Information</strong>: If you communicate with us via email or social media, we may collect your name, contact information, and message contents.</li>
                <li><strong>Other Information</strong>: We collect other information you provide, such as when you participate in events or surveys.</li>
              </ul>

              <h3 className="text-xl font-medium mt-6 mb-3">Personal Data We Receive from Your Use of the Services:</h3>
              <ul className="list-disc pl-6 mb-4">
                <li><strong>Log Data</strong>: Information your browser or device automatically sends when using our services, including IP address, browser type, date and time of requests.</li>
                <li><strong>Usage Data</strong>: Information about how you use our services, including features used, actions taken, and time spent.</li>
                <li><strong>Device Information</strong>: Information about the device you use to access our services, such as operating system and browser type.</li>
                <li><strong>Location Information</strong>: General location data based on IP address to secure your account and improve service.</li>
                <li><strong>Cookies and Similar Technologies</strong>: Used to operate and administer our services and improve your experience.</li>
              </ul>

              <h2 className="text-2xl font-semibold mt-8 mb-4">2. How We Use Personal Data</h2>
              <p>We may use Personal Data for the following purposes:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>To provide, analyze, and maintain our services, including matching directors with appropriate projects</li>
                <li>To improve and develop our services and matching algorithms</li>
                <li>To communicate with you about our services and potential opportunities</li>
                <li>To prevent fraud, illegal activity, or misuses of our services</li>
                <li>To comply with legal obligations and protect the rights, privacy, safety, or property of users, our company, or third parties</li>
              </ul>

              <p className="font-medium">AI Training and Data Processing</p>
              <p>By using our service, you acknowledge and consent that the information you provide, including profile data, questionnaire responses, and portfolio information, may be used to train, improve, and develop our artificial intelligence matching systems. This allows us to continually enhance the quality and accuracy of matches between directors and brands.</p>

              <p className="font-medium mt-4">Incorporation of Third-Party Information</p>
              <p>To improve our matching service and provide comprehensive profiles, we may:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Collect publicly available information about directors from legitimate sources such as industry publications, news articles, interviews, and awards databases</li>
                <li>Combine this third-party information with data you provide directly to create more accurate and complete profiles</li>
                <li>Process and analyze this combined information using our AI systems</li>
                <li>Retain this enriched data according to our retention policies</li>
                <li>Allow you to review and request corrections to third-party information associated with your profile</li>
              </ul>

              <p>We may also aggregate or de-identify Personal Data so that it no longer identifies you and use this information to analyze service usage, improve features, and conduct research.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">3. Disclosure of Personal Data</h2>
              <p>We may disclose your Personal Data in the following circumstances:</p>
              <ul className="list-disc pl-6 mb-4">
                <li><strong>Vendors and Service Providers</strong>: To assist us in meeting business operations needs and performing services and functions.</li>
                <li><strong>Business Transfers</strong>: If we are involved in a merger, acquisition, or sale of assets, your Personal Data may be transferred as part of that transaction.</li>
                <li><strong>Government Authorities or Other Third Parties</strong>: To comply with legal obligations or protect rights and safety.</li>
                <li><strong>Affiliates</strong>: We may disclose Personal Data to our affiliated companies.</li>
                <li><strong>Business Account Administrators</strong>: If you use our service through a business account, administrators may access and control your account information.</li>
                <li><strong>Other Users</strong>: Certain information is shared between matched directors and brands/agencies to facilitate the matching process.</li>
              </ul>

              <h2 className="text-2xl font-semibold mt-8 mb-4">4. Retention</h2>
              <p>We'll retain your Personal Data only as long as necessary to provide our services, or for other legitimate business purposes such as resolving disputes, security reasons, or complying with legal obligations. How long we retain Personal Data depends on factors such as:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Our purpose for processing the data</li>
                <li>The amount, nature, and sensitivity of the information</li>
                <li>Potential risk of harm from unauthorized use or disclosure</li>
                <li>Legal requirements</li>
              </ul>

              <p className="font-medium">For Directors Who Leave Our Service</p>
              <p>If you are a director who has completed projects through our service and later decide to leave, we will:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Archive your profile so it is no longer visible or marketed for new work</li>
                <li>Retain information related to completed projects indefinitely for contractual, legal, accounting, administrative, and historical business purposes</li>
                <li>Maintain comprehensive records of past collaborations, creative works, and professional relationships to preserve our company's institutional knowledge</li>
                <li>Consider requests for deletion of specific information on a case-by-case basis, balancing your privacy interests against our legitimate business needs, legal obligations, and technical capabilities</li>
                <li>Reserve the right to retain any information we deem necessary for our business operations, even after account closure</li>
              </ul>

              <p>This approach allows us to maintain our business records, fulfill obligations to clients, and preserve valuable historical data while still acknowledging your privacy concerns when you choose to discontinue using our service.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">5. Your Rights</h2>
              <p>Depending on where you live, you may have certain statutory rights in relation to your Personal Data, including:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Access your Personal Data and information about how it's processed</li>
                <li>Delete your Personal Data from our records</li>
                <li>Update or correct your Personal Data</li>
                <li>Transfer your Personal Data to a third party (data portability)</li>
                <li>Restrict how we process your Personal Data</li>
                <li>Withdraw your consent at any time</li>
                <li>Object to how we process your Personal Data</li>
                <li>Lodge a complaint with your local data protection authority</li>
              </ul>

              <p>You can exercise some of these rights through your account. For other requests, please contact us at <a href="mailto:privacy@distinkt.co" className="text-primary">privacy@distinkt.co</a>.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">6. Children</h2>
              <p>Our services are not directed to, or intended for, children under 13. We do not knowingly collect Personal Data from children under 13. Users under 18 must have permission from their parent or guardian to use our services.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">7. Security</h2>
              <p>We implement commercially reasonable technical, administrative, and organizational measures to protect Personal Data from loss, misuse, and unauthorized access or disclosure. However, no Internet transmission is ever fully secure or error-free. We are not responsible for circumvention of any privacy settings or security measures contained in the service.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">8. Additional U.S. State Disclosures</h2>
              <p>Some U.S. state privacy laws require specific disclosures. We collect identifiers, commercial information, network activity information, communication information, and geolocation data as described above.</p>

              <p>We do not "sell" Personal Data or "share" Personal Data for cross-contextual behavioral advertising, and we do not process Personal Data for "targeted advertising" purposes.</p>

              <p><strong>Exercising Your Rights</strong>: Submit requests through <a href="mailto:privacy@distinkt.co" className="text-primary">privacy@distinkt.co</a>.</p>

              <p><strong>Verification</strong>: We may require you to verify your identity before processing rights requests.</p>

              <p><strong>Authorized Agents</strong>: You may submit rights requests through an authorized agent with proper documentation.</p>

              <p><strong>Appeals</strong>: To appeal a decision regarding your rights request, please contact <a href="mailto:privacy@distinkt.co" className="text-primary">privacy@distinkt.co</a>.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">9. Changes to the Privacy Policy</h2>
              <p>We may update this Privacy Policy from time to time. When we do, we will publish an updated version and effective date on this page, unless another type of notice is required by applicable law.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">10. How to Contact Us</h2>
              <p>Please contact <a href="mailto:support@distinkt.co" className="text-primary">support@distinkt.co</a> if you have any questions or concerns not already addressed in this Privacy Policy.</p>

              <h2 className="text-2xl font-semibold mt-8 mb-4">11. Licenses and Content Rights</h2>
              <p><strong>License to Your Content</strong>: By submitting information to our service, you grant us a non-exclusive, worldwide, royalty-free, sublicensable, transferable license to use, reproduce, distribute, prepare derivative works of, display, and perform your content in connection with providing and improving our services. This license continues even if you stop using our services.</p>

              <p><strong>For Director Profiles and Portfolio Materials</strong>: When you upload profile information, portfolios, reels, or other creative materials, you:</p>
              <ul className="list-disc pl-6 mb-4">
                <li>Represent that you own or have the necessary rights to grant us this license</li>
                <li>Understand that while you retain ownership of your original content, we need these rights to operate our matching service</li>
                <li>Grant us permission to share relevant portfolio materials with potential clients as part of the matching process</li>
                <li>Authorize us to analyze your content using automated systems to improve our matching algorithms</li>
                <li>Allow us to maintain historical records of your content indefinitely for business purposes</li>
              </ul>

              <p>This license does not transfer ownership of your content to us, but gives us the permissions needed to operate, improve, and maintain our services.</p>

              <p className="mt-8 text-sm text-gray-500">Last Updated: April 27, 2025</p>
            </div>
          </ScrollArea>
        </div>
      </Container>
    </div>
  );
}