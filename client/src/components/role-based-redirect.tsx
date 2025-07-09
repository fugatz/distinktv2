import { useAuth } from "@/lib/auth";
import { Loader2 } from "lucide-react";
import { Redirect, useLocation } from "wouter";
import { useEffect, useState } from "react";

export function RoleBasedRedirect() {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  const [hasRedirected, setHasRedirected] = useState(false);

  // Reset redirect flag when user changes
  useEffect(() => {
    setHasRedirected(false);
  }, [user?.id]);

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
    return <Redirect to="/login" />;
  }

  // Get target path based on role
  const targetPath = getRoleDashboardPath(user.role);
  
  console.log('RoleBasedRedirect debug:', {
    userRole: user.role,
    currentLocation: location,
    targetPath,
    hasRedirected
  });
  
  // Prevent infinite loops by checking current location and redirect state
  if (location === targetPath || hasRedirected) {
    return null;
  }

  // Set redirect flag and redirect
  setHasRedirected(true);
  return <Redirect to={targetPath} />;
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