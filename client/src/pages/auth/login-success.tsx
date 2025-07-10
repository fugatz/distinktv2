import { useEffect } from "react";
import { useAuth } from "@/components/auth-provider";
import { Redirect } from "wouter";
import { ROUTES } from "@/lib/constants";
import { Loader2 } from "lucide-react";

export default function LoginSuccess() {
  const { user, isLoading } = useAuth();

  // Handle authentication state and redirect immediately
  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        // If no user after loading, redirect to login immediately
        window.location.href = ROUTES.LOGIN;
      }
    }
  }, [isLoading, user]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <h2 className="text-2xl font-semibold">Preparing your dashboard...</h2>
          <p className="text-muted-foreground mt-2">Please wait while we load your account details.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
          <h2 className="text-2xl font-semibold">Verifying your login...</h2>
          <p className="text-muted-foreground mt-2">Please wait a moment.</p>
        </div>
      </div>
    );
  }

  // Determine where to redirect based on user role
  let redirectPath = ROUTES.DASHBOARD;
  
  if (user.role === "admin") {
    redirectPath = ROUTES.ADMIN;
    console.log("Redirecting to admin dashboard");
  } else if (user.role === "director") {
    redirectPath = ROUTES.DIRECTOR_DASHBOARD;
    console.log("Redirecting to director dashboard");
  } else {
    console.log("Redirecting to client dashboard");
  }

  return <Redirect to={redirectPath} />;
}