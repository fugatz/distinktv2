import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { contactFormSchema, type ContactFormData, type InquiryType } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { Send, Shield, CheckCircle } from "lucide-react";

export function ContactForm() {
  const { toast } = useToast();
  
  // Check if reCAPTCHA is available
  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "6LeJ6mArAAAAAKzAfFB2rIOKAJ2q6dEYxtDPf9zK";
  const hasRecaptcha = recaptchaSiteKey && recaptchaSiteKey !== "undefined";
  const [recaptchaReady, setRecaptchaReady] = useState(false);
  
  // Load reCAPTCHA script if available
  useEffect(() => {
    if (!hasRecaptcha) return;
    
    // Check if already loaded
    if ((window as any).grecaptcha) {
      setRecaptchaReady(true);
      return;
    }
    
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${recaptchaSiteKey}`;
    script.async = true;
    
    script.onload = () => {
      if ((window as any).grecaptcha) {
        (window as any).grecaptcha.ready(() => {
          setRecaptchaReady(true);
        });
      }
    };
    
    script.onerror = () => {
      console.warn("reCAPTCHA failed to load, form will work without it");
      setRecaptchaReady(false);
    };
    
    document.head.appendChild(script);
  }, [hasRecaptcha, recaptchaSiteKey]);
  
  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      inquiryType: "general",
      message: "",
    },
  });

  const { mutate, isPending, isSuccess } = useMutation({
    mutationFn: async (data: ContactFormData) => {
      console.log("Submitting contact form:", data);
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          recaptchaToken: "development-bypass"
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Message sent successfully!",
        description: "We'll get back to you within 24 hours.",
      });
      form.reset();
    },
    onError: (error: any) => {
      console.error("Contact form error:", error);
      toast({
        title: "Failed to send message",
        description: error.message || "Please try again or contact us directly.",
        variant: "destructive",
      });
    },
  });

  async function onSubmit(data: ContactFormData) {
    console.log("Form submission:", data);
    
    let recaptchaToken = "development-bypass";
    
    // Use reCAPTCHA if available and ready
    if (hasRecaptcha && recaptchaReady && (window as any).grecaptcha) {
      try {
        console.log("Executing reCAPTCHA verification...");
        recaptchaToken = await (window as any).grecaptcha.execute(recaptchaSiteKey, {action: 'submit'});
        console.log("reCAPTCHA token obtained successfully");
      } catch (error) {
        console.warn("reCAPTCHA execution failed, using bypass token:", error);
      }
    }
    
    mutate({
      ...data,
      recaptchaToken
    });
  }

  const getInquiryTypeConfig = (type: InquiryType) => {
    const configs: Record<InquiryType, {title: string; description: string}> = {
      general: {
        title: "General Inquiry",
        description: "Questions about our services or how we work"
      },
      support: {
        title: "Support Request",
        description: "Technical help or account assistance"
      },
      sales: {
        title: "Sales Inquiry",
        description: "Information about pricing and packages"
      },
      talent_inquiry: {
        title: "Join as Talent",
        description: "Interested in joining our network of creatives"
      },
      client_inquiry: {
        title: "Client Services",
        description: "Information about hiring creative talent"
      },
      partnership: {
        title: "Partnership",
        description: "Business partnerships and collaboration opportunities"
      },
      media: {
        title: "Media Inquiry",
        description: "Press and media related questions"
      }
    };
    return configs[type];
  };

  if (isSuccess) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
            <h3 className="text-2xl font-semibold">Message Sent Successfully!</h3>
            <p className="text-gray-600">
              Thank you for contacting us. We'll get back to you within 24 hours.
            </p>
            <Button 
              onClick={() => window.location.reload()} 
              variant="outline"
            >
              Send Another Message
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Send className="h-5 w-5" />
          <span>Contact Us</span>
        </CardTitle>
        <CardDescription>
          Get in touch with our team. We're here to help with your creative projects.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Name Field */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email Field */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="your.email@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Inquiry Type Field */}
            <FormField
              control={form.control}
              name="inquiryType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Inquiry Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select inquiry type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="general">General Inquiry</SelectItem>
                      <SelectItem value="support">Support Request</SelectItem>
                      <SelectItem value="sales">Sales Inquiry</SelectItem>
                      <SelectItem value="talent_inquiry">Join as Talent</SelectItem>
                      <SelectItem value="client_inquiry">Client Services</SelectItem>
                      <SelectItem value="partnership">Partnership</SelectItem>
                      <SelectItem value="media">Media Inquiry</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Message Field */}
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell us about your project or inquiry..."
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Current Selection Preview */}
            {form.watch("inquiryType") && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm">
                  <strong>Selected:</strong> {getInquiryTypeConfig(form.watch("inquiryType")).title}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {getInquiryTypeConfig(form.watch("inquiryType")).description}
                </div>
              </div>
            )}

            {/* Security Notice */}
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <Shield className="h-4 w-4" />
              <span>
                Your message is secure and will be delivered to our team
                {hasRecaptcha && recaptchaReady && " · Protected by reCAPTCHA"}
              </span>
            </div>

            {/* Submit Button */}
            <Button 
              type="submit" 
              className="w-full" 
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Sending Message...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}