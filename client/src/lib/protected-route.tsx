import { useAuth } from "@/lib/auth";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { Redirect, Route, useLocation } from "wouter";
import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";

interface ProtectedRouteProps {
  path: string;
  component: () => React.JSX.Element;
  adminOnly?: boolean;
  directorOnly?: boolean;
  photographerOnly?: boolean;
  editorOnly?: boolean;
  creatorOnly?: boolean;
  clientOnly?: boolean;
  requiresClientProfile?: boolean;
}

export function ProtectedRoute({
  path,
  component: Component,
  adminOnly = false,
  directorOnly = false,
  photographerOnly = false,
  editorOnly = false,
  creatorOnly = false,
  clientOnly = false,
  requiresClientProfile = false,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [hasClientProfile, setHasClientProfile] = useState<boolean | null>(null);
  const [isCheckingProfile, setIsCheckingProfile] = useState(false);
  
  // Check if client profile exists if needed
  useEffect(() => {
    const checkClientProfile = async () => {
      if (user && user.role === 'client' && requiresClientProfile && path.includes('/projects')) {
        setIsCheckingProfile(true);
        try {
          const response = await fetch('/api/client-profile', {
            credentials: 'include'
          });
          
          if (response.ok) {
            setHasClientProfile(true);
          } else if (response.status === 404) {
            setHasClientProfile(false);
            console.log('Client profile not found, redirecting to profile creation');
          }
        } catch (error) {
          console.error('Error checking client profile:', error);
          setHasClientProfile(false);
        } finally {
          setIsCheckingProfile(false);
        }
      }
    };
    
    checkClientProfile();
  }, [user, requiresClientProfile, path]);

  // Show loading state while authentication is being resolved
  if (isLoading) {
    return (
      <Route path={path}>
        {() => (
          <div className="flex items-center justify-center min-h-screen bg-white">
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
              <p className="text-sm text-gray-600">Loading...</p>
            </div>
          </div>
        )}
      </Route>
    );
  }

  // Only show loading for profile checks, not auth loading
  if (requiresClientProfile && user?.role === 'client' && isCheckingProfile) {
    return (
      <Route path={path}>
        {() => (
          <div className="flex items-center justify-center min-h-screen bg-white">
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-gray-600" />
              <p className="text-sm text-gray-600">Loading...</p>
            </div>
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

  // If photographer-only route and user is not a photographer, redirect to dashboard
  if (photographerOnly && user.role !== "photographer") {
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

  // If editor-only route and user is not an editor, redirect to dashboard
  if (editorOnly && user.role !== "editor") {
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

  // If creator-only route and user is not a creator, redirect to dashboard
  if (creatorOnly && user.role !== "creator") {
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

  // If client-only route and user is not a client, redirect to dashboard
  if (clientOnly && user.role !== "client") {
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
  
  // If client needs profile but doesn't have one, redirect to profile creation
  if (requiresClientProfile && user.role === 'client' && hasClientProfile === false && path.includes('/projects') && path !== '/client-profile/create') {
    return (
      <Route path={path}>
        {() => (
          <div className="flex flex-col items-center justify-center min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Client Profile Required</h1>
            <p className="mb-6">You need to complete your client profile before accessing projects.</p>
            <Button onClick={() => setLocation('/client-profile/create')}>
              Create Profile Now
            </Button>
          </div>
        )}
      </Route>
    );
  }

  // Otherwise render the protected component
  return <Route path={path}>{() => <Component />}</Route>;
}