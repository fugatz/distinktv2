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
        inquiryId?: string;
        templateId?: string;
        environmentId?: string;
        referenceId?: string;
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

  // Check if Persona SDK is ready (loaded via index.html)
  useEffect(() => {
    const checkSdk = () => {
      if (window.Persona) {
        console.log('[PersonaVerification] SDK ready');
        setSdkReady(true);
      } else {
        console.log('[PersonaVerification] SDK not yet loaded, checking again...');
        setTimeout(checkSdk, 100);
      }
    };
    checkSdk();

    return () => {
      try {
        clientRef.current?.close?.();
      } catch {}
    };
  }, []);

  const startVerification = async () => {
    if (!sdkReady || !window.Persona) {
      toast({
        title: 'Please wait',
        description: 'Verification system is loading…',
      });
      return;
    }

    console.log('[PersonaVerification] Starting verification...');
    setIsLoading(true);

    try {
      // Get template and environment IDs from backend
      console.log('[PersonaVerification] Fetching config from /api/persona/config');
      const configResp = await fetch('/api/persona/config', {
        method: 'GET',
        credentials: 'include',
      });

      console.log('[PersonaVerification] Config response:', configResp.status);
      if (!configResp.ok) {
        if (configResp.status === 401) {
          toast({
            title: 'Authentication Required',
            description: 'Please log in to continue verification.',
            variant: 'destructive',
          });
          setTimeout(() => {
            window.location.href = '/login?redirect=/verify-identity';
          }, 2000);
        }
        throw new Error('Failed to get verification configuration');
      }

      const { templateId, environmentId, referenceId } = await configResp.json();
      console.log('[PersonaVerification] Config received:', { templateId, environmentId: environmentId ? 'set' : 'not set', referenceId });
      
      if (!templateId) {
        throw new Error('Missing template configuration');
      }

      // Initialize with templateId (environmentId is optional for template-based flows)
      console.log('[PersonaVerification] Building Persona client config...');
      const clientConfig: any = {
        templateId,
        referenceId,
      };
      
      // Only add environmentId if provided
      if (environmentId) {
        clientConfig.environmentId = environmentId;
      }
      
      clientConfig.onReady = () => {
        console.log('Persona client ready');
        try {
          clientRef.current?.open();
        } catch (e) {
          console.error('Persona open() failed:', e);
        }
      };
      
      clientConfig.onComplete = async ({ inquiryId, status, fields }) => {
          console.log(`Persona complete: ${inquiryId} → ${status}`, fields);

          try {
            // First, save the inquiryId to the user's record
            const saveResp = await fetch('/api/persona/save-inquiry', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ inquiryId }),
            });

            if (!saveResp.ok) {
              const errorText = await saveResp.text();
              console.error('Failed to save inquiryId:', errorText);
              throw new Error(`Failed to save verification: ${errorText}`);
            }

            // Then complete the verification
            const completeResp = await fetch('/api/persona/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ inquiryId, status, fields }),
            });

            if (!completeResp.ok) {
              const errorText = await completeResp.text();
              console.error('Failed to complete verification:', errorText);
              throw new Error(`Failed to complete verification: ${errorText}`);
            }

            // Success - show toast and trigger callback
            toast({
              title: 'Verification Complete',
              description: 'Your identity verification has been submitted.',
            });
            onComplete?.(inquiryId, status);
          } catch (e) {
            console.error('Verification completion error:', e);
            toast({
              title: 'Verification Error',
              description: e instanceof Error ? e.message : 'Failed to save verification. Please try again.',
              variant: 'destructive',
            });
          } finally {
            setIsLoading(false);
          }
        };
      
      clientConfig.onCancel = ({ inquiryId }) => {
        console.log(`Persona cancelled: ${inquiryId || 'unknown'}`);
        toast({
          title: 'Verification Cancelled',
          description: 'You can finish this anytime from your dashboard.',
        });
        setIsLoading(false);
      };
      
      clientConfig.onError = (error) => {
        console.error('Persona SDK error:', error);
        toast({
          title: 'Verification Error',
          description: error?.message || 'An error occurred during verification.',
          variant: 'destructive',
        });
        setIsLoading(false);
        onError?.(error);
      };
      
      // Initialize the Persona Client with the config
      console.log('[PersonaVerification] Initializing Persona.Client with config:', { templateId, hasReferenceId: !!referenceId, hasEnvironmentId: !!environmentId });
      clientRef.current = new window.Persona.Client(clientConfig);
      console.log('[PersonaVerification] Persona.Client initialized successfully');
      
      // Template-based flows may not trigger onReady - open immediately
      console.log('[PersonaVerification] Opening Persona modal...');
      try {
        clientRef.current.open();
        console.log('[PersonaVerification] Modal opened successfully');
      } catch (e) {
        console.error('[PersonaVerification] Failed to open modal:', e);
        throw e;
      }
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
          className="w-full bg-sage-600 hover:bg-sage-700 border-4 border-red-500 text-white font-bold"
          size="lg"
          data-testid="button-start-verification"
          style={{ 
            minHeight: '48px', 
            backgroundColor: 'rgb(45, 90, 79)',
            color: 'white !important',
            opacity: (!sdkReady || isLoading) ? '0.7' : '1'
          }}
        >
          {isLoading ? (
            <span style={{ color: 'white' }}>
              <Loader2 className="w-4 h-4 mr-2 animate-spin inline" />
              Verifying... (isLoading={String(isLoading)})
            </span>
          ) : !sdkReady ? (
            <span style={{ color: 'white' }}>
              <Loader2 className="w-4 h-4 mr-2 animate-spin inline" />
              Loading verification system...
            </span>
          ) : (
            <span style={{ color: 'white' }}>
              <Shield className="w-4 h-4 mr-2 inline" />
              Start Verification
            </span>
          )}
        </Button>
        
        {/* Debug info */}
        <div className="text-xs text-gray-500 space-y-1 bg-gray-50 p-2 rounded">
          <p>SDK Status: {sdkReady ? '✓ Ready' : '⏳ Loading...'}</p>
          <p>Is Loading: {isLoading ? 'Yes' : 'No'}</p>
          <p>Button Disabled: {(!sdkReady || isLoading) ? 'Yes' : 'No'}</p>
        </div>
      </CardContent>
    </Card>
  );
}
