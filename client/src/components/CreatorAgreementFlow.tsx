import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCircle, ExternalLink, FileText, User, Eye } from 'lucide-react';
import { Link } from 'wouter';

interface CreatorAgreementFlowProps {
  creatorData: {
    name: string;
    email: string;
    socialHandles?: string;
  };
  onAgreementComplete: () => void;
  onCancel: () => void;
}

interface AgreementResponse {
  success: boolean;
  documentId: string;
  embeddedSigningUrl: string;
  message: string;
}

export default function CreatorAgreementFlow({ 
  creatorData, 
  onAgreementComplete, 
  onCancel 
}: CreatorAgreementFlowProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [agreementData, setAgreementData] = useState<AgreementResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<'review' | 'signing' | 'complete'>('review');
  const [agreementChecked, setAgreementChecked] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);
  const [privacyChecked, setPrivacyChecked] = useState(false);

  const handleCreateAgreement = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/boldsign/creator-agreement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(creatorData),
      });

      const data = await response.json();

      if (data.success) {
        setAgreementData(data);
        setStep('signing');
      } else {
        setError(data.message || 'Failed to create agreement');
      }
    } catch (err) {
      setError('Network error occurred while creating agreement');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSigningComplete = () => {
    setStep('complete');
    // In a real implementation, this would be triggered by a webhook
    // For now, we'll simulate completion after the user confirms
  };

  const handleConfirmCompletion = () => {
    onAgreementComplete();
  };

  if (step === 'review') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Creator Agreement Review
          </CardTitle>
          <CardDescription>
            Please review your information before proceeding with the creator agreement
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              Creator Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Name:</span>
                <p className="text-gray-700">{creatorData.name}</p>
              </div>
              <div>
                <span className="font-medium">Email:</span>
                <p className="text-gray-700">{creatorData.email}</p>
              </div>
              {creatorData.socialHandles && (
                <div className="md:col-span-2">
                  <span className="font-medium">Social Handles:</span>
                  <p className="text-gray-700">{creatorData.socialHandles}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Creator Agreement
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                Please review the Creator Agreement which outlines the terms of our partnership and your rights as a creator on our platform.
              </p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => window.open('https://api.boldsign.com/v1/document/download?documentId=cdba9b15-5141-4a47-8bbc-cfe7d4fc3c38', '_blank')}
                className="flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                View Full Agreement
              </Button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="agreement" 
                  checked={agreementChecked}
                  onCheckedChange={(checked) => setAgreementChecked(checked === true)}
                  className="mt-1"
                />
                <label htmlFor="agreement" className="text-sm text-gray-700 leading-relaxed cursor-pointer">
                  I have reviewed and agree to the <strong>Creator Agreement</strong> and understand the terms of partnership with Distinkt.co
                </label>
              </div>
              
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="terms" 
                  checked={termsChecked}
                  onCheckedChange={(checked) => setTermsChecked(checked === true)}
                  className="mt-1"
                />
                <label htmlFor="terms" className="text-sm text-gray-700 leading-relaxed cursor-pointer">
                  I agree to the{' '}
                  <Link href="/terms" className="text-blue-600 hover:underline font-medium">
                    Terms of Service
                  </Link>
                </label>
              </div>
              
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="privacy" 
                  checked={privacyChecked}
                  onCheckedChange={(checked) => setPrivacyChecked(checked === true)}
                  className="mt-1"
                />
                <label htmlFor="privacy" className="text-sm text-gray-700 leading-relaxed cursor-pointer">
                  I agree to the{' '}
                  <Link href="/privacy" className="text-blue-600 hover:underline font-medium">
                    Privacy Policy
                  </Link>
                </label>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-4">
            <Button 
              onClick={handleCreateAgreement}
              disabled={isLoading || !agreementChecked || !termsChecked || !privacyChecked}
              className="flex-1"
            >
              {isLoading ? 'Creating Agreement...' : 'Proceed to Agreement'}
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
          
          {(!agreementChecked || !termsChecked || !privacyChecked) && (
            <p className="text-xs text-gray-500 text-center">
              Please review and accept all agreements before proceeding
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  if (step === 'signing') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Sign Creator Agreement
          </CardTitle>
          <CardDescription>
            Your agreement has been prepared and is ready for signing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h3 className="font-medium mb-2">Agreement Details</h3>
            <div className="text-sm space-y-1">
              <p><span className="font-medium">Document ID:</span> {agreementData?.documentId}</p>
              <p><span className="font-medium">Status:</span> Ready for Signature</p>
            </div>
          </div>

          <Alert>
            <ExternalLink className="h-4 w-4" />
            <AlertDescription>
              Click the button below to open the signing interface. The document will open in a new window where you can review and sign the agreement.
            </AlertDescription>
          </Alert>

          <div className="flex gap-3 pt-4">
            <Button 
              onClick={() => window.open(agreementData?.embeddedSigningUrl, '_blank')}
              className="flex-1 flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              Open Signing Interface
            </Button>
            <Button variant="outline" onClick={handleSigningComplete}>
              I've Completed Signing
            </Button>
          </div>

          <div className="text-center">
            <Button variant="ghost" onClick={onCancel} className="text-gray-500">
              Cancel Registration
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (step === 'complete') {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Agreement Complete
          </CardTitle>
          <CardDescription>
            Your creator agreement has been successfully processed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-green-50 p-4 rounded-lg text-center">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-3" />
            <h3 className="font-medium text-green-800 mb-2">Welcome to Distinkt.co!</h3>
            <p className="text-green-700 text-sm">
              Your creator agreement has been signed and your account is now active. 
              You can start building your profile and receiving project opportunities.
            </p>
          </div>

          <div className="flex justify-center pt-4">
            <Button onClick={handleConfirmCompletion} className="px-8">
              Continue to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return null;
}