import React, { useState } from "react";
import { useLocation, Redirect } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { DistinktWordmark } from "@/components/ui/logo";
import { ROUTES } from "@/lib/constants";
import { Link } from "wouter";
import { FcGoogle } from "react-icons/fc";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function AuthPage() {
  const [location] = useLocation();
  const { user, isLoading, login } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setIsSubmitting(true);
      await login({
        email: data.email,
        password: data.password
      });
      
      toast({
        title: "Login successful",
        description: "Welcome back!",
      });
    } catch (error) {
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "Please check your credentials and try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Redirect to home if already logged in
  if (user && !isLoading) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/30">
      <div className="container flex flex-col lg:flex-row items-center justify-center gap-16 py-8">
        <div className="flex flex-col justify-center max-w-md">
          <DistinktWordmark className="h-10 mb-8" />
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Sign in to Distinkt.co
          </h1>
          <p className="text-muted-foreground mb-8">
            The global platform connecting creative talent with clients through intelligent project matching and comprehensive digital agreement management.
          </p>

          <Card className="w-full">
            <CardHeader>
              <CardTitle>Welcome</CardTitle>
              <CardDescription>
                Sign in to access your account or create a new one
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* OAuth Providers */}
                <div className="flex flex-col gap-2 mb-4">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => window.location.href = "/auth/google"}
                    className="flex items-center justify-center gap-2"
                    disabled={isLoading}
                  >
                    <FcGoogle className="h-5 w-5" />
                    <span>Continue with Google</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => window.location.href = "/auth/replit"}
                    className="flex items-center justify-center gap-2"
                    disabled={isLoading}
                  >
                    <div className="w-5 h-5 bg-[#F26207] rounded-sm flex items-center justify-center">
                      <span className="text-white text-xs font-bold">R</span>
                    </div>
                    <span>Continue with Replit</span>
                  </Button>
                </div>

                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <Separator />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or continue with email</span>
                  </div>
                </div>

                {/* Email/Password Login Form */}
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                              autoComplete="email"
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
                              autoComplete="current-password"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={isSubmitting || isLoading}>
                      {isSubmitting ? "Signing in..." : "Sign in"}
                    </Button>
                  </form>
                </Form>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <div className="text-sm text-center">
                <Link href="/forgot-password" className="text-primary hover:underline">
                  Forgot your password?
                </Link>
              </div>
              <div className="text-sm text-center">
                Don't have an account?{" "}
                <Link href={ROUTES.REGISTER} className="text-primary hover:underline">
                  Sign up now
                </Link>
              </div>
              <div className="text-sm text-muted-foreground text-center">
                By signing in, you agree to our{" "}
                <a href="/terms" className="underline underline-offset-4 hover:text-primary">
                  Terms of Service
                </a>{" "}
                and{" "}
                <a href="/privacy" className="underline underline-offset-4 hover:text-primary">
                  Privacy Policy
                </a>
              </div>
            </CardFooter>
          </Card>
        </div>

        <div className="hidden lg:block flex-1 max-w-lg">
          <div className="rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-background p-8 shadow-lg">
            <h2 className="text-2xl font-bold mb-4">Connect with top creative talent globally</h2>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>AI-powered project matching</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Digital agreement management</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Team collaboration features</span>
              </li>
              <li className="flex items-center">
                <div className="rounded-full bg-primary/10 p-1 mr-3">
                  <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span>Secure messaging and project sharing</span>
              </li>
            </ul>
            <div className="text-sm text-muted-foreground">
              Join thousands of directors, photographers, editors, creators, and brands on the platform dedicated to creative collaboration
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}