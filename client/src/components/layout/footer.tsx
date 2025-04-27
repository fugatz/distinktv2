import React from 'react';
import { Link } from 'wouter';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t py-8 md:py-12">
      <div className="container">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold">Distinkt.co</h3>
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
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      How it works
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/services">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Services
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/pricing">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Pricing
                    </a>
                  </Link>
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Company</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/about">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      About us
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/blog">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Blog
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/contact">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Contact
                    </a>
                  </Link>
                </li>
              </ul>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/terms">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Terms of Service
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Privacy Policy
                    </a>
                  </Link>
                </li>
                <li>
                  <Link href="/director-agreement">
                    <a className="text-muted-foreground hover:text-foreground transition-colors">
                      Director Agreement
                    </a>
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="mt-8 pt-8 border-t text-center md:text-left text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Distinkt.co. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};