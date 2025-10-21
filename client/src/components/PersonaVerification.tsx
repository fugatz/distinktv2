import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { loadPersonaSDK } from '@/lib/personaLoader';

interface PersonaVerificationProps {
  onComplete?: (inquiryId: string, status: string) => void;
  onError?: (error: Error) => void;
}

export default function PersonaVerification({ onComplete, onError }: PersonaVerificationProps) {
  const [isLoading, setIsLoading] = useState(false);
  const clientRef = useRef<any>(null);
  const { toast } = useToast();

  // Cleanup Persona client on unmount
  useEffect(() => {
    return () => {
      try {
        clientRef.current?.close?.();
        clientRef.current = null;
      } catch (e) {
        console.error('[PersonaVerification] Cleanup error:', e);
      }
    };
  }, []);

  const startVerification = async () => {
    console.log('[PersonaVerification] Starting verification...');
    setIsLoading(true);

    try {
      await loadPersonaSDK();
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
          disabled={isLoading}
          className="w-full bg-sage-600 hover:bg-sage-700 text-white font-bold"
          size="lg"
          data-testid="button-start-verification"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Loading Verification...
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
