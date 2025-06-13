import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mail, CheckCircle, XCircle, Send, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EmailTest() {
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const { toast } = useToast();

  const testEmailSystem = async () => {
    setTesting(true);
    try {
      const response = await fetch('/api/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        setTestResults({
          success: true,
          message: result.message,
          recipient: result.recipient,
          timestamp: new Date().toLocaleString()
        });
        toast({
          title: "Email test successful",
          description: `Test email sent to ${result.recipient}`,
        });
      } else {
        const error = await response.text();
        setTestResults({
          success: false,
          error: error,
          timestamp: new Date().toLocaleString()
        });
        toast({
          title: "Email test failed",
          description: error,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      setTestResults({
        success: false,
        error: error.message,
        timestamp: new Date().toLocaleString()
      });
      toast({
        title: "Email test failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Mail className="h-8 w-8" />
          Email System Testing
        </h1>
        <p className="text-muted-foreground mt-2">
          Test and verify the Google Workspace email integration for Distinkt.co notifications.
        </p>
      </div>

      <div className="grid gap-6">
        {/* Test Interface */}
        <Card>
          <CardHeader>
            <CardTitle>Email Configuration Test</CardTitle>
            <CardDescription>
              Send a test email to verify Google Workspace SMTP integration is working correctly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={testEmailSystem} 
              disabled={testing}
              className="w-full"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending Test Email...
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

        {/* Test Results */}
        {testResults && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {testResults.success ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                Test Results
              </CardTitle>
              <CardDescription>
                Last test performed at {testResults.timestamp}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant={testResults.success ? "default" : "destructive"}>
                    {testResults.success ? "SUCCESS" : "FAILED"}
                  </Badge>
                </div>
                
                {testResults.success ? (
                  <div className="space-y-2">
                    <p className="text-sm text-green-600 font-medium">
                      {testResults.message}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Email sent to: <code className="bg-muted px-2 py-1 rounded">{testResults.recipient}</code>
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-red-600 font-medium">
                      Error: {testResults.error}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Email Features Overview */}
        <Card>
          <CardHeader>
            <CardTitle>Email Notification Features</CardTitle>
            <CardDescription>
              Overview of automated email notifications integrated throughout the platform.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-semibold">Director Notifications</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Project match notifications</li>
                  <li>• Availability check requests</li>
                  <li>• Project award confirmations</li>
                  <li>• Treatment submission confirmations</li>
                </ul>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold">Client Notifications</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Shortlist ready notifications</li>
                  <li>• Treatment submissions</li>
                  <li>• Director availability updates</li>
                  <li>• Project milestone updates</li>
                </ul>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold">Document Signing</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Agreement signature requests</li>
                  <li>• Signing deadline reminders</li>
                  <li>• Completion confirmations</li>
                  <li>• Document delivery notifications</li>
                </ul>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold">System Messages</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• User-to-user messaging</li>
                  <li>• Project communications</li>
                  <li>• Status update notifications</li>
                  <li>• Platform announcements</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Configuration Info */}
        <Card>
          <CardHeader>
            <CardTitle>Email Configuration</CardTitle>
            <CardDescription>
              Current email system setup and configuration details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">SMTP Provider</span>
                <Badge variant="outline">Google Workspace</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">From Domain</span>
                <Badge variant="outline">distinkt.co</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Authentication</span>
                <Badge variant="outline">App Password</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Email Templates</span>
                <Badge variant="outline">HTML + Text</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}