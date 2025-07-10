import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";

export function RoleBasedRedirect() {
  const { user, isLoading } = useAuth();
  const [location, navigate] = useLocation();
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    if (!isLoading && user && !hasChecked) {
      const targetPath = getRoleDashboardPath(user.role);
      
      console.log('RoleBasedRedirect debug:', {
        userRole: user.role,
        currentLocation: location,
        targetPath,
        shouldRedirect: location !== targetPath
      });
      
      if (location !== targetPath) {
        navigate(targetPath);
      }
      setHasChecked(true);
    }
  }, [user, isLoading, location, navigate, hasChecked]);

  // Show loading state while authentication is being resolved
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If not logged in, redirect to login
  if (!user) {
    navigate("/login");
    return null;
  }

  // Return null while navigating
  return null;
}

function getRoleDashboardPath(role: string): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "director":
      return "/director-dashboard";
    case "photographer":
      return "/photographer/dashboard";
    case "editor":
      return "/editor/dashboard";
    case "creator":
      return "/creator/dashboard";
    case "client":
      return "/client";
    default:
      return "/login";
  }
}