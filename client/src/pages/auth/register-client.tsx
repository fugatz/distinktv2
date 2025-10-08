import { useState, useEffect } from "react";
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
import { useAuth } from "@/lib/auth";
import { ROUTES, INDUSTRY_OPTIONS } from "@/lib/constants";
import { Link } from "wouter";
import { ArrowLeft, Building2, CheckCircle, Circle, ChevronRight, InfoIcon, Briefcase, Loader2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TermsOfServiceDialog } from "@/components/legal/terms-of-service-dialog";
import { PrivacyPolicyDialog } from "@/components/legal/privacy-policy-dialog";
import { PlatformTermsDialog } from "@/components/legal/platform-terms-dialog";
import { AuthProviderButtons } from "@/components/auth-provider-buttons";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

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
  acknowledgePlatformTerms: z.boolean().refine(value => value === true, {
    message: "You must agree to the Platform Use Policy to proceed",
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ClientRegisterFormValues = z.infer<typeof clientRegisterSchema>;

// Terms and Privacy Policy Content Components
const TermsOfServiceContent = () => (
  <div className="space-y-4">
    <h3 className="text-lg font-semibold">1. Acceptance of Terms</h3>
    <p>By accessing and using Distinkt.co, you accept and agree to be bound by the terms and provision of this agreement.</p>
    
    <h3 className="text-lg font-semibold">2. Use License</h3>
    <p>Permission is granted to temporarily download one copy of the materials on Distinkt.co for personal, non-commercial transitory viewing only.</p>
    
    <h3 className="text-lg font-semibold">3. User Accounts</h3>
    <p>You are responsible for safeguarding the password and for maintaining the confidentiality of your account.</p>
    
    <h3 className="text-lg font-semibold">4. Prohibited Uses</h3>
    <p>You may not use our service for any illegal or unauthorized purpose or engage in, encourage, or promote any illegal activity.</p>
    
    <h3 className="text-lg font-semibold">5. Content</h3>
    <p>Our service allows you to post, link, store, share and otherwise make available certain information, text, graphics, videos, or other material.</p>
    
    <h3 className="text-lg font-semibold">6. Privacy Policy</h3>
    <p>Your privacy is important to us. Please review our Privacy Policy, which also governs your use of our service.</p>
    
    <h3 className="text-lg font-semibold">7. Termination</h3>
    <p>We may terminate or suspend your account and bar access to our service immediately, without prior notice or liability.</p>
    
    <h3 className="text-lg font-semibold">8. Changes to Terms</h3>
    <p>We reserve the right to modify these terms at any time. We will always post the most current version on our site.</p>
  </div>
);

const PrivacyPolicyContent = () => (
  <div className="space-y-4">
    <h3 className="text-lg font-semibold">Information We Collect</h3>
    <p>We collect information you provide directly to us, such as when you create an account, update your profile, or contact us.</p>
    
    <h3 className="text-lg font-semibold">How We Use Your Information</h3>
    <p>We use the information we collect to provide, maintain, and improve our services, process transactions, and communicate with you.</p>
    
    <h3 className="text-lg font-semibold">Information Sharing</h3>
    <p>We do not share, sell, rent, or trade your personal information with third parties for their commercial purposes.</p>
    
    <h3 className="text-lg font-semibold">Data Security</h3>
    <p>We implement appropriate technical and organizational measures to protect your personal information against unauthorized access.</p>
    
    <h3 className="text-lg font-semibold">Your Rights</h3>
    <p>You have the right to access, update, or delete your personal information. You may also opt out of certain communications.</p>
    
    <h3 className="text-lg font-semibold">Contact Us</h3>
    <p>If you have any questions about this Privacy Policy, please contact us at privacy@distinkt.co.</p>
  </div>
);

export default function ClientRegistration() {
  const { toast } = useToast();
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showPlatformTerms, setShowPlatformTerms] = useState(false);
  
  const form = useForm<ClientRegisterFormValues>({
    resolver: zodResolver(clientRegisterSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      agreeToTerms: false,
      acknowledgePlatformTerms: false,
    },
  });

  // Detect autofill and sync password fields (ChatGPT timing pattern)
  useEffect(() => {
    const passwordInput = document.getElementById('password') as HTMLInputElement;
    const emailInput = document.getElementById('email') as HTMLInputElement;
    
    const sync = () => {
      if (passwordInput?.value && passwordInput.value !== form.getValues('password')) {
        form.setValue('password', passwordInput.value, { shouldValidate: true });
        // Only copy to confirm if confirm is empty (don't fight the user)
        if (!form.getValues('confirmPassword')) {
          form.setValue('confirmPassword', passwordInput.value, { shouldValidate: true });
        }
      }
      if (emailInput?.value && emailInput.value !== form.getValues('email')) {
        form.setValue('email', emailInput.value, { shouldValidate: true });
      }
    };

    const t1 = setTimeout(sync, 50);
    const t2 = setTimeout(sync, 250);
    
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [form]);

  // Calculate profile completion percentage based on field completion
  const calculateCompletion = () => {
    const formValues = form.getValues();
    const requiredFields = ['name', 'email', 'password', 'confirmPassword', 'agreeToTerms', 'acknowledgePlatformTerms'];
    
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

  // Form submission - directly register the user
  const onSubmit = async (data: ClientRegisterFormValues) => {
    if (!data.agreeToTerms) {
      toast({
        title: "Terms of Service Required",
        description: "You must agree to the terms of service to continue.",
        variant: "destructive",
      });
      return;
    }

    if (!data.acknowledgePlatformTerms) {
      toast({
        title: "Platform Use Policy Required",
        description: "You must agree to the Platform Use Policy to proceed.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setIsLoading(true);
      
      // Register the user account
      await register({
        name: data.name,
        email: data.email,
        password: data.password,
        role: "client",
      });

      // Account creation successful, redirect to profile creation
      toast({
        title: "Account created successfully!",
        description: "Now let's set up your client profile to get started.",
      });
      
      // Redirect to profile creation page
      navigate(ROUTES.CLIENT_PROFILE_CREATE);
      
    } catch (error) {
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
    <div className="flex flex-col min-h-[calc(100vh-200px)] py-12 px-4 sm:px-6 lg:px-8 bg-[#6a8d8d]">
      <div className="w-full max-w-3xl mx-auto mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate(ROUTES.REGISTER)}
          className="mb-6 text-black hover:bg-black hover:text-white"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to account selection
        </Button>
        
        <div className="flex items-center mb-8">
          <Building2 className="h-8 w-8 text-black mr-4" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-black">Create Your Client Account</h1>
            <p className="text-black mt-1">Find the perfect creative talent for your project</p>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-black">Profile Completion: {completion}%</span>
            <span className="text-sm text-black font-medium">{getCompletionMessage()}</span>
          </div>
          <Progress value={completion} className="h-2" />
        </div>

        <Card className="bg-white border-none shadow-lg">
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Create your client account credentials</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" autoComplete="on">
                {/* Third-party authentication options */}
                <div className="mb-4">
                  <h3 className="text-sm font-medium mb-2">Quick registration:</h3>
                  <AuthProviderButtons />
                  
                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-gray-300" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">Or register with email</span>
                    </div>
                  </div>
                </div>
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel htmlFor="name">Full Name</FormLabel>
                      <FormControl>
                        <Input 
                          id="name"
                          placeholder="John Doe"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                        />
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
                      <FormLabel htmlFor="email">Work Email</FormLabel>
                      <FormControl>
                        <Input 
                          id="email"
                          placeholder="name@company.com" 
                          type="email"
                          name="email"
                          inputMode="email"
                          autoComplete="email"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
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
                      <FormLabel htmlFor="password">Password</FormLabel>
                      <FormControl>
                        <Input 
                          id="password"
                          placeholder="••••••••" 
                          type="password"
                          name="password"
                          autoComplete="new-password"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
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
                      <FormLabel htmlFor="confirmPassword">Confirm Password</FormLabel>
                      <FormControl>
                        <Input 
                          id="confirmPassword"
                          placeholder="••••••••" 
                          type="password"
                          name="confirmPassword"
                          autoComplete="new-password"
                          data-1p-ignore
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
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
                          I agree to Distinkt.co's standard{" "}
                          <Button 
                            variant="link" 
                            className="p-0 h-auto text-primary font-normal hover:underline"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowTerms(true);
                            }}
                          >
                            Terms of Service
                          </Button>
                          {" "}and{" "}
                          <Button 
                            variant="link" 
                            className="p-0 h-auto text-primary font-normal hover:underline"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowPrivacy(true);
                            }}
                          >
                            Privacy Policy
                          </Button>
                          {" "}(general website terms)
                        </p>
                      </div>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="acknowledgePlatformTerms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 bg-blue-50">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Agree to Platform Use Policy</FormLabel>
                        <p className="text-sm text-gray-600">
                          I agree to operate under the{" "}
                          <Button 
                            variant="link" 
                            className="p-0 h-auto text-primary font-normal hover:underline"
                            onClick={(e) => {
                              e.preventDefault();
                              setShowPlatformTerms(true);
                            }}
                          >
                            Platform Use Policy
                          </Button>
                          {" "}(specific platform operations and responsibilities)
                        </p>
                      </div>
                    </FormItem>
                  )}
                />

                <div className="flex justify-between pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setTimeout(() => {
                        navigate(ROUTES.REGISTER);
                      }, 200);
                    }}
                  >
                    Cancel
                  </Button>
                  
                  <Button type="submit" disabled={isLoading || !form.formState.isValid} className="bg-[#6a8d8d] hover:bg-[#FFA500] text-black">
                    {isLoading ? "Creating Account..." : "Create Account"}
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
      
      {/* Terms of Service Dialog */}
      <TermsOfServiceDialog
        open={showTerms}
        onOpenChange={setShowTerms}
      />

      {/* Privacy Policy Dialog */}
      <PrivacyPolicyDialog
        open={showPrivacy}
        onOpenChange={setShowPrivacy}
      />

      {/* Platform Terms Dialog */}
      <PlatformTermsDialog
        open={showPlatformTerms}
        onOpenChange={setShowPlatformTerms}
      />
    </div>
  );
}