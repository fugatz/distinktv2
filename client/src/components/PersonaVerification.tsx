import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PersonaVerificationProps {
  onComplete?: (inquiryId: string, status: string) => void;
  onError?: (error: Error) => void;
}

declare global {
  interface Window {
    Persona?: {
      Client: new (config: {
        inquiryId: string;
        onReady?: () => void;
        onComplete?: (result: { inquiryId: string; status: string; fields: any }) => void;
        onCancel?: (result: { inquiryId: string; sessionToken?: string }) => void;
        onError?: (error: Error) => void;
      }) => {
        open: () => void;
        close: () => void;
      };
    };
  }
}

export default function PersonaVerification({ onComplete, onError }: PersonaVerificationProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const clientRef = useRef<any>(null);
  const { toast } = useToast();

  // Load Persona SDK once
  useEffect(() => {
    let cancelled = false;

    const ensureSdk = async () => {
      if (window.Persona) {
        setSdkReady(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.withpersona.com/dist/persona-v5.1.2.js';
      script.async = true;
      script.crossOrigin = 'anonymous';

      script.onload = () => !cancelled && setSdkReady(true);
      script.onerror = () => {
        const err = new Error('Failed to load Persona SDK');
        console.error(err);
        toast({
          title: 'Error',
          description: 'Failed to load verification system. Please refresh.',
          variant: 'destructive',
        });
        onError?.(err);
      };

      document.body.appendChild(script);
    };

    ensureSdk();

    return () => {
      cancelled = true;
      try {
        clientRef.current?.close?.();
      } catch {}
    };
  }, [onError, toast]);

  const startVerification = async () => {
    if (!sdkReady || !window.Persona) {
      toast({
        title: 'Please wait',
        description: 'Verification system is loading…',
      });
      return;
    }

    setIsLoading(true);

    try {
      // Create the inquiry on the backend (sandbox or live)
      const resp = await fetch('/api/persona/create-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Include session cookies
        body: JSON.stringify({}), // Empty body required for edge infrastructure
      });

      if (!resp.ok) {
        const errorJson = await resp.json().catch(() => ({}));
        const msg = errorJson?.error || `Failed to create inquiry (HTTP ${resp.status})`;
        
        // Show specific error for authentication issues
        if (resp.status === 401) {
          toast({
            title: 'Authentication Required',
            description: 'Please log in to continue verification.',
            variant: 'destructive',
          });
          // Redirect to login after a moment
          setTimeout(() => {
            window.location.href = '/login?redirect=/verify-identity';
          }, 2000);
        }
        
        throw new Error(msg);
      }

      const { inquiryId } = await resp.json();
      if (!inquiryId) throw new Error('Backend did not return inquiryId');

      // Initialize with inquiryId (most robust)
      clientRef.current = new window.Persona.Client({
        inquiryId,
        onReady: () => {
          try {
            clientRef.current?.open();
          } catch (e) {
            console.error('Persona open() failed:', e);
          }
        },
        onComplete: async ({ inquiryId, status, fields }) => {
          console.log(`Persona complete: ${inquiryId} → ${status}`, fields);

          try {
            await fetch('/api/persona/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ inquiryId, status, fields }),
            });
          } catch (e) {
            console.error('POST /api/persona/complete failed:', e);
          }

          toast({
            title: 'Verification Complete',
            description: 'Your identity verification has been submitted.',
          });
          setIsLoading(false);
          onComplete?.(inquiryId, status);
        },
        onCancel: ({ inquiryId }) => {
          console.log(`Persona cancelled: ${inquiryId}`);
          toast({
            title: 'Verification Cancelled',
            description: 'You can finish this anytime from your dashboard.',
          });
          setIsLoading(false);
        },
        onError: (error) => {
          console.error('Persona SDK error:', error);
          toast({
            title: 'Verification Error',
            description: error?.message || 'An error occurred during verification.',
            variant: 'destructive',
          });
          setIsLoading(false);
          onError?.(error);
        },
      });
    } catch (error: any) {
      console.error('startVerification failed:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to start verification.',
        variant: 'destructive',
      });
      setIsLoading(false);
      onError?.(error);
    }
  };

  return (
    <Card className="border-2 border-sage-200">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-sage-100 flex items-center justify-center">
            <Shield className="w-6 h-6 text-sage-600" />
          </div>
          <div>
            <CardTitle className="text-xl">Identity Verification</CardTitle>
            <CardDescription>Verify your identity to unlock premium opportunities</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700">Quick 2-minute verification process</p>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700">Secure government ID and selfie verification</p>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700">Increase trust with clients and brands</p>
          </div>
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-600">Your information is encrypted and secure</p>
          </div>
        </div>

        <Button
          onClick={startVerification}
          disabled={!sdkReady || isLoading}
          className="w-full bg-sage-600 hover:bg-sage-700"
          size="lg"
          data-testid="button-start-verification"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            <>
              <Shield className="w-4 h-4 mr-2" />
              Start Verification
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
