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
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="space-y-4">
            <DistinktWordmark className="text-xl" />
            <p className="text-sm text-muted-foreground max-w-sm">
              Connecting commercial directors with clients through intelligent project matching.
            </p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Platform</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/how-it-works" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      How it works
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/services" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      Services
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/pricing" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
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
                  <Link href="/about" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      About us
                    </div>
                  </Link>
                </li>
                
                <li>
                  <Link href="/faq" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      FAQ
                    </div>
                  </Link>
                </li>

                <li>
                  <Link href="/contact" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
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
                  <Link href="/terms" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      Terms of Service
                    </div>
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" onClick={() => window.scrollTo(0, 0)}>
                    <div className="text-muted-foreground hover:text-[#FFA500] transition-colors cursor-pointer">
                      Privacy Policy
                    </div>
                  </Link>
                </li>

              </ul>
            </div>
          </div>
        </div>
        
        {/* Copyright */}
        <div className="mt-8 pt-4 border-t">
          <p className="text-center text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Distinkt.co. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};