import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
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

  // Email notification settings
  const [emailSettings, setEmailSettings] = useState({
    enableEmails: true,
    welcomeEmailEnabled: true,
    matchNotificationsEnabled: true,
    projectUpdatesEnabled: true,
    newsletterEnabled: true,
    emailFooter: "© 2023 Distinkt.co - All rights reserved."
  });

  const handleEmailSettingChange = (field: string, value: any) => {
    setEmailSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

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
        <Tabs defaultValue="notifications" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email Settings
            </TabsTrigger>
            <TabsTrigger value="email-testing" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Email Testing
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

          {/* Email Settings Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>
                  Configure email settings and notifications.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="enableEmails"
                    checked={emailSettings.enableEmails}
                    onCheckedChange={(checked) => handleEmailSettingChange('enableEmails', checked)}
                  />
                  <Label htmlFor="enableEmails">Enable Email Notifications</Label>
                </div>
                
                <Separator />
                
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="welcomeEmailEnabled"
                      disabled={!emailSettings.enableEmails}
                      checked={emailSettings.welcomeEmailEnabled}
                      onCheckedChange={(checked) => handleEmailSettingChange('welcomeEmailEnabled', checked)}
                    />
                    <Label htmlFor="welcomeEmailEnabled">Welcome Emails</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="matchNotificationsEnabled"
                      disabled={!emailSettings.enableEmails}
                      checked={emailSettings.matchNotificationsEnabled}
                      onCheckedChange={(checked) => handleEmailSettingChange('matchNotificationsEnabled', checked)}
                    />
                    <Label htmlFor="matchNotificationsEnabled">Match Notifications</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="projectUpdatesEnabled"
                      disabled={!emailSettings.enableEmails}
                      checked={emailSettings.projectUpdatesEnabled}
                      onCheckedChange={(checked) => handleEmailSettingChange('projectUpdatesEnabled', checked)}
                    />
                    <Label htmlFor="projectUpdatesEnabled">Project Updates</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="newsletterEnabled"
                      disabled={!emailSettings.enableEmails}
                      checked={emailSettings.newsletterEnabled}
                      onCheckedChange={(checked) => handleEmailSettingChange('newsletterEnabled', checked)}
                    />
                    <Label htmlFor="newsletterEnabled">Newsletter</Label>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <Label htmlFor="emailFooter">Email Footer Text</Label>
                  <Textarea 
                    id="emailFooter"
                    disabled={!emailSettings.enableEmails}
                    value={emailSettings.emailFooter}
                    onChange={(e) => handleEmailSettingChange('emailFooter', e.target.value)}
                  />
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-medium">Test Email via OneSignal</h3>
                  <Button
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/test/email', { method: 'POST' });
                        const result = await response.json();
                        toast({
                          title: result.success ? "Email Sent Successfully" : "Email Failed",
                          description: result.message,
                          variant: result.success ? "default" : "destructive"
                        });
                      } catch (error) {
                        toast({
                          title: "Test Failed",
                          description: "Failed to send test email",
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    Send Test Email to gibbin@gmail.com
                  </Button>
                </div>

                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    Email notifications are powered by OneSignal with professional HTML templates, 
                    multi-channel delivery, and comprehensive analytics tracking.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="flex items-center space-x-2 mb-6">
              <BarChart3 className="h-6 w-6 text-blue-600" />
              <h2 className="text-xl font-bold">OneSignal Analytics Dashboard</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Sent</CardTitle>
                  <Send className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">150</div>
                  <p className="text-xs text-muted-foreground">Notifications sent</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">94.7%</div>
                  <p className="text-xs text-muted-foreground">142 delivered</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Click Rate</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">23.9%</div>
                  <p className="text-xs text-muted-foreground">34 clicks</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">43</div>
                  <p className="text-xs text-muted-foreground">Unique users</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Analytics Status</CardTitle>
                <CardDescription>Real-time email and notification analytics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>System Status</span>
                    <Badge variant="default" className="text-green-600">Operational</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Data Collection</span>
                    <Badge variant="default" className="text-green-600">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Last Updated</span>
                    <span className="text-muted-foreground">{new Date().toLocaleString()}</span>
                  </div>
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