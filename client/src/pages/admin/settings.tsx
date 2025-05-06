import AdminLayout from "@/components/admin/layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { Check, Settings, Mail, Shield, Globe, Database, BellRing } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  // Platform settings - would be fetched from API in a real app
  const [settings, setSettings] = useState({
    general: {
      siteName: "Distinkt.co",
      siteDescription: "AI-Powered Global Director Matchmaking Platform",
      supportEmail: "support@distinkt.co",
      maxUploadSize: 50,
      maintenanceMode: false
    },
    matching: {
      minMatchScore: 50,
      defaultMatchCount: 10,
      allowCustomMatching: true,
      prioritizeCuratorTags: true
    },
    email: {
      enableEmails: true,
      welcomeEmailEnabled: true,
      matchNotificationsEnabled: true,
      projectUpdatesEnabled: true,
      newsletterEnabled: true,
      emailFooter: "© 2023 Distinkt.co - All rights reserved."
    },
    security: {
      requireEmailVerification: true,
      twoFactorAuthEnabled: false,
      passwordMinLength: 8,
      sessionTimeout: 24,
      ipRestriction: false
    }
  });

  // Update settings handler
  const handleSettingChange = (section: string, field: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section as keyof typeof prev],
        [field]: value
      }
    }));
  };

  // Save settings
  const saveSettings = () => {
    setIsSaving(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      toast({
        title: "Settings Saved",
        description: "Your platform settings have been updated successfully.",
        duration: 3000,
      });
    }, 1000);
  };

  return (
    <AdminLayout title="Platform Settings">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold">Platform Settings</h2>
            <p className="text-muted-foreground">
              Configure global settings for the Distinkt.co platform.
            </p>
          </div>
          
          <Button onClick={saveSettings} disabled={isSaving}>
            {isSaving ? (
              <>Saving...</>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        <Separator />
        
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="general">
              <Settings className="h-4 w-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="matching">
              <Database className="h-4 w-4 mr-2" />
              Matching
            </TabsTrigger>
            <TabsTrigger value="email">
              <Mail className="h-4 w-4 mr-2" />
              Email
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
          </TabsList>
          
          {/* General Settings */}
          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Site Information</CardTitle>
                <CardDescription>
                  Configure basic information about the platform.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="siteName">Site Name</Label>
                    <Input 
                      id="siteName" 
                      value={settings.general.siteName}
                      onChange={(e) => handleSettingChange('general', 'siteName', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supportEmail">Support Email</Label>
                    <Input 
                      id="supportEmail" 
                      type="email"
                      value={settings.general.supportEmail}
                      onChange={(e) => handleSettingChange('general', 'supportEmail', e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="siteDescription">Site Description</Label>
                  <Textarea 
                    id="siteDescription"
                    value={settings.general.siteDescription}
                    onChange={(e) => handleSettingChange('general', 'siteDescription', e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="maxUploadSize">Maximum Upload Size (MB)</Label>
                  <Input 
                    id="maxUploadSize" 
                    type="number"
                    value={settings.general.maxUploadSize}
                    onChange={(e) => handleSettingChange('general', 'maxUploadSize', parseInt(e.target.value))}
                  />
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="maintenanceMode"
                    checked={settings.general.maintenanceMode}
                    onCheckedChange={(checked) => handleSettingChange('general', 'maintenanceMode', checked)}
                  />
                  <Label htmlFor="maintenanceMode">Maintenance Mode</Label>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Matching Settings */}
          <TabsContent value="matching" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>AI Matching Configuration</CardTitle>
                <CardDescription>
                  Configure settings for the AI matching system.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="minMatchScore">Minimum Match Score (0-100)</Label>
                    <Input 
                      id="minMatchScore" 
                      type="number"
                      min="0"
                      max="100"
                      value={settings.matching.minMatchScore}
                      onChange={(e) => handleSettingChange('matching', 'minMatchScore', parseInt(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="defaultMatchCount">Default Match Count</Label>
                    <Input 
                      id="defaultMatchCount" 
                      type="number"
                      min="1"
                      value={settings.matching.defaultMatchCount}
                      onChange={(e) => handleSettingChange('matching', 'defaultMatchCount', parseInt(e.target.value))}
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="allowCustomMatching"
                    checked={settings.matching.allowCustomMatching}
                    onCheckedChange={(checked) => handleSettingChange('matching', 'allowCustomMatching', checked)}
                  />
                  <Label htmlFor="allowCustomMatching">Allow Custom Matching Criteria</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="prioritizeCuratorTags"
                    checked={settings.matching.prioritizeCuratorTags}
                    onCheckedChange={(checked) => handleSettingChange('matching', 'prioritizeCuratorTags', checked)}
                  />
                  <Label htmlFor="prioritizeCuratorTags">Prioritize Curator Tags in Matching</Label>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Email Settings */}
          <TabsContent value="email" className="space-y-4">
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
                    checked={settings.email.enableEmails}
                    onCheckedChange={(checked) => handleSettingChange('email', 'enableEmails', checked)}
                  />
                  <Label htmlFor="enableEmails">Enable Email Notifications</Label>
                </div>
                
                <Separator />
                
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="welcomeEmailEnabled"
                      disabled={!settings.email.enableEmails}
                      checked={settings.email.welcomeEmailEnabled}
                      onCheckedChange={(checked) => handleSettingChange('email', 'welcomeEmailEnabled', checked)}
                    />
                    <Label htmlFor="welcomeEmailEnabled">Welcome Emails</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="matchNotificationsEnabled"
                      disabled={!settings.email.enableEmails}
                      checked={settings.email.matchNotificationsEnabled}
                      onCheckedChange={(checked) => handleSettingChange('email', 'matchNotificationsEnabled', checked)}
                    />
                    <Label htmlFor="matchNotificationsEnabled">Match Notifications</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="projectUpdatesEnabled"
                      disabled={!settings.email.enableEmails}
                      checked={settings.email.projectUpdatesEnabled}
                      onCheckedChange={(checked) => handleSettingChange('email', 'projectUpdatesEnabled', checked)}
                    />
                    <Label htmlFor="projectUpdatesEnabled">Project Updates</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="newsletterEnabled"
                      disabled={!settings.email.enableEmails}
                      checked={settings.email.newsletterEnabled}
                      onCheckedChange={(checked) => handleSettingChange('email', 'newsletterEnabled', checked)}
                    />
                    <Label htmlFor="newsletterEnabled">Newsletter</Label>
                  </div>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <Label htmlFor="emailFooter">Email Footer Text</Label>
                  <Textarea 
                    id="emailFooter"
                    disabled={!settings.email.enableEmails}
                    value={settings.email.emailFooter}
                    onChange={(e) => handleSettingChange('email', 'emailFooter', e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Security Settings */}
          <TabsContent value="security" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Configure security and authentication settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="requireEmailVerification"
                    checked={settings.security.requireEmailVerification}
                    onCheckedChange={(checked) => handleSettingChange('security', 'requireEmailVerification', checked)}
                  />
                  <Label htmlFor="requireEmailVerification">Require Email Verification</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="twoFactorAuthEnabled"
                    checked={settings.security.twoFactorAuthEnabled}
                    onCheckedChange={(checked) => handleSettingChange('security', 'twoFactorAuthEnabled', checked)}
                  />
                  <Label htmlFor="twoFactorAuthEnabled">Enable Two-Factor Authentication</Label>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="passwordMinLength">Minimum Password Length</Label>
                    <Input 
                      id="passwordMinLength" 
                      type="number"
                      min="6"
                      value={settings.security.passwordMinLength}
                      onChange={(e) => handleSettingChange('security', 'passwordMinLength', parseInt(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sessionTimeout">Session Timeout (hours)</Label>
                    <Input 
                      id="sessionTimeout" 
                      type="number"
                      min="1"
                      value={settings.security.sessionTimeout}
                      onChange={(e) => handleSettingChange('security', 'sessionTimeout', parseInt(e.target.value))}
                    />
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="ipRestriction"
                    checked={settings.security.ipRestriction}
                    onCheckedChange={(checked) => handleSettingChange('security', 'ipRestriction', checked)}
                  />
                  <Label htmlFor="ipRestriction">Enable IP Restriction</Label>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}