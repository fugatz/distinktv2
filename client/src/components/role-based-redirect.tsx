import { useAuth } from "@/lib/auth";
import { Loader2 } from "lucide-react";
import { Redirect } from "wouter";

export function RoleBasedRedirect() {
  const { user, isLoading } = useAuth();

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

  // Redirect based on user role
  switch (user.role) {
    case "admin":
      return <Redirect to="/admin" />;
    case "director":
      return <Redirect to="/director-dashboard" />;
    case "photographer":
      return <Redirect to="/photographer/dashboard" />;
    case "editor":
      return <Redirect to="/editor/dashboard" />;
    case "client":
      return <Redirect to="/client" />;
    default:
      return <Redirect to="/login" />;
  }
}