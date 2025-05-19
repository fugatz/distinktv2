import React from 'react';
import { PageLayout } from '@/components/layout/page-layout';
import { ClientRegistrationForm } from '@/components/forms/client-registration-form';
import { useToast } from '@/hooks/use-toast';

export default function ClientRegistrationPage() {
  const { toast } = useToast();

  const handleRegistrationComplete = (data: any) => {
    console.log('Registration complete with data:', data);
    
    toast({
      title: 'Registration Successful',
      description: 'Your client account has been created.',
    });
  };

  return (
    <PageLayout>
      <div className="container max-w-4xl py-12">
        <div className="space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Client Registration</h1>
            <p className="text-muted-foreground">
              Register as a client to get matched with the perfect commercial director for your project.
            </p>
          </div>
          
          <ClientRegistrationForm onComplete={handleRegistrationComplete} />
        </div>
      </div>
    </PageLayout>
  );
}