import { useState, useEffect } from "react";
import { useLocation, Redirect } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ROUTES } from "@/lib/constants";
import { Link } from "wouter";
import { DistinktWordmark } from "@/components/ui/logo";
import { Separator } from "@/components/ui/separator";
import { queryClient } from "@/lib/queryClient";
import { trackEvent } from "@/lib/analytics";
import { FcGoogle } from "react-icons/fc";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { login, user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [location] = useLocation();
  
  // Check for error parameters in URL
  const searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const error = searchParams.get('error');
  const email = searchParams.get('email');
  const provider = searchParams.get('provider');
  const errorDesc = searchParams.get('desc');
  
  // Form initialization
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: email || "",
      password: "",
    },
  });
  
  // Display error toast when directed from auth providers
  useEffect(() => {
    if (error === 'existing_account' && email) {
      toast({
        title: "Account Already Exists",
        description: `You already have an account with ${email}. Please sign in with your password.`,
        variant: "destructive",
        duration: 6000,
      });
    } else if (provider === 'tiktok' && error) {
      // Handle specific TikTok errors with better messaging
      let title = "TikTok Login Error";
      let description = "TikTok login failed";
      
      switch (error) {
        case 'access_denied':
          title = "TikTok Access Denied";
          description = "You declined TikTok access. Please try again or use email login.";
          break;
        case 'no_code_returned':
          title = "TikTok Authorization Failed";
          description = "TikTok didn't provide authorization. This may be due to sandbox app limitations.";
          break;
        case 'token_exchange_failed':
          title = "TikTok Token Exchange Failed";
          description = errorDesc || "Failed to exchange TikTok authorization code for access token.";
          break;
        case 'sandbox_limitation':
          title = "TikTok Sandbox Mode";
          description = errorDesc || "This TikTok app is in sandbox mode and requires special approval. Please use email login or contact support.";
          break;
        case 'credential_error':
          title = "TikTok Configuration Error";
          description = errorDesc || "TikTok API credentials may be invalid. Please contact support.";
          break;
        case 'config_mismatch':
          title = "TikTok Configuration Mismatch";
          description = errorDesc || "TikTok app configuration mismatch. Please contact support.";
          break;
        case 'state_pkce_invalid':
          title = "TikTok Security Check Failed";
          description = errorDesc || "Security validation failed. Please try logging in again.";
          break;
        case 'network_retryable':
          title = "TikTok Connection Issue";
          description = errorDesc || "Network error occurred. Please try again in a moment.";
          break;
        case 'rate_limited':
          title = "TikTok Rate Limited";
          description = errorDesc || "Too many requests. Please wait a moment and try again.";
          break;
        default:
          // Use the error description from TikTok if available
          description = errorDesc || `TikTok error: ${error}`;
      }
      
      toast({
        title,
        description,
        variant: "destructive",
        duration: 8000,
      });
    } else if (error?.startsWith('tiktok_')) {
      // Legacy TikTok error handling for backward compatibility
      const message = searchParams.get('message') || 'TikTok login failed';
      toast({
        title: "TikTok Login Error",
        description: message,
        variant: "destructive",
        duration: 6000,
      });
    }
  }, [error, email, toast, searchParams]);

  const onSubmit = async (data: LoginFormValues) => {
    try {
      setIsLoading(true);
      // Process login
      if (!data.email || !data.password) {
        throw new Error("Email and password are required");
      }
      await login({
        email: data.email,
        password: data.password
      });
      
      // Track successful login event
      trackEvent('login', 'user', 'email_login');
      
      // Check if we're now logged in
      const userResponse = await fetch('/api/user', { credentials: 'include' });
      if (!userResponse.ok) {
        throw new Error("Login seemed successful but session wasn't established");
      }
      
      const userData = await userResponse.json();
      
      console.log("Login successful - user data:", userData);
      
      toast({
        title: "Login successful",
        description: "You have been logged in successfully.",
      });
      
      // Wait briefly to ensure session is fully established
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Preload dashboard data based on user role before redirect
      if (userData.role === "client") {
        console.log("Redirecting to client dashboard");
        // Prefetch client dashboard data to eliminate loading flash
        try {
          await queryClient.prefetchQuery({
            queryKey: ["/api/client/dashboard"],
            queryFn: () => fetch('/api/client/dashboard', { credentials: 'include' }).then(res => res.json()),
            staleTime: 5 * 60 * 1000,
          });
        } catch (prefetchError) {
          console.log("Dashboard prefetch failed, but continuing with redirect");
        }
        // Direct redirect to dashboard - skip login-success page
        navigate('/client/');
      } else if (userData.role === "admin") {
        console.log("Redirecting to admin dashboard");
        navigate('/admin');
      } else if (userData.role === "director") {
        console.log("Redirecting to director dashboard");
        navigate('/director/dashboard');
      } else if (userData.role === "photographer") {
        console.log("Redirecting to photographer dashboard");
        navigate('/photographer/dashboard');
      } else if (userData.role === "editor") {
        console.log("Redirecting to editor dashboard");
        navigate('/editor/dashboard');
      } else if (userData.role === "creator") {
        console.log("Redirecting to creator dashboard");
        navigate('/creator/dashboard');
      } else {
        // Fallback to login success page for unknown roles
        navigate('/login-success');
      }
      
      toast({
        title: "Login successful!",
        description: "Welcome back!",
      });
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: error instanceof Error ? error.message : "Please check your credentials and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Loading state while checking authentication
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-primary rounded-full"></div>
      </div>
    );
  }
  
  // Redirect if already authenticated
  if (user) {
    let redirectPath = ROUTES.DASHBOARD;
    
    if (user.role === "admin") {
      redirectPath = ROUTES.ADMIN;
    } else if (user.role === "director") {
      redirectPath = ROUTES.DIRECTOR_DASHBOARD;
    }
    
    return <Redirect to={redirectPath} />;
  }

  // Show login form if not authenticated
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#6a8d8d] overflow-hidden">
      <div className="w-full max-w-md p-6">
        <Card className="w-full bg-white border-0 shadow-xl relative z-10">
        <CardHeader className="space-y-3">
          <div className="flex justify-center mb-2">
            <DistinktWordmark className="w-[180px] h-[45px]" />
          </div>
          <CardTitle className="text-2xl font-bold text-center text-black">Sign in to your account</CardTitle>
          <CardDescription className="text-center text-black/70">
            Enter your email and password to sign in
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {/* Third-party authentication options */}
              <div className="flex flex-col gap-2 mb-4">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => window.location.href = "/auth/google"}
                  className="flex items-center justify-center gap-2"
                >
                  <FcGoogle className="h-5 w-5" />
                  <span>Continue with Google</span>
                </Button>
                
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => window.location.href = "/api/auth/tiktok"}
                  className="flex items-center justify-center gap-2 bg-black text-white hover:bg-gray-800"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-.88-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.04-.1z"/>
                  </svg>
                  <span>Continue with TikTok</span>
                </Button>
              </div>
              
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>
              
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
              <Button type="submit" className="w-full mt-6" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
            </form>
          </Form>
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
        </CardFooter>
        </Card>
      </div>
    </div>
  );
}
