import React from 'react';
import { PageLayout } from '@/components/layout/page-layout';
import { ClientRegistrationForm } from '@/components/forms/client-registration-form';
import { useToast } from '@/hooks/use-toast';

export default function ClientRegistrationPage() {
  const { toast } = useToast();

  const handleRegistrationComplete = async (data: any) => {
    console.log('Registration complete with data:', data);
    
    try {
      // Format data for backend API - include ALL form data
      const registrationData = {
        name: `${data.firstName} ${data.lastName}`, // Combine first and last name
        email: data.email,
        password: data.password, // Real password from form
        role: 'client', // Set role as client
        
        // Client profile data - now included in registration
        company: data.company,
        jobTitle: data.role, // Job title from form
        projectDescription: data.projectDescription,
      };

      // Call the actual registration API
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData),
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Registration failed');
      }

      const result = await response.json();
      console.log('Registration API success:', result);

      toast({
        title: 'Registration Successful',
        description: 'Your client account has been created successfully.',
      });
      
      // Redirect to login or dashboard
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);

    } catch (error) {
      console.error('Registration error:', error);
      toast({
        title: 'Registration Failed',
        description: error instanceof Error ? error.message : 'Failed to create account',
        variant: 'destructive',
      });
    }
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