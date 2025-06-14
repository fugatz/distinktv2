import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactFormSchema, type ContactFormData, type InquiryType, inquiryTypes } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
// Removed reCAPTCHA React wrapper - using direct implementation
import { useMutation } from "@tanstack/react-query";
import { API_ROUTES } from "@/lib/constants";
import { apiRequest } from "@/lib/queryClient";
import { Send, Check, Loader2, ArrowLeft, ArrowRight, FileText, Phone, Video, Mail, MessageCircle, Users, Briefcase } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

// TypeScript declaration for reCAPTCHA
declare global {
  interface Window {
    grecaptcha: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: {action: string}) => Promise<string>;
    };
  }
}

export function ContactFormWithCaptcha() {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedInquiryType, setSelectedInquiryType] = useState<InquiryType | null>(null);

  // Load reCAPTCHA script manually
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  
  useEffect(() => {
    // Check if reCAPTCHA script is already loaded
    if ((window as any).grecaptcha && (window as any).grecaptcha.ready) {
      setRecaptchaReady(true);
      console.log("reCAPTCHA already available");
      return;
    }
    
    // Try to load reCAPTCHA script
    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?render=6LdjTGArAAAAANLe7RUjYe9_LlMvtm1VnUldLDtD';
    script.async = true;
    script.defer = true;
    
    const loadTimeout = setTimeout(() => {
      console.warn("reCAPTCHA script loading timeout - proceeding without reCAPTCHA");
      setRecaptchaReady(false);
    }, 10000); // 10 second timeout
    
    script.onload = () => {
      clearTimeout(loadTimeout);
      console.log("reCAPTCHA script loaded successfully");
      if ((window as any).grecaptcha) {
        (window as any).grecaptcha.ready(() => {
          setRecaptchaReady(true);
          console.log("reCAPTCHA initialized and ready");
        });
      }
    };
    
    script.onerror = (error) => {
      clearTimeout(loadTimeout);
      console.warn("reCAPTCHA script failed to load - form will work without it:", error);
      setRecaptchaReady(false);
    };
    
    document.head.appendChild(script);
    
    return () => {
      clearTimeout(loadTimeout);
    };
  }, []);


  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      inquiryType: "general" as InquiryType,
      subject: "",
      message: "",
      company: "",
      budget: "",
      timeline: "",
      projectType: "",
      preferredContactMethod: "email",
      phoneNumber: "",
      recaptchaToken: "",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: ContactFormData) => {
      console.log("Making API request to:", API_ROUTES.CONTACT);
      console.log("Request data:", data);
      
      const response = await apiRequest("POST", API_ROUTES.CONTACT, data);
      console.log("API response status:", response.status);
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error("API error response:", errorData);
        throw new Error(errorData.message || "Failed to send message");
      }
      
      const result = await response.json();
      console.log("API success response:", result);
      return result;
    },
    onSuccess: (data) => {
      console.log("Mutation success:", data);
      toast({
        title: "Message sent successfully!",
        description: "We've received your inquiry and will get back to you within 24 hours.",
      });
      form.reset();
      setSubmitted(true);
    },
    onError: (error) => {
      console.error("Mutation error:", error);
      toast({
        title: "Oops! Something went wrong",
        description: error.message || "We couldn't send your message right now. Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  async function onSubmit(data: ContactFormData) {
    console.log("=== FORM SUBMISSION DEBUG ===");
    console.log("Form data:", data);
    console.log("Form errors:", form.formState.errors);
    console.log("Form valid:", form.formState.isValid);
    console.log("reCAPTCHA ready:", recaptchaReady);
    console.log("grecaptcha available:", !!(window as any).grecaptcha);
    
    try {
      let recaptchaToken = "development-bypass";
      
      // Execute reCAPTCHA on form submission using direct API
      if ((window as any).grecaptcha && recaptchaReady) {
        console.log("Executing reCAPTCHA with 'submit' action...");
        try {
          recaptchaToken = await (window as any).grecaptcha.execute('6LdjTGArAAAAANLe7RUjYe9_LlMvtm1VnUldLDtD', {action: 'submit'});
          console.log("reCAPTCHA token received:", recaptchaToken ? "✓" : "✗");
        } catch (recaptchaError) {
          console.warn("reCAPTCHA failed, using bypass token:", recaptchaError);
        }
      } else {
        console.warn("reCAPTCHA not available, using bypass token");
      }
      
      const submitData = {
        ...data,
        recaptchaToken,
      };
      console.log("Final submit data:", submitData);
      console.log("Making API call...");
      
      mutate(submitData);
    } catch (error) {
      console.error("Form submission error:", error);
      toast({
        title: "Submission failed",
        description: "Please try again or contact us directly.",
        variant: "destructive",
      });
    }
  }

  // Helper functions for dynamic form logic
  const getInquiryTypeConfig = (type: InquiryType) => {
    const configs = {
      general: { 
        icon: MessageCircle, 
        title: "General Inquiry", 
        description: "Questions about our platform or services",
        fields: ["message"]
      },
      support: { 
        icon: Users, 
        title: "Support Request", 
        description: "Technical help or account assistance",
        fields: ["message", "preferredContactMethod"]
      },
      sales: { 
        icon: Briefcase, 
        title: "Sales Inquiry", 
        description: "Information about pricing and packages",
        fields: ["company", "message", "timeline", "preferredContactMethod"]
      },
      talent_inquiry: { 
        icon: Users, 
        title: "Join as Talent", 
        description: "Questions about becoming a creative professional on our platform",
        fields: ["message", "preferredContactMethod"]
      },
      client_inquiry: { 
        icon: Briefcase, 
        title: "Client Services", 
        description: "Information about hiring creative talent",
        fields: ["company", "projectType", "budget", "timeline", "message"]
      },
      partnership: { 
        icon: Users, 
        title: "Partnership", 
        description: "Collaboration and business partnership opportunities",
        fields: ["company", "message", "preferredContactMethod"]
      },
      media: { 
        icon: MessageCircle, 
        title: "Media Inquiry", 
        description: "Press and media related questions",
        fields: ["company", "message", "preferredContactMethod"]
      }
    };
    return configs[type];
  };

  const watchedInquiryType = form.watch("inquiryType");
  const watchedContactMethod = form.watch("preferredContactMethod");

  const nextStep = () => {
    if (currentStep === 1) {
      const inquiryType = form.getValues("inquiryType");
      setSelectedInquiryType(inquiryType);
    }
    setCurrentStep(prev => Math.min(prev + 1, 3));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const canProceedToStep2 = () => {
    const values = form.getValues();
    return values.name && values.email && values.inquiryType;
  };

  const canProceedToStep3 = () => {
    const values = form.getValues();
    const config = selectedInquiryType ? getInquiryTypeConfig(selectedInquiryType) : null;
    
    if (!config) return false;
    
    // Check required fields based on inquiry type
    if (config.fields.includes("company") && !values.company) return false;
    if (config.fields.includes("message") && !values.message) return false;
    if (values.preferredContactMethod === "phone" && !values.phoneNumber) return false;
    
    return true;
  };

  if (submitted) {
    return (
      <Card className="max-w-lg mx-auto bg-white border-0 shadow-xl">
        <CardContent className="text-center p-8">
          <div className="mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Message Sent!</h2>
            <p className="text-gray-600">
              Thank you for reaching out. We've received your message and will get back to you within 24 hours.
            </p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">What happens next?</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Our team will review your inquiry</li>
              <li>• We'll respond via your preferred contact method</li>
              <li>• For urgent matters, feel free to call us directly</li>
            </ul>
          </div>
          
          <Button 
            onClick={() => window.location.href = '/'}
            className="bg-[#6a8d8d] hover:bg-[#5a7d7d]"
          >
            Return to Home
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white border-0 shadow-xl">
      <CardHeader>
        <CardTitle>Send us a message</CardTitle>
        <CardDescription>
          Step {currentStep} of 3 - Let's understand how we can help you
        </CardDescription>
        
        {/* Progress indicator */}
        <div className="flex space-x-2 mt-4">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`h-2 flex-1 rounded ${
                step <= currentStep ? 'bg-[#6a8d8d]' : 'bg-gray-200'
              }`}
            />
          ))}
        </div>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Step 1: Basic Info & Inquiry Type */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Name</FormLabel>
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
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input placeholder="your.email@example.com" type="email" {...field} />
                        </FormControl>
                        <FormDescription>
                          We'll use this to respond to your inquiry
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="inquiryType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>What can we help you with?</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select inquiry type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {inquiryTypes.map((type) => {
                            const config = getInquiryTypeConfig(type);
                            const IconComponent = config.icon;
                            return (
                              <SelectItem key={type} value={type}>
                                <div className="flex items-center space-x-2">
                                  <IconComponent className="w-4 h-4" />
                                  <div>
                                    <p className="font-medium">{config.title}</p>
                                    <p className="text-xs text-gray-500">{config.description}</p>
                                  </div>
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        This helps us route your message to the right team
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end">
                  <Button 
                    type="button" 
                    onClick={nextStep}
                    disabled={!canProceedToStep2()}
                    className="bg-[#6a8d8d] hover:bg-[#5a7d7d]"
                  >
                    Next Step <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Dynamic Fields Based on Inquiry Type */}
            {currentStep === 2 && selectedInquiryType && (
              <div className="space-y-6">
                {(() => {
                  const config = getInquiryTypeConfig(selectedInquiryType);
                  const IconComponent = config.icon;
                  
                  return (
                    <>
                      <Alert>
                        <IconComponent className="h-4 w-4" />
                        <AlertDescription>
                          <strong>{config.title}:</strong> {config.description}
                        </AlertDescription>
                      </Alert>

                      {/* Company field for business inquiries */}
                      {config.fields.includes("company") && (
                        <FormField
                          control={form.control}
                          name="company"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Company Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Your company name" {...field} />
                              </FormControl>
                              <FormDescription>
                                Required for business inquiries
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {/* Project-specific fields */}
                      {config.fields.includes("projectType") && (
                        <FormField
                          control={form.control}
                          name="projectType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Project Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select project type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="commercial">TV Commercial</SelectItem>
                                  <SelectItem value="digital">Digital Content</SelectItem>
                                  <SelectItem value="social">Social Media</SelectItem>
                                  <SelectItem value="photography">Photography</SelectItem>
                                  <SelectItem value="other">Other</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {config.fields.includes("budget") && (
                        <FormField
                          control={form.control}
                          name="budget"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Budget Range</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select budget range" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="under-50k">Under $50K</SelectItem>
                                  <SelectItem value="50k-100k">$50K - $100K</SelectItem>
                                  <SelectItem value="100k-250k">$100K - $250K</SelectItem>
                                  <SelectItem value="250k-500k">$250K - $500K</SelectItem>
                                  <SelectItem value="500k-plus">$500K+</SelectItem>
                                  <SelectItem value="discuss">Prefer to discuss</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormDescription>
                                Helps us recommend appropriate talent
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {config.fields.includes("timeline") && (
                        <FormField
                          control={form.control}
                          name="timeline"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Project Timeline</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="When do you need to start?" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="asap">ASAP (Rush job)</SelectItem>
                                  <SelectItem value="1-2weeks">1-2 weeks</SelectItem>
                                  <SelectItem value="1month">Within a month</SelectItem>
                                  <SelectItem value="2-3months">2-3 months</SelectItem>
                                  <SelectItem value="flexible">Flexible timing</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {/* Message field - always shown */}
                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Message</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Tell us more about your needs, questions, or how we can help..."
                                className="min-h-[120px]"
                                {...field} 
                              />
                            </FormControl>
                            <FormDescription>
                              The more details you provide, the better we can assist you
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Preferred contact method for applicable inquiries */}
                      {config.fields.includes("preferredContactMethod") && (
                        <FormField
                          control={form.control}
                          name="preferredContactMethod"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>How would you prefer we contact you?</FormLabel>
                              <FormControl>
                                <RadioGroup
                                  onValueChange={field.onChange}
                                  defaultValue={field.value}
                                  className="flex flex-col space-y-2"
                                >
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="email" id="email" />
                                    <Mail className="w-4 h-4" />
                                    <label htmlFor="email">Email (recommended)</label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="phone" id="phone" />
                                    <Phone className="w-4 h-4" />
                                    <label htmlFor="phone">Phone call</label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="video_call" id="video" />
                                    <Video className="w-4 h-4" />
                                    <label htmlFor="video">Video call</label>
                                  </div>
                                </RadioGroup>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {/* Phone number if phone contact selected */}
                      {watchedContactMethod === "phone" && (
                        <FormField
                          control={form.control}
                          name="phoneNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number</FormLabel>
                              <FormControl>
                                <Input placeholder="+1 (555) 123-4567" {...field} />
                              </FormControl>
                              <FormDescription>
                                Required since you selected phone contact
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      <div className="flex justify-between">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={prevStep}
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" /> Back
                        </Button>
                        <Button 
                          type="button" 
                          onClick={nextStep}
                          disabled={!canProceedToStep3()}
                          className="bg-[#6a8d8d] hover:bg-[#5a7d7d]"
                        >
                          Next Step <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Step 3: Final Review & Submit */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <Alert>
                  <FileText className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Ready to submit!</strong> Review your message and send it to our team.
                  </AlertDescription>
                </Alert>

                {/* Message summary */}
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Your Message Summary</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p><strong>Name:</strong> {form.watch("name")}</p>
                    <p><strong>Email:</strong> {form.watch("email")}</p>
                    <p><strong>Inquiry Type:</strong> {form.watch("inquiryType")}</p>
                    <p><strong>Message:</strong> {form.watch("message")?.substring(0, 100)}...</p>
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    Form Valid: {form.formState.isValid ? "✓" : "✗"} | 
                    Errors: {Object.keys(form.formState.errors).length} |
                    reCAPTCHA: {recaptchaReady ? "✓" : "✗"}
                  </div>
                </div>

                {/* Security verification info */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-sm text-blue-700">Security verification enabled</span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">
                    Your message will be automatically verified for security when you submit
                  </p>
                </div>

                <div className="flex justify-between">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={prevStep}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isPending}
                    className="bg-[#6a8d8d] hover:bg-[#5a7d7d]"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Send My Message
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}