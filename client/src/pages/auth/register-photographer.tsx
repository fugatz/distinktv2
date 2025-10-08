import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ROUTES, EXPERIENCE_LEVELS } from "@/lib/constants";
import { Link } from "wouter";
import { ArrowLeft, Camera, CheckCircle, Circle, ChevronRight, InfoIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AuthProviderButtons } from "@/components/auth-provider-buttons";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Define the form schema for photographers
const photographerRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  bio: z.string().min(10, "Bio must be at least 10 characters").max(500, "Bio cannot exceed 500 characters"),
  experienceLevel: z.string().min(1, "Please select your experience level"),
  website: z.string().url("Please enter a valid URL").or(z.string().length(0)),
  portfolioWebsite: z.string().url("Please enter a valid URL for your portfolio").or(z.string().length(0)), // Deprecated - keeping for backward compatibility
  availableForWork: z.boolean().default(true),
  agreeToTerms: z.boolean().refine(value => value === true, {
    message: "You must agree to the terms of service",
  })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type PhotographerRegisterFormValues = z.infer<typeof photographerRegisterSchema>;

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

export default function PhotographerRegistration() {
  const { toast } = useToast();
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 3;

  const form = useForm<PhotographerRegisterFormValues>({
    resolver: zodResolver(photographerRegisterSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      bio: "",
      experienceLevel: "",
      website: "",
      portfolioWebsite: "",
      availableForWork: true,
      agreeToTerms: false,
    },
    shouldUnregister: false,
    shouldFocusError: false,
  });

  const onSubmit = async (values: PhotographerRegisterFormValues) => {
    setIsLoading(true);
    try {
      // Use atomic photographer registration endpoint
      const response = await fetch('/api/photographers/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...values,
          role: "photographer"
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Registration failed');
      }

      const result = await response.json();
      
      toast({
        title: "Registration successful!",
        description: "Welcome to Distinkt. Your photographer profile has been created.",
      });

      // If BoldSign agreement was created, inform user
      if (result.talentAgreement && result.talentAgreement.embeddedSigningUrl) {
        toast({
          title: "Agreement ready for signing",
          description: "Please complete your talent agreement on your dashboard.",
        });
      }

      // Force reload the authentication context after successful registration
      window.location.href = result.redirectTo || ROUTES.PHOTOGRAPHER_DASHBOARD;
    } catch (error: any) {
      toast({
        title: "Registration failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const canContinueStep1 = form.watch("name") && form.watch("email") && form.watch("password") && form.watch("confirmPassword");
  const canContinueStep2 = form.watch("bio") && form.watch("experienceLevel");

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="mx-auto w-16 h-16 bg-sage-100 rounded-full flex items-center justify-center mb-4">
                <Camera className="w-8 h-8 text-sage-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Create Your Account</h2>
              <p className="text-gray-600">Set up your photographer profile on Distinkt</p>
            </div>

            {/* Google Authentication - moved to top */}
            <div className="mb-6">
              <AuthProviderButtons />
              
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <Separator />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or continue with email</span>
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
                      placeholder="Your full name"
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
                  <FormLabel htmlFor="email">Email Address</FormLabel>
                  <FormControl>
                    <Input 
                      id="email"
                      placeholder="your@email.com" 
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
                      placeholder="Create a secure password" 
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
                      placeholder="Confirm your password" 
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
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Professional Profile</h2>
              <p className="text-gray-600">Tell us about your photography background</p>
            </div>

            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    Professional Bio
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <InfoIcon className="w-4 h-4 text-gray-400" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Share your photography style, experiences, and unique perspective...</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Share your photography style, experiences, and unique perspective..."
                      className="min-h-[120px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="experienceLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Experience Level</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your experience level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                  <FormDescription className="text-sm text-muted-foreground">
                    You'll provide your location details in the profile questionnaire
                  </FormDescription>
                </FormItem>
              )}
            />
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Additional Information</h2>
              <p className="text-gray-600">Complete your photographer profile</p>
            </div>

            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="https://yourwebsite.com" 
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      autoComplete="url" 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="availableForWork"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>I'm available for new photography projects</FormLabel>
                  </div>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="agreeToTerms"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-sm">
                      I agree to the{" "}
                      <Dialog>
                        <DialogTrigger asChild>
                          <button type="button" className="text-sage-600 hover:underline cursor-pointer">
                            Terms of Service
                          </button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Terms of Service</DialogTitle>
                          </DialogHeader>
                          <div className="prose prose-sm max-w-none">
                            <TermsOfServiceContent />
                          </div>
                        </DialogContent>
                      </Dialog>{" "}
                      and{" "}
                      <Dialog>
                        <DialogTrigger asChild>
                          <button type="button" className="text-sage-600 hover:underline cursor-pointer">
                            Privacy Policy
                          </button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Privacy Policy</DialogTitle>
                          </DialogHeader>
                          <div className="prose prose-sm max-w-none">
                            <PrivacyPolicyContent />
                          </div>
                        </DialogContent>
                      </Dialog>
                    </FormLabel>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage-50 via-white to-teal-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Card className="shadow-lg border-0">
              <CardHeader className="space-y-4">
                <div className="flex items-center justify-between">
                  <Link href="/auth/role-selection" className="flex items-center text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Link>
                  <span className="text-sm text-muted-foreground">
                    Step {step} of {totalSteps}
                  </span>
                </div>
                <Progress value={(step / totalSteps) * 100} className="w-full" />
              </CardHeader>

              <CardContent className="space-y-6">
                {renderStep()}
              </CardContent>

              <CardFooter className="flex gap-3">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={prevStep}
                    className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Previous
                  </Button>
                )}
                
                {step < totalSteps ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    disabled={
                      (step === 1 && !canContinueStep1) ||
                      (step === 2 && !canContinueStep2)
                    }
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Continue
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={isLoading || !form.formState.isValid}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isLoading ? "Creating Account..." : "Create Photographer Account"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          </form>
        </Form>

        {/* Sign In Link */}
        <div className="text-center mt-6">
          <p className="text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/auth" className="text-sage-600 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}