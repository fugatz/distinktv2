import { useAuth } from "@/lib/auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route } from "wouter";
import { ROUTES } from "@/lib/constants";

interface ProtectedRouteProps {
  path: string;
  component: () => React.JSX.Element;
  adminOnly?: boolean;
  directorOnly?: boolean;
}

export function ProtectedRoute({
  path,
  component: Component,
  adminOnly = false,
  directorOnly = false,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  // Show loading spinner while we're checking authentication status
  if (isLoading) {
    return (
      <Route path={path}>
        {() => (
          <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-border" />
          </div>
        )}
      </Route>
    );
  }

  // If not logged in, redirect to login page
  if (!user) {
    return (
      <Route path={path}>
        {() => <Redirect to={ROUTES.LOGIN} />}
      </Route>
    );
  }

  // If admin-only route and user is not an admin, redirect to dashboard
  if (adminOnly && user.role !== "admin") {
    return (
      <Route path={path}>
        {() => (
          <div className="flex flex-col items-center justify-center min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
            <p className="mb-6">You do not have permission to access this page.</p>
            <Redirect to={ROUTES.HOME} />
          </div>
        )}
      </Route>
    );
  }
  
  // If director-only route and user is not a director, redirect to dashboard
  if (directorOnly && user.role !== "director") {
    return (
      <Route path={path}>
        {() => (
          <div className="flex flex-col items-center justify-center min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
            <p className="mb-6">You do not have permission to access this page.</p>
            <Redirect to={ROUTES.HOME} />
          </div>
        )}
      </Route>
    );
  }

  // Otherwise render the protected component
  return <Route path={path}>{() => <Component />}</Route>;
}