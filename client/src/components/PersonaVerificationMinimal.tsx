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

export default function PersonaVerificationMinimal({ userId, email, onComplete }: PersonaVerificationMinimalProps) {
  const { toast } = useToast();
  const opening = useRef(false);
  const [busy, setBusy] = useState(false);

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

      // 1) Create inquiry on server (uses inquiry template under the hood)
      const resp = await fetch('/api/persona/create-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId, email })
      });

      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`create-inquiry failed ${resp.status}: ${errorText}`);
      }

      const { sessionToken, inquiryId } = await resp.json();
      
      if (!sessionToken) {
        throw new Error('No sessionToken returned');
      }

      console.log('[Persona] Created inquiry:', inquiryId);

      // 2) Open modal immediately (don't wait for onReady)
      const client = window.Persona.Client({
        inquirySessionToken: sessionToken,
        environment: import.meta.env.PROD ? 'production' : 'sandbox',
        onComplete: async ({ inquiryId: completedInquiryId, status }: any) => {
          console.log('[Persona] Verification complete:', completedInquiryId, status);
          
          try {
            // Complete verification on backend
            const completeResp = await fetch('/api/persona/complete', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ inquiryId: completedInquiryId, status })
            });

            if (!completeResp.ok) {
              console.error('[Persona] Complete failed:', await completeResp.text());
            }

            toast({ 
              title: 'Verification complete', 
              description: status === 'completed' ? 'Your identity has been verified.' : `Status: ${status}` 
            });
            
            onComplete?.(completedInquiryId);
          } catch (e) {
            console.error('[Persona] completion error', e);
            toast({
              title: 'Error',
              description: 'Failed to complete verification',
              variant: 'destructive'
            });
          } finally {
            opening.current = false;
            setBusy(false);
          }
        },
        onCancel: () => {
          console.log('[Persona] Verification cancelled');
          opening.current = false;
          setBusy(false);
        },
        onError: (err: any) => {
          console.error('[Persona] error', err);
          toast({ 
            title: 'Verification error', 
            description: err?.message || 'Unknown error', 
            variant: 'destructive' 
          });
          opening.current = false;
          setBusy(false);
        }
      });

      client.open();
    } catch (e: any) {
      opening.current = false;
      setBusy(false);
      toast({ 
        title: 'Could not start verification', 
        description: e.message ?? String(e), 
        variant: 'destructive' 
      });
    }
  }, [email, onComplete, toast, userId, waitForSDK]);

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
