import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import AdminLayout from '@/components/admin/layout';

const OneSignalTestPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [customEmail, setCustomEmail] = useState('gibbin@gmail.com');
  const [customMessage, setCustomMessage] = useState('Test notification from OneSignal');
  const { toast } = useToast();

  const addTestResult = (result: any) => {
    setTestResults(prev => [{ timestamp: new Date().toLocaleTimeString(), ...result }, ...prev]);
  };

  const testBasicEmail = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/test/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      const result = await response.json();
      
      addTestResult({
        test: 'Basic Email Test',
        success: result.success,
        message: result.message,
        details: result.result || result.error
      });
      
      toast({
        title: result.success ? 'Email Test Successful' : 'Email Test Failed',
        description: result.message,
        variant: result.success ? 'default' : 'destructive'
      });
    } catch (error) {
      addTestResult({
        test: 'Basic Email Test',
        success: false,
        message: 'Network error',
        details: error.message
      });
    }
    setIsLoading(false);
  };

  const testCustomNotification = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: customEmail,
          title: 'Custom Test Notification',
          message: customMessage,
          type: 'test'
        })
      });
      
      const result = await response.json();
      
      addTestResult({
        test: 'Custom Notification',
        success: !result.error,
        message: result.message || result.error || 'Notification sent',
        details: result
      });
      
      toast({
        title: result.error ? 'Custom Test Failed' : 'Custom Test Sent',
        description: result.message || result.error,
        variant: result.error ? 'destructive' : 'default'
      });
    } catch (error) {
      addTestResult({
        test: 'Custom Notification',
        success: false,
        message: 'Network error',
        details: error.message
      });
    }
    setIsLoading(false);
  };

  const testAvailabilityNotification = async () => {
    setIsLoading(true);
    try {
      // Test the availability notification system
      const response = await fetch('/api/test/availability-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customEmail,
          projectTitle: 'Test Commercial Project',
          clientName: 'Test Client Agency',
          shootDate: '2025-02-15',
          budget: '$10,000',
          location: 'Los Angeles, CA'
        })
      });
      
      const result = await response.json();
      
      addTestResult({
        test: 'Availability Notification',
        success: result.success,
        message: result.message,
        details: result.result || result.error
      });
      
      toast({
        title: result.success ? 'Availability Test Sent' : 'Availability Test Failed',
        description: result.message,
        variant: result.success ? 'default' : 'destructive'
      });
    } catch (error) {
      addTestResult({
        test: 'Availability Notification',
        success: false,
        message: 'Network error',
        details: error.message
      });
    }
    setIsLoading(false);
  };

  const testPushSubscription = async () => {
    setIsLoading(true);
    try {
      // Check if OneSignal SDK is available
      if (typeof window !== 'undefined' && (window as any).OneSignal) {
        const OneSignal = (window as any).OneSignal;
        
        // Get subscription status
        const isPushSupported = await OneSignal.isPushNotificationsSupported();
        const isSubscribed = await OneSignal.getNotificationPermission();
        const playerId = await OneSignal.getSubscription().id;
        
        addTestResult({
          test: 'Push Subscription Status',
          success: true,
          message: `Push supported: ${isPushSupported}, Permission: ${isSubscribed}`,
          details: { isPushSupported, isSubscribed, playerId }
        });
        
        // Try to send a test push notification
        if (isSubscribed === 'granted') {
          const testResponse = await fetch('/api/notifications/test-push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playerId,
              title: 'Test Push Notification',
              message: 'This is a test push notification from Distinkt.co'
            })
          });
          
          const pushResult = await testResponse.json();
          addTestResult({
            test: 'Push Notification Send',
            success: !pushResult.error,
            message: pushResult.message || 'Push notification sent',
            details: pushResult
          });
        }
      } else {
        addTestResult({
          test: 'Push Subscription Status',
          success: false,
          message: 'OneSignal SDK not loaded',
          details: 'OneSignal JavaScript SDK is not available'
        });
      }
    } catch (error) {
      addTestResult({
        test: 'Push Subscription Status',
        success: false,
        message: 'Error checking push status',
        details: error.message
      });
    }
    setIsLoading(false);
  };

  return (
    <AdminLayout title="OneSignal Test">
      <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">OneSignal Implementation Test</h1>
        <p className="text-muted-foreground mt-2">
          Test all aspects of the OneSignal integration including email, push notifications, and availability alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Email Testing */}
        <Card>
          <CardHeader>
            <CardTitle>Email Notifications</CardTitle>
            <CardDescription>Test OneSignal email delivery system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="email">Test Email Address</Label>
              <Input
                id="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="recipient@example.com"
              />
            </div>
            
            <div>
              <Label htmlFor="message">Custom Message</Label>
              <Textarea
                id="message"
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Enter test message"
                rows={3}
              />
            </div>
            
            <div className="space-y-2">
              <Button 
                onClick={testBasicEmail} 
                disabled={isLoading}
                className="w-full"
              >
                Send Basic Email Test
              </Button>
              
              <Button 
                onClick={testAvailabilityNotification} 
                disabled={isLoading}
                variant="outline"
                className="w-full"
              >
                Test Availability Notification
              </Button>
              
              <Button 
                onClick={testCustomNotification} 
                disabled={isLoading}
                variant="secondary"
                className="w-full"
              >
                Send Custom Notification
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Push Notification Testing */}
        <Card>
          <CardHeader>
            <CardTitle>Push Notifications</CardTitle>
            <CardDescription>Test browser push notification system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Test push notification subscription status and delivery capabilities.
            </div>
            
            <Button 
              onClick={testPushSubscription} 
              disabled={isLoading}
              className="w-full"
            >
              Check Push Status & Send Test
            </Button>
            
            <div className="text-xs text-muted-foreground">
              Note: Push notifications require user permission and HTTPS connection.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Test Results */}
      <Card>
        <CardHeader>
          <CardTitle>Test Results</CardTitle>
          <CardDescription>Live results from OneSignal integration tests</CardDescription>
        </CardHeader>
        <CardContent>
          {testResults.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No tests run yet. Use the buttons above to start testing.
            </div>
          ) : (
            <div className="space-y-4">
              {testResults.map((result, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={result.success ? 'default' : 'destructive'}>
                        {result.test}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {result.timestamp}
                      </span>
                    </div>
                    <Badge variant={result.success ? 'outline' : 'destructive'}>
                      {result.success ? 'SUCCESS' : 'FAILED'}
                    </Badge>
                  </div>
                  
                  <div className="text-sm mb-2">{result.message}</div>
                  
                  {result.details && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-muted-foreground">
                        Show Details
                      </summary>
                      <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </AdminLayout>
  );
};

export default OneSignalTestPage;