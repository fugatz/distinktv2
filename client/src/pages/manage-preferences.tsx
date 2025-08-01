import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, Mail, User } from "lucide-react";
import PublicLayout from "@/components/layout/public-layout";

export default function ManagePreferencesPage() {
  const [redirecting, setRedirecting] = useState(false);

  // Try to get user info to determine their role
  const { data: user, error } = useQuery({
    queryKey: ["/api/me"],
    retry: false,
  });

  useEffect(() => {
    if (user && user.role) {
      setRedirecting(true);
      
      // Redirect to role-specific settings page
      const roleRoutes = {
        'client': '/client/settings',
        'director': '/director/settings', 
        'photographer': '/photographer/settings',
        'editor': '/editor/settings',
        'creator': '/creator/settings',
        'admin': '/admin/settings'
      };

      const settingsRoute = roleRoutes[user.role as keyof typeof roleRoutes];
      if (settingsRoute) {
        window.location.href = settingsRoute;
      } else {
        // Fallback to generic settings
        window.location.href = '/settings';
      }
    } else if (error) {
      // User not logged in, show login prompt
      setRedirecting(true);
      setTimeout(() => {
        window.location.href = '/login';
      }, 2000);
    }
  }, [user, error]);

  const renderContent = () => {
    if (redirecting) {
      return (
        <Card className="max-w-md mx-auto mt-8">
          <CardHeader className="text-center">
            <Settings className="mx-auto h-12 w-12 text-blue-500 mb-4 animate-spin" />
            <CardTitle>Redirecting to your settings...</CardTitle>
            <CardDescription>
              Taking you to your email preferences page.
            </CardDescription>
          </CardHeader>
        </Card>
      );
    }

    if (error) {
      return (
        <Card className="max-w-md mx-auto mt-8">
          <CardHeader className="text-center">
            <User className="mx-auto h-12 w-12 text-orange-500 mb-4" />
            <CardTitle>Login Required</CardTitle>
            <CardDescription>
              You need to log in to manage your email preferences.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-gray-600">
              Redirecting to login page...
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="max-w-md mx-auto mt-8">
        <CardHeader className="text-center">
          <Mail className="mx-auto h-12 w-12 text-green-500 mb-4" />
          <CardTitle>Loading your preferences...</CardTitle>
          <CardDescription>
            Please wait while we determine your account settings.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  };

  return (
    <PublicLayout
      title="Manage Email Preferences | Distinkt.co"
      description="Manage your email notification preferences"
    >
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4">
          {renderContent()}
        </div>
      </div>
    </PublicLayout>
  );
}