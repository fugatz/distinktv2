import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClientAgreementPreviewProps {
  onAgree?: () => void;
  onClose?: () => void;
  showActions?: boolean;
}

const ClientAgreementPreview: React.FC<ClientAgreementPreviewProps> = ({ 
  onAgree, 
  onClose,
  showActions = true
}) => {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Use the static agreement content for now
  useEffect(() => {
    const fetchAgreement = async () => {
      try {
        setLoading(true);
        
        // For development, we'll use the hardcoded content since the static file may not be accessible
        // In production, this would be fetched from an API endpoint or static file
        const agreementContent = `# DISTINKT.CO PLATFORM TERMS AND CONDITIONS

*Last Updated: May 17, 2025*

Welcome to Distinkt.co, we're excited to have you join our platform that connects clients with commercial directors. Please read these terms and conditions carefully as they govern your use of our services.

## 1. Agreement to Terms

By accessing or using the Distinkt.co platform, you agree to be bound by these Terms and Conditions. If you disagree with any part of these terms, you may not access the service.

## 2. Description of Service

Distinkt.co provides a platform that connects clients with commercial directors through an AI-powered matching system. Our service includes project management tools, communications systems, and portfolio management capabilities.

## 3. User Accounts

### 3.1 Registration
To use certain features of the platform, you must register for an account. You agree to provide accurate, current, and complete information during the registration process and to update such information to keep it accurate, current, and complete.

### 3.2 Account Security
You are responsible for safeguarding your password and for all activities that occur under your account. You agree to notify us immediately of any unauthorized use of your account.

## 4. Client Responsibilities

As a client using Distinkt.co, you agree to:

a) Provide clear and accurate project briefs
b) Respond to communications in a timely manner
c) Respect the creative work and intellectual property of directors
d) Use the platform for legitimate commercial projects only
e) Pay any agreed-upon fees for services rendered through the platform

## 5. Project Management

### 5.1 Project Creation
Clients may create projects on the platform by submitting a creative brief. We will use our matching algorithm to connect you with suitable directors based on your requirements.

### 5.2 Project Communication
All initial project communications should occur through our platform. This ensures proper documentation and protects all parties involved.

## 6. Intellectual Property

### 6.1 Ownership of Creative Work
Unless explicitly agreed otherwise in a separate contract between you and a director, directors retain all intellectual property rights to their creative work until final payment and delivery. After project completion and full payment, intellectual property rights transfer according to the terms specified in your direct agreement with the director.

### 6.2 Portfolio Usage
Directors may use completed work in their portfolios unless the client has requested confidentiality in writing before project commencement.

## 7. Fees and Payment

### 7.1 Platform Fees
Distinkt.co may charge fees for certain premium features or services. All fees will be clearly communicated before any charges are incurred.

### 7.2 Payment Processing
Any payments between clients and directors facilitated through our platform are subject to our payment processing terms, including applicable processing fees.

## 8. Prohibited Conduct

Users of Distinkt.co may not:

a) Upload or transmit any content that infringes upon intellectual property rights
b) Use the service for any illegal purpose
c) Impersonate any person or entity
d) Interfere with or disrupt the service
e) Attempt to gain unauthorized access to any portion of the platform

## 9. Termination

We reserve the right to terminate or suspend your account at our sole discretion, without notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties, or for any other reason.

## 10. Limitation of Liability

To the maximum extent permitted by law, Distinkt.co shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible losses resulting from your use or inability to use the service.

## 11. Changes to Terms

We reserve the right to modify these terms at any time. We will provide notice of significant changes by posting an announcement on our platform or sending you an email.

## 12. Governing Law

These Terms shall be governed by the laws of the State of California, without respect to its conflict of laws principles.

## 13. Contact Information

If you have any questions about these Terms, please contact us at support@distinkt.co.

By clicking "I Accept" or by continuing to use the Distinkt.co platform, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions.`;
        
        setContent(agreementContent);
        setLoading(false);
      } catch (err) {
        console.error('Error loading agreement:', err);
        setError(err instanceof Error ? err.message : 'Failed to load agreement');
        toast({
          title: 'Error',
          description: 'Could not load the client agreement. Please try again later.',
          variant: 'destructive',
        });
        setLoading(false);
      }
    };

    fetchAgreement();
  }, [toast]);

  // Simple markdown renderer
  const renderMarkdown = (markdown: string) => {
    return (
      <div className="prose prose-slate max-w-none dark:prose-invert">
        {markdown.split('\n').map((line, index) => {
          if (line.startsWith('# ')) {
            return <h1 key={index} className="text-2xl font-bold mt-6 mb-4">{line.substring(2)}</h1>;
          } else if (line.startsWith('## ')) {
            return <h2 key={index} className="text-xl font-bold mt-5 mb-3">{line.substring(3)}</h2>;
          } else if (line.startsWith('### ')) {
            return <h3 key={index} className="text-lg font-bold mt-4 mb-2">{line.substring(4)}</h3>;
          } else if (line.startsWith('*') && line.endsWith('*')) {
            return <p key={index} className="italic my-2">{line.substring(1, line.length - 1)}</p>;
          } else if (line.startsWith('a) ') || line.startsWith('b) ') || line.startsWith('c) ') || 
                     line.startsWith('d) ') || line.startsWith('e) ')) {
            return <li key={index} className="ml-8 my-1">{line}</li>;
          } else if (line.trim() === '') {
            return <div key={index} className="h-4"></div>;
          } else {
            return <p key={index} className="my-2">{line}</p>;
          }
        })}
      </div>
    );
  };

  const handleDownload = () => {
    // Create a Blob from the content
    const blob = new Blob([content], { type: 'text/markdown' });
    
    // Create a URL for the Blob
    const url = URL.createObjectURL(blob);
    
    // Create a download link
    const a = document.createElement('a');
    a.href = url;
    a.download = 'client_agreement.md';
    document.body.appendChild(a);
    
    // Trigger the download
    a.click();
    
    // Clean up
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-sm text-muted-foreground">Loading client agreement...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center p-8 border rounded-md bg-destructive/5">
          <p className="text-destructive">{error}</p>
          <Button variant="outline" onClick={onClose} className="mt-4">
            Close
          </Button>
        </div>
      ) : (
        <>
          <Card>
            <CardContent className="p-6 max-h-[60vh] overflow-y-auto">
              {renderMarkdown(content)}
            </CardContent>
          </Card>
          
          {showActions && (
            <div className="flex justify-between items-center">
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download Agreement
              </Button>
              <div className="space-x-2">
                {onClose && (
                  <Button variant="outline" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                )}
                {onAgree && (
                  <Button size="sm" onClick={onAgree}>
                    I Accept
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ClientAgreementPreview;