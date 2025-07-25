import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminLayout from '@/components/admin/layout';
import useOneSignal from '@/hooks/useOneSignal';
import { 
  Mail, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  Wifi,
  WifiOff,
  Send,
  User,
  Loader2,
  Bell
} from "lucide-react";

function ModernEmailDebugTest() {
  const {
    isInitialized,
    isLoading,
    error,
    subscriptionStatus,
    sendEmail,
    refreshSubscriptionStatus,
    promptPushPermission,
  } = useOneSignal();

  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [testEmail, setTestEmail] = useState('gibbin@gmail.com');
  const [testSubject, setTestSubject] = useState('OneSignal React Test');
  const [testMessage, setTestMessage] = useState('Testing modern OneSignal React integration');
  const [isSending, setIsSending] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState<{
    componentMount: number;
    initializationTime: number | null;
    emailSendTime: number | null;
  }>({
    componentMount: Date.now(),
    initializationTime: null,
    emailSendTime: null,
  });

  const addDebugLog = (message: string) => {
    const timestamp = new Date().toISOString().split('T')[1].slice(0, -1);
    const logEntry = `[${timestamp}] ${message}`;
    console.log(`🔍 MODERN_EMAIL_DEBUG: ${logEntry}`);
    setDebugLogs(prev => [...prev.slice(-19), logEntry]); // Keep last 20 logs
  };

  // Track initialization performance
  useEffect(() => {
    if (isInitialized && !performanceMetrics.initializationTime) {
      const initTime = Date.now() - performanceMetrics.componentMount;
      setPerformanceMetrics(prev => ({ ...prev, initializationTime: initTime }));
      addDebugLog(`OneSignal initialized in ${initTime}ms using React package`);
    }
  }, [isInitialized, performanceMetrics.componentMount, performanceMetrics.initializationTime]);

  // Track loading states
  useEffect(() => {
    if (isLoading) {
      addDebugLog("OneSignal React hook initializing...");
    } else if (error) {
      addDebugLog(`OneSignal initialization error: ${error}`);
    } else if (isInitialized) {
      addDebugLog("OneSignal React hook initialization complete");
    }
  }, [isLoading, error, isInitialized]);

  // Track subscription status changes
  useEffect(() => {
    if (subscriptionStatus) {
      addDebugLog(`Subscription status: ${JSON.stringify(subscriptionStatus)}`);
    }
  }, [subscriptionStatus]);

  const testEmailSend = async () => {
    setIsSending(true);
    const startTime = Date.now();
    
    try {
      addDebugLog(`Starting email test to: ${testEmail}`);
      
      const result = await sendEmail([testEmail], testSubject, testMessage);
      
      const duration = Date.now() - startTime;
      setPerformanceMetrics(prev => ({ ...prev, emailSendTime: duration }));
      addDebugLog(`Email sent successfully in ${duration}ms`);
      
      if (result.results && result.results.length > 0) {
        addDebugLog(`Message ID: ${result.results[0].id}`);
      }
      
      addDebugLog(`Response: ${result.message}`);
    } catch (error) {
      const duration = Date.now() - startTime;
      setPerformanceMetrics(prev => ({ ...prev, emailSendTime: duration }));
      addDebugLog(`Email failed after ${duration}ms: ${error.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const testPushPrompt = async () => {
    try {
      addDebugLog("Prompting for push permission...");
      await promptPushPermission();
      addDebugLog("Push permission prompt completed");
      await refreshSubscriptionStatus();
    } catch (error) {
      addDebugLog(`Push prompt error: ${error.message}`);
    }
  };

  const getStatusIcon = () => {
    if (isLoading) return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
    if (error) return <AlertCircle className="h-4 w-4 text-red-500" />;
    if (isInitialized) return <CheckCircle2 className="h-4 w-4 text-green-500" />;
    return <Clock className="h-4 w-4 text-yellow-500" />;
  };

  const getStatusText = () => {
    if (isLoading) return 'Initializing...';
    if (error) return 'Error';
    if (isInitialized) return 'Connected';
    return 'Disconnected';
  };

  const componentAge = Date.now() - performanceMetrics.componentMount;

  return (
    <AdminLayout title="Modern Email Debug Test">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Modern OneSignal React Integration Test</h1>
          <p className="text-muted-foreground">
            Testing OneSignal using the official React package instead of HTML scripts
          </p>
        </div>

        {/* Performance Metrics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Performance Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Component Age</p>
                <p className="text-lg font-semibold">{componentAge}ms</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Initialization</p>
                <p className="text-lg font-semibold">
                  {performanceMetrics.initializationTime 
                    ? `${performanceMetrics.initializationTime}ms`
                    : 'Pending'
                  }
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email Send Time</p>
                <p className="text-lg font-semibold">
                  {performanceMetrics.emailSendTime ? `${performanceMetrics.emailSendTime}ms` : 'Not tested'}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Implementation</p>
                <p className="text-lg font-semibold text-blue-600">React Package</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* OneSignal Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wifi className="h-5 w-5" />
              OneSignal Connection Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              {getStatusIcon()}
              <span className="font-medium">{getStatusText()}</span>
              <Badge variant={isInitialized ? 'default' : 'secondary'}>
                {isLoading ? 'Loading' : isInitialized ? 'React Package' : 'Offline'}
              </Badge>
            </div>
            
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  OneSignal initialization failed: {error}
                </AlertDescription>
              </Alert>
            )}

            {subscriptionStatus && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium mb-2">Subscription Details:</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Subscribed:</span>
                    <span className={`ml-2 ${subscriptionStatus.isSubscribed ? 'text-green-600' : 'text-red-600'}`}>
                      {subscriptionStatus.isSubscribed ? 'Yes' : 'No'}
                    </span>
                  </div>
                  {subscriptionStatus.playerId && (
                    <div>
                      <span className="text-muted-foreground">Player ID:</span>
                      <span className="ml-2 font-mono text-xs">{subscriptionStatus.playerId.slice(0, 8)}...</span>
                    </div>
                  )}
                  {subscriptionStatus.pushToken && (
                    <div>
                      <span className="text-muted-foreground">Push Token:</span>
                      <span className="ml-2 font-mono text-xs">{subscriptionStatus.pushToken.slice(0, 8)}...</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Email Testing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Delivery Test
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="email">Test Email</Label>
                <Input
                  id="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="recipient@example.com"
                />
              </div>
              
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={testSubject}
                  onChange={(e) => setTestSubject(e.target.value)}
                  placeholder="Email subject"
                />
              </div>
              
              <div>
                <Label htmlFor="message">Message</Label>
                <Input
                  id="message"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  placeholder="Email message"
                />
              </div>
              
              <Button 
                onClick={testEmailSend} 
                disabled={!isInitialized || isSending}
                className="w-full"
              >
                {isSending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Test Email
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Push Notification Testing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Push Notification Test
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Test push notification permissions and subscription status using the React OneSignal package.
              </div>
              
              <Button 
                onClick={testPushPrompt}
                disabled={!isInitialized}
                variant="outline"
                className="w-full"
              >
                <Bell className="mr-2 h-4 w-4" />
                Prompt Push Permission
              </Button>
              
              <Button 
                onClick={refreshSubscriptionStatus}
                disabled={!isInitialized}
                variant="outline"
                className="w-full"
              >
                <User className="mr-2 h-4 w-4" />
                Refresh Status
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Debug Logs */}
        <Card>
          <CardHeader>
            <CardTitle>Debug Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm max-h-64 overflow-y-auto">
              {debugLogs.length === 0 ? (
                <div className="text-gray-500">No logs yet...</div>
              ) : (
                debugLogs.map((log, index) => (
                  <div key={index} className="mb-1">
                    {log}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

export default function EmailDebugTest() {
  return <ModernEmailDebugTest />;
}