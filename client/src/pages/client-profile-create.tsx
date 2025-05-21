import React, { useEffect } from 'react';
import { useLocation } from 'wouter';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { INDUSTRY_OPTIONS, ROUTES } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { customUrlValidation } from '@/lib/validation-utils';

// Client profile schema
const clientProfileSchema = z.object({
  companyName: z.string().min(2, 'Company name must be at least 2 characters'),
  industry: z.string().optional(),
  website: customUrlValidation('Please enter a valid website domain'),
  companySize: z.string().optional(),
});

// Define our form values type
type ClientProfileFormValues = z.infer<typeof clientProfileSchema>;

// Define a safer type for mutation that handles null values
type ClientProfileMutationData = {
  companyName: string;
  industry: string | undefined | null;
  website: string | undefined | null;
  companySize: string | undefined | null;
};

const ClientProfileCreate: React.FC = () => {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = React.useState(true);

  // Check if client profile already exists
  const { data: clientProfile, isError: clientProfileError } = useQuery({
    queryKey: ['/api/client-profile'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/client-profile');
        console.log('Client profile check response:', response.status);
        
        if (!response.ok) {
          // If 404, there's no profile yet, that's expected
          if (response.status === 404) {
            console.log('Client profile not found, redirecting to profile creation');
            return null;
          }
          // For other errors, throw
          throw new Error(`Error fetching client profile: ${response.status}`);
        }
        
        // If we got a successful response, parse and return the data
        const data = await response.json();
        console.log('Found existing client profile:', data);
        return data;
      } catch (error) {
        console.error('Error in client profile fetch:', error);
        // Only throw for non-404 errors
        if (error instanceof Error && !error.message.includes('404')) {
          throw error;
        }
        return null;
      }
    },
    // Don't retry on 404
    retry: (failureCount, error: Error) => {
      if (error.message.includes('404')) {
        return false;
      }
      return failureCount < 3;
    }
  });
  
  // Handle loading state changes
  useEffect(() => {
    if (clientProfile) {
      // Profile exists, redirect to projects
      console.log('Client profile already exists, redirecting to profile page');
      toast({
        title: 'Profile Already Exists',
        description: 'You already have a client profile. Redirecting to profile page.',
      });
      setLocation(ROUTES.CLIENT_PROFILE);
    } else {
      // Profile doesn't exist or we're still loading
      setIsLoading(false);
    }
  }, [clientProfile, toast, setLocation]);

  const form = useForm<ClientProfileFormValues>({
    resolver: zodResolver(clientProfileSchema),
    defaultValues: {
      companyName: '',
      industry: undefined,
      website: '',
      companySize: '',
    },
  });

  const createClientProfile = useMutation({
    mutationFn: async (data: ClientProfileMutationData) => {
      try {
        console.log('Submitting client profile data:', data);
        return await apiRequest('POST', '/api/client-profiles', data);
      } catch (err) {
        console.error('Error in client profile mutation:', err);
        throw err;
      }
    },
    onSuccess: (data) => {
      console.log('Profile created successfully:', data);
      toast({
        title: 'Profile created',
        description: 'Your client profile has been created successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      setLocation('/projects');
    },
    onError: (error: any) => {
      console.error('Error creating client profile:', error);
      
      // Default error message
      let errorMessage = 'Failed to create client profile. Please try again.';
      
      // Extract error message if available
      if (typeof error === 'string') {
        errorMessage = error;
      } else if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error && typeof error === 'object') {
        if (error.message) {
          errorMessage = error.message;
        } else if (error.response && error.response.data) {
          try {
            const responseData = error.response.data;
            if (responseData.message) {
              errorMessage = responseData.message;
              
              // If there's a more specific error, add it
              if (responseData.error) {
                if (typeof responseData.error === 'string') {
                  errorMessage += ` - ${responseData.error}`;
                } else if (responseData.error.message) {
                  errorMessage += ` - ${responseData.error.message}`;
                }
              }
            }
          } catch (parseError) {
            console.error('Error parsing error response:', parseError);
          }
        }
      }
      
      toast({
        title: 'Error Creating Client Profile',
        description: errorMessage,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: ClientProfileFormValues) => {
    // Sanitize empty strings for optional fields
    const sanitizedData: ClientProfileMutationData = {
      companyName: values.companyName,
      // Convert empty website string to null for the server
      website: values.website?.trim() ? values.website : null,
      // Make sure industry and companySize are properly handled
      industry: values.industry?.trim() ? values.industry : null,
      companySize: values.companySize?.trim() ? values.companySize : null,
    };
    
    console.log('Sanitized client profile data:', sanitizedData);
    createClientProfile.mutate(sanitizedData);
  };

  // If user is not a client, redirect to home
  if (user && user.role !== 'client') {
    setLocation('/');
    return null;
  }

  // Show loading indicator while checking for existing profile
  if (isLoading) {
    return (
      <div className="container py-10">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold tracking-tight">Complete Your Client Profile</h1>
            <p className="text-muted-foreground mt-2">
              Checking your account status...
            </p>
          </div>
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Complete Your Client Profile</h1>
          <p className="text-muted-foreground mt-2">
            Create your client profile to start connecting with directors
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
            <CardDescription>
              Please provide your company details to help us match you with the right directors.
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Name*</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your company name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="industry"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Industry</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select your industry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {INDUSTRY_OPTIONS.map((industry) => (
                            <SelectItem key={industry} value={industry}>
                              {industry}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Select the industry that best represents your company.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Website</FormLabel>
                      <FormControl>
                        <Input 
                          type="url"
                          placeholder="https://yourcompany.com" 
                          {...field} 
                          onChange={(e) => {
                            // Allow empty values for optional URL field
                            const value = e.target.value;
                            field.onChange(value);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Enter your company website URL or leave blank.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="companySize"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Company Size</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select company size" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1-10">1-10 employees</SelectItem>
                          <SelectItem value="11-50">11-50 employees</SelectItem>
                          <SelectItem value="51-200">51-200 employees</SelectItem>
                          <SelectItem value="201-1000">201-1000 employees</SelectItem>
                          <SelectItem value="1000+">1000+ employees</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Select the approximate size of your company.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="border-t pt-6">
                <Button type="submit" className="ml-auto" disabled={createClientProfile.isPending}>
                  {createClientProfile.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Profile'
                  )}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default ClientProfileCreate;