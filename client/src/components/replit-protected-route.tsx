import React from "react";
import { Route, Redirect } from "wouter";
import { Loader2 } from "lucide-react";
import { useAuth } from "./auth-provider";

interface ProtectedRouteProps {
  path: string;
  component: React.FC<any>;
  requiresClientProfile?: boolean;
  requiresVerified?: boolean;
  requiresDirectorProfile?: boolean;
}

/**
 * Protected route component for Replit Authentication
 * Redirects to auth page if user is not authenticated
 */
export function ReplitProtectedRoute({
  path,
  component: Component,
  requiresClientProfile = false,
  requiresVerified = false,
  requiresDirectorProfile = false,
  ...rest
}: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth();

  // Show loading state while authentication is being checked
  if (isLoading) {
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-border" />
        </div>
      </Route>
    );
  }

  // If not authenticated, redirect to auth page
  if (!isAuthenticated) {
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  // If all checks pass, render the component
  return (
    <Route path={path} {...rest}>
      <Component />
    </Route>
  );
}