import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Link, useLocation } from "wouter";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const ReplitAuthLanding: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [, navigate] = useLocation();
  const [authStatus, setAuthStatus] = useState<"checking" | "success" | "error">("checking");

  useEffect(() => {
    // Check authentication status after loading completes
    if (!isLoading) {
      if (user) {
        setAuthStatus("success");
        // After 2 seconds, redirect to the home page
        const timer = setTimeout(() => {
          navigate("/");
        }, 2000);
        return () => clearTimeout(timer);
      } else {
        setAuthStatus("error");
      }
    }
  }, [isLoading, user, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-gray-50 to-gray-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Authentication</CardTitle>
          <CardDescription>
            {authStatus === "checking" && "Verifying your authentication..."}
            {authStatus === "success" && "Successfully authenticated with Replit!"}
            {authStatus === "error" && "Authentication failed"}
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