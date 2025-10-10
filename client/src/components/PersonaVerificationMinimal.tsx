import { useEffect, useRef, useState } from 'react';
import { Client } from 'persona';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Shield } from 'lucide-react';

interface PersonaVerificationMinimalProps {
  onComplete?: (inquiryId: string) => void;
}

export default function PersonaVerificationMinimal({ onComplete }: PersonaVerificationMinimalProps) {
  const { toast } = useToast();
  const clientRef = useRef<any>(null);
  const [status, setStatus] = useState<'uninitialized' | 'loading' | 'loaded' | 'ready' | 'closed'>('uninitialized');
  const [config, setConfig] = useState<any>(null);

  useEffect(() => {
    // Fetch config from backend
    fetch('/api/persona/config', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        console.log('[Persona] Config loaded:', data);
        setConfig(data);
      })
      .catch(err => {
        console.error('[Persona] Config error:', err);
        toast({
          title: 'Configuration Error',
          description: 'Failed to load verification settings.',
          variant: 'destructive',
        });
      });

    return () => {
      if (clientRef.current) {
        clientRef.current.destroy();
      }
    };
  }, []);

  const createClient = () => {
    if (!config) {
      toast({
        title: 'Not Ready',
        description: 'Configuration not loaded yet.',
        variant: 'destructive',
      });
      return;
    }

    // Destroy existing client
    if (clientRef.current) {
      clientRef.current.destroy();
      clientRef.current = null;
    }

    setStatus('loading');

    console.log('[Persona] Creating client with:', {
      templateId: config.templateId,
      environmentId: config.environmentId,
      referenceId: config.referenceId
    });

    // Create Persona client - based on their exact pattern
    const clientConfig: any = {
      templateId: config.templateId,
      referenceId: config.referenceId,
      // Add frameAncestors for Replit's nested iframe environment
      // Persona requires specific origins (no wildcards)
      // Includes: replit.com (for dev banner script), replit.dev (webview), and current origin
      frameAncestors: [
        'https://replit.com',
        'https://replit.dev', 
        'https://www.replit.com',
        window.location.origin // Current page origin (e.g., distinkt.co or *.picard.replit.dev)
      ],
      onLoad: () => {
        console.log('[Persona] onLoad');
        setStatus('loaded');
      },
      onReady: () => {
        console.log('[Persona] onReady');
        setStatus('ready');
        // Open client when ready (their pattern)
        clientRef.current?.open();
      },
      onComplete: async ({ inquiryId, status }: any) => {
        console.log('[Persona] onComplete:', inquiryId, status);
        
        try {
          // Save inquiry
          const saveResponse = await fetch('/api/persona/save-inquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId }),
          });

          if (!saveResponse.ok) {
            const errorText = await saveResponse.text();
            console.error('[Persona] Save inquiry failed:', errorText);
            throw new Error(`Failed to save inquiry: ${errorText}`);
          }

          // Complete verification
          const completeResponse = await fetch('/api/persona/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId, status }),
          });

          if (!completeResponse.ok) {
            const errorText = await completeResponse.text();
            console.error('[Persona] Complete verification failed:', errorText);
            throw new Error(`Failed to complete verification: ${errorText}`);
          }

          toast({
            title: 'Verification Complete',
            description: 'Your identity has been verified.',
          });

          onComplete?.(inquiryId);
        } catch (error) {
          console.error('[Persona] Save error:', error);
          const errorMessage = error instanceof Error ? error.message : 'Failed to save verification.';
          toast({
            title: 'Error',
            description: errorMessage,
            variant: 'destructive',
          });
        }
      },
      onError: (error: any) => {
        console.error('[Persona] onError:', error);
        toast({
          title: 'Verification Error',
          description: error?.message || 'An error occurred.',
          variant: 'destructive',
        });
      },
      onEvent: (name: string, meta: any) => {
        console.log('[Persona] Event:', name, meta);
      },
    };

    // Add environmentId if provided (optional for verification templates)
    if (config.environmentId) {
      clientConfig.environmentId = config.environmentId;
    }

    const client = new Client(clientConfig);
    clientRef.current = client;
    
    // Open immediately
    client.open();
  };

  if (!config) {
    return (
      <div className="text-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sage-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Important Security Note</h3>
        <p className="text-sm text-blue-800">
          For verification to work, you must add your domain to Persona's{' '}
          <a 
            href="https://app.withpersona.com/dashboard/integration/embedded-flow" 
            target="_blank" 
            rel="noopener noreferrer"
            className="underline font-medium"
          >
            allowed domains list
          </a>
          :
        </p>
        <code className="block mt-2 text-xs bg-blue-100 p-2 rounded">
          distinkt.co, *.distinkt.co
        </code>
      </div>

      <div className="text-center">
        <p className="text-sm text-gray-600 mb-4">Status: <strong>{status}</strong></p>
        
        {clientRef.current == null ? (
          <Button 
            onClick={createClient}
            disabled={status !== 'uninitialized'}
            className="w-full"
            data-testid="button-start-verification"
          >
            <Shield className="w-4 h-4 mr-2" />
            Start Verification
          </Button>
        ) : (
          <div className="space-y-2">
            <Button 
              onClick={() => clientRef.current?.open()}
              variant="outline"
              className="w-full"
              data-testid="button-reopen-verification"
            >
              Reopen Verification
            </Button>
            <Button 
              onClick={createClient}
              className="w-full"
              data-testid="button-reinitialize-verification"
            >
              Reinitialize
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
