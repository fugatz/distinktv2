import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Send, Users, BarChart3, Settings, Loader2, CheckCircle, XCircle } from "lucide-react";

// Mock OneSignal for demo purposes
const OneSignal = {
  initialized: false,
  User: {
    pushSubscription: {
      id: null,
      token: null,
      optedIn: false,
      addEventListener: (event, callback) => {},
      removeEventListener: (event, callback) => {}
    },
    addEmail: async (email) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return true;
    },
    removeEmail: async (email) => {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return true;
    }
  },
  login: async (externalId) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    return true;
  }
};

// Mock AdminLayout for demo
const AdminLayout = ({ title, children }) => (
  <div className="p-6">
    <div className="max-w-7xl mx-auto">
      {children}
    </div>
  </div>
);

// Email Subscription Manager Component
const EmailSubscriptionManager = ({ oneSignalState }) => {
  const [email, setEmail] = useState("");
  const [subscribedEmails, setSubscribedEmails] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Load subscribed emails from localStorage (in real app, fetch from backend)
  useEffect(() => {
    const savedEmails = localStorage.getItem("subscribedEmails");
    if (savedEmails) {
      setSubscribedEmails(JSON.parse(savedEmails));
    }
  }, []);

  const handleAddEmail = async () => {
    setError("");
    setSuccess("");

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }

    if (subscribedEmails.includes(email)) {
      setError("This email is already subscribed");
      return;
    }

    setLoading(true);
    try {
      // Add email to OneSignal
      await OneSignal.User.addEmail(email);
      
      // Update local state
      const updatedEmails = [...subscribedEmails, email];
      setSubscribedEmails(updatedEmails);
      localStorage.setItem("subscribedEmails", JSON.stringify(updatedEmails));
      
      setSuccess(`Successfully subscribed ${email}`);
      setEmail("");
    } catch (err) {
      setError("Failed to add email. Please try again.");
      console.error("Error adding email:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveEmail = async (emailToRemove) => {
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      // Remove email from OneSignal
      await OneSignal.User.removeEmail(emailToRemove);
      
      // Update local state
      const updatedEmails = subscribedEmails.filter(e => e !== emailToRemove);
      setSubscribedEmails(updatedEmails);
      localStorage.setItem("subscribedEmails", JSON.stringify(updatedEmails));
      
      setSuccess(`Successfully unsubscribed ${emailToRemove}`);
    } catch (err) {
      setError("Failed to remove email. Please try again.");
      console.error("Error removing email:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleAddEmail();
    }
  };

  return (
    <div className="space-y-6">
      {/* Add Email Section */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <div className="flex gap-2">
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading || !oneSignalState.initialized}
            />
            <Button 
              onClick={handleAddEmail}
              disabled={loading || !oneSignalState.initialized}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                "Subscribe"
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <Alert variant="destructive">
          <XCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Subscribed Emails List */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium">Subscribed Emails ({subscribedEmails.length})</h3>
        {subscribedEmails.length === 0 ? (
          <p className="text-sm text-muted-foreground">No email subscriptions yet.</p>
        ) : (
          <div className="space-y-2">
            {subscribedEmails.map((subscribedEmail) => (
              <div
                key={subscribedEmail}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <span className="text-sm">{subscribedEmail}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemoveEmail(subscribedEmail)}
                  disabled={loading}
                >
                  Unsubscribe
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!oneSignalState.initialized && (
        <Alert>
          <AlertDescription>
            OneSignal is not initialized. Please check your configuration.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

// Main Email Management Component
export default function AdminEmailManagement() {
  const [oneSignalState, setOneSignalState] = useState({
    initialized: false,
    pushSubscriptionId: null,
    pushToken: null,
    optedIn: false,
    externalUserId: null
  });

  useEffect(() => {
    // Simulate OneSignal initialization check
    const checkOneSignalState = async () => {
      try {
        // In real implementation, check actual OneSignal state
        const state = {
          initialized: true, // This would check OneSignal.initialized
          pushSubscriptionId: "dummy-subscription-id",
          pushToken: "dummy-push-token",
          optedIn: true,
          externalUserId: "user-123"
        };
        
        setOneSignalState(state);
      } catch (error) {
        console.error("Error checking OneSignal state:", error);
      }
    };

    checkOneSignalState();

    // Set up push subscription listener
    const handleSubscriptionChange = (event) => {
      console.log("Push subscription changed:", event);
      // Update state based on subscription changes
    };

    OneSignal.User.pushSubscription.addEventListener("change", handleSubscriptionChange);

    return () => {
      OneSignal.User.pushSubscription.removeEventListener("change", handleSubscriptionChange);
    };
  }, []);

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
            <Badge variant={oneSignalState.initialized ? "default" : "secondary"}>
              {oneSignalState.initialized ? "OneSignal Connected" : "OneSignal Disconnected"}
            </Badge>
            {oneSignalState.pushSubscriptionId && (
              <Badge variant="outline">
                Push Enabled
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
                <EmailSubscriptionManager oneSignalState={oneSignalState} />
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