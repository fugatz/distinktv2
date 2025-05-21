import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Link, useLocation } from "wouter";
import { Loader2, CheckCircle, XCircle, Building2, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ROUTES } from "@/lib/constants";

type UserRole = "client" | "director" | null;

const ReplitAuthLanding: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [authStatus, setAuthStatus] = useState<"checking" | "success" | "error" | "choose_role">("checking");
  const [selectedRole, setSelectedRole] = useState<UserRole>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check for error parameter in URL
  const searchParams = new URLSearchParams(window.location.search);
  const hasError = searchParams.get("error") === "true";

  useEffect(() => {
    // Check authentication status after loading completes
    if (!isLoading) {
      if (user) {
        // If we have the user but no role is assigned yet, prompt to choose a role
        if (!user.role) {
          setAuthStatus("choose_role");
        } else {
          setAuthStatus("success");
          // After 2 seconds, redirect to the dashboard
          const timer = setTimeout(() => {
            navigate("/");
          }, 2000);
          return () => clearTimeout(timer);
        }
      } else if (hasError) {
        setAuthStatus("error");
      } else {
        setAuthStatus("checking");
      }
    }
  }, [isLoading, user, navigate, hasError]);

  const handleRoleSelection = async () => {
    if (!selectedRole) {
      toast({
        title: "Please select a role",
        description: "You must select either Client or Director to continue",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Call API to set user role
      const response = await fetch('/api/auth/set-role', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: selectedRole }),
      });

      if (!response.ok) {
        throw new Error('Failed to set user role');
      }

      toast({
        title: "Role set successfully",
        description: `You've been registered as a ${selectedRole}`,
      });

      // Navigate to the appropriate page based on role
      if (selectedRole === "client") {
        navigate(ROUTES.CLIENT_PROFILE_CREATE);
      } else {
        navigate(ROUTES.DIRECTOR_QUESTIONNAIRE);
      }
    } catch (error) {
      toast({
        title: "Error setting role",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-gray-50 to-gray-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">
            {authStatus === "choose_role" ? "Choose Your Role" : "Authentication"}
          </CardTitle>
          <CardDescription>
            {authStatus === "checking" && "Verifying your authentication..."}
            {authStatus === "success" && "Successfully authenticated with Replit!"}
            {authStatus === "error" && "Authentication failed"}
            {authStatus === "choose_role" && "Tell us how you'll be using Distinkt.co"}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="flex flex-col items-center justify-center py-6">
          {authStatus === "checking" && (
            <Loader2 className="h-16 w-16 text-primary animate-spin" />
          )}
          
          {authStatus === "success" && (
            <>
              <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
              <p className="text-center text-gray-600">
                Welcome! You've successfully signed in via Replit.
                <br />
                Redirecting you to the dashboard...
              </p>
            </>
          )}
          
          {authStatus === "error" && (
            <>
              <XCircle className="h-16 w-16 text-red-500 mb-4" />
              <p className="text-center text-gray-600">
                We couldn't authenticate your account.
                <br />
                Please try again or contact support.
              </p>
            </>
          )}
          
          {authStatus === "choose_role" && (
            <div className="w-full space-y-6">
              <p className="text-center text-gray-600 mb-4">
                Welcome to Distinkt.co! Please select how you'll be using our platform:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div 
                  className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    selectedRole === "client" ? "border-primary bg-primary/5" : "border-gray-200"
                  }`}
                  onClick={() => setSelectedRole("client")}
                >
                  <div className="flex flex-col items-center text-center">
                    <Building2 className={`h-12 w-12 mb-2 ${selectedRole === "client" ? "text-primary" : "text-gray-400"}`} />
                    <h3 className="font-medium">I'm a Client</h3>
                    <p className="text-sm text-gray-500 mt-1">Looking to hire directors for my projects</p>
                  </div>
                </div>
                
                <div 
                  className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                    selectedRole === "director" ? "border-primary bg-primary/5" : "border-gray-200"
                  }`}
                  onClick={() => setSelectedRole("director")}
                >
                  <div className="flex flex-col items-center text-center">
                    <Film className={`h-12 w-12 mb-2 ${selectedRole === "director" ? "text-primary" : "text-gray-400"}`} />
                    <h3 className="font-medium">I'm a Director</h3>
                    <p className="text-sm text-gray-500 mt-1">Looking to showcase my work and find projects</p>
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={handleRoleSelection} 
                className="w-full mt-4" 
                disabled={!selectedRole || isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </div>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-center">
          {authStatus === "error" && (
            <div className="space-x-4">
              <Button variant="outline" asChild>
                <Link to="/api/login">Try Again</Link>
              </Button>
              <Button asChild>
                <Link to="/">Go to Home</Link>
              </Button>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};

export default ReplitAuthLanding;