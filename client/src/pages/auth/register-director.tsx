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
import { ROUTES, EXPERIENCE_LEVELS } from "@/lib/constants";
import { Link } from "wouter";
import { ArrowLeft, Film, CheckCircle, Circle, ChevronRight, InfoIcon } from "lucide-react";
import { DirectorAgreementDialog } from "@/components/director/director-agreement-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Define the form schema
const directorRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  bio: z.string().min(10, "Bio must be at least 10 characters").max(500, "Bio cannot exceed 500 characters"),
  location: z.string().min(2, "Location must be at least 2 characters"),
  experienceLevel: z.string().min(1, "Please select your experience level"),
  website: z.string().url("Please enter a valid URL").or(z.string().length(0)),
  reelUrl: z.string().url("Please enter a valid URL for your reel").or(z.string().length(0)),
  availableForWork: z.boolean().default(true),
  agreeToTerms: z.boolean().refine(value => value === true, {
    message: "You must agree to the terms of service",
  })
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type DirectorRegisterFormValues = z.infer<typeof directorRegisterSchema>;

export default function DirectorRegistration() {
  const { toast } = useToast();
  const { register } = useAuth();
  const [, navigate] = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const totalSteps = 3;
  const [agreementDialogOpen, setAgreementDialogOpen] = useState(false);

  const form = useForm<DirectorRegisterFormValues>({
    resolver: zodResolver(directorRegisterSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      bio: "",
      location: "",
      experienceLevel: "",
      website: "",
      reelUrl: "",
      availableForWork: true,
      agreeToTerms: false,
      // Agreement is now handled through e-signature
    },
  });

  // Calculate profile completion percentage based on field completion
  const calculateCompletion = () => {
    const formValues = form.getValues();
    const requiredFields = ['name', 'email', 'password', 'confirmPassword', 'bio', 'location', 'experienceLevel', 'agreeToTerms'];
    const optionalFields = ['website', 'reelUrl'];
    
    // Required fields count more toward completion
    const requiredFieldsCompletion = requiredFields
      .map(field => !!formValues[field as keyof DirectorRegisterFormValues])
      .filter(Boolean).length / requiredFields.length * 0.7;
    
    // Optional fields also contribute but less
    const optionalFieldsCompletion = optionalFields
      .map(field => !!formValues[field as keyof DirectorRegisterFormValues])
      .filter(Boolean).length / optionalFields.length * 0.3;
    
    return Math.round((requiredFieldsCompletion + optionalFieldsCompletion) * 100);
  };

  const completion = calculateCompletion();
  
  const getCompletionMessage = () => {
    if (completion < 30) return "Just starting out. Keep going!";
    if (completion < 60) return "Good progress! Fill in more details to stand out.";
    if (completion < 90) return "Almost there! Complete your profile to maximize opportunities.";
    return "Excellent! Your profile is nearly complete.";
  };

  const goToNextStep = () => {
    // Validate the current step's fields
    if (step === 1) {
      form.trigger(['name', 'email', 'password', 'confirmPassword']).then(isValid => {
        if (isValid) setStep(prev => prev + 1);
      });
    } else if (step === 2) {
      form.trigger(['bio', 'location', 'experienceLevel']).then(isValid => {
        if (isValid) setStep(prev => prev + 1);
      });
    }
  };

  const goToPreviousStep = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  const onSubmit = async (data: DirectorRegisterFormValues) => {
    if (!data.agreeToTerms) {
      toast({
        title: "Terms of Service Required",
        description: "You must agree to the terms of service to continue.",
        variant: "destructive",
      });
      return;
    }
    
    // The Director Agreement is no longer required for initial registration
    // but it will be required before directors can be marketed/matched

    try {
      setIsLoading(true);
      // First register the user account
      await register({
        name: data.name,
        email: data.email,
        password: data.password,
        role: "director",
      });

      // Then we would create the director profile, but for now, we'll just show success
      toast({
        title: "Registration successful",
        description: "Complete your director questionnaire to enhance your matching potential.",
        duration: 5000,
      });
      
      // Ask if they want to complete the questionnaire now
      const shouldCompleteQuestionnaire = window.confirm(
        "Would you like to complete your director profile questionnaire now? Directors with complete profiles are more likely to be matched with projects."
      );
      
      if (shouldCompleteQuestionnaire) {
        navigate("/director-questionnaire");
      } else {
        toast({
          title: "You can complete your profile later",
          description: "You can access the questionnaire anytime from your dashboard.",
          duration: 5000,
        });
        navigate(ROUTES.DASHBOARD);
      }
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
          <Film className="h-8 w-8 text-primary mr-4" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">Create Your Director Account</h1>
            <p className="text-gray-600 mt-1">Showcase your work and connect with potential clients</p>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium">Profile Completion: {completion}%</span>
            <span className="text-sm text-primary font-medium">{getCompletionMessage()}</span>
          </div>
          <Progress value={completion} className="h-2" />
          
          <div className="mt-2 flex justify-between text-xs text-gray-500">
            <div className="flex items-center">
              {completion >= 50 ? (
                <CheckCircle className="h-4 w-4 text-primary mr-1" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 mr-1" />
              )}
              Basic info
            </div>
            <div className="flex items-center">
              {completion >= 80 ? (
                <CheckCircle className="h-4 w-4 text-primary mr-1" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 mr-1" />
              )}
              Professional details
            </div>
            <div className="flex items-center">
              {completion === 100 ? (
                <CheckCircle className="h-4 w-4 text-primary mr-1" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 mr-1" />
              )}
              Portfolio
            </div>
          </div>
        </div>

        <div className="flex justify-between mb-6">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <div 
              key={index}
              className={`flex items-center ${
                index + 1 === step 
                  ? "text-primary font-medium" 
                  : index + 1 < step 
                    ? "text-gray-600" 
                    : "text-gray-400"
              }`}
            >
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center mr-2 ${
                  index + 1 === step 
                    ? "bg-primary text-white" 
                    : index + 1 < step 
                      ? "bg-gray-200 text-gray-700" 
                      : "bg-gray-100 text-gray-400"
                }`}
              >
                {index + 1 < step ? (
                  <CheckCircle className="h-5 w-5" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </div>
              <span className="hidden sm:inline">
                {index === 0 ? "Account" : index === 1 ? "Profile" : "Portfolio"}
              </span>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 ? "Account Information" : step === 2 ? "Professional Profile" : "Portfolio & Settings"}
            </CardTitle>
            <CardDescription>
              {step === 1 
                ? "Create your account credentials" 
                : step === 2 
                ? "Tell us about your directing background"
                : "Add links to your work and set preferences"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {step === 1 && (
                  <>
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
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="name@example.com" 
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
                  </>
                )}

                {step === 2 && (
                  <>
                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Professional Bio
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <InfoIcon className="h-4 w-4 text-gray-400 ml-1 inline cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Describe your directing style, experience, and what makes you unique. This will help clients understand your creative approach.</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Share your directing style, experiences, and unique perspective..." 
                              className="min-h-32"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="New York, USA" 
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
                                <SelectItem key={level.id} value={level.id}>
                                  {level.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {step === 3 && (
                  <>
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Website (optional)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://yourwebsite.com" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="reelUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Reel URL (optional)
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <InfoIcon className="h-4 w-4 text-gray-400 ml-1 inline cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Link to your reel on platforms like Vimeo or YouTube. Directors with showcase reels are 3x more likely to be shortlisted.</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://vimeo.com/yourreel" 
                              {...field} 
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
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Available for Projects</FormLabel>
                            <p className="text-sm text-gray-500">
                              Show your availability status to potential clients
                            </p>
                          </div>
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
                              I agree to Distinkt.co's <Link href={ROUTES.TERMS} target="_blank" className="text-primary hover:underline">Terms of Service</Link> and <Link href="#" className="text-primary hover:underline">Privacy Policy</Link>
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    <div className="rounded-md border p-4">
                      <div className="space-y-1">
                        <h4 className="font-medium">Director Agreement</h4>
                        <p className="text-sm text-gray-500">
                          All directors must review and sign the{" "}
                          <Button 
                            variant="link" 
                            className="p-0 h-auto text-primary font-normal hover:underline"
                            onClick={(e) => {
                              e.preventDefault();
                              setAgreementDialogOpen(true);
                            }}
                          >
                            Director Agreement
                          </Button>
                          {" "}to be matched with clients.
                          <span className="block text-amber-600 mt-1">
                            <InfoIcon className="h-4 w-4 inline mr-1" />
                            You'll be asked to sign the agreement after registering your account
                          </span>
                        </p>
                      </div>
                    </div>
                  </>
                )}

                <div className="flex justify-between pt-4">
                  {step > 1 ? (
                    <Button type="button" variant="outline" onClick={goToPreviousStep}>
                      Previous
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => navigate(ROUTES.REGISTER)}>
                      Cancel
                    </Button>
                  )}
                  
                  {step < totalSteps ? (
                    <Button type="button" onClick={goToNextStep}>
                      Continue
                    </Button>
                  ) : (
                    <Button type="submit" disabled={isLoading || !form.formState.isValid}>
                      {isLoading ? "Creating account..." : "Create account"}
                    </Button>
                  )}
                </div>
                
                {step === 1 && (
                  <>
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
                  </>
                )}
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="mt-8 bg-blue-50 border border-blue-100 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <InfoIcon className="h-5 w-5 text-blue-500" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Complete your profile to increase visibility</h3>
              <div className="mt-2 text-sm text-blue-700">
                <p>Directors with complete profiles are <strong>3x more likely</strong> to get on project shortlists. After registration, you'll be able to:</p>
                <ul className="mt-1 space-y-1">
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Add your portfolio with video samples</span>
                  </li>
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Select tags representing your style and expertise</span>
                  </li>
                  <li className="flex items-start">
                    <ChevronRight className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5 mr-1" />
                    <span>Set your budget range and project preferences</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Director Agreement Dialog */}
      <DirectorAgreementDialog 
        open={agreementDialogOpen}
        onOpenChange={setAgreementDialogOpen}
        onAccept={() => {
          setAgreementDialogOpen(false);
        }}
        isRegistrationFlow={true}
      />
    </div>
  );
}