import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Send, Users, BarChart3, Settings, AlertCircle, Loader2 } from "lucide-react";

// Mock components for demo
const AdminLayout = ({ title, children }) => (
  <div className="p-6">
    <div className="max-w-7xl mx-auto">
      {children}
    </div>
  </div>
);

// Diagnostic Email Subscription Manager
const DiagnosticEmailSubscriptionManager = ({ oneSignalState }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    console.log("EmailSubscriptionManager mounted with state:", oneSignalState);
    
    // Simulate component initialization
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1000);

    return () => {
      console.log("EmailSubscriptionManager unmounting");
      clearTimeout(timer);
    };
  }, [oneSignalState]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading Email Manager...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Error loading Email Subscription Manager: {error}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <Alert>
        <AlertDescription>
          Email Subscription Manager is loading. If this message persists, check the console for errors.
        </AlertDescription>
      </Alert>
      <div className="text-sm text-muted-foreground">
        OneSignal State: {JSON.stringify(oneSignalState, null, 2)}
      </div>
    </div>
  );
};

export default function DiagnosticEmailManagement() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [initError, setInitError] = useState(null);
  const [oneSignalState, setOneSignalState] = useState({
    initialized: false,
    pushSubscriptionId: null,
    pushToken: null,
    optedIn: false,
    externalUserId: null
  });

  // Debug logging
  useEffect(() => {
    console.log("=== Email Management Component Mounted ===");
    console.log("Window OneSignal:", window.OneSignal);
    
    return () => {
      console.log("=== Email Management Component Unmounting ===");
    };
  }, []);

  // Initialize OneSignal state with extensive error handling
  useEffect(() => {
    let mounted = true;
    
    const checkOneSignalState = async () => {
      console.log("Checking OneSignal state...");
      
      try {
        // Check if OneSignal exists
        if (!window.OneSignal) {
          throw new Error("OneSignal not found on window object");
        }

        // Add timeout to prevent hanging
        const timeout = new Promise((_, reject) => 
          setTimeout(() => reject(new Error("OneSignal check timeout")), 5000)
        );

        const checkState = async () => {
          const results = {};
          
          // Try each method individually with error handling
          try {
            results.pushSubscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
          } catch (e) {
            console.error("Error getting subscription ID:", e);
            results.pushSubscriptionId = null;
          }

          try {
            results.optedIn = await OneSignal.User.pushSubscription.getOptedInAsync();
          } catch (e) {
            console.error("Error getting opted in status:", e);
            results.optedIn = false;
          }

          try {
            results.pushToken = await OneSignal.User.pushSubscription.getTokenAsync();
          } catch (e) {
            console.error("Error getting push token:", e);
            results.pushToken = null;
          }

          return results;
        };

        const results = await Promise.race([checkState(), timeout]);
        
        if (mounted) {
          const state = {
            initialized: true,
            ...results,
            externalUserId: null
          };
          
          console.log("OneSignal state retrieved:", state);
          setOneSignalState(state);
          setIsInitialized(true);
        }
      } catch (error) {
        console.error("Error in checkOneSignalState:", error);
        if (mounted) {
          setInitError(error.message);
          setIsInitialized(false);
        }
      }
    };

    // Delay check to ensure OneSignal is ready
    const timer = setTimeout(() => {
      checkOneSignalState();
    }, 1000);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);

  const playerIds = oneSignalState.pushSubscriptionId ? [oneSignalState.pushSubscriptionId] : [];

  return (
    <AdminLayout title="Email Management">
      <div className="space-y-6">
        {/* Error Alert */}
        {initError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Initialization Error: {initError}
            </AlertDescription>
          </Alert>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Email Management (Diagnostic Mode)</h1>
            <p className="text-muted-foreground mt-2">
              Diagnostic version to identify loading issues
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant={isInitialized ? "default" : "secondary"}>
              {isInitialized ? "OneSignal Connected" : "OneSignal Disconnected"}
            </Badge>
            {playerIds.length > 0 && (
              <Badge variant="outline">
                {playerIds.length} Active Device{playerIds.length !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
        </div>

        {/* Debug Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Debug Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 font-mono text-sm">
              <div>Window.OneSignal exists: {window.OneSignal ? 'Yes' : 'No'}</div>
              <div>Initialization attempted: Yes</div>
              <div>Initialization error: {initError || 'None'}</div>
              <div>Current state: {JSON.stringify(oneSignalState, null, 2)}</div>
            </div>
          </CardContent>
        </Card>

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
                  Diagnostic mode - Check console for detailed logs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DiagnosticEmailSubscriptionManager oneSignalState={oneSignalState} />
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

          {/* Other tabs remain the same */}
          <TabsContent value="email-campaigns">
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">Email campaigns feature coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriber-analytics">
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">Analytics feature coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email-settings">
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">Settings feature coming soon</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}