import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { EmailSubscriptionManager } from "@/components/notifications/EmailSubscriptionManager";
import { 
  Bell, 
  Mail, 
  MessageSquare, 
  Smartphone, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  Settings,
  Moon,
  Briefcase,
  FileText,
  Award,
  Users,
  Camera,
  Shield,
  Gift
} from "lucide-react";

interface NotificationPreferencesProps {
  userId?: number;
  role?: string;
}

interface PreferencesData {
  // Channel preferences
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  inAppEnabled: boolean;
  
  // Category-specific preferences (8 categories)
  projectInvitationsEnabled: boolean;
  availabilityRequestsEnabled: boolean;
  projectAwardsEnabled: boolean;
  agreementSignaturesEnabled: boolean;
  newMessagesEnabled: boolean;
  portfolioUpdatesEnabled: boolean;
  systemMaintenanceEnabled: boolean;
  welcomeMessagesEnabled: boolean;
  
  // Quiet hours
  quietHoursEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  quietHoursTimezone?: string;
  
  // Priority filtering
  minPriorityLevel: string;
  
  // Digest settings
  digestEmailEnabled: boolean;
  digestFrequency: string;
}

const defaultPreferences: PreferencesData = {
  pushEnabled: true,
  emailEnabled: true,
  smsEnabled: false,
  inAppEnabled: true,
  projectInvitationsEnabled: true,
  availabilityRequestsEnabled: true,
  projectAwardsEnabled: true,
  agreementSignaturesEnabled: true,
  newMessagesEnabled: true,
  portfolioUpdatesEnabled: true,
  systemMaintenanceEnabled: true,
  welcomeMessagesEnabled: true,
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "08:00",
  quietHoursTimezone: "America/Los_Angeles",
  minPriorityLevel: "low",
  digestEmailEnabled: false,
  digestFrequency: "weekly"
};

const categoryConfig = [
  {
    key: 'projectInvitationsEnabled',
    title: 'Project Invitations',
    description: 'New project opportunities and invitations',
    icon: Briefcase
  },
  {
    key: 'availabilityRequestsEnabled',
    title: 'Availability Requests',
    description: 'When clients check your availability for projects',
    icon: Clock
  },
  {
    key: 'projectAwardsEnabled',
    title: 'Project Awards',
    description: 'When you win or are selected for projects',
    icon: Award
  },
  {
    key: 'agreementSignaturesEnabled',
    title: 'Agreement Signatures',
    description: 'Contract and agreement signing reminders',
    icon: FileText
  },
  {
    key: 'newMessagesEnabled',
    title: 'New Messages',
    description: 'Direct messages from clients and team members',
    icon: MessageSquare
  },
  {
    key: 'portfolioUpdatesEnabled',
    title: 'Portfolio Updates',
    description: 'Portfolio review feedback and suggestions',
    icon: Camera
  },
  {
    key: 'systemMaintenanceEnabled',
    title: 'System Maintenance',
    description: 'Platform updates and maintenance notifications',
    icon: Settings
  },
  {
    key: 'welcomeMessagesEnabled',
    title: 'Welcome Messages',
    description: 'Onboarding and welcome communications',
    icon: Gift
  }
];

export default function NotificationPreferences({ userId, role }: NotificationPreferencesProps) {
  const [preferences, setPreferences] = useState<PreferencesData>(defaultPreferences);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Load preferences on component mount
  useEffect(() => {
    loadPreferences();
  }, [userId]);

  const loadPreferences = async () => {
    try {
      setIsLoading(true);
      const data = await apiRequest('GET', '/api/notifications/preferences');
      console.log('Load preferences success:', data);
      setPreferences({ ...defaultPreferences, ...data });
    } catch (error) {
      console.error('Failed to load notification preferences:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load notification preferences",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async () => {
    try {
      setIsSaving(true);
      const result = await apiRequest('PUT', '/api/notifications/preferences', preferences);
      console.log('Save preferences success:', result);
      toast({
        title: "Settings Saved",
        description: "Your notification preferences have been updated",
      });
    } catch (error) {
      console.error('Failed to save notification preferences:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save notification preferences",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const updatePreference = (key: keyof PreferencesData, value: any) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Loading Notification Preferences...
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-1/2"></div>
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/3"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Notification Management with OneSignal Integration */}
      <Tabs defaultValue="preferences" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="preferences" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Preferences
          </TabsTrigger>
          <TabsTrigger value="email-management" className="flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Email Management
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preferences" className="space-y-6">
          {/* Channel Preferences */}
          <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Channels
          </CardTitle>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Smartphone className="h-5 w-5 text-blue-500" />
                <div>
                  <Label htmlFor="push-enabled" className="text-base font-medium">
                    Push Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Browser and mobile push notifications
                  </p>
                </div>
              </div>
              <Switch
                id="push-enabled"
                checked={preferences.pushEnabled}
                onCheckedChange={(value) => updatePreference('pushEnabled', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-green-500" />
                <div>
                  <Label htmlFor="email-enabled" className="text-base font-medium">
                    Email Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Email alerts and summaries
                  </p>
                </div>
              </div>
              <Switch
                id="email-enabled"
                checked={preferences.emailEnabled}
                onCheckedChange={(value) => updatePreference('emailEnabled', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <MessageSquare className="h-5 w-5 text-purple-500" />
                <div>
                  <Label htmlFor="sms-enabled" className="text-base font-medium">
                    SMS Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Text message alerts (premium)
                  </p>
                </div>
              </div>
              <Switch
                id="sms-enabled"
                checked={preferences.smsEnabled}
                onCheckedChange={(value) => updatePreference('smsEnabled', value)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bell className="h-5 w-5 text-orange-500" />
                <div>
                  <Label htmlFor="in-app-enabled" className="text-base font-medium">
                    In-App Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notifications within the platform
                  </p>
                </div>
              </div>
              <Switch
                id="in-app-enabled"
                checked={preferences.inAppEnabled}
                onCheckedChange={(value) => updatePreference('inAppEnabled', value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Category Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Notification Categories
          </CardTitle>
          <CardDescription>
            Control which types of notifications you receive
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {categoryConfig.map((category) => {
            const IconComponent = category.icon;
            const key = category.key as keyof PreferencesData;
            return (
              <div key={category.key} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div className="flex items-center space-x-3">
                  <IconComponent className="h-5 w-5 text-primary" />
                  <div>
                    <Label htmlFor={category.key} className="text-base font-medium">
                      {category.title}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {category.description}
                    </p>
                  </div>
                </div>
                <Switch
                  id={category.key}
                  checked={preferences[key] as boolean}
                  onCheckedChange={(value) => updatePreference(key, value)}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5" />
            Quiet Hours
          </CardTitle>
          <CardDescription>
            Set times when you don't want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="quiet-hours-enabled" className="text-base font-medium">
              Enable Quiet Hours
            </Label>
            <Switch
              id="quiet-hours-enabled"
              checked={preferences.quietHoursEnabled}
              onCheckedChange={(value) => updatePreference('quietHoursEnabled', value)}
            />
          </div>

          {preferences.quietHoursEnabled && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="quiet-start">Start Time</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={preferences.quietHoursStart || "22:00"}
                  onChange={(e) => updatePreference('quietHoursStart', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quiet-end">End Time</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={preferences.quietHoursEnd || "08:00"}
                  onChange={(e) => updatePreference('quietHoursEnd', e.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Priority Filtering */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Priority Filtering
          </CardTitle>
          <CardDescription>
            Set minimum priority level for notifications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="min-priority">Minimum Priority Level</Label>
            <Select
              value={preferences.minPriorityLevel}
              onValueChange={(value) => updatePreference('minPriorityLevel', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select priority level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low - All notifications</SelectItem>
                <SelectItem value="medium">Medium - Important notifications only</SelectItem>
                <SelectItem value="high">High - Critical notifications only</SelectItem>
                <SelectItem value="urgent">Urgent - Emergency notifications only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Email Digest */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Digest
          </CardTitle>
          <CardDescription>
            Receive bundled notifications via email
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="digest-enabled" className="text-base font-medium">
              Enable Email Digest
            </Label>
            <Switch
              id="digest-enabled"
              checked={preferences.digestEmailEnabled}
              onCheckedChange={(value) => updatePreference('digestEmailEnabled', value)}
            />
          </div>

          {preferences.digestEmailEnabled && (
            <div className="space-y-2 pt-4">
              <Label htmlFor="digest-frequency">Digest Frequency</Label>
              <Select
                value={preferences.digestFrequency}
                onValueChange={(value) => updatePreference('digestFrequency', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select frequency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </CardContent>
      </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button 
              onClick={savePreferences}
              disabled={isSaving}
              className="flex items-center gap-2"
            >
              {isSaving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Save Preferences
                </>
              )}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="email-management" className="space-y-6">
          {/* Temporarily disabled to prevent hanging - investigating OneSignal integration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Management
              </CardTitle>
              <CardDescription>
                Email subscription management temporarily unavailable while we resolve integration issues.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Email management features are temporarily disabled.</p>
                <p className="text-sm mt-2">Please use the notification preferences above to manage your settings.</p>
              </div>
            </CardContent>
          </Card>
          {/* <EmailSubscriptionManager /> */}
        </TabsContent>
      </Tabs>
    </div>
  );
}