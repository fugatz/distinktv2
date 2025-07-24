import React from "react";
import PhotographerLayout from "@/components/photographer/layout";
import NotificationPreferences from "@/components/shared/NotificationPreferences";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings, 
  Bell, 
  User, 
  Shield,
  Key
} from "lucide-react";

export default function PhotographerSettings() {
  const { user } = useAuth();

  return (
    <PhotographerLayout title="Account Settings">
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Account Settings</h1>
          </div>
          <p className="text-muted-foreground">
            Manage your account preferences and notification settings
          </p>
        </div>

        <Tabs defaultValue="notifications" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="privacy" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Privacy
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="notifications" className="space-y-6">
            <NotificationPreferences 
              userId={user?.id} 
              role="photographer"
            />
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>
                  Basic account information and display preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <strong>Name:</strong> {user?.name || 'Not set'}
                    </div>
                    <div>
                      <strong>Email:</strong> {user?.email}
                    </div>
                    <div>
                      <strong>Role:</strong> Photographer
                    </div>
                    <div>
                      <strong>Status:</strong> {user?.status || 'Active'}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mt-4">
                    To update your professional profile information, visit your 
                    <a href="/photographer/profile-edit" className="text-primary hover:underline ml-1">
                      Photographer Profile
                    </a> page.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="privacy" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Privacy Settings</CardTitle>
                <CardDescription>
                  Control your privacy and visibility preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Privacy settings are managed through your photographer profile and portfolio settings.
                    Visit your profile page to control portfolio visibility and contact preferences.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Manage your account security and authentication
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <strong>Account Status:</strong> {user?.verified ? 'Verified' : 'Unverified'}
                  </div>
                  <div>
                    <strong>Last Login:</strong> Current session
                  </div>
                  <p className="text-sm text-muted-foreground mt-4">
                    For password changes and advanced security settings, please contact support.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PhotographerLayout>
  );
}