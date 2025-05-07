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
import { useAuth } from "@/lib/auth";
import { ROUTES, INDUSTRY_OPTIONS } from "@/lib/constants";
import { Link } from "wouter";
import { ArrowLeft, Building2, CheckCircle, Circle, ChevronRight, InfoIcon, Briefcase } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Define company size options
const COMPANY_SIZE_OPTIONS = [
  { value: "1-10", label: "1-10 employees" },
  { value: "11-50", label: "11-50 employees" },
  { value: "51-200", label: "51-200 employees" },
  { value: "201-500", label: "201-500 employees" },
  { value: "501-1000", label: "501-1000 employees" },
  { value: "1000+", label: "1000+ employees" },
];

// Define the form schema
const clientRegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  companyName: z.string().min(2, "Company name must be at least 2 characters"),
  industry: z.string().min(1, "Please select your industry"),
  companySize: z.string().optional(),
  website: z.string().url("Please enter a valid URL").or(z.string().length(0)),
  projectGoals: z.string().max(500, "Project goals cannot exceed 500 characters").optional(),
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
  const [step, setStep] = useState(1);
  const totalSteps = 2;

  const form = useForm<ClientRegisterFormValues>({
    resolver: zodResolver(clientRegisterSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      companyName: "",
      industry: "",
      companySize: "",
      website: "",
      projectGoals: "",
      agreeToTerms: false,
    },
  });

  // Calculate profile completion percentage based on field completion
  const calculateCompletion = () => {
    const formValues = form.getValues();
    const requiredFields = ['name', 'email', 'password', 'confirmPassword', 'companyName', 'industry', 'agreeToTerms'];
    const optionalFields = ['companySize', 'website', 'projectGoals'];
    
    // Required fields count more toward completion
    const requiredFieldsCompletion = requiredFields
      .map(field => !!formValues[field as keyof ClientRegisterFormValues])
      .filter(Boolean).length / requiredFields.length * 0.8;
    
    // Optional fields also contribute but less
    const optionalFieldsCompletion = optionalFields
      .map(field => !!formValues[field as keyof ClientRegisterFormValues])
      .filter(Boolean).length / optionalFields.length * 0.2;
    
    return Math.round((requiredFieldsCompletion + optionalFieldsCompletion) * 100);
  };

  const completion = calculateCompletion();
  
  const getCompletionMessage = () => {
    if (completion < 40) return "Just getting started!";
    if (completion < 70) return "Making great progress!";
    if (completion < 90) return "Almost there!";
    return "Ready to connect with directors!";
  };

  const goToNextStep = () => {
    // Validate the current step's fields
    if (step === 1) {
      form.trigger(['name', 'email', 'password', 'confirmPassword']).then(isValid => {
        if (isValid) setStep(prev => prev + 1);
      });
    }
  };

  const goToPreviousStep = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  const onSubmit = async (data: ClientRegisterFormValues) => {
    if (!data.agreeToTerms) {
      toast({
        title: "Terms of Service Required",
        description: "You must agree to the terms of service to continue.",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);
      // First register the user account
      await register({
        name: data.name,
        email: data.email,
        password: data.password,
        role: "client",
      });

      // Create client profile with the company information
      try {
        const response = await fetch('/api/client-profiles', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            companyName: data.companyName,
            industry: data.industry,
            website: data.website || '',
            companySize: data.companySize || '',
          }),
        });

        if (response.ok) {
          toast({
            title: "Registration successful",
            description: "Your client account has been created. You can now start finding directors.",
          });
          navigate(ROUTES.DASHBOARD);
        } else {
          // If profile creation fails, redirect to profile creation page
          toast({
            title: "Almost there!",
            description: "Your account is created, but you need to complete your profile.",
          });
          navigate(ROUTES.CLIENT_PROFILE_CREATE);
        }
      } catch (profileError) {
        // If there's an error creating the profile, redirect to profile creation page
        toast({
          title: "Additional step required",
          description: "Please complete your profile before creating projects.",
        });
        navigate(ROUTES.CLIENT_PROFILE_CREATE);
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
          
          <div className="mt-2 flex justify-between text-xs text-gray-500">
            <div className="flex items-center">
              {completion >= 50 ? (
                <CheckCircle className="h-4 w-4 text-primary mr-1" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 mr-1" />
              )}
              Account info
            </div>
            <div className="flex items-center">
              {completion >= 90 ? (
                <CheckCircle className="h-4 w-4 text-primary mr-1" />
              ) : (
                <Circle className="h-4 w-4 text-gray-300 mr-1" />
              )}
              Company details
            </div>
          </div>
        </div>

        <div className="flex justify-center mb-6">
          {Array.from({ length: totalSteps }).map((_, index) => (
            <div 
              key={index}
              className={`flex items-center mx-4 ${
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
              <span>
                {index === 0 ? "Account" : "Company"}
              </span>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 ? "Account Information" : "Company Details"}
            </CardTitle>
            <CardDescription>
              {step === 1 
                ? "Create your account credentials" 
                : "Tell us about your company and project needs"}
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
                  </>
                )}

                {step === 2 && (
                  <>
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Acme Productions" 
                              {...field} 
                            />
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
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="companySize"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Company Size (optional)
                          </FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select company size" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COMPANY_SIZE_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="website"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Website (optional)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://yourcompany.com" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="projectGoals"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Project Goals (optional)
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <InfoIcon className="h-4 w-4 text-gray-400 ml-1 inline cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Briefly describe the types of projects you're looking to produce. This helps us identify the right directors for your needs.</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Tell us about your commercial production goals and the types of directors you're looking for..." 
                              className="min-h-24"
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
                              I agree to Distinkt.co's <Link href="#" className="text-primary hover:underline">Terms of Service</Link> and <Link href="#" className="text-primary hover:underline">Privacy Policy</Link>
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />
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
    </div>
  );
}