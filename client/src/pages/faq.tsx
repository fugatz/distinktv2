import React from 'react';
import PageContainer from '@/components/layout/page-container';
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
        <h1 className="text-3xl font-bold mb-6 text-center">Frequently Asked Questions</h1>
        <p className="text-muted-foreground mb-10 text-center">
          Find answers to common questions about the Distinkt.co platform
        </p>

        {/* Intellectual Property Section */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">Intellectual Property</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="ip-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Who owns the creative work produced through Distinkt.co projects?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p className="mb-3">
                  Unless otherwise specified in project agreements, most engagements facilitated through Distinkt.co are considered "work for hire" under copyright law. This means the intellectual property rights to the work product are assigned to the client upon payment. Directors should understand that when accepting projects through our platform, they are typically transferring ownership of their creative work to the client.
                </p>
                <p className="text-sm font-medium">
                  Note: Actual classification as "work for hire" depends on specific contract terms and local laws. Directors are encouraged to review contracts independently.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="ip-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Are there exceptions to the work-for-hire arrangement?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Yes, in certain jurisdictions where local law restricts work-for-hire provisions or requires specific types of assignments, our contracts will include appropriate language to comply with these requirements while still ensuring clients receive the rights they need. Our legal team stays current on intellectual property laws globally to ensure proper handling of these matters.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="ip-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Can directors retain any rights to their work?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p className="mb-3">
                  This depends entirely on the specific agreement negotiated for each project. While the standard arrangement transfers full rights to the client, some projects may involve negotiated terms that allow directors to retain certain rights, such as including the work in their portfolio or reels, or retaining rights in specific territories. Any such arrangements must be explicitly documented in the project contract before work begins.
                </p>
                <p className="text-sm font-medium">
                  Directors may request portfolio use rights during contracting, but such usage is not guaranteed unless explicitly agreed to in writing.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Directors with Existing Representation */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">Directors with Existing Representation</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="rep-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What if I already have representation in certain markets?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p className="mb-3">
                  Distinkt.co understands that many directors have existing representation agreements in specific territories or markets. Our platform is designed to accommodate these arrangements. Directors can easily mark off specific countries or territories where they are not available for representation due to existing exclusivity agreements. This ensures we only promote and match you for projects in markets where you're free to work through our platform.
                </p>
                <p className="text-sm font-medium">
                  Directors are by default considered available globally unless they explicitly restrict territories during onboarding.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="rep-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How do I indicate my territory restrictions?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  During the onboarding process and within your director dashboard, you'll find a territory management section where you can specify exactly which countries or regions should be excluded from your availability. You can update these settings at any time as your representation agreements change. Our matching algorithm respects these boundaries and will only present you with opportunities in territories where you've indicated availability.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* About Distinkt.co */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">About Distinkt.co</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="about-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What is Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Distinkt.co is an AI-powered platform that represents the creative evolution of the traditional talent agency. We connect commercial directors with clients (agencies, brands, and production companies) through intelligent matching based on project requirements and director capabilities. Based in Hollywood, California, we represent talent worldwide.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="about-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Who created Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Distinkt.co was founded by award-winning commercial producers with over 40 years of industry experience. Our team brings unparalleled expertise to the challenge of connecting creative talent with the right opportunities. As a Hollywood-based company, we combine cutting-edge technology with deep industry connections.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="about-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What types of projects does Distinkt.co support?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  We've built a comprehensive platform that handles projects of every scale—from quick social media assets to high-end broadcast commercials and everything in between. Our platform is designed to support all commercial production needs, regardless of project scope or budget.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* For Directors */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">For Directors</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="dir-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How do I join Distinkt.co as a director?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  You can sign up through our website. The process includes creating a profile, uploading your portfolio, and completing our director questionnaire which helps us understand your unique style and preferences.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dir-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Is there a fee to join as a director?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  There is no fee to join the platform. Distinkt.co operates on a commission-based model, taking 10% of your compensation when you secure a project through our platform.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dir-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How does Distinkt.co match me with projects?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  We use a combination of AI technology and human curation to match directors with appropriate projects. Our platform analyzes both project requirements and director capabilities, including your portfolio, experience, and responses to our creative questionnaire.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dir-4" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How is the 10% commission handled?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  When you're selected for a project through our platform, the client pays Distinkt.co for your services. We deduct our 10% commission from the total amount and remit the remaining 90% to you.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dir-5" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Am I exclusively represented by Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  No. Our exclusivity applies only to engagements sourced through our platform. You remain free to secure work through other channels and representation.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dir-6" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What happens if I get follow-up work from a client I met through Distinkt.co?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  For any follow-on work with clients introduced through our platform within 24 months of the initial introduction, you are obligated to process payment through Distinkt.co and the same commission structure applies.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* For Clients */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">For Clients</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="client-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How do I find directors for my project?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Simply create an account, submit your project brief with detailed requirements, and our platform will match you with appropriate directors based on your needs. You'll receive both AI-matched and human-curated recommendations.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="client-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Is there a fee to use Distinkt.co as a client?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  There is no direct fee for clients. The directors pay a commission to Distinkt.co from their compensation.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="client-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How are directors vetted?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  All directors on our platform go through a verification process. Additionally, our curation team evaluates directors' work and assigns curation tags that help match them with appropriate projects.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Legal & Technical */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">Legal & Technical</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="legal-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How is my data used on the platform?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Information shared on the platform may be processed by artificial intelligence systems for the purpose of matching directors with client projects and improving our services. This data is also used for internal AI training purposes to enhance our matching algorithms and platform functionality. All data usage complies with our privacy policy and is restricted to improving the experience and effectiveness of the Distinkt.co platform.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="legal-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How are disputes handled?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  We encourage parties to resolve disputes informally whenever possible. If that's not possible, our terms outline a dispute resolution process that includes mediation followed by arbitration. All disputes are governed by the laws of the State of California, and arbitration will be conducted in Los Angeles unless otherwise agreed. Claims over $250,000 will be handled through JAMS arbitration.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="legal-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Does Distinkt.co handle payments?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Yes, Distinkt.co facilitates payments between clients and directors. Clients pay Distinkt.co directly, and we disburse payment to directors after deducting our commission.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Employment and Compliance */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">Employment and Compliance</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="emp-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                Who serves as the Employer of Record?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  The Employer of Record (EOR) arrangement can vary depending on several factors including the director selected, location of work performed, and nationality of the director. We partner with trusted international Employer of Record (EOR) providers and legal advisors to ensure proper classification and compliance across jurisdictions.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="emp-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What about tax documentation and payments?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Distinkt.co manages U.S. tax compliance and works with international partners to assist with cross-border payment and reporting. This includes handling W-9 forms, 1099s, international tax treaties, and any required withholding. Directors are responsible for ensuring compliance with local tax obligations in their country of residence. Our payment systems accommodate various currencies and international banking requirements.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* International Projects */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">International Projects</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="int-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How do you handle international projects and directors?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  For international engagements, we navigate the complex legal and tax requirements across different jurisdictions. Depending on the situation, we may utilize our network of local partners, establish appropriate legal entities, or implement specific contractor agreements to ensure proper compliance. Our global expertise allows directors and clients to focus on creative work while we handle the administrative complexities.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="int-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What about tax documentation and payments?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Distinkt.co manages U.S. tax compliance and works with international partners to assist with cross-border payment and reporting. This includes handling W-9 forms, 1099s, international tax treaties, and any required withholding. Directors are responsible for ensuring compliance with local tax obligations in their country of residence. Our payment systems accommodate various currencies and international banking requirements.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* The Matching Process */}
        <div className="mb-10">
          <h2 className="text-2xl font-semibold mb-4 text-[#6A8D8D]">The Matching Process</h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="match-1" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How does the AI matching work?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Our AI analyzes multiple factors including project requirements, director portfolios, technical capabilities, creative preferences, and responses to our questionnaire. It uses this information to identify directors whose style and experience align with the project's needs.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="match-2" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What role do humans play in the curation process?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  While our AI provides initial matches, our expert team reviews and refines these recommendations. We add curation tags that aren't visible to directors but help clients find the right talent for their projects.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="match-3" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How long does the matching process take?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Initial AI matches are generated immediately after submitting your project brief. Our team then reviews these matches within 24-48 hours to provide refined recommendations.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="match-4" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                How are directors' creative styles evaluated?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  We use a combination of portfolio analysis and our director questionnaire, which includes both structured questions about creative preferences and open-ended questions about their approach and philosophy.
                </p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="match-5" className="border-b border-gray-200">
              <AccordionTrigger className="text-base font-medium hover:no-underline">
                What if I'm not satisfied with my matches?
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                <p>
                  Contact our team, and we'll work with you to refine your brief or provide additional recommendations based on more specific criteria.
                </p>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* Contact Information */}
        <div className="mt-16 text-center">
          <p className="text-muted-foreground">
            If you have additional questions not covered here, please contact us at{" "}
            <a href="mailto:info@distinkt.co" className="text-[#6A8D8D] hover:underline">
              info@distinkt.co
            </a>{" "}
            or <span className="whitespace-nowrap">(310) 555-1234</span>.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}