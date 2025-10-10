import { useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

interface PersonaEmbedSimpleProps {
  onComplete?: (inquiryId: string) => void;
  onError?: (error: any) => void;
}

declare global {
  interface Window {
    Persona?: {
      Client: any;
    };
  }
}

export default function PersonaEmbedSimple({ onComplete, onError }: PersonaEmbedSimpleProps) {
  const { toast } = useToast();
  const clientRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load Persona SDK
    const script = document.createElement('script');
    script.src = 'https://cdn.withpersona.com/dist/persona-v5.1.2.js';
    script.async = true;
    script.onload = initializePersona;
    document.body.appendChild(script);

    return () => {
      if (clientRef.current) {
        try {
          clientRef.current.destroy();
        } catch (e) {
          console.error('Error destroying Persona client:', e);
        }
      }
      document.body.removeChild(script);
    };
  }, []);

  const initializePersona = async () => {
    try {
      // Get config from backend
      const response = await fetch('/api/persona/config', {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to get Persona configuration');
      }

      const { templateId, environmentId, referenceId } = await response.json();
      
      if (!templateId) {
        throw new Error('Template ID not configured');
      }

      console.log('[Persona] Initializing with:', { templateId, environmentId, referenceId });

      // Initialize Persona Client - minimal config
      const config: any = {
        templateId,
        referenceId,
      };

      // Add environmentId only if provided
      if (environmentId) {
        config.environmentId = environmentId;
      }

      config.onReady = () => {
        console.log('[Persona] Client ready');
        clientRef.current?.open();
      };

      config.onComplete = async ({ inquiryId, status }: any) => {
        console.log('[Persona] Complete:', inquiryId, status);
        
        try {
          // Save inquiry
          await fetch('/api/persona/save-inquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId }),
          });

          // Complete verification
          await fetch('/api/persona/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId, status }),
          });

          toast({
            title: 'Verification Complete',
            description: 'Your identity has been verified.',
          });

          onComplete?.(inquiryId);
        } catch (error) {
          console.error('[Persona] Error saving:', error);
          toast({
            title: 'Error',
            description: 'Failed to save verification.',
            variant: 'destructive',
          });
        }
      };

      config.onCancel = () => {
        console.log('[Persona] Cancelled');
        toast({
          title: 'Verification Cancelled',
          description: 'You can complete this later.',
        });
      };

      config.onError = (error: any) => {
        console.error('[Persona] Error:', error);
        toast({
          title: 'Verification Error',
          description: error?.message || 'An error occurred.',
          variant: 'destructive',
        });
        onError?.(error);
      };

      // Create client
      clientRef.current = new window.Persona!.Client(config);
      console.log('[Persona] Client created');

      // Try to open immediately (for template-based flows)
      setTimeout(() => {
        try {
          clientRef.current?.open();
          console.log('[Persona] Modal opened');
        } catch (e) {
          console.error('[Persona] Failed to open:', e);
        }
      }, 100);

    } catch (error) {
      console.error('[Persona] Init error:', error);
      toast({
        title: 'Error',
        description: 'Failed to initialize verification.',
        variant: 'destructive',
      });
      onError?.(error);
    }
  };

  return (
    <div ref={containerRef} className="w-full">
      <div className="text-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sage-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Initializing verification...</p>
      </div>
    </div>
  );
}
