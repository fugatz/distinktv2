import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import NotificationPreferences from "@/components/shared/NotificationPreferences";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import EditorLayout from "@/components/editor/layout";
import { ChangeEmailForm } from "@/components/auth/change-email-form";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { Bell, Shield, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { ROUTES } from "@/lib/constants";
// Simple loading component
const LoadingSpinner = () => (
  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
);

export default function EditorSettings() {
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/me'],
    queryFn: () => apiRequest('GET', '/api/me')
  });

  if (isLoading) {
    return (
      <EditorLayout>
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner />
        </div>
      </EditorLayout>
    );
  }

  if (!user) {
    return (
      <EditorLayout>
        <div className="flex items-center justify-center min-h-screen">
          <p>Please log in to access settings.</p>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage your account settings and notification preferences.
          </p>
        </div>

        <Separator />

        <Tabs defaultValue="notifications" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Security & Profile
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Control how and when you receive notifications about projects, messages, and platform updates.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <NotificationPreferences userId={user.id} role={user.role} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <ChangeEmailForm />
              <ChangePasswordForm />
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Profile & Security Settings
                </CardTitle>
                <CardDescription>
                  Manage your profile information, account security, and preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-medium mb-2">Profile Information</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Update your professional profile, portfolio, and account details
                    </p>
                    <Link href={ROUTES.EDITOR_PROFILE_EDIT}>
                      <Button variant="outline" className="flex items-center gap-2">
                        Edit Profile
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </EditorLayout>
  );
}