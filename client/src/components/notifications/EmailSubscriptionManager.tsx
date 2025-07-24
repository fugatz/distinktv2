import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Mail, Check, X, Plus, Trash2 } from 'lucide-react';
import { useOneSignal } from '@/hooks/useOneSignal';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';

interface EmailSubscriptionManagerProps {
  className?: string;
}

/**
 * Email Subscription Manager Component
 * Implements checklist items: UI/UX considerations, email preference center, subscription management
 */
export function EmailSubscriptionManager({ className }: EmailSubscriptionManagerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const {
    initialized,
    userState,
    loading,
    error,
    addEmailSubscription,
    removeEmailSubscription,
    requestPushPermission,
    refreshUserState
  } = useOneSignal();

  const [newEmail, setNewEmail] = useState('');
  const [emailList, setEmailList] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Load user's current email from auth
  useEffect(() => {
    if (user?.email && !emailList.includes(user.email)) {
      setEmailList([user.email]);
    }
  }, [user?.email, emailList]);

  /**
   * Add new email subscription
   */
  const handleAddEmail = async () => {
    if (!newEmail || !newEmail.includes('@')) {
      toast({
        title: 'Invalid Email',
        description: 'Please enter a valid email address',
        variant: 'destructive'
      });
      return;
    }

    if (emailList.includes(newEmail)) {
      toast({
        title: 'Email Already Added',
        description: 'This email is already in your subscription list',
        variant: 'destructive'
      });
      return;
    }

    setActionLoading('add');
    
    try {
      const success = await addEmailSubscription(newEmail);
      
      if (success) {
        setEmailList(prev => [...prev, newEmail]);
        setNewEmail('');
        toast({
          title: 'Email Added',
          description: `${newEmail} has been added to your notification preferences`,
        });
      } else {
        throw new Error('Failed to add email subscription');
      }
    } catch (error) {
      toast({
        title: 'Subscription Failed',
        description: error instanceof Error ? error.message : 'Failed to add email subscription',
        variant: 'destructive'
      });
    } finally {
      setActionLoading(null);
    }
  };

  /**
   * Remove email subscription
   */
  const handleRemoveEmail = async (email: string) => {
    setActionLoading(email);
    
    try {
      const success = await removeEmailSubscription(email);
      
      if (success) {
        setEmailList(prev => prev.filter(e => e !== email));
        toast({
          title: 'Email Removed',
          description: `${email} has been removed from your notification preferences`,
        });
      } else {
        throw new Error('Failed to remove email subscription');
      }
    } catch (error) {
      toast({
        title: 'Removal Failed',
        description: error instanceof Error ? error.message : 'Failed to remove email subscription',
        variant: 'destructive'
      });
    } finally {
      setActionLoading(null);
    }
  };

  /**
   * Enable push notifications
   */
  const handleEnablePush = async () => {
    setActionLoading('push');
    
    try {
      const success = await requestPushPermission();
      
      if (success) {
        toast({
          title: 'Push Notifications Enabled',
          description: 'You will now receive push notifications for important updates',
        });
        await refreshUserState();
      } else {
        toast({
          title: 'Permission Denied',
          description: 'Push notification permission was denied. You can enable it in your browser settings.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      toast({
        title: 'Push Setup Failed',
        description: error instanceof Error ? error.message : 'Failed to setup push notifications',
        variant: 'destructive'
      });
    } finally {
      setActionLoading(null);
    }
  };

  if (!initialized) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Setting up notification preferences...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Email Notifications
        </CardTitle>
        <CardDescription>
          Manage your email subscriptions and notification preferences
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Error Display */}
        {error && (
          <Alert variant="destructive">
            <X className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Subscription Status */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Subscription Status</Label>
          <div className="flex items-center gap-2">
            <Badge variant={userState?.emailSubscription ? 'default' : 'secondary'}>
              {userState?.emailSubscription ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Email Enabled
                </>
              ) : (
                <>
                  <X className="h-3 w-3 mr-1" />
                  Email Disabled
                </>
              )}
            </Badge>
            <Badge variant={userState?.pushSubscription ? 'default' : 'secondary'}>
              {userState?.pushSubscription ? (
                <>
                  <Check className="h-3 w-3 mr-1" />
                  Push Enabled
                </>
              ) : (
                <>
                  <X className="h-3 w-3 mr-1" />
                  Push Disabled
                </>
              )}
            </Badge>
          </div>
        </div>

        {/* Current Email Subscriptions */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Email Addresses</Label>
          {emailList.length > 0 ? (
            <div className="space-y-2">
              {emailList.map(email => (
                <div key={email} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{email}</span>
                    {email === user?.email && (
                      <Badge variant="outline" className="text-xs">Primary</Badge>
                    )}
                  </div>
                  {email !== user?.email && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveEmail(email)}
                      disabled={actionLoading === email}
                    >
                      {actionLoading === email ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              No email addresses configured
            </div>
          )}
        </div>

        {/* Add New Email */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Add Email Address</Label>
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Enter email address"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddEmail()}
            />
            <Button 
              onClick={handleAddEmail}
              disabled={!newEmail || actionLoading === 'add'}
            >
              {actionLoading === 'add' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Push Notifications */}
        {!userState?.pushSubscription && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Push Notifications</Label>
                <p className="text-xs text-muted-foreground mt-1">
                  Get instant notifications for important updates
                </p>
              </div>
              <Button
                variant="outline"
                onClick={handleEnablePush}
                disabled={actionLoading === 'push'}
              >
                {actionLoading === 'push' ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Enable Push
              </Button>
            </div>
          </div>
        )}

        {/* OneSignal Debug Info (for development) */}
        {process.env.NODE_ENV === 'development' && userState && (
          <div className="space-y-2 p-3 bg-muted rounded-lg">
            <Label className="text-xs font-medium">Debug Info</Label>
            <div className="text-xs space-y-1">
              <div>OneSignal ID: {userState.onesignalId || 'Not set'}</div>
              <div>External ID: {userState.externalUserId || 'Not set'}</div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}