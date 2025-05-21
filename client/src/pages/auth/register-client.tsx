import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { ROUTES, INDUSTRY_OPTIONS } from "@/lib/constants";
import { Link } from "wouter";
import { ArrowLeft, Building2, CheckCircle, Circle, ChevronRight, InfoIcon, Briefcase, Loader2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ClientAgreementPreview from "@/components/agreement/client-agreement-preview";

// Define company size options
const COMPANY_SIZE_OPTIONS = [
  { value: "1-10", label: "1-10 employees" },
  { value: "11-50", label: "11-50 employees" },
  { value: "51-200", label: "51-200 employees" },
  { value: "201-500", label: "201-500 employees" },
  { value: "501-1000", label: "501-1000 employees" },
  { value: "1000+", label: "1000+ employees" },
];

// Define the form schema - simplified to focus only on account creation
const clientRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  agreeToTerms: z.boolean().refine(value => value === true, {
    message: "You must agree to the terms of service",
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ClientRegisterFormValues = z.infer<typeof clientRegisterSchema>;

export default function ClientRegistration() {
  const { toast } = useToast();
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showAgreement, setShowAgreement] = useState(false);
  const [formData, setFormData] = useState<ClientRegisterFormValues | null>(null);
  
  const form = useForm<ClientRegisterFormValues>({
    resolver: zodResolver(clientRegisterSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      agreeToTerms: false,
    },
  });

  // Calculate profile completion percentage based on field completion
  const calculateCompletion = () => {
    const formValues = form.getValues();
    const requiredFields = ['name', 'email', 'password', 'confirmPassword', 'agreeToTerms'];
    
    // Calculate completion based on required fields
    const requiredFieldsCompletion = requiredFields
      .map(field => !!formValues[field as keyof ClientRegisterFormValues])
      .filter(Boolean).length / requiredFields.length;
    
    return Math.round(requiredFieldsCompletion * 100);
  };

  const completion = calculateCompletion();
  
  const getCompletionMessage = () => {
    if (completion < 40) return "Just getting started!";
    if (completion < 70) return "Making great progress!";
    if (completion < 90) return "Almost there!";
    return "Ready to create your account!";
  };

  // Form submission - first step: validate form and show agreement
  const onSubmit = async (data: ClientRegisterFormValues) => {
    if (!data.agreeToTerms) {
      toast({
        title: "Terms of Service Required",
        description: "You must agree to the terms of service to continue.",
        variant: "destructive",
      });
      return;
    }

    // Store the form data and show the agreement
    setFormData(data);
    setShowAgreement(true);
  };
  
  // Handle agreement acceptance - second step: register the user
  const handleAgreementAccepted = async () => {
    if (!formData) return;
    
    try {
      setIsLoading(true);
      
      // Register the user account
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: "client",
      });

      // Close the agreement dialog
      setShowAgreement(false);

      // Account creation successful, redirect to profile creation
      toast({
        title: "Account created successfully!",
        description: "Now let's set up your client profile to get started.",
      });
      
      // Redirect to profile creation page
      navigate(ROUTES.CLIENT_PROFILE_CREATE);
      
    } catch (error) {
      setShowAgreement(false);
      toast({
        title: "Registration failed",
        description: error instanceof Error ? error.message : "There was an error creating your account.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="w-full max-w-3xl mx-auto mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate(ROUTES.REGISTER)}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to account selection
        </Button>
        
        <div className="flex items-center mb-8">
          <Building2 className="h-8 w-8 text-primary mr-4" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create Your Client Account</h1>
            <p className="text-gray-600 mt-1">Find the perfect director for your project</p>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Profile Completion: {completion}%</span>
            <span className="text-sm text-primary font-medium">{getCompletionMessage()}</span>
          </div>
          <Progress value={completion} className="h-2" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Create your client account credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Work Email</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="name@company.com" 
                          type="email" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="••••••••" 
                          type="password" 
                          {...field} 
                        />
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
                        <Input 
                          placeholder="••••••••" 
                          type="password" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="agreeToTerms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Accept Terms of Service</FormLabel>
                        <p className="text-sm text-gray-500">
                          I agree to Distinkt.co's <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Terms of Service</a> and <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Privacy Policy</a>
                        </p>
                      </div>
                    </FormItem>
                  )}
                />

                <div className="flex justify-between pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => navigate(ROUTES.REGISTER)}
                  >
                    Cancel
                  </Button>
                  
                  <Button type="submit" disabled={isLoading || !form.formState.isValid}>
                    {isLoading ? "Processing..." : "Continue to Agreement"}
                  </Button>
                </div>
                
                <div className="relative mt-6 flex items-center">
                  <div className="flex-grow border-t border-gray-300"></div>
                  <span className="mx-4 flex-shrink text-gray-600 text-sm">Or</span>
                  <div className="flex-grow border-t border-gray-300"></div>
                </div>
                
                <div className="mt-4">
                  <Button 
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => window.location.href = "/api/login"}
                  >
                    <img 
                      src="https://replit.com/public/images/logo-small.png" 
                      alt="Replit Logo" 
                      className="h-5 w-5 mr-2"
                    />
                    Continue with Replit
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="mt-8 bg-amber-50 border border-amber-100 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <Briefcase className="h-5 w-5 text-amber-500" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-amber-800">How Distinkt.co helps you find the right directors</h3>
              <div className="mt-2 text-sm text-amber-700">
                <p>After creating your account, you'll gain access to:</p>
                <ul className="mt-1 space-y-1">
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>AI-powered matching tool that analyzes your project brief</span>
                  </li>
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Curated shortlists of directors who align with your vision</span>
                  </li>
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Dedicated support from our team throughout your project</span>
                  </li>
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Streamlined production management tools</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Client Agreement Dialog */}
      <Dialog open={showAgreement} onOpenChange={setShowAgreement}>
        <DialogContent className="max-w-4xl w-[90vw] max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Client Agreement</DialogTitle>
            <DialogDescription>
              Please review our client agreement before creating your account.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto py-2">
            <ClientAgreementPreview 
              onAgree={handleAgreementAccepted}
              onClose={() => setShowAgreement(false)}
              showActions={true}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}