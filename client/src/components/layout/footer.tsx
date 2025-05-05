import React from 'react';
import { Link } from 'wouter';
import { DistinktWordmark } from '@/components/ui/logo';
import { 
  Mail, 
  Phone, 
  Instagram, 
  Twitter, 
  Linkedin, 
  Video, 
  Mailbox, 
  MessageSquare 
} from 'lucide-react';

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
                  <Link href="/blog">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Blog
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
                <li>
                  <Link href="/director-agreement">
                    <div className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                      Director Agreement
                    </div>
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        
        {/* Contact and Social */}
        <div className="mt-12 pt-8 border-t">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center space-x-4">
              <a href="mailto:info@distinkt.co" className="text-[#6A8D8D] hover:text-[#5A7D7D] transition-colors">
                <Mail className="h-5 w-5" />
              </a>
              <a href="tel:+1234567890" className="text-[#6A8D8D] hover:text-[#5A7D7D] transition-colors">
                <Phone className="h-5 w-5" />
              </a>
              <a href="https://instagram.com/distinkt.co" target="_blank" rel="noopener noreferrer" className="text-[#6A8D8D] hover:text-[#5A7D7D] transition-colors">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="https://twitter.com/distinkt_co" target="_blank" rel="noopener noreferrer" className="text-[#6A8D8D] hover:text-[#5A7D7D] transition-colors">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="https://linkedin.com/company/distinkt-co" target="_blank" rel="noopener noreferrer" className="text-[#6A8D8D] hover:text-[#5A7D7D] transition-colors">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
            
            <p className="text-center md:text-right text-sm text-[#6A8D8D]/80">
              &copy; {new Date().getFullYear()} <span className="font-medium">Distinkt.co</span>. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};