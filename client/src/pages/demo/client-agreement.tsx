import React, { useState } from 'react';
import { AppLayout } from '@/components/layout/app-layout';
import ClientAgreementPreview from '@/components/agreement/client-agreement-preview';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

export default function ClientAgreementDemoPage() {
  const [showPreview, setShowPreview] = useState(false);
  const { toast } = useToast();

  const handleAgreementAccepted = () => {
    toast({
      title: 'Agreement Accepted',
      description: 'You have successfully accepted the client agreement!',
    });
    setShowPreview(false);
  };

  return (
    <AppLayout>
      <div className="container max-w-5xl py-10">
        <div className="flex flex-col space-y-6">
          <div className="flex flex-col space-y-2">
            <h1 className="text-3xl font-bold">Client Agreement Preview</h1>
            <p className="text-muted-foreground">
              This page demonstrates how the client agreement preview works in your application.
            </p>
          </div>

          {!showPreview ? (
            <div className="flex flex-col items-center justify-center p-10 border rounded-lg">
              <h2 className="text-xl font-semibold mb-4">View Client Agreement</h2>
              <p className="text-center text-muted-foreground mb-6">
                Click the button below to preview the client agreement.
              </p>
              <Button onClick={() => setShowPreview(true)}>
                View Agreement
              </Button>
            </div>
          ) : (
            <ClientAgreementPreview
              onClose={() => setShowPreview(false)}
              onAgree={handleAgreementAccepted}
            />
          )}
        </div>
      </div>
    </AppLayout>
  );
}