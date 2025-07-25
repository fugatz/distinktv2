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
  Loader2
} from "lucide-react";

// Modern OneSignal React integration with comprehensive testing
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
    console.log(`🔍 EMAIL_DEBUG: ${logEntry}`);
    setDebugLogs(prev => [...prev.slice(-19), logEntry]); // Keep last 20 logs
  };

  useEffect(() => {
    addDebugLog("Component mounted, starting diagnostics");
    
    // Check if OneSignal is available
    const checkOneSignal = () => {
      if (typeof window !== 'undefined' && window.OneSignal) {
        addDebugLog("OneSignal object found on window");
        setPerformanceMetrics(prev => ({ ...prev, oneSignalInit: Date.now() }));
        setOneSignalStatus('connected');
        return true;
      } else {
        addDebugLog("OneSignal object not found on window");
        return false;
      }
    };

    // Initial check
    if (!checkOneSignal()) {
      // Wait for OneSignal to load
      let attempts = 0;
      const maxAttempts = 10;
      
      const interval = setInterval(() => {
        attempts++;
        addDebugLog(`OneSignal check attempt ${attempts}/${maxAttempts}`);
        
        if (checkOneSignal()) {
          clearInterval(interval);
        } else if (attempts >= maxAttempts) {
          addDebugLog("OneSignal failed to load after maximum attempts");
          setOneSignalStatus('error');
          clearInterval(interval);
        }
      }, 500);

      return () => clearInterval(interval);
    }
  }, []);

  // Simple API call test
  const testApiCall = async () => {
    const startTime = Date.now();
    addDebugLog("Starting API call to /api/admin/projects/pending/count");
    
    try {
      const response = await fetch('/api/admin/projects/pending/count', {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      setPerformanceMetrics(prev => ({ ...prev, apiCall: duration }));
      
      if (response.ok) {
        const data = await response.json();
        addDebugLog(`API call successful in ${duration}ms: ${JSON.stringify(data)}`);
        setSubscriptionCount(data.count || 0);
      } else {
        addDebugLog(`API call failed with status ${response.status} in ${duration}ms`);
      }
    } catch (error) {
      const endTime = Date.now();
      const duration = endTime - startTime;
      setPerformanceMetrics(prev => ({ ...prev, apiCall: duration }));
      addDebugLog(`API call error in ${duration}ms: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const clearLogs = () => {
    setDebugLogs([]);
    addDebugLog("Debug logs cleared");
  };

  const getStatusIcon = () => {
    switch (oneSignalStatus) {
      case 'connected':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'disabled':
        return <WifiOff className="h-4 w-4 text-orange-500" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500 animate-pulse" />;
    }
  };

  const getStatusText = () => {
    switch (oneSignalStatus) {
      case 'connected':
        return 'Connected';
      case 'error':
        return 'Error';
      case 'disabled':
        return 'Disabled';
      default:
        return 'Loading...';
    }
  };

  const componentAge = Date.now() - performanceMetrics.componentMount;

  return (
    <AdminLayout title="Email Debug Test">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Email Management Debug Test</h1>
        <p className="text-muted-foreground">
          Isolated testing environment for OneSignal and email subscription management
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
              <p className="text-sm text-muted-foreground">OneSignal Init</p>
              <p className="text-lg font-semibold">
                {performanceMetrics.oneSignalInit 
                  ? `${performanceMetrics.oneSignalInit - performanceMetrics.componentMount}ms`
                  : 'Pending'
                }
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">API Call</p>
              <p className="text-lg font-semibold">
                {performanceMetrics.apiCall ? `${performanceMetrics.apiCall}ms` : 'Not tested'}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Subscription Count</p>
              <p className="text-lg font-semibold">
                {subscriptionCount !== null ? subscriptionCount : 'Unknown'}
              </p>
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
            <Badge variant={oneSignalStatus === 'connected' ? 'default' : 'secondary'}>
              {oneSignalStatus}
            </Badge>
          </div>
          
          {oneSignalStatus === 'error' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                OneSignal SDK failed to initialize. Check browser console for detailed error messages.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* API Testing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            API Testing
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button onClick={testApiCall} className="w-full">
              Test API Call (/api/admin/projects/pending/count)
            </Button>
            
            {subscriptionCount !== null && (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  API call successful! Found {subscriptionCount} pending projects.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Debug Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Debug Logs</CardTitle>
          <Button variant="outline" size="sm" onClick={clearLogs}>
            Clear Logs
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {debugLogs.length === 0 ? (
              <p className="text-muted-foreground text-sm">No logs yet...</p>
            ) : (
              debugLogs.map((log, index) => (
                <div key={index} className="text-xs font-mono bg-muted p-2 rounded">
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
  return <SimpleEmailSubscriptionManager />;
}