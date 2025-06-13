import { useState, useRef } from "react";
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
import ReCAPTCHA from "react-google-recaptcha";
import { useMutation } from "@tanstack/react-query";
import { API_ROUTES } from "@/lib/constants";
import { apiRequest } from "@/lib/queryClient";
import { Send, Check, Loader2, ArrowLeft, ArrowRight, FileText, Phone, Video, Mail, MessageCircle, Users, Briefcase } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Helmet } from 'react-helmet';
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ContactPage() {
  const { toast } = useToast();
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedInquiryType, setSelectedInquiryType] = useState<InquiryType | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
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
      hasAttachment: false,
      attachmentDescription: "",
      preferredContactMethod: "email",
      phoneNumber: "",
      recaptchaToken: "",
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (data: ContactFormData) => {
      const response = await apiRequest("POST", API_ROUTES.CONTACT, data);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to send message");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Message sent successfully!",
        description: "We've received your inquiry and will get back to you within 24 hours.",
      });
      form.reset();
      setRecaptchaToken(null);
      setSubmitted(true);
    },
    onError: (error) => {
      toast({
        title: "Oops! Something went wrong",
        description: error.message || "We couldn't send your message right now. Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  function onSubmit(data: ContactFormData) {
    if (!recaptchaToken) {
      toast({
        title: "Almost there!",
        description: "Please complete the reCAPTCHA verification to send your message.",
        variant: "destructive",
      });
      return;
    }

    mutate({
      ...data,
      recaptchaToken: recaptchaToken,
    });
  }

  const handleRecaptchaChange = (token: string | null) => {
    setRecaptchaToken(token);
    form.setValue("recaptchaToken", token || "");
  };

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
    console.log("Step 2 check:", values); // Debug log
    return !!(values.name && values.email && values.inquiryType);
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
      <>
        <Helmet>
          <title>Message Sent | Distinkt.co</title>
        </Helmet>
        
        <div className="min-h-screen bg-[#6a8d8d] flex items-center justify-center">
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
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Contact Us | Distinkt.co</title>
      </Helmet>
      
      <div className="min-h-screen bg-[#6a8d8d]">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24 lg:px-8">
          {/* Header */}
          <div className="mb-16 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-black sm:text-5xl">
              Get in Touch
            </h1>
            <p className="mt-4 text-xl text-black">
              We're here to help with any questions about Distinkt.co
            </p>
          </div>

          <div className="grid grid-cols-1 gap-16 lg:grid-cols-5">
            {/* Contact Information & Multiple Channels */}
            <div className="lg:col-span-2 space-y-8">
              {/* Contact Info Card */}
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Multiple Ways to Reach Us</CardTitle>
                  <CardDescription>Choose your preferred contact method</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="text-lg font-medium mb-3">Direct Contact</h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Mail className="w-5 h-5 text-[#6a8d8d]" />
                        <div>
                          <p className="font-medium">Email</p>
                          <a href="mailto:enquiries@distinkt.co" className="text-[#6a8d8d] hover:underline">
                            enquiries@distinkt.co
                          </a>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Phone className="w-5 h-5 text-[#6a8d8d]" />
                        <div>
                          <p className="font-medium">Support</p>
                          <a href="mailto:support@distinkt.co" className="text-[#6a8d8d] hover:underline">
                            support@distinkt.co
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium mb-3">Specialized Teams</h3>
                    <div className="space-y-2 text-sm">
                      <p>
                        <strong>Sales & Partnerships:</strong>{" "}
                        <a href="mailto:sales@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          sales@distinkt.co
                        </a>
                      </p>
                      <p>
                        <strong>Media Inquiries:</strong>{" "}
                        <a href="mailto:media@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          media@distinkt.co
                        </a>
                      </p>
                      <p>
                        <strong>Legal Questions:</strong>{" "}
                        <a href="mailto:legal@distinkt.co" className="text-[#6a8d8d] hover:underline">
                          legal@distinkt.co
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <p className="text-sm text-gray-600">
                      <strong>Business Hours:</strong> Monday - Friday, 9 AM - 6 PM PST
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      <strong>Response Time:</strong> Within 24 hours for all inquiries
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Tips */}
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Get Faster Responses</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Include your company name for business inquiries</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Attach relevant files like briefs or portfolios</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <Badge variant="outline" className="mt-0.5">Tip</Badge>
                      <span>Specify your timeline and budget for project inquiries</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Enhanced Multi-Step Form */}
            <div className="lg:col-span-3">
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Send us a message</CardTitle>
                  <CardDescription>
                    Let us know how we can help you
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      
                      {/* Basic Contact Information */}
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

                      {/* Inquiry Type */}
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

                      {/* Conditional Fields Based on Inquiry Type */}
                      {watchedInquiryType && ['sales', 'client_inquiry', 'partnership'].includes(watchedInquiryType) && (
                        <FormField
                          control={form.control}
                          name="company"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Company Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Your company name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {watchedInquiryType === 'client_inquiry' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                                <FormMessage />
                              </FormItem>
                            )}
                          />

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
                        </div>
                      )}

                      {/* Message Field - Always Shown */}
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

                      {/* Contact Preferences for applicable inquiries */}
                      {watchedInquiryType && ['support', 'sales', 'talent_inquiry', 'partnership', 'media'].includes(watchedInquiryType) && (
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

                      {/* File attachment option */}
                      <FormField
                        control={form.control}
                        name="hasAttachment"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>
                                I have files to attach (briefs, portfolios, references)
                              </FormLabel>
                              <FormDescription>
                                Attachments help us understand your needs better
                              </FormDescription>
                            </div>
                          </FormItem>
                        )}
                      />

                      {form.watch("hasAttachment") && (
                        <FormField
                          control={form.control}
                          name="attachmentDescription"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Describe your attachments</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Briefly describe the files you'd like to send (we'll follow up about how to share them securely)"
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                For security, we'll provide secure upload instructions in our response
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}

                      {/* reCAPTCHA */}
                      {import.meta.env.VITE_RECAPTCHA_SITE_KEY && (
                        <div className="space-y-2">
                          <FormLabel>Security Verification</FormLabel>
                          <ReCAPTCHA
                            sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                            onChange={handleRecaptchaChange}
                          />
                          <FormDescription>
                            This helps us prevent spam and keep our platform secure
                          </FormDescription>
                        </div>
                      )}

                      {/* Submit Button */}
                      <div className="flex justify-end pt-4 border-t">
                        <Button 
                          type="submit" 
                          disabled={isPending || (import.meta.env.VITE_RECAPTCHA_SITE_KEY && !recaptchaToken)}
                          className="bg-[#6a8d8d] hover:bg-[#5a7d7d] px-8 py-3"
                          size="lg"
                        >
                          {isPending ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Sending...
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4 mr-2" />
                              Send Message
                            </>
                          )}
                        </Button>
                      </div>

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

                      {/* Step 3: File Attachments & Final Review */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          <Alert>
                            <FileText className="h-4 w-4" />
                            <AlertDescription>
                              Almost done! You can optionally attach files and then submit your message.
                            </AlertDescription>
                          </Alert>

                          {/* File attachment option */}
                          <FormField
                            control={form.control}
                            name="hasAttachment"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <div className="space-y-1 leading-none">
                                  <FormLabel>
                                    I have files to attach (briefs, portfolios, references)
                                  </FormLabel>
                                  <FormDescription>
                                    Attachments help us understand your needs better
                                  </FormDescription>
                                </div>
                              </FormItem>
                            )}
                          />

                          {form.watch("hasAttachment") && (
                            <FormField
                              control={form.control}
                              name="attachmentDescription"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Describe your attachments</FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      placeholder="Briefly describe the files you'd like to send (we'll follow up about how to share them securely)"
                                      {...field} 
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    For security, we'll provide secure upload instructions in our response
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          {/* reCAPTCHA */}
                          <div className="space-y-2">
                            <FormLabel>Security Verification</FormLabel>
                            <ReCAPTCHA
                              sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                              onChange={handleRecaptchaChange}
                            />
                            <FormDescription>
                              This helps us prevent spam and keep our platform secure
                            </FormDescription>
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
                              disabled={isPending || !recaptchaToken}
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
                                  Send Message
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
            </div>
          </div>
        </div>
      </div>
    </>
  );
}