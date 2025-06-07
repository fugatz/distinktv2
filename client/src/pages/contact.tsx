import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactFormSchema, type ContactFormData } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import ReCAPTCHA from "react-google-recaptcha";
import { useMutation } from "@tanstack/react-query";
import { API_ROUTES } from "@/lib/constants";
import { apiRequest } from "@/lib/queryClient";
import { Send, Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Helmet } from 'react-helmet';

export default function ContactPage() {
  const { toast } = useToast();
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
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
        title: "Message sent",
        description: "We've received your message and will get back to you soon.",
      });
      form.reset();
      setRecaptchaToken(null);
      setSubmitted(true);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  function onSubmit(data: ContactFormData) {
    if (!recaptchaToken) {
      toast({
        title: "reCAPTCHA required",
        description: "Please complete the reCAPTCHA verification.",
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

  return (
    <>
      <Helmet>
        <title>Contact Us | Distinkt.co</title>
      </Helmet>
      
      <div className="min-h-screen bg-[#6a8d8d]">
        <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24 lg:px-8">
          <div className="mb-16 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-black sm:text-5xl">
              Get in Touch
            </h1>
            <p className="mt-4 text-xl text-black">
              Have questions about Distinkt.co? We'd love to hear from you.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-16 lg:grid-cols-5">
            {/* Contact Information */}
            <div className="lg:col-span-2">
              <div className="space-y-8">
                <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle>Our Information</CardTitle>
                  <CardDescription>How to reach Distinkt.co</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium">Contact Details</h3>
                    <p className="mt-2 text-gray-600">
                      Feel free to reach out to us directly or use the form. We're here to help with any questions about our director matchmaking platform.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-medium">Our Availability</h3>
                    <p className="mt-2 text-gray-600">
                      We typically respond to inquiries within 24-48 hours during business days.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-3">
            {submitted ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-green-600">
                    <Check className="mr-2 h-6 w-6" />
                    Message Received
                  </CardTitle>
                  <CardDescription>Thank you for contacting us!</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">
                    We've received your message and will get back to you as soon as possible. 
                    Our team is dedicated to providing the best service possible.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={() => setSubmitted(false)}
                    className="mt-4"
                  >
                    Send Another Message
                  </Button>
                </CardFooter>
              </Card>
            ) : (
              <Card className="bg-white border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="text-black">Contact Form</CardTitle>
                  <CardDescription className="text-black/70">Send us a message and we'll get back to you</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your name" {...field} />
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
                              <Input placeholder="your.email@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="subject"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Subject</FormLabel>
                            <FormControl>
                              <Input placeholder="How can we help?" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Tell us about your inquiry..." 
                                className="min-h-[150px]" 
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="pt-2">
                        <ReCAPTCHA
                          sitekey={"6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"} // Google's test key - always passes verification
                          onChange={handleRecaptchaChange}
                        />
                        {form.formState.errors.recaptchaToken && (
                          <p className="mt-1 text-sm text-red-500">
                            {form.formState.errors.recaptchaToken.message}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-amber-600">
                          Note: Using Google's test reCAPTCHA key for development. This will be replaced with a real key in production.
                        </p>
                      </div>

                      <Button
                        type="submit"
                        disabled={isPending}
                        className="w-full"
                      >
                        {isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-4 w-4" />
                            Send Message
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}