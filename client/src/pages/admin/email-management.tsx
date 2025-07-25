import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import AdminLayout from "@/components/admin/layout";
import { Mail, Send, Users, BarChart3, Settings, AlertCircle, CheckCircle2, Loader2, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import useOneSignal from "@/hooks/useOneSignal";

export default function AdminEmailManagement() {
  const { toast } = useToast();
  const {
    isInitialized,
    isLoading: oneSignalLoading,
    error: oneSignalError,
    subscriptionStatus,
    sendEmail,
  } = useOneSignal();

  const [emailForm, setEmailForm] = useState({
    recipient: 'gibbin@gmail.com',
    subject: 'Test Email from Distinkt.co Admin (React Package)',
    message: 'This is a test email using the modern OneSignal React integration to verify our notification system is working correctly.'
  });
  const [isLoading, setIsLoading] = useState(false);

  const sendTestEmail = async () => {
    if (!isInitialized) {
      toast({
        title: "OneSignal not ready",
        description: "Please wait for OneSignal to initialize",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await sendEmail([emailForm.recipient], emailForm.subject, emailForm.message);
      
      toast({
        title: "Email sent successfully",
        description: `Test email delivered to ${emailForm.recipient} using React OneSignal`,
      });

      if (result.results && result.results.length > 0) {
        console.log('Email ID:', result.results[0].id);
      }
    } catch (error: any) {
      toast({
        title: "Email error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AdminLayout title="Email Management">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Email Management</h1>
            <p className="text-muted-foreground mt-2">
              Lightweight email testing and notification management
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="default">Fast Loading</Badge>
            <Badge variant={isInitialized ? "default" : "secondary"} className="flex items-center gap-1">
              {oneSignalLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : isInitialized ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <AlertCircle className="h-3 w-3" />
              )}
              {oneSignalLoading ? 'Initializing...' : isInitialized ? 'React Package Ready' : 'Not Connected'}
            </Badge>
          </div>
        </div>

        {/* OneSignal Status Alert */}
        {oneSignalError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              OneSignal React package error: {oneSignalError}
            </AlertDescription>
          </Alert>
        )}

        {subscriptionStatus && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              OneSignal subscription status: {subscriptionStatus.isSubscribed ? 'Subscribed' : 'Not subscribed'}
              {subscriptionStatus.playerId && ` (Player ID: ${subscriptionStatus.playerId.slice(0, 8)}...)`}
            </AlertDescription>
          </Alert>
        )}

        {/* Main Content */}
        <Tabs defaultValue="email-testing" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="email-testing" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Email Testing
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          {/* Email Testing Tab */}
          <TabsContent value="email-testing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-5 w-5" />
                  Quick Email Test (React Package)
                </CardTitle>
                <CardDescription>
                  Send test emails using the modern OneSignal React integration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="recipient">Recipient Email</Label>
                    <Input
                      id="recipient"
                      value={emailForm.recipient}
                      onChange={(e) => setEmailForm({...emailForm, recipient: e.target.value})}
                      placeholder="recipient@example.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      value={emailForm.subject}
                      onChange={(e) => setEmailForm({...emailForm, subject: e.target.value})}
                      placeholder="Email subject"
                    />
                  </div>
                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      value={emailForm.message}
                      onChange={(e) => setEmailForm({...emailForm, message: e.target.value})}
                      placeholder="Email message"
                      rows={4}
                    />
                  </div>
                  <Button 
                    onClick={sendTestEmail}
                    disabled={isLoading || !isInitialized}
                    className="w-full"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending via React Package...
                      </>
                    ) : (
                      <>
                        <Send className="mr-2 h-4 w-4" />
                        Send Test Email (React Package)
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                This lightweight interface loads instantly without heavy OneSignal components.
                For advanced email management features, visit /debug/email-test
              </AlertDescription>
            </Alert>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Templates</CardTitle>
                <CardDescription>Manage email notification templates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  Notification template management will be implemented here
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Analytics</CardTitle>
                <CardDescription>View email delivery and engagement metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  Email analytics dashboard will be implemented here
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Settings</CardTitle>
                <CardDescription>Configure email delivery settings</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  Email configuration settings will be implemented here
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}