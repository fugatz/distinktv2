import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Bell, Send, User, Settings, Mail, Users, AlertTriangle } from 'lucide-react';

export default function NotificationTest() {
  const [testMessage, setTestMessage] = useState({
    title: 'Test Notification',
    message: 'This is a test notification from Distinkt.co',
    url: ''
  });
  const [playerId, setPlayerId] = useState('');
  const [externalId, setExternalId] = useState('');
  
  // Availability check test data
  const [availabilityTest, setAvailabilityTest] = useState({
    projectId: 87,
    projectTitle: 'Test Project - Commercial Campaign',
    talentUserId: 2,
    talentName: 'Test Director',
    talentType: 'director',
    clientName: 'Test Client',
    shootDate: '2025-02-15',
    budget: '$10,000 - $25,000',
    location: 'Los Angeles, CA',
    urgency: 'normal'
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query OneSignal status
  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ['/api/notifications/status'],
    queryFn: () => apiRequest('GET', '/api/notifications/status')
  });

  // Send test notification mutation
  const sendTestMutation = useMutation({
    mutationFn: (payload: any) => apiRequest('POST', '/api/notifications/test', payload),
    onSuccess: (result) => {
      toast({
        title: 'Test Notification Sent',
        description: `Notification sent to ${result.recipients} devices`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/status'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Send',
        description: error.message || 'Failed to send test notification',
        variant: 'destructive'
      });
    }
  });

  // Add player ID mutation
  const addPlayerMutation = useMutation({
    mutationFn: (playerId: string) => apiRequest('POST', '/api/notifications/player', { playerId }),
    onSuccess: () => {
      toast({
        title: 'Player ID Added',
        description: 'OneSignal player ID added successfully',
      });
      setPlayerId('');
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/status'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Add Player ID',
        description: error.message || 'Failed to add player ID',
        variant: 'destructive'
      });
    }
  });

  // Set external ID mutation
  const setExternalIdMutation = useMutation({
    mutationFn: (externalId: string) => apiRequest('POST', '/api/notifications/external-id', { externalId }),
    onSuccess: () => {
      toast({
        title: 'External ID Set',
        description: 'OneSignal external ID set successfully',
      });
      setExternalId('');
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/status'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Set External ID',
        description: error.message || 'Failed to set external ID',
        variant: 'destructive'
      });
    }
  });

  // Send availability check mutation
  const sendAvailabilityMutation = useMutation({
    mutationFn: (payload: any) => apiRequest('POST', '/api/notifications/availability-check', payload),
    onSuccess: (result) => {
      toast({
        title: 'Availability Check Sent',
        description: `Notification sent to ${availabilityTest.talentName}. Push: ${result.pushSent}, Email: ${result.emailSent}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Failed to Send Availability Check',
        description: error.message || 'Failed to send availability check notification',
        variant: 'destructive'
      });
    }
  });

  const handleSendTest = () => {
    sendTestMutation.mutate(testMessage);
  };

  const handleAddPlayer = () => {
    if (playerId.trim()) {
      addPlayerMutation.mutate(playerId.trim());
    }
  };

  const handleSetExternalId = () => {
    if (externalId.trim()) {
      setExternalIdMutation.mutate(externalId.trim());
    }
  };

  const handleSendAvailabilityCheck = () => {
    sendAvailabilityMutation.mutate(availabilityTest);
  };

  if (statusLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center space-x-2">
          <Bell className="h-5 w-5 animate-spin" />
          <span>Loading OneSignal status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center space-x-2">
        <Bell className="h-6 w-6" />
        <h1 className="text-2xl font-bold">OneSignal Notification Testing</h1>
      </div>

      {/* OneSignal Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>OneSignal Status</span>
          </CardTitle>
          <CardDescription>
            Current OneSignal subscription status for your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {status?.playerIdsCount || 0}
              </div>
              <div className="text-sm text-gray-600">Player IDs</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Badge variant={status?.hasExternalId ? 'default' : 'secondary'}>
                {status?.hasExternalId ? 'Set' : 'Not Set'}
              </Badge>
              <div className="text-sm text-gray-600 mt-1">External ID</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Badge variant={status?.pushOptInStatus === 'opted_in' ? 'default' : 'secondary'}>
                {status?.pushOptInStatus || 'Unknown'}
              </Badge>
              <div className="text-sm text-gray-600 mt-1">Opt-in Status</div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <Badge variant={status?.canReceiveNotifications ? 'default' : 'destructive'}>
                {status?.canReceiveNotifications ? 'Ready' : 'Not Ready'}
              </Badge>
              <div className="text-sm text-gray-600 mt-1">Can Receive</div>
            </div>
          </div>

          {!status?.canReceiveNotifications && (
            <Alert>
              <Bell className="h-4 w-4" />
              <AlertDescription>
                You need to add a player ID or external ID to receive push notifications.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Test Notification Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Send className="h-5 w-5" />
            <span>Send Test Notification</span>
          </CardTitle>
          <CardDescription>
            Send a test push notification to your devices
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={testMessage.title}
                onChange={(e) => setTestMessage(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Notification title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">URL (optional)</Label>
              <Input
                id="url"
                value={testMessage.url}
                onChange={(e) => setTestMessage(prev => ({ ...prev, url: e.target.value }))}
                placeholder="https://example.com"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Input
              id="message"
              value={testMessage.message}
              onChange={(e) => setTestMessage(prev => ({ ...prev, message: e.target.value }))}
              placeholder="Notification message"
            />
          </div>
          <Button 
            onClick={handleSendTest} 
            disabled={sendTestMutation.isPending || !status?.canReceiveNotifications}
            className="w-full"
          >
            {sendTestMutation.isPending ? 'Sending...' : 'Send Test Notification'}
          </Button>
        </CardContent>
      </Card>

      {/* OneSignal Configuration Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>OneSignal Configuration</span>
          </CardTitle>
          <CardDescription>
            Configure your OneSignal player ID and external ID
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="playerId">Player ID</Label>
            <div className="flex space-x-2">
              <Input
                id="playerId"
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                placeholder="OneSignal Player ID"
              />
              <Button 
                onClick={handleAddPlayer}
                disabled={addPlayerMutation.isPending || !playerId.trim()}
              >
                {addPlayerMutation.isPending ? 'Adding...' : 'Add'}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="externalId">External ID</Label>
            <div className="flex space-x-2">
              <Input
                id="externalId"
                value={externalId}
                onChange={(e) => setExternalId(e.target.value)}
                placeholder="Custom External ID"
              />
              <Button 
                onClick={handleSetExternalId}
                disabled={setExternalIdMutation.isPending || !externalId.trim()}
              >
                {setExternalIdMutation.isPending ? 'Setting...' : 'Set'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Availability Check Testing Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <span>Test Availability Check Notification</span>
          </CardTitle>
          <CardDescription>
            Test the complete multi-channel availability check system (OneSignal + Email)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="projectTitle">Project Title</Label>
              <Input
                id="projectTitle"
                value={availabilityTest.projectTitle}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, projectTitle: e.target.value }))}
                placeholder="Project name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="talentName">Talent Name</Label>
              <Input
                id="talentName"
                value={availabilityTest.talentName}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, talentName: e.target.value }))}
                placeholder="Director/Photographer name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="talentType">Talent Type</Label>
              <Select 
                value={availabilityTest.talentType} 
                onValueChange={(value) => setAvailabilityTest(prev => ({ ...prev, talentType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select talent type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="director">Director</SelectItem>
                  <SelectItem value="photographer">Photographer</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="creator">Creator</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientName">Client Name</Label>
              <Input
                id="clientName"
                value={availabilityTest.clientName}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, clientName: e.target.value }))}
                placeholder="Client company"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shootDate">Shoot Date</Label>
              <Input
                id="shootDate"
                value={availabilityTest.shootDate}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, shootDate: e.target.value }))}
                placeholder="2025-02-15"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="budget">Budget Range</Label>
              <Input
                id="budget"
                value={availabilityTest.budget}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, budget: e.target.value }))}
                placeholder="$10,000 - $25,000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={availabilityTest.location}
                onChange={(e) => setAvailabilityTest(prev => ({ ...prev, location: e.target.value }))}
                placeholder="Los Angeles, CA"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="urgency">Urgency Level</Label>
              <Select 
                value={availabilityTest.urgency} 
                onValueChange={(value) => setAvailabilityTest(prev => ({ ...prev, urgency: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select urgency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="asap">ASAP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This will send a real availability check notification via OneSignal push notification and email. 
              Make sure the talent user ID ({availabilityTest.talentUserId}) exists in your database.
            </AlertDescription>
          </Alert>

          <Button 
            onClick={handleSendAvailabilityCheck} 
            disabled={sendAvailabilityMutation.isPending}
            className="w-full"
          >
            {sendAvailabilityMutation.isPending ? 'Sending Availability Check...' : 'Send Availability Check Notification'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}