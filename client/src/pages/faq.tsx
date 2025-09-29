import React from "react";
import PageContainer from "@/components/layout/page-container";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function FaqPage() {
  return (
    <PageContainer title="Frequently Asked Questions">
      <div className="max-w-4xl mx-auto my-12">
        <p className="text-muted-foreground mb-10 text-center text-lg">
          Find answers to common questions about the Distinkt.co platform
        </p>

        {/* About Distinkt.co */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            About Distinkt.co
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="about-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What is Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  Distinkt.co is an AI-powered platform that represents the
                  creative evolution of the traditional talent agency. We
                  connect creative professionals ("Talent") including directors,
                  photographers, editors, and other creative professionals with
                  clients ("Clients") such as agencies, brands, and production
                  companies. Based in Los Angeles, California, we facilitate
                  connections between Talent and Clients worldwide.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="about-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What role does Distinkt.co play in projects?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Distinkt.co operates exclusively as a talent agency and
                  platform for connecting Clients with Talent. We facilitate
                  connections, process payments, and provide matching services.
                </p>
                <p className="text-sm font-medium">
                  Important: We are NOT a production company and do not provide
                  production services, equipment, insurance, or assume any
                  responsibility for the actual production process, safety, or
                  logistics of any project. Clients are solely responsible for
                  all production-related matters.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="about-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Who created Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  Distinkt.co was founded by award-winning commercial producers
                  with over 40 years of industry experience. As a
                  Hollywood-based company, we combine cutting-edge AI technology
                  with deep industry connections to revolutionize how creative
                  talent connects with opportunities.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Getting Started */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            Getting Started
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="start-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How do I join the platform?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  You can create an account through our website. However,
                  creating an account does not guarantee access to Platform
                  services. All accounts must be authorized by Distinkt.co
                  before accessing Platform features beyond basic browsing.
                </p>
                <p className="mb-3">
                  We maintain sole discretion to approve or deny account
                  authorization based on our quality standards and platform
                  needs. Authorization decisions are final and at our sole
                  discretion.
                </p>
                <p className="text-sm font-medium">
                  Note: Full platform access requires our explicit
                  authorization, and we may maintain a waitlist or selective
                  approval process.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="start-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What agreements do I need to sign?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  All users must accept our Terms of Service to access the
                  platform. To engage in commercial activities, additional
                  agreements are required:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>
                    <strong>Talent:</strong> Must sign a Talent Agency Agreement
                    to receive project opportunities and participate in Platform
                    Engagements
                  </li>
                  <li>
                    <strong>Clients:</strong> Must sign a Client Agreement to
                    post projects and hire Talent
                  </li>
                </ul>
                <p className="mt-3 text-sm font-medium">
                  These separate agreements contain specific terms regarding
                  payments, commissions, intellectual property, and
                  project-specific obligations.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* For Talent */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            For Talent
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem
              value="talent-1"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How does the commission structure work?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  We typically charge a 10% commission on all Gross Compensation earned by Talent through engagements facilitated via our platform. This commission is deducted from the Talent's payment and is not added on top of the client's quoted cost.
                </p>
                <p className="mb-3">
                  Gross Compensation includes all types of payment the Talent receives—such as fees, royalties, residuals, bonuses, usage rights, and licensing fees. It does not include verified, third-party expense reimbursements for actual out-of-pocket costs, provided appropriate documentation is submitted.
                </p>
                <p>
                  In certain categories (for example, photography or work involving re-licensing of materials), a higher commission may apply, and we may also participate in downstream licensing revenue. These terms will always be disclosed in advance and reflected in your quote.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="talent-2"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Can I work through my Loan Out Company?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  Yes, you may elect to provide services through a Loan Out
                  Company. A separate Loan Out Agreement between Distinkt.co and
                  your Loan Out Company is required before any Platform
                  Engagements can proceed. All commission obligations and other
                  terms remain in full force and effect, and you remain
                  personally responsible for all obligations under the Talent
                  Agency Agreement.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="talent-3"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Am I exclusively represented by Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  No. Our exclusivity applies only to Platform Engagements -
                  work sourced through our platform. You remain free to secure
                  work through other channels and representation for engagements
                  not sourced through the Platform.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="talent-4"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What if I already have representation in certain markets?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  During onboarding and within your dashboard, you can specify
                  territories where you have existing exclusive representation.
                  Our matching algorithm respects these boundaries and will only
                  present you with opportunities in territories where you've
                  indicated availability. You can update these settings at any
                  time as your representation agreements change.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="talent-5"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What about follow-on work with clients I meet through
                Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  For any Follow-on Work with clients introduced through our
                  platform within 24 months of the initial introduction, you
                  must process payment through Distinkt.co and the same
                  commission structure applies. This includes additional
                  campaigns, sequels, expanded project scope, or ongoing
                  retainer relationships.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="talent-6"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How quickly will I be paid?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Payment to Talent is made within four (4) business days following completion of service delivery. Distinkt.co deducts a 10% commission and remits the remaining 90% to you.
                </p>
                <p>
                  For milestone-based projects, payment is issued within four (4) business days of each milestone's completion and client payment for that phase.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* For Clients */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            For Clients
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem
              value="client-1"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How do I find talent for my project?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  Once your account is authorized, you can post project briefs
                  with detailed requirements. Our AI-powered matching system
                  analyzes your needs and presents suitable Talent. You'll
                  receive both AI-matched and human-curated recommendations
                  based on skills, expertise, style, and availability.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="client-2"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Do you charge a service fee?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Yes. Our standard 10% service fee is included in all amounts quoted to you. 
                  When you pay for Talent services, we deduct this 10% as our 
                  commission and remit the remaining 90% to the Talent.
                </p>
                <p className="mb-3">
                  For some categories—such as photographers or work involving licensing 
                  or re-licensing of materials—a higher commission may apply, and we may 
                  also participate in downstream licensing revenue. These terms will always 
                  be clearly outlined in your project quote.
                </p>
                <p>
                  There are no surprise fees beyond the quoted project cost.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="client-3"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What production services does Distinkt.co provide?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Distinkt.co operates exclusively as a talent agency. We do NOT
                  provide production services. Clients are solely responsible
                  for all production-related matters including:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Production insurance and liability coverage</li>
                  <li>Equipment rental and technical support</li>
                  <li>Location permits and releases</li>
                  <li>Crew hiring (beyond the Talent)</li>
                  <li>Safety protocols and risk management</li>
                  <li>Travel and accommodation arrangements</li>
                </ul>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="client-4"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How does payment work?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Payment schedules vary by project type and are detailed in
                  each engagement contract:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>
                    <strong>Single-day projects:</strong> Payment due before
                    production begins
                  </li>
                  <li>
                    <strong>Multi-day productions:</strong> Often split into
                    installments (e.g., 50% upon contract, 50% at production
                    start)
                  </li>
                  <li>
                    <strong>Extended engagements:</strong> Monthly or
                    milestone-based payments
                  </li>
                </ul>
                <p className="mt-3">
                  All payments are processed through Distinkt.co. Work will not
                  proceed to the next phase until payment for the current phase
                  is received.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="client-5"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How are Talent vetted?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  All Talent undergo a comprehensive vetting process including
                  portfolio quality assessment, professional experience
                  verification, technical capability evaluation, and industry
                  reputation checks. Our curation team maintains high standards
                  to ensure you're connected with qualified professionals.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Intellectual Property */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            Intellectual Property
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="ip-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Who owns the creative work produced through Distinkt.co
                projects?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Unless otherwise specified in the engagement contract, Clients will receive the rights necessary to use the final delivered work product for the agreed purpose. In some cases—particularly with photography, illustration, or other licensed creative work—Talent may retain ownership and grant a limited-use license to the Client.
                </p>
                <p>
                  Talent typically retains the right to use the work for portfolio and self-promotional purposes. Distinkt.co may showcase project details in case studies and marketing materials with the Client's prior consent.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="ip-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What happens with my content on the platform?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  By submitting content to our Platform, you retain ownership
                  but grant us a non-exclusive, worldwide, royalty-free license
                  to display your content, process it through AI systems for
                  matching purposes, and create anonymized derivatives solely
                  for improving Platform matching. This license is limited to
                  employment facilitation purposes only and does not transfer
                  ownership of your content.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Privacy and Data */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            Privacy and Data
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem
              value="privacy-1"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How is my data used on the platform?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Information you provide may be processed by AI systems
                  specifically for employment matching purposes. Your data will
                  be used to train and improve our matching algorithms
                  exclusively for connecting Talent with Clients. All AI
                  training is limited to employment-related purposes.
                </p>
                <p className="text-sm font-medium">
                  We do not sell personal data to third parties. Commission
                  structures are business terms, not sale of personal data. See
                  our Privacy Policy for full details.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="privacy-2"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What are my privacy rights?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Depending on your location, you may have rights to access,
                  correct, delete, export, restrict, or object to processing of
                  your personal data. California residents have additional
                  rights under CCPA. To exercise these rights, contact
                  privacy@distinkt.co.
                </p>
                <p className="text-sm font-medium">
                  Note: For users outside the US, data will be transferred to
                  and processed in the United States. By using our Platform, you
                  explicitly consent to this transfer.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Platform Benefits */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            Platform Benefits
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem
              value="platform-1"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Does AI replace agents or production companies?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  No. Distinkt doesn't replace human collaboration—it amplifies it by making discovery smarter and faster. Agents and producers still play a critical role in negotiation, execution, and strategy.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="platform-2"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Won't rate-setting drive prices down?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  In some cases, yes—especially at entry level. But it also creates access. Brands that never worked with professional creatives before can now afford to. That expands the sector, leading to more opportunities at every tier. Successful creatives grow their rates over time.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="platform-3"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Why not just use LinkedIn?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  Because LinkedIn isn't built for creative storytelling. Distinkt is purpose-built: curated reels, treatments, briefs, and a matching engine designed for brands and creatives—not generic networking.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* International Users */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            International Users
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="intl-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                Can I use Distinkt.co from outside the United States?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  Yes, but important restrictions apply. The Platform is
                  operated from the United States and governed by US law. By
                  using the Platform from outside the US, you:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>
                    Accept US jurisdiction and waive claims under your local
                    laws
                  </li>
                  <li>Are solely responsible for compliance with local laws</li>
                  <li>
                    Acknowledge we have not reviewed the Platform for use in
                    your location
                  </li>
                  <li>Consent to data transfer to the United States</li>
                  <li>Must ensure payments comply with your local laws</li>
                </ul>
                <p className="mt-3 text-sm font-medium">
                  All disputes must be resolved through US arbitration in Los
                  Angeles, California.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="intl-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How are international payments handled?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  All transactions are in US Dollars unless explicitly agreed
                  otherwise. International users are responsible for:
                </p>
                <ul className="list-disc pl-6 space-y-1">
                  <li>Currency conversion fees</li>
                  <li>International transaction fees</li>
                  <li>Ensuring payments comply with local laws</li>
                  <li>Any taxes or duties in their jurisdiction</li>
                </ul>
                <p className="mt-3">
                  We may restrict payment methods based on your location.
                  Distinkt.co is not responsible for exchange rate fluctuations.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Dispute Resolution */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">
            Dispute Resolution
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem
              value="dispute-1"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                How are disputes handled?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p className="mb-3">
                  We encourage informal resolution first. If that fails,
                  disputes proceed to mediation, then binding arbitration:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>
                    <strong>Claims under $250,000:</strong> American Arbitration
                    Association
                  </li>
                  <li>
                    <strong>Claims $250,000 or more:</strong> JAMS arbitration
                  </li>
                </ul>
                <p className="mt-3">
                  All arbitration takes place in Los Angeles, California. The
                  prevailing party may recover reasonable attorneys' fees and
                  costs. You waive the right to participate in class actions.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="dispute-2"
              className="border-b border-gray-200"
            >
              <AccordionTrigger className="text-lg font-medium hover:no-underline">
                What if I have an issue with my profile after termination?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-base">
                <p>
                  If your profile remains visible after account termination, we
                  have a 30-day cure period from receipt of written notice to
                  address the issue. We will use commercially reasonable efforts
                  to remove or correct the identified content. You waive any
                  claims related to content that is removed within this cure
                  period.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Contact Information */}
        <div className="mt-16 text-center">
          <p className="text-muted-foreground mb-4">
            Still have questions? Here's how to reach us:
          </p>
          <div className="space-y-2">
            <p className="text-sm">
              <strong>General Support:</strong>{" "}
              <a
                href="mailto:support@distinkt.co"
                className="text-[#6A8D8D] hover:underline"
              >
                support@distinkt.co
              </a>
            </p>
            <p className="text-sm">
              <strong>Privacy Inquiries:</strong>{" "}
              <a
                href="mailto:privacy@distinkt.co"
                className="text-[#6A8D8D] hover:underline"
              >
                privacy@distinkt.co
              </a>
            </p>
            <p className="text-sm">
              <strong>Legal Questions:</strong>{" "}
              <a
                href="mailto:legal@distinkt.co"
                className="text-[#6A8D8D] hover:underline"
              >
                legal@distinkt.co
              </a>
            </p>
            <p className="text-sm mt-4">
              <strong>Mailing Address:</strong> Distinkt.co, Los Angeles, CA,
              USA
            </p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
