import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import PersonaVerification from '@/components/PersonaVerification';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle, Clock, XCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

interface VerificationStatus {
  inquiryId?: string;
  status: string;
  verified: boolean;
  verifiedAt?: string;
}

export default function VerifyIdentityPage() {
  const [, navigate] = useLocation();
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: verificationStatus, isLoading } = useQuery<VerificationStatus>({
    queryKey: ['/api/persona/status', refreshKey],
    refetchInterval: (query) => {
      // If pending, check every 30 seconds for updates
      return query.state.data?.status === 'pending' ? 30000 : false;
    }
  });

  const handleVerificationComplete = (inquiryId: string, status: string) => {
    console.log('Verification completed:', { inquiryId, status });
    // Refresh status after completion
    setTimeout(() => {
      setRefreshKey(prev => prev + 1);
    }, 2000);
  };

  const handleVerificationError = (error: Error) => {
    console.error('Verification error:', error);
  };

  const getStatusDisplay = () => {
    if (!verificationStatus) return null;

    const { status, verified, verifiedAt } = verificationStatus;

    if (verified) {
      return (
        <Card className="border-2 border-green-200 bg-green-50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-green-900">Identity Verified</CardTitle>
                <CardDescription className="text-green-700">
                  Your identity has been successfully verified
                  {verifiedAt && ` on ${new Date(verifiedAt).toLocaleDateString()}`}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-white rounded-lg p-4 border border-green-200">
              <div className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">Verified Benefits</p>
                  <ul className="mt-2 space-y-1 text-sm text-gray-600">
                    <li>✓ Access to premium project opportunities</li>
                    <li>✓ Increased visibility to clients</li>
                    <li>✓ Higher trust rating on your profile</li>
                    <li>✓ Priority consideration for matches</li>
                  </ul>
                </div>
              </div>
            </div>
            <Link href="/dashboard">
              <Button className="w-full mt-4 bg-green-600 hover:bg-green-700" data-testid="button-back-to-dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      );
    }

    if (status === 'pending' || status === 'processing') {
      return (
        <Card className="border-2 border-blue-200 bg-blue-50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-blue-900">Verification Pending</CardTitle>
                <CardDescription className="text-blue-700">
                  Your identity verification is being reviewed
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-white rounded-lg p-4 border border-blue-200">
              <p className="text-sm text-gray-700">
                This usually takes a few minutes. We'll notify you once your verification is complete.
                You can close this page and check back later.
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full mt-4" data-testid="button-back-to-dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      );
    }

    if (status === 'declined' || status === 'failed') {
      return (
        <Card className="border-2 border-red-200 bg-red-50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-red-900">Verification Not Approved</CardTitle>
                <CardDescription className="text-red-700">
                  We were unable to verify your identity
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-white rounded-lg p-4 border border-red-200 mb-4">
              <p className="text-sm text-gray-700">
                Please contact our support team if you believe this was an error, or try again with different documents.
              </p>
            </div>
            <PersonaVerification
              onComplete={handleVerificationComplete}
              onError={handleVerificationError}
            />
          </CardContent>
        </Card>
      );
    }

    // Not started, created, or unknown status - show verification component
    if (status === 'not_started' || status === 'created' || !status) {
      return (
        <PersonaVerification
          onComplete={handleVerificationComplete}
          onError={handleVerificationError}
        />
      );
    }

    // Fallback for any other status
    return (
      <PersonaVerification
        onComplete={handleVerificationComplete}
        onError={handleVerificationError}
      />
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-sage-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <Shield className="w-16 h-16 text-sage-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900">Identity Verification</h1>
            <p className="mt-2 text-gray-600">Loading verification status...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-sage-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <Shield className="w-16 h-16 text-sage-600 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gray-900">Identity Verification</h1>
          <p className="mt-2 text-gray-600">
            Verify your identity to unlock premium opportunities and build trust with clients
          </p>
        </div>

        {/* Status/Verification Component */}
        {getStatusDisplay()}
      </div>
    </div>
  );
}
