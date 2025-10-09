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
        templateId: string;
        environmentId: string;
        referenceId?: string;
        onReady?: () => void;
        onComplete?: (result: { inquiryId: string; status: string; fields: any }) => void;
        onCancel?: (result: { inquiryId: string; sessionToken: string }) => void;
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
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [personaConfig, setPersonaConfig] = useState<{ templateId: string; environmentId: string } | null>(null);
  const clientRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Fetch Persona config from backend
    const fetchConfig = async () => {
      try {
        const response = await fetch('/api/persona/config');
        if (response.ok) {
          const config = await response.json();
          setPersonaConfig(config);
        }
      } catch (error) {
        console.error('Failed to fetch Persona config:', error);
      }
    };
    
    fetchConfig();
    
    // Load Persona SDK script
    const script = document.createElement('script');
    script.src = 'https://cdn.withpersona.com/dist/persona-v5.1.2.js';
    script.integrity = 'sha384-nuMfOsYXMwp5L13VJicJkSs8tObai/UtHEOg3f7tQuFWU5j6LAewJbjbF5ZkfoDo';
    script.crossOrigin = 'anonymous';
    script.async = true;
    
    script.onload = () => {
      setScriptLoaded(true);
    };
    
    script.onerror = () => {
      toast({
        title: "Error",
        description: "Failed to load verification system. Please refresh the page.",
        variant: "destructive"
      });
      onError?.({ name: 'ScriptLoadError', message: 'Failed to load Persona SDK' } as Error);
    };

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
      if (clientRef.current) {
        try {
          clientRef.current.close();
        } catch (err) {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const startVerification = async () => {
    if (!scriptLoaded || !window.Persona) {
      toast({
        title: "Please wait",
        description: "Verification system is loading...",
        variant: "default"
      });
      return;
    }

    if (!personaConfig?.templateId || !personaConfig?.environmentId) {
      toast({
        title: "Configuration Error",
        description: "Verification system is not properly configured. Please contact support.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Create inquiry on backend first to get reference ID
      const response = await fetch('/api/persona/create-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to initialize verification');
      }

      const { referenceId } = await response.json();

      // Initialize Persona client
      clientRef.current = new window.Persona.Client({
        templateId: personaConfig.templateId,
        environmentId: personaConfig.environmentId,
        referenceId,
        onReady: () => {
          clientRef.current?.open();
        },
        onComplete: async ({ inquiryId, status, fields }) => {
          console.log(`Completed inquiry ${inquiryId} with status ${status}`);
          
          // Update backend with completion
          try {
            await fetch('/api/persona/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ inquiryId, status, fields })
            });
          } catch (err) {
            console.error('Failed to update verification status:', err);
          }

          toast({
            title: "Verification Complete",
            description: "Your identity verification has been submitted for review.",
          });
          
          setIsLoading(false);
          onComplete?.(inquiryId, status);
        },
        onCancel: ({ inquiryId }) => {
          console.log(`User cancelled inquiry ${inquiryId}`);
          toast({
            title: "Verification Cancelled",
            description: "You can complete verification anytime from your dashboard.",
            variant: "default"
          });
          setIsLoading(false);
        },
        onError: (error) => {
          console.error('Persona verification error:', error);
          toast({
            title: "Verification Error",
            description: "An error occurred during verification. Please try again.",
            variant: "destructive"
          });
          setIsLoading(false);
          onError?.(error);
        }
      });
    } catch (error) {
      console.error('Failed to start verification:', error);
      toast({
        title: "Error",
        description: "Failed to start verification. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
      onError?.(error as Error);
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
          disabled={!scriptLoaded || isLoading}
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
