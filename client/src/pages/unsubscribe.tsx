import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, AlertCircle, Mail } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import PublicLayout from "@/components/layout/public-layout";

export default function UnsubscribePage() {
  const [location] = useLocation();
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'already_unsubscribed'>('loading');
  const [email, setEmail] = useState<string>('');
  const [isResubscribing, setIsResubscribing] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get('email');
    const token = urlParams.get('token');

    if (!emailParam || !token) {
      setStatus('error');
      return;
    }

    setEmail(emailParam);
    handleUnsubscribe(emailParam, token);
  }, [location]);

  const handleUnsubscribe = async (email: string, token: string) => {
    try {
      const response = await fetch('/api/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token })
      });

      const data = await response.json();
      
      if (data.alreadyUnsubscribed) {
        setStatus('already_unsubscribed');
      } else {
        setStatus('success');
      }
    } catch (error) {
      console.error('Unsubscribe error:', error);
      setStatus('error');
    }
  };

  const handleResubscribe = async () => {
    if (!email) return;
    
    setIsResubscribing(true);
    try {
      await fetch('/api/resubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      setStatus('success');
      // Refresh page to show resubscribed state
      window.location.reload();
    } catch (error) {
      console.error('Resubscribe error:', error);
    } finally {
      setIsResubscribing(false);
    }
  };

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return (
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <Mail className="mx-auto h-12 w-12 text-blue-500 mb-4" />
              <CardTitle>Processing your request...</CardTitle>
              <CardDescription>Please wait while we unsubscribe you from our emails.</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'success':
        return (
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <CardTitle>You've been unsubscribed</CardTitle>
              <CardDescription>
                {email} has been successfully removed from our email list.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Unsubscribed by mistake?
              </p>
              <Button 
                onClick={handleResubscribe}
                disabled={isResubscribing}
                variant="outline"
                className="w-full"
              >
                {isResubscribing ? 'Resubscribing...' : 'Click here to resubscribe'}
              </Button>
            </CardContent>
          </Card>
        );

      case 'already_unsubscribed':
        return (
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <CardTitle>Already unsubscribed</CardTitle>
              <CardDescription>
                {email} is already unsubscribed from our email list.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Want to receive our emails again?
              </p>
              <Button 
                onClick={handleResubscribe}
                disabled={isResubscribing}
                className="w-full"
              >
                {isResubscribing ? 'Resubscribing...' : 'Click here to resubscribe'}
              </Button>
            </CardContent>
          </Card>
        );

      case 'error':
        return (
          <Card className="max-w-md mx-auto mt-8">
            <CardHeader className="text-center">
              <AlertCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
              <CardTitle>Something went wrong</CardTitle>
              <CardDescription>
                We couldn't process your unsubscribe request. The link may be invalid or expired.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-gray-600">
                If you continue to receive emails, please contact our support team.
              </p>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <PublicLayout
      title="Unsubscribe | Distinkt.co"
      description="Unsubscribe from Distinkt.co email notifications"
    >
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          {renderContent()}
        </div>
      </div>
    </PublicLayout>
  );
}