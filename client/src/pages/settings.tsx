import { useAuth } from "@/hooks/useAuth";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Shield, Mail, Calendar } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <p className="text-muted-foreground">Please log in to access settings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 max-w-4xl">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Account Settings</h1>
          <p className="text-muted-foreground mt-2">
            Manage your account preferences and security settings.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Account Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Account Information
                </CardTitle>
                <CardDescription>
                  Your basic account details and status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Name</label>
                  <p className="text-sm">{user.name || "Not provided"}</p>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email
                  </label>
                  <p className="text-sm">{user.email}</p>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Role
                  </label>
                  <Badge variant="secondary" className="capitalize">
                    {user.role}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Member Since
                  </label>
                  <p className="text-sm">
                    {new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Account Status</label>
                  <Badge 
                    variant={user.status === 'active' ? 'default' : 'destructive'}
                    className="capitalize"
                  >
                    {user.status}
                  </Badge>
                </div>
                
                {user.verified !== null && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">Verification Status</label>
                    <Badge 
                      variant={user.verified ? 'default' : 'outline'}
                    >
                      {user.verified ? 'Verified' : 'Unverified'}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Security Settings */}
          <div className="space-y-6">
            <ChangePasswordForm />
            
            {/* Security Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Information
                </CardTitle>
                <CardDescription>
                  Important security details about your account
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-sm space-y-2">
                  <p className="font-medium">Password Security</p>
                  <p className="text-muted-foreground">
                    Use the form above to change your password. Make sure to use a strong password 
                    with at least 6 characters.
                  </p>
                </div>
                
                <div className="text-sm space-y-2">
                  <p className="font-medium">Account Access</p>
                  <p className="text-muted-foreground">
                    You can sign in using your email and password. If you signed up with Google 
                    or Replit, you can set a password above to enable traditional login.
                  </p>
                </div>
                
                <div className="text-sm space-y-2">
                  <p className="font-medium">Need Help?</p>
                  <p className="text-muted-foreground">
                    Contact our support team if you're having trouble accessing your account 
                    or need assistance with security settings.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}