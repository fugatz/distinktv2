import { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Shield } from 'lucide-react';

declare global {
  interface Window { Persona?: any }
}

interface PersonaVerificationMinimalProps {
  userId?: string;
  email?: string;
  onComplete?: (inquiryId: string) => void;
}

export default function PersonaVerificationMinimal({ onComplete }: PersonaVerificationMinimalProps) {
  const { toast } = useToast();
  const opening = useRef(false);
  const [busy, setBusy] = useState(false);
  const clientRef = useRef<any>(null);

  const waitForSDK = useCallback(() => new Promise<void>((resolve, reject) => {
    if (window.Persona) return resolve();
    const start = Date.now();
    const interval = setInterval(() => {
      if (window.Persona) { 
        clearInterval(interval); 
        resolve(); 
      }
      if (Date.now() - start > 4000) { 
        clearInterval(interval); 
        reject(new Error('Persona SDK not loaded')); 
      }
    }, 50);
  }), []);

  const start = useCallback(async () => {
    if (opening.current) return;
    opening.current = true;
    setBusy(true);
    
    try {
      await waitForSDK();

      // Get template configuration from backend (modern template-based flow)
      console.log('[PersonaVerificationMinimal] Fetching config from /api/persona/config');
      const configResp = await fetch('/api/persona/config', {
        method: 'GET',
        credentials: 'include',
      });

      if (!configResp.ok) {
        const errorText = await configResp.text();
        throw new Error(`config failed ${configResp.status}: ${errorText}`);
      }

      const { templateId, environmentId, referenceId } = await configResp.json();
      console.log('[PersonaVerificationMinimal] Config received:', { templateId, environmentId: environmentId ? 'set' : 'not set', referenceId });
      
      if (!templateId) {
        throw new Error('Missing template configuration');
      }

      // Build client config (template-based flow - no session token needed)
      const clientConfig: any = {
        templateId,
        referenceId,
      };
      
      // Only add environmentId if provided
      if (environmentId) {
        clientConfig.environmentId = environmentId;
      }
      
      clientConfig.onReady = () => {
        console.log('[PersonaVerificationMinimal] Client ready, opening modal');
        try {
          clientRef.current?.open();
        } catch (e) {
          console.error('[PersonaVerificationMinimal] open() failed:', e);
        }
      };
      
      clientConfig.onComplete = async ({ inquiryId, status, fields }: any) => {
        console.log('[PersonaVerificationMinimal] Verification complete:', inquiryId, status);
        
        try {
          // First, save the inquiryId to the user's record
          const saveResp = await fetch('/api/persona/save-inquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId }),
          });

          if (!saveResp.ok) {
            console.error('[PersonaVerificationMinimal] Save failed:', await saveResp.text());
            throw new Error('Failed to save verification');
          }

          // Then complete the verification
          const completeResp = await fetch('/api/persona/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ inquiryId, status, fields })
          });

          if (!completeResp.ok) {
            console.error('[PersonaVerificationMinimal] Complete failed:', await completeResp.text());
          }

          toast({ 
            title: 'Verification complete', 
            description: status === 'completed' ? 'Your identity has been verified.' : `Status: ${status}` 
          });
          
          onComplete?.(inquiryId);
        } catch (e) {
          console.error('[PersonaVerificationMinimal] completion error', e);
          toast({
            title: 'Error',
            description: 'Failed to complete verification',
            variant: 'destructive'
          });
        } finally {
          opening.current = false;
          setBusy(false);
        }
      };
      
      clientConfig.onCancel = ({ inquiryId }: any) => {
        console.log('[PersonaVerificationMinimal] Verification cancelled:', inquiryId);
        toast({
          title: 'Verification Cancelled',
          description: 'You can finish this anytime from your dashboard.',
        });
        opening.current = false;
        setBusy(false);
      };
      
      clientConfig.onError = (err: any) => {
        console.error('[PersonaVerificationMinimal] error', err);
        toast({ 
          title: 'Verification error', 
          description: err?.message || 'Unknown error', 
          variant: 'destructive' 
        });
        opening.current = false;
        setBusy(false);
      };

      // Initialize Persona Client with template-based config
      console.log('[PersonaVerificationMinimal] Creating Persona client...');
      clientRef.current = new window.Persona.Client(clientConfig);
      
    } catch (e: any) {
      opening.current = false;
      setBusy(false);
      toast({ 
        title: 'Could not start verification', 
        description: e.message ?? String(e), 
        variant: 'destructive' 
      });
    }
  }, [onComplete, toast, waitForSDK]);

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Identity Verification</h3>
        <p className="text-sm text-blue-800">
          Complete your identity verification using government ID. This helps maintain trust and security on the platform.
        </p>
      </div>

      <div className="text-center">
        <Button 
          onClick={start} 
          disabled={busy} 
          className="w-full"
          data-testid="button-start-verification"
        >
          <Shield className="w-4 h-4 mr-2" />
          {busy ? 'Opening…' : 'Start Verification'}
        </Button>
      </div>
    </div>
  );
}
