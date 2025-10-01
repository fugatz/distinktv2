import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import NotificationPreferences from "@/components/shared/NotificationPreferences";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import EditorLayout from "@/components/editor/layout";
import { ChangeEmailForm } from "@/components/auth/change-email-form";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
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

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>
                Your basic account details and profile information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Name</label>
                  <p className="text-sm text-gray-900">{user.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700">Email</label>
                  <p className="text-sm text-gray-900">{user.email}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Role</label>
                <p className="text-sm text-gray-900 capitalize">{user.role}</p>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            <ChangeEmailForm />
            <ChangePasswordForm />
          </div>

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
        </div>
      </div>
    </EditorLayout>
  );
}