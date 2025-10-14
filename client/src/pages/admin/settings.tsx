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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useState, useRef, useEffect } from "react";
import { Check, Settings, Mail, Shield, Globe, Database, BellRing, FileText, Upload, RefreshCw, Download, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  // File upload refs
  const directorAgreementFileRef = useRef<HTMLInputElement>(null);
  const clientAgreementFileRef = useRef<HTMLInputElement>(null);
  
  // Get system settings from API
  const { data: systemSettings, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['/api/admin/system-settings'],
    queryFn: async () => {
      const response = await fetch('/api/admin/system-settings');
      if (!response.ok) throw new Error('Failed to load system settings');
      return response.json();
    }
  });
  
  // Get BoldSign templates from API
  const { data: templatesData, isLoading: isLoadingTemplates } = useQuery({
    queryKey: ['/api/admin/boldsign/templates'],
    queryFn: async () => {
      const response = await fetch('/api/admin/boldsign/templates');
      if (!response.ok) throw new Error('Failed to load BoldSign templates');
      return response.json();
    }
  });
  
  const boldSignTemplates = templatesData?.templates || [];
  
  // Platform settings state with defaults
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

    security: {
      requireEmailVerification: true,
      twoFactorAuthEnabled: false,
      passwordMinLength: 8,
      sessionTimeout: 24,
      ipRestriction: false
    },
    agreements: {
      directorAgreementVersion: "1.1",
      clientAgreementVersion: "1.0",
      directorAgreementTemplateId: "",
      clientAgreementTemplateId: "",
      useTemplates: true,
      defaultSignerRole: "Director",
      defaultCounterpartyRole: "Company",
      requireResigning: true,
      autoNotifyOnUpdate: true
    }
  });
  
  // Load settings from API when systemSettings data is available
  useEffect(() => {
    if (systemSettings) {
      setSettings(prev => ({
        general: {
          siteName: systemSettings.siteName ?? prev.general.siteName,
          siteDescription: systemSettings.siteDescription ?? prev.general.siteDescription,
          supportEmail: systemSettings.supportEmail ?? prev.general.supportEmail,
          maxUploadSize: prev.general.maxUploadSize,
          maintenanceMode: prev.general.maintenanceMode
        },
        matching: {
          minMatchScore: systemSettings.minMatchScore ?? prev.matching.minMatchScore,
          defaultMatchCount: systemSettings.defaultMatchCount ?? prev.matching.defaultMatchCount,
          allowCustomMatching: prev.matching.allowCustomMatching,
          prioritizeCuratorTags: prev.matching.prioritizeCuratorTags
        },
        security: {
          requireEmailVerification: systemSettings.requireEmailVerification ?? prev.security.requireEmailVerification,
          twoFactorAuthEnabled: prev.security.twoFactorAuthEnabled,
          passwordMinLength: prev.security.passwordMinLength,
          sessionTimeout: prev.security.sessionTimeout,
          ipRestriction: prev.security.ipRestriction
        },
        agreements: {
          directorAgreementVersion: systemSettings.directorAgreementVersion ?? prev.agreements.directorAgreementVersion,
          clientAgreementVersion: systemSettings.clientAgreementVersion ?? prev.agreements.clientAgreementVersion,
          directorAgreementTemplateId: systemSettings.directorAgreementTemplateId ?? prev.agreements.directorAgreementTemplateId,
          clientAgreementTemplateId: systemSettings.clientAgreementTemplateId ?? prev.agreements.clientAgreementTemplateId,
          useTemplates: systemSettings.agreementSettings?.useTemplates ?? prev.agreements.useTemplates,
          defaultSignerRole: systemSettings.agreementSettings?.defaultSignerRole ?? prev.agreements.defaultSignerRole,
          defaultCounterpartyRole: systemSettings.agreementSettings?.defaultCounterpartyRole ?? prev.agreements.defaultCounterpartyRole,
          requireResigning: prev.agreements.requireResigning,
          autoNotifyOnUpdate: prev.agreements.autoNotifyOnUpdate
        }
      }));
    }
  }, [systemSettings]);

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

  // Agreement file upload mutation
  const uploadAgreementFileMutation = useMutation({
    mutationFn: async ({ type, version, file }: { type: 'director' | 'client', version: string, file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('version', version);
      formData.append('type', type);
      
      const response = await fetch('/api/admin/agreements/upload', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload agreement file');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Agreement Uploaded",
        description: "The agreement file has been uploaded successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Update system settings mutation
  const updateSystemSettingsMutation = useMutation({
    mutationFn: async (settingsData: any) => {
      const response = await fetch('/api/admin/system-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settingsData),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update system settings');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/system-settings'] });
      toast({
        title: "Settings Updated",
        description: "System settings have been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
  
  // Handle agreement file upload
  const handleAgreementFileUpload = (type: 'director' | 'client') => {
    const fileInput = type === 'director' ? directorAgreementFileRef.current : clientAgreementFileRef.current;
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
      toast({
        title: "No File Selected",
        description: "Please select a file to upload.",
        variant: "destructive"
      });
      return;
    }
    
    const file = fileInput.files[0];
    const version = type === 'director' 
      ? settings.agreements.directorAgreementVersion 
      : settings.agreements.clientAgreementVersion;
    
    uploadAgreementFileMutation.mutate({ type, version, file });
  };
  
  // Save settings
  const saveSettings = () => {
    setIsSaving(true);
    
    // Prepare agreement settings object
    const agreementSettings = {
      useTemplates: settings.agreements.useTemplates,
      defaultSignerRole: settings.agreements.defaultSignerRole,
      defaultCounterpartyRole: settings.agreements.defaultCounterpartyRole
    };
    
    // Prepare all settings to persist to backend
    const systemSettingsToUpdate = {
      // Agreement settings (existing)
      directorAgreementVersion: settings.agreements.directorAgreementVersion,
      clientAgreementVersion: settings.agreements.clientAgreementVersion,
      directorAgreementTemplateId: settings.agreements.directorAgreementTemplateId,
      clientAgreementTemplateId: settings.agreements.clientAgreementTemplateId,
      agreementSettings: agreementSettings,
      
      // General settings (new)
      siteName: settings.general.siteName,
      siteDescription: settings.general.siteDescription,
      supportEmail: settings.general.supportEmail,
      
      // Matching settings (new)
      minMatchScore: settings.matching.minMatchScore,
      defaultMatchCount: settings.matching.defaultMatchCount,
      
      // Security settings (new - only the one we can actually use)
      requireEmailVerification: settings.security.requireEmailVerification
    };
    
    updateSystemSettingsMutation.mutate(systemSettingsToUpdate, {
      onSuccess: () => {
        setIsSaving(false);
      },
      onError: () => {
        setIsSaving(false);
      }
    });
  };

  return (
    <AdminLayout title="Platform Settings">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <p className="text-muted-foreground">
            Configure global settings for the Distinkt.co platform.
          </p>
          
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

            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
            <TabsTrigger value="agreements">
              <FileText className="h-4 w-4 mr-2" />
              Agreements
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
          
          {/* Agreements Settings */}
          <TabsContent value="agreements" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Director Agreement</CardTitle>
                <CardDescription>
                  Manage the terms and conditions for directors using the platform.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="directorAgreementVersion">Current Version</Label>
                    <Input 
                      id="directorAgreementVersion" 
                      value={settings.agreements.directorAgreementVersion}
                      onChange={(e) => handleSettingChange('agreements', 'directorAgreementVersion', e.target.value)}
                      placeholder="e.g., 1.0, 1.1, 2.0"
                    />
                    <p className="text-xs text-muted-foreground">
                      This is the active agreement version for new director signups.
                    </p>
                  </div>
                  
                  {!settings.agreements.useTemplates && (
                    <div className="space-y-2">
                      <Label htmlFor="directorAgreementFile">Upload Agreement File</Label>
                      <div className="flex items-center gap-2">
                        <Input 
                          id="directorAgreementFile"
                          type="file"
                          ref={directorAgreementFileRef}
                          accept=".txt,.html,.pdf,.md"
                        />
                        <Button 
                          onClick={() => handleAgreementFileUpload('director')}
                          variant="outline"
                          disabled={uploadAgreementFileMutation.isPending}
                          size="sm"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          {uploadAgreementFileMutation.isPending ? 'Uploading...' : 'Upload'}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Upload the agreement document for the specified version.
                      </p>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Template Integration</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Configure BoldSign template-based agreements instead of file uploads
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id="useTemplates"
                      checked={settings.agreements.useTemplates}
                      onCheckedChange={(checked) => handleSettingChange('agreements', 'useTemplates', checked)}
                    />
                    <div className="space-y-0.5">
                      <Label htmlFor="useTemplates">Use Templates</Label>
                      <p className="text-xs text-muted-foreground">
                        When enabled, agreement signatures will use BoldSign templates instead of file uploads.
                      </p>
                    </div>
                  </div>
                  
                  {settings.agreements.useTemplates && (
                    <div className="space-y-4 border p-4 rounded-md bg-muted/30">
                      <div className="space-y-2">
                        <Label htmlFor="directorAgreementTemplateId">Director Agreement Template ID</Label>
                        <Select 
                          value={settings.agreements.directorAgreementTemplateId} 
                          onValueChange={(value) => handleSettingChange('agreements', 'directorAgreementTemplateId', value)}
                        >
                          <SelectTrigger id="directorAgreementTemplateId">
                            <SelectValue placeholder={isLoadingTemplates ? "Loading templates..." : "Select a template"} />
                          </SelectTrigger>
                          <SelectContent>
                            {isLoadingTemplates ? (
                              <SelectItem value="loading" disabled>Loading...</SelectItem>
                            ) : boldSignTemplates.length === 0 ? (
                              <SelectItem value="no-templates" disabled>No templates found</SelectItem>
                            ) : (
                              boldSignTemplates.map((template: any) => (
                                <SelectItem key={template.id} value={template.documentId}>
                                  {template.name}
                                  {template.suggestedRole && ` (${template.suggestedRole})`}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Select a template from your BoldSign account. {boldSignTemplates.length > 0 && `(${boldSignTemplates.length} templates available)`}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="defaultSignerRole">Default Signer Role</Label>
                          <Input 
                            id="defaultSignerRole" 
                            value={settings.agreements.defaultSignerRole}
                            onChange={(e) => handleSettingChange('agreements', 'defaultSignerRole', e.target.value)}
                            placeholder="e.g., Director"
                          />
                          <p className="text-xs text-muted-foreground">
                            The role name for the primary signer in your template.
                          </p>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="defaultCounterpartyRole">Default Counterparty Role</Label>
                          <Input 
                            id="defaultCounterpartyRole" 
                            value={settings.agreements.defaultCounterpartyRole}
                            onChange={(e) => handleSettingChange('agreements', 'defaultCounterpartyRole', e.target.value)}
                            placeholder="e.g., Company"
                          />
                          <p className="text-xs text-muted-foreground">
                            The role name for the company representative in your template.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                <Separator />
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="requireResigning"
                    checked={settings.agreements.requireResigning}
                    onCheckedChange={(checked) => handleSettingChange('agreements', 'requireResigning', checked)}
                  />
                  <div className="space-y-0.5">
                    <Label htmlFor="requireResigning">Require Resigning</Label>
                    <p className="text-xs text-muted-foreground">
                      When enabled, directors will be required to re-sign when agreement versions change.
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="autoNotifyOnUpdate"
                    checked={settings.agreements.autoNotifyOnUpdate}
                    onCheckedChange={(checked) => handleSettingChange('agreements', 'autoNotifyOnUpdate', checked)}
                  />
                  <div className="space-y-0.5">
                    <Label htmlFor="autoNotifyOnUpdate">Auto-Notify on Updates</Label>
                    <p className="text-xs text-muted-foreground">
                      Automatically notify directors when a new agreement version is released.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Client Agreement</CardTitle>
                <CardDescription>
                  Manage the terms and conditions for clients using the platform.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientAgreementVersion">Current Version</Label>
                    <Input 
                      id="clientAgreementVersion" 
                      value={settings.agreements.clientAgreementVersion}
                      onChange={(e) => handleSettingChange('agreements', 'clientAgreementVersion', e.target.value)}
                      placeholder="e.g., 1.0, 1.1, 2.0"
                    />
                    <p className="text-xs text-muted-foreground">
                      This is the active agreement version for new client signups.
                    </p>
                  </div>
                  
                  {!settings.agreements.useTemplates && (
                    <div className="space-y-2">
                      <Label htmlFor="clientAgreementFile">Upload Agreement File</Label>
                      <div className="flex items-center gap-2">
                        <Input 
                          id="clientAgreementFile"
                          type="file"
                          ref={clientAgreementFileRef}
                          accept=".txt,.html,.pdf,.md"
                        />
                        <Button 
                          onClick={() => handleAgreementFileUpload('client')}
                          variant="outline"
                          disabled={uploadAgreementFileMutation.isPending}
                          size="sm"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          {uploadAgreementFileMutation.isPending ? 'Uploading...' : 'Upload'}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Upload the agreement document for the specified version.
                      </p>
                    </div>
                  )}
                </div>
                
                {settings.agreements.useTemplates && (
                  <div className="space-y-4 border p-4 rounded-md bg-muted/30">
                    <div className="space-y-2">
                      <Label htmlFor="clientAgreementTemplateId">Client Agreement Template ID</Label>
                      <Select 
                        value={settings.agreements.clientAgreementTemplateId} 
                        onValueChange={(value) => handleSettingChange('agreements', 'clientAgreementTemplateId', value)}
                      >
                        <SelectTrigger id="clientAgreementTemplateId">
                          <SelectValue placeholder={isLoadingTemplates ? "Loading templates..." : "Select a template"} />
                        </SelectTrigger>
                        <SelectContent>
                          {isLoadingTemplates ? (
                            <SelectItem value="loading" disabled>Loading...</SelectItem>
                          ) : boldSignTemplates.length === 0 ? (
                            <SelectItem value="no-templates" disabled>No templates found</SelectItem>
                          ) : (
                            boldSignTemplates.map((template: any) => (
                              <SelectItem key={template.id} value={template.documentId}>
                                {template.name}
                                {template.suggestedRole && ` (${template.suggestedRole})`}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Select a template from your BoldSign account for client agreements.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Signature History</CardTitle>
                <CardDescription>
                  View and download all completed agreements signed through BoldSign.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SignedAgreementsSection />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}

// Signed Agreements Section Component
function SignedAgreementsSection() {
  const { toast } = useToast();

  // Fetch signed agreements from BoldSign API
  const { data: signedAgreementsData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/admin/agreements/signed'],
    queryFn: async () => {
      const response = await fetch('/api/admin/agreements/signed?pageSize=100');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to load signed agreements');
      }
      return response.json();
    },
    retry: 1
  });

  // Show error message if query failed
  if (error) {
    toast({
      title: "Error Loading Signed Agreements",
      description: error instanceof Error ? error.message : "Failed to fetch from BoldSign API",
      variant: "destructive"
    });
  }

  const signedAgreements = signedAgreementsData?.agreements || [];
  const pageDetails = signedAgreementsData?.pageDetails;

  // Handle download of signed PDF
  const handleDownloadSignedPDF = async (documentId: string, title: string) => {
    try {
      const response = await fetch(`/api/admin/agreements/signed/${documentId}/download`);
      if (!response.ok) throw new Error('Failed to download signed document');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${title.replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Download Started",
        description: "The signed agreement PDF is being downloaded.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : signedAgreements.length > 0 ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">All Signed Agreements</h3>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Total: <span className="font-semibold text-primary">{pageDetails?.totalRecordsCount || signedAgreements.length}</span>
              </span>
              <Button 
                variant="outline" 
                onClick={() => refetch()}
                size="sm"
                className="h-8"
              >
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Refresh
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Agreement Title</th>
                  <th className="text-left py-3 px-4">Signer</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-left py-3 px-4">Date Signed</th>
                  <th className="text-left py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {signedAgreements.map((agreement: any) => {
                  const signedDate = agreement.activityDate 
                    ? new Date(agreement.activityDate * 1000).toLocaleDateString("en-US", {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : 'N/A';

                  // Get first signer details
                  const firstSigner = agreement.signerDetails && agreement.signerDetails.length > 0 
                    ? agreement.signerDetails[0] 
                    : null;

                  return (
                    <tr key={agreement.documentId} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium">{agreement.messageTitle || 'Untitled Agreement'}</td>
                      <td className="py-3 px-4">
                        {firstSigner ? (
                          <div className="flex flex-col">
                            <span className="font-medium">{firstSigner.signerName}</span>
                            <span className="text-xs text-muted-foreground">{firstSigner.signerEmail}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">No signer info</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          <span className="h-1.5 w-1.5 rounded-full bg-green-800"></span>
                          {agreement.status || 'Completed'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm">
                        {signedDate}
                      </td>
                      <td className="py-3 px-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadSignedPDF(agreement.documentId, agreement.messageTitle)}
                          data-testid={`download-signed-agreement-${agreement.documentId}`}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download PDF
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">All Signed Agreements</h3>
            <Button 
              variant="outline" 
              onClick={() => refetch()}
              size="sm"
              className="h-8"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Refresh
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4">Agreement Title</th>
                  <th className="text-left py-3 px-4">Signer</th>
                  <th className="text-left py-3 px-4">Status</th>
                  <th className="text-left py-3 px-4">Date Signed</th>
                  <th className="text-left py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={5} className="text-center py-8">
                    <p className="text-muted-foreground">No signed agreements found.</p>
                    <p className="text-sm text-muted-foreground mt-1">Signed agreements will appear here once completed in BoldSign.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}