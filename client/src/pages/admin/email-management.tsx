import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminLayout from "@/components/admin/layout";
import { EmailSubscriptionManager } from "@/components/notifications/EmailSubscriptionManager";
import { useOneSignal } from "@/hooks/useOneSignal";
import { Mail, Send, Users, BarChart3, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminEmailManagement() {
  const { initialized: isInitialized, userState } = useOneSignal();
  
  const [oneSignalState, setOneSignalState] = useState({
    initialized: false,
    pushSubscriptionId: null,
    pushToken: null,
    optedIn: false,
    externalUserId: null
  });

  // Get real OneSignal state instead of hardcoded values
  useEffect(() => {
    const checkOneSignalState = async () => {
      try {
        if (window.OneSignal && isInitialized) {
          // Get real subscription data from OneSignal
          const pushSubscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
          const optedIn = await OneSignal.User.pushSubscription.getOptedInAsync();
          const pushToken = await OneSignal.User.pushSubscription.getTokenAsync();
          
          const state = {
            initialized: true,
            pushSubscriptionId,
            pushToken,
            optedIn,
            externalUserId: userState?.externalUserId || null
          };
          
          setOneSignalState(state);
        }
      } catch (error) {
        console.error("Error checking OneSignal state:", error);
      }
    };

    if (isInitialized) {
      checkOneSignalState();
    }
  }, [isInitialized, userState]);

  // Get actual player IDs instead of empty array
  const playerIds = oneSignalState.pushSubscriptionId ? [oneSignalState.pushSubscriptionId] : [];
  const isSubscribed = oneSignalState.optedIn;

  return (
    <AdminLayout title="Email Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Email Management</h1>
            <p className="text-muted-foreground mt-2">
              Manage OneSignal email notifications, subscriptions, and delivery settings
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant={isInitialized ? "default" : "secondary"}>
              {isInitialized ? "OneSignal Connected" : "OneSignal Disconnected"}
            </Badge>
            {playerIds && playerIds.length > 0 && (
              <Badge variant="outline">
                {playerIds.length} Active Device{playerIds.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="subscription-management" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="subscription-management" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Subscription Manager
            </TabsTrigger>
            <TabsTrigger value="email-campaigns" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Email Campaigns
            </TabsTrigger>
            <TabsTrigger value="subscriber-analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="email-settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Subscription Management Tab */}
          <TabsContent value="subscription-management" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  OneSignal Email Subscription Management
                </CardTitle>
                <CardDescription>
                  Manage email subscriptions with secure authentication and real-time OneSignal integration
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmailSubscriptionManager />
              </CardContent>
            </Card>

            {/* OneSignal Connection Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  OneSignal Connection Status
                </CardTitle>
                <CardDescription>
                  Current OneSignal SDK initialization and connection details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <span className="font-medium">SDK Status</span>
                    <Badge variant={oneSignalState.initialized ? "default" : "destructive"}>
                      {oneSignalState.initialized ? "Initialized" : "Not Initialized"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <span className="font-medium">Push Subscription</span>
                    <Badge variant={oneSignalState.optedIn ? "default" : "secondary"}>
                      {oneSignalState.optedIn ? "Opted In" : "Not Opted In"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <span className="font-medium">External User ID</span>
                    <Badge variant="outline">
                      {oneSignalState.externalUserId || "Not Set"}
                    </Badge>
                  </div>
                </div>

                {oneSignalState.pushSubscriptionId && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Subscription Details:</h4>
                    <div className="space-y-1">
                      <div className="text-xs bg-muted p-2 rounded">
                        <strong>Subscription ID:</strong> {oneSignalState.pushSubscriptionId}
                      </div>
                      {oneSignalState.pushToken && (
                        <div className="text-xs bg-muted p-2 rounded">
                          <strong>Push Token:</strong> {oneSignalState.pushToken.substring(0, 20)}...
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Campaigns Tab */}
          <TabsContent value="email-campaigns" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5" />
                  Email Campaign Management
                </CardTitle>
                <CardDescription>
                  Create and manage email campaigns through OneSignal (Coming Soon)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Send className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Email Campaigns</h3>
                  <p className="text-muted-foreground">
                    Advanced email campaign management features will be available in a future update.
                    This will include bulk email sending, campaign templates, and delivery analytics.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="subscriber-analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Email Subscription Analytics
                </CardTitle>
                <CardDescription>
                  Monitor email subscription performance and engagement metrics (Coming Soon)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Analytics Dashboard</h3>
                  <p className="text-muted-foreground">
                    Comprehensive analytics including subscription rates, open rates, click-through rates,
                    and delivery metrics will be available in a future update.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="email-settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Email Configuration Settings
                </CardTitle>
                <CardDescription>
                  Configure OneSignal email settings and templates (Coming Soon)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Email Settings</h3>
                  <p className="text-muted-foreground">
                    Email template configuration, sender settings, and delivery preferences
                    will be available in a future update.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}