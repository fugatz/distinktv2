import React, { useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import ClientAgreementPreview from '@/components/agreement/client-agreement-preview';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

// Validation schema
const formSchema = z.object({
  firstName: z.string().min(2, { message: 'First name is required' }),
  lastName: z.string().min(2, { message: 'Last name is required' }),
  email: z.string().email({ message: 'Invalid email address' }),
  password: z.string().min(8, { message: 'Password must be at least 8 characters' }),
  confirmPassword: z.string().min(8, { message: 'Please confirm your password' }),
  company: z.string().min(2, { message: 'Company name is required' }),
  role: z.string().min(2, { message: 'Job title is required' }),
  projectDescription: z.string().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type FormValues = z.infer<typeof formSchema>;

interface ClientRegistrationFormProps {
  onComplete?: (data: FormValues & { agreementAccepted: boolean }) => void;
}

export function ClientRegistrationForm({ onComplete }: ClientRegistrationFormProps) {
  const [formStep, setFormStep] = useState<'form' | 'agreement' | 'complete'>('form');
  const [formData, setFormData] = useState<FormValues | null>(null);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Initialize the form
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      company: '',
      role: '',
      projectDescription: '',
    },
  });

  // Handle form submission
  const onSubmit = async (values: FormValues) => {
    setFormData(values);
    setFormStep('agreement');
  };

  // Handle agreement acceptance
  const handleAgreementAccepted = () => {
    setAgreementAccepted(true);
    toast({
      title: 'Agreement Accepted',
      description: 'Thank you for accepting our client agreement.',
    });
    
    // Complete the registration process
    if (formData && onComplete) {
      setIsSubmitting(true);
      
      // Simulate API call with a short delay
      setTimeout(() => {
        onComplete({ ...formData, agreementAccepted: true });
        setFormStep('complete');
        setIsSubmitting(false);
      }, 1000);
    } else {
      setFormStep('complete');
    }
  };

  // Go back to the form
  const handleBackToForm = () => {
    setFormStep('form');
  };

  return (
    <div className="space-y-6">
      {formStep === 'form' && (
        <Card>
          <CardHeader>
            <CardTitle>Client Registration</CardTitle>
            <CardDescription>
              Fill out this form to register as a client. After submission, you'll review our client agreement.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="johndoe@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="Enter password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="Confirm password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="company"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company</FormLabel>
                        <FormControl>
                          <Input placeholder="Acme Inc." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Job Title</FormLabel>
                        <FormControl>
                          <Input placeholder="Marketing Director" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="projectDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Tell us about your upcoming project..."
                          className="min-h-[100px]" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end">
                  <Button type="submit">Continue to Agreement</Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      {formStep === 'agreement' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Client Agreement</CardTitle>
              <CardDescription>
                Please review our client agreement carefully before proceeding.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ClientAgreementPreview 
                onAgree={handleAgreementAccepted}
                onClose={handleBackToForm}
                showActions={true}
              />
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={handleBackToForm}>
                Back to Form
              </Button>
              <Button onClick={handleAgreementAccepted} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Accept Agreement'
                )}
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {formStep === 'complete' && (
        <Card>
          <CardHeader>
            <CardTitle>Registration Complete</CardTitle>
            <CardDescription>
              Thank you for registering as a client with Distinkt.co.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="py-6 text-center">
              <p className="text-lg font-medium">Your account has been successfully created!</p>
              <p className="text-muted-foreground mt-2">
                Our team will review your information and reach out to you shortly.
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex justify-center">
            <Button onClick={() => window.location.href = '/'}>
              Return to Home
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}