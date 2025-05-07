import React from 'react';
import { Link } from 'wouter';
import { DistinktWordmark } from '@/components/ui/logo';
import { PlusCircle } from 'lucide-react';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t py-8 md:py-12">
      <div className="container">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="space-y-4">
            <DistinktWordmark width={180} height={45} />
            <p className="text-sm text-muted-foreground max-w-sm">
              Connecting commercial directors with clients through intelligent project matching.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/how-it-works">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      How it works
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/services">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Services
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/pricing">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Pricing
                    </div>
                  </Link>
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      About us
                    </div>
                  </Link>
                </li>

                <li>
                  <Link href="/contact">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Contact
                    </div>
                  </Link>
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/terms">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Terms of Service
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Privacy Policy
                    </div>
                  </Link>
                </li>

              </ul>
            </div>
          </div>
        </div>
        
        {/* FAQ Section */}
        <div className="mt-12 pt-8 border-t">
          <div className="max-w-3xl mx-auto mb-8">
            <h3 className="text-lg font-medium mb-4 text-center">Frequently Asked Questions</h3>
            <Accordion type="single" collapsible className="w-full">
              
              {/* Intellectual Property */}
              <AccordionItem value="item-1" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  Who owns the creative work produced through Distinkt.co projects?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p className="mb-2">
                    Unless otherwise specified in project agreements, most engagements facilitated through Distinkt.co are considered "work for hire" under copyright law. This means the intellectual property rights to the work product are assigned to the client upon payment. Directors should understand that when accepting projects through our platform, they are typically transferring ownership of their creative work to the client.
                  </p>
                  <p className="text-xs font-medium">
                    Note: Actual classification as "work for hire" depends on specific contract terms and local laws. Directors are encouraged to review contracts independently.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Existing Representation */}
              <AccordionItem value="item-2" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  What if I already have representation in certain markets?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p className="mb-2">
                    Distinkt.co understands that many directors have existing representation agreements in specific territories or markets. Our platform is designed to accommodate these arrangements. Directors can easily mark off specific countries or territories where they are not available for representation due to existing exclusivity agreements. This ensures we only promote and match you for projects in markets where you're free to work through our platform.
                  </p>
                  <p className="text-xs font-medium">
                    Directors are by default considered available globally unless they explicitly restrict territories during onboarding.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Commission Structure */}
              <AccordionItem value="item-3" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  How is the 10% commission handled?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p>
                    When you're selected for a project through our platform, the client pays Distinkt.co for your services. We deduct our 10% commission from the total amount and remit the remaining 90% to you.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Exclusivity */}
              <AccordionItem value="item-4" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  Am I exclusively represented by Distinkt.co?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p>
                    No. Our exclusivity applies only to engagements sourced through our platform. You remain free to secure work through other channels and representation.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Follow-up Work */}
              <AccordionItem value="item-5" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  What happens if I get follow-up work from a client I met through Distinkt.co?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p>
                    For any follow-on work with clients introduced through our platform within 24 months of the initial introduction, you are obligated to process payment through Distinkt.co and the same commission structure applies.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Data Usage */}
              <AccordionItem value="item-6" className="border-b border-gray-200">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  How is my data used on the platform?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p>
                    Information shared on the platform may be processed by artificial intelligence systems for the purpose of matching directors with client projects and improving our services. This data is also used for internal AI training purposes to enhance our matching algorithms and platform functionality. All data usage complies with our privacy policy and is restricted to improving the experience and effectiveness of the Distinkt.co platform.
                  </p>
                </AccordionContent>
              </AccordionItem>
              
              {/* Dispute Resolution */}
              <AccordionItem value="item-7">
                <AccordionTrigger className="text-sm font-medium hover:no-underline">
                  How are disputes handled?
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  <p>
                    We encourage parties to resolve disputes informally whenever possible. If that's not possible, our terms outline a dispute resolution process that includes mediation followed by arbitration. All disputes are governed by the laws of the State of California, and arbitration will be conducted in Los Angeles unless otherwise agreed. Claims over $250,000 will be handled through JAMS arbitration.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
          
          {/* Copyright */}
          <div className="flex justify-center">
            <p className="text-center text-sm text-[#6A8D8D]/80">
              &copy; {new Date().getFullYear()} <span className="font-medium">Distinkt.co</span>. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};