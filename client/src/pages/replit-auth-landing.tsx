import { useEffect, useState } from "react";
import { Redirect } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DistinktWordmark } from "@/components/ui/logo";
import { Loader2 } from "lucide-react";
import { ROUTES } from "@/lib/constants";

export default function ReplitAuthLanding() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userData, setUserData] = useState<{
    isNew: boolean;
    role?: string;
  } | null>(null);

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const response = await fetch("/api/auth/user");
        
        if (!response.ok) {
          throw new Error("Authentication failed");
        }
        
        const data = await response.json();
        
        // Check if this is a new user or if they need to select a role
        setUserData({
          isNew: !data.role,
          role: data.role,
        });
      } catch (error) {
        setError("Authentication verification failed. Please try again.");
        console.error("Auth check error:", error);
      } finally {
        setLoading(false);
      }
    };
    
    checkAuthStatus();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-3">
            <div className="flex justify-center mb-2">
              <DistinktWordmark width={180} height={45} />
            </div>
            <CardTitle className="text-xl font-bold text-center">
              Verifying your authentication
            </CardTitle>
            <CardDescription className="text-center">
              Please wait while we process your login...
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-6">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-3">
            <div className="flex justify-center mb-2">
              <DistinktWordmark width={180} height={45} />
            </div>
            <CardTitle className="text-xl font-bold text-center text-destructive">
              Authentication Error
            </CardTitle>
            <CardDescription className="text-center">
              {error}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-4">
            <a 
              href={ROUTES.LOGIN} 
              className="text-primary hover:underline"
            >
              Return to login page
            </a>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!userData) {
    return <Redirect to={ROUTES.LOGIN} />;
  }

  // If user hasn't selected a role yet, redirect to role selection
  if (userData.isNew || !userData.role) {
    return <Redirect to="/auth/select-role" />;
  }

  // If user already has a role, redirect to the appropriate dashboard
  if (userData.role === "director") {
    return <Redirect to={ROUTES.DIRECTOR_DASHBOARD} />;
  } else if (userData.role === "client") {
    return <Redirect to={ROUTES.CLIENT_DASHBOARD} />;
  } else if (userData.role === "admin") {
    return <Redirect to={ROUTES.ADMIN} />;
  }

  // Fallback - shouldn't reach here
  return <Redirect to={ROUTES.DASHBOARD} />;
}