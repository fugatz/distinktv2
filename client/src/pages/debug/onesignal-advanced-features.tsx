import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import useOneSignal from "@/hooks/useOneSignal";
import AdminLayout from "@/components/admin/layout";
import { 
  Tags, 
  Shield, 
  Bell, 
  Settings, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  Loader2,
  Plus,
  Trash2,
  Mail
} from "lucide-react";

export default function OneSignalAdvancedFeatures() {
  const { toast } = useToast();
  const {
    isInitialized,
    isLoading,
    error,
    subscriptionStatus,
    addTags,
    removeTags,
    getTags,
    setConsentRequired,
    setConsentGiven,
    isPushNotificationsSupported,
    isPushNotificationsEnabled,
    promptPushPermission,
    setExternalUserId,
  } = useOneSignal();

  const [currentTags, setCurrentTags] = useState<Record<string, string>>({});
  const [newTagKey, setNewTagKey] = useState('');
  const [newTagValue, setNewTagValue] = useState('');
  const [isTagsLoading, setIsTagsLoading] = useState(false);
  const [pushSupported, setPushSupported] = useState<boolean | null>(null);
  const [pushEnabled, setPushEnabled] = useState<boolean | null>(null);

  // Load tags on initialization
  useEffect(() => {
    if (isInitialized) {
      loadTags();
      checkPushStatus();
    }
  }, [isInitialized]);

  const loadTags = async () => {
    setIsTagsLoading(true);
    try {
      console.log('🔄 Loading tags for UI...');
      const tags = await getTags();
      console.log('📋 Tags loaded for UI:', tags);
      setCurrentTags(tags);
      
      // Show a toast if no tags are found to help with debugging
      if (Object.keys(tags).length === 0) {
        console.log('ℹ️ No tags found for current user');
      } else {
        console.log(`✅ Found ${Object.keys(tags).length} tags for current user`);
      }
    } catch (error: any) {
      console.error('❌ Error loading tags:', error);
      toast({
        title: "Failed to load tags",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsTagsLoading(false);
    }
  };

  const checkPushStatus = async () => {
    try {
      const [supported, enabled] = await Promise.all([
        isPushNotificationsSupported(),
        isPushNotificationsEnabled()
      ]);
      setPushSupported(supported);
      setPushEnabled(enabled);
    } catch (error: any) {
      console.error('Failed to check push status:', error);
    }
  };

  const handleAddTag = async () => {
    if (!newTagKey.trim() || !newTagValue.trim()) {
      toast({
        title: "Invalid tag",
        description: "Both key and value are required",
        variant: "destructive",
      });
      return;
    }

    try {
      // First ensure user is identified by setting external user ID
      console.log('🔧 Setting external user ID before adding tag...');
      await setExternalUserId('test-user-id');
      
      console.log(`🏷️ Adding tag: ${newTagKey} = ${newTagValue}`);
      await addTags({ [newTagKey]: newTagValue });
      
      // Show success toast with longer duration and success styling
      toast({
        title: "✅ Tag Added Successfully",
        description: `Tag "${newTagKey}" = "${newTagValue}" has been added to OneSignal`,
        duration: 4000, // Show longer for better visibility
      });
      
      setNewTagKey('');
      setNewTagValue('');
      
      // Reload tags after a longer delay to ensure OneSignal processes the update
      setTimeout(() => {
        console.log('⏰ Refreshing tags after 1 second delay...');
        loadTags();
      }, 1000);
    } catch (error: any) {
      console.error('❌ Tag addition failed:', error);
      toast({
        title: "Failed to add tag",
        description: error.message,
        variant: "destructive",
        duration: 5000,
      });
    }
  };

  const handleRemoveTag = async (tagKey: string) => {
    try {
      await removeTags([tagKey]);
      
      // Show success toast with clear visual feedback
      toast({
        title: "🗑️ Tag Removed Successfully",
        description: `Tag "${tagKey}" has been removed from OneSignal`,
        duration: 3000,
      });
      
      // Reload tags after a brief delay
      setTimeout(() => {
        loadTags();
      }, 500);
    } catch (error: any) {
      toast({
        title: "Failed to remove tag",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleConsentRequired = async (required: boolean) => {
    try {
      await setConsentRequired(required);
      toast({
        title: "Consent setting updated",
        description: `Consent required set to: ${required}`,
      });
    } catch (error: any) {
      toast({
        title: "Failed to update consent",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleConsentGiven = async (given: boolean) => {
    try {
      await setConsentGiven(given);
      toast({
        title: "Consent updated",
        description: `Consent given set to: ${given}`,
      });
    } catch (error: any) {
      toast({
        title: "Failed to update consent",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Force show interface after short timeout to prevent infinite loading
  const [forceShow, setForceShow] = useState(false);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      console.log('⏰ OneSignal debug page force-show timeout reached');
      setForceShow(true);
    }, 3000); // Show interface after 3 seconds (reduced from 5) regardless of OneSignal state
    
    return () => clearTimeout(timer);
  }, []);

  // Only show loading for the first 3 seconds
  if (!forceShow && isLoading) {
    return (
      <AdminLayout title="OneSignal Advanced Features">
        <div className="flex items-center justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Initializing OneSignal...</span>
          <div className="text-sm text-muted-foreground mt-2">
            This may take a moment...
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout title="OneSignal Advanced Features">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            OneSignal Error: {error}
          </AlertDescription>
        </Alert>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="OneSignal Advanced Features">
      <div className="space-y-6">
        {/* Status Badges */}
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">
            Explore all the advanced capabilities of the React OneSignal package
          </p>
          <div className="flex items-center gap-4">
            <Badge variant={isInitialized ? "default" : "secondary"}>
              {isInitialized ? 'React Package Ready' : 'Not Connected'}
            </Badge>
            {subscriptionStatus && (
              <Badge variant={subscriptionStatus.isSubscribed ? "default" : "outline"}>
                {subscriptionStatus.isSubscribed ? 'Subscribed' : 'Not Subscribed'}
              </Badge>
            )}
          </div>
        </div>

        {/* Push Notifications Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Push Notification Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 border rounded">
                <span>Push Supported</span>
                <Badge variant={pushSupported ? "default" : "secondary"}>
                  {pushSupported === null ? 'Checking...' : pushSupported ? 'Yes' : 'No'}
                </Badge>
              </div>
              <div className="flex items-center justify-between p-3 border rounded">
                <span>Push Enabled</span>
                <Badge variant={pushEnabled ? "default" : "secondary"}>
                  {pushEnabled === null ? 'Checking...' : pushEnabled ? 'Yes' : 'No'}
                </Badge>
              </div>
            </div>
            
            {pushSupported && !pushEnabled && (
              <Button onClick={promptPushPermission} className="w-full">
                <Bell className="mr-2 h-4 w-4" />
                Prompt for Push Permission
              </Button>
            )}
          </CardContent>
        </Card>

        <Tabs defaultValue="user-tags" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="user-tags" className="flex items-center gap-2">
              <Tags className="h-4 w-4" />
              User Tags
            </TabsTrigger>
            <TabsTrigger value="privacy-consent" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Privacy & Consent
            </TabsTrigger>
            <TabsTrigger value="email-management" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email Management
            </TabsTrigger>
            <TabsTrigger value="configuration" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configuration
            </TabsTrigger>
          </TabsList>

          {/* User Tags Tab */}
          <TabsContent value="user-tags" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Tags className="h-5 w-5" />
                  User Tags Management
                </CardTitle>
                <CardDescription>
                  Tags are key-value pairs used for user segmentation and personalization
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Add New Tag */}
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    placeholder="Tag Key (e.g., role)"
                    value={newTagKey}
                    onChange={(e) => setNewTagKey(e.target.value)}
                  />
                  <Input
                    placeholder="Tag Value (e.g., admin)"
                    value={newTagValue}
                    onChange={(e) => setNewTagValue(e.target.value)}
                  />
                  <Button onClick={handleAddTag} disabled={!isInitialized}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Tag
                  </Button>
                </div>

                {/* Current Tags */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Current Tags</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadTags}
                      disabled={isTagsLoading}
                    >
                      {isTagsLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        "🔄 Refresh"
                      )}
                    </Button>
                  </div>
                  {isTagsLoading ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Loading tags...
                    </div>
                  ) : Object.keys(currentTags).length === 0 ? (
                    <div className="text-center p-4 text-muted-foreground">
                      No tags set for this user
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(currentTags).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between p-3 border rounded">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{key}</Badge>
                            <span>=</span>
                            <span className="font-mono">{value}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveTag(key)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy & Consent Tab */}
          <TabsContent value="privacy-consent" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Privacy & Consent Management
                </CardTitle>
                <CardDescription>
                  Control when OneSignal collects user data based on consent
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Use these controls to comply with GDPR and other privacy regulations
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <span className="font-medium">Require Consent</span>
                      <p className="text-sm text-muted-foreground">
                        Prevents data collection until consent is given
                      </p>
                    </div>
                    <div className="space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleConsentRequired(true)}
                      >
                        Enable
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleConsentRequired(false)}
                      >
                        Disable
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <span className="font-medium">Grant Consent</span>
                      <p className="text-sm text-muted-foreground">
                        Enables data collection once consent is granted
                      </p>
                    </div>
                    <div className="space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleConsentGiven(true)}
                      >
                        Grant
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleConsentGiven(false)}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Email Management Tab */}
          <TabsContent value="email-management" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Email Notification Settings
                </CardTitle>
                <CardDescription>
                  Configure email notifications and settings through OneSignal
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-medium">Email Notification Types</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 border rounded">
                        <span>Welcome Emails</span>
                        <Badge variant="default">Active</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded">
                        <span>Project Availability Requests</span>
                        <Badge variant="default">Active</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded">
                        <span>Match Notifications</span>
                        <Badge variant="default">Active</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 border rounded">
                        <span>Project Updates</span>
                        <Badge variant="default">Active</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-medium">Email Settings</h3>
                    <div className="space-y-3">
                      <div className="p-3 border rounded">
                        <div className="text-sm font-medium">From Address</div>
                        <div className="text-sm text-muted-foreground">noreply@distinkt.co</div>
                      </div>
                      <div className="p-3 border rounded">
                        <div className="text-sm font-medium">From Name</div>
                        <div className="text-sm text-muted-foreground">Distinkt Projects</div>
                      </div>
                      <div className="p-3 border rounded">
                        <div className="text-sm font-medium">Template Format</div>
                        <div className="text-sm text-muted-foreground">Professional HTML with branding</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium">Test Email Delivery</h3>
                  <div className="flex items-center gap-4">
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
                      Send Test Email
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Sends a test email to gibbin@gmail.com via OneSignal
                    </span>
                  </div>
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

          {/* Configuration Tab */}
          <TabsContent value="configuration" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Advanced Configuration
                </CardTitle>
                <CardDescription>
                  View the advanced features available in the React OneSignal package
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded">
                    <h3 className="font-medium mb-2">✅ Features Implemented</h3>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• User tag management</li>
                      <li>• Privacy consent controls</li>
                      <li>• Push permission prompts</li>
                      <li>• Email notifications via API</li>
                      <li>• External user ID management</li>
                      <li>• Subscription status tracking</li>
                    </ul>
                  </div>

                  <div className="p-4 border rounded">
                    <h3 className="font-medium mb-2">🚀 Additional Capabilities</h3>
                    <ul className="text-sm space-y-1 text-muted-foreground">
                      <li>• Multi-channel messaging (push, email, SMS)</li>
                      <li>• Event listeners for notifications</li>
                      <li>• Custom notification buttons</li>
                      <li>• Welcome notification flows</li>
                      <li>• Service worker customization</li>
                      <li>• Webhook integrations</li>
                    </ul>
                  </div>
                </div>

                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    The React OneSignal package provides enterprise-grade features with TypeScript support,
                    React.StrictMode compatibility, and full access to OneSignal's powerful platform capabilities.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}