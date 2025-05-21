import { useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight } from "lucide-react";

export default function AuthPage() {
  const { user, isLoading, login } = useAuth();
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/auth");
  const { toast } = useToast();
  
  // Redirect if user is already logged in
  useEffect(() => {
    if (user && !isLoading) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  // Handle login via Replit Auth
  const handleLogin = () => {
    try {
      login();
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: "There was an error during authentication. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full">
      {/* Left section - Auth Form */}
      <div className="flex w-full flex-col justify-center px-4 sm:w-1/2 sm:px-12 md:px-16 lg:px-20">
        <div className="mx-auto w-full max-w-md space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="text-4xl font-bold tracking-tight">Welcome to Distinkt</h1>
            <p className="text-muted-foreground">
              Sign in to access the global platform connecting commercial clients with directors
            </p>
          </div>

          <div className="mt-10">
            <Button 
              className="w-full" 
              size="lg" 
              onClick={handleLogin}
            >
              Sign in with Replit
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            
            <div className="mt-6 text-sm text-center text-muted-foreground">
              By signing in, you agree to our{" "}
              <a href="/terms" className="font-medium text-primary hover:underline">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy" className="font-medium text-primary hover:underline">
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Right section - Hero Image and Marketing */}
      <div className="hidden w-1/2 bg-muted sm:block">
        <div className="flex h-full flex-col items-center justify-center p-8 md:p-12 lg:p-16">
          <div className="space-y-6 text-center">
            <h2 className="text-3xl font-bold">Find the perfect director for your next project</h2>
            <p className="max-w-md text-lg text-muted-foreground">
              Distinkt connects clients with talented directors worldwide through AI-powered matching and comprehensive digital agreement management.
            </p>
            <ul className="space-y-2 text-left">
              <li className="flex items-start gap-2">
                <div className="rounded-full bg-primary p-1">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 text-white"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <strong>AI-Powered Matching</strong>
                  <p className="text-sm text-muted-foreground">
                    Our technology finds the perfect creative match for your project
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <div className="rounded-full bg-primary p-1">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 text-white"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <strong>Seamless Agreements</strong>
                  <p className="text-sm text-muted-foreground">
                    Digital agreement management streamlines the production process
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <div className="rounded-full bg-primary p-1">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 text-white"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <strong>Global Talent Network</strong>
                  <p className="text-sm text-muted-foreground">
                    Access top director talent from around the world
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}