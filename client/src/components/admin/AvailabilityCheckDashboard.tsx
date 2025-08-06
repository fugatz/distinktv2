import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Send,
  Eye,
  MousePointer,
  MessageSquare,
  TrendingUp,
  Filter,
  RefreshCw,
  Settings,
  Download,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DashboardData {
  overview: {
    totalSent: number;
    totalOpened: number;
    totalClicked: number;
    totalResponded: number;
    responseRate: number;
    openRate: number;
    clickRate: number;
  };
  checks: AvailabilityCheck[];
  analytics: {
    declineReasons: Array<{ reason: string; count: number; percentage: number }>;
    responseTimeDistribution: Array<{ timeRange: string; count: number }>;
    rateAcceptance: { accepted: number; declined: number; pending: number };
    locationIssues: number;
    legalIssues: number;
  };
  emailPerformance: {
    sequenceStats: Array<{
      step: number;
      name: string;
      sent: number;
      opened: number;
      clicked: number;
      responded: number;
    }>;
  };
}

interface AvailabilityCheck {
  id: number;
  projectId: number;
  directorId: number;
  status: string;
  interestedStatus: string;
  requestSentAt: string;
  responseReceivedAt?: string;
  emailSent: boolean;
  emailOpenedAt?: string;
  emailClickedAt?: string;
  notificationOpens: number;
  notificationClicks: number;
  proposedDayRate?: number;
  rateAccepted?: boolean;
  declineReason?: string;
  declineReasonDetails?: string;
  director: {
    id: number;
    name: string;
    email: string;
    location: string;
  };
}

interface AvailabilityCheckDashboardProps {
  projectId?: number;
}

const AvailabilityCheckDashboard: React.FC<AvailabilityCheckDashboardProps> = ({ projectId }) => {
  const { toast } = useToast();
  const [selectedChecks, setSelectedChecks] = useState<number[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('overview');

  // Determine the correct endpoint based on whether projectId is provided
  const endpoint = projectId 
    ? `/api/admin/projects/${projectId}/availability-dashboard`
    : '/api/admin/availability-dashboard';

  // Fetch dashboard data
  const { data: dashboardData, isLoading, refetch } = useQuery<DashboardData>({
    queryKey: [endpoint],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const refreshMutation = useMutation({
    mutationFn: async () => {
      await queryClient.invalidateQueries({ 
        queryKey: [endpoint] 
      });
    },
    onSuccess: () => {
      toast({
        title: "Data refreshed",
        description: "Dashboard data has been updated"
      });
    }
  });

  const bulkActionMutation = useMutation({
    mutationFn: async ({ checkIds, action }: { checkIds: number[], action: string }) => {
      const response = await fetch('/api/admin/availability-checks/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIds, action })
      });
      if (!response.ok) throw new Error('Bulk action failed');
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Bulk action completed",
        description: `${data.action} applied to ${data.processed} checks`
      });
      setSelectedChecks([]);
      refetch();
    }
  });

  const handleBulkAction = (action: string) => {
    if (selectedChecks.length === 0) return;
    bulkActionMutation.mutate({ checkIds: selectedChecks, action });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedChecks(filteredChecks.map(c => c.id));
    } else {
      setSelectedChecks([]);
    }
  };

  const handleSelectCheck = (checkId: number, checked: boolean) => {
    if (checked) {
      setSelectedChecks([...selectedChecks, checkId]);
    } else {
      setSelectedChecks(selectedChecks.filter(id => id !== checkId));
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No data available</h3>
          <p className="text-gray-500">Unable to load availability check data.</p>
        </div>
      </div>
    );
  }

  const filteredChecks = dashboardData.checks.filter(check => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'no_response') return check.interestedStatus === 'no_response';
    if (filterStatus === 'interested') return check.interestedStatus === 'interested';
    if (filterStatus === 'not_interested') return check.interestedStatus === 'not_interested';
    return true;
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold">Availability Dashboard</h2>
          <Badge variant="outline">
            {dashboardData.checks.length} total checks
          </Badge>
        </div>
        
        <div className="flex items-center gap-2">
          {selectedChecks.length > 0 && (
            <div className="flex items-center gap-2 mr-4">
              <span className="text-sm text-gray-600">
                {selectedChecks.length} selected
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkAction('resend')}
                disabled={bulkActionMutation.isPending}
              >
                <Send className="w-4 h-4 mr-1" />
                Resend
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkAction('cancel')}
                disabled={bulkActionMutation.isPending}
              >
                Cancel
              </Button>
            </div>
          )}
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Dashboard Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="email">Email Performance</TabsTrigger>
          <TabsTrigger value="configuration">Configuration</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <Send className="h-8 w-8 text-blue-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Sent</p>
                    <p className="text-2xl font-bold">{dashboardData.overview.totalSent}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <Eye className="h-8 w-8 text-green-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Opened</p>
                    <p className="text-2xl font-bold">{dashboardData.overview.totalOpened}</p>
                    <p className="text-xs text-gray-500">{dashboardData.overview.openRate}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <MousePointer className="h-8 w-8 text-purple-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Clicked</p>
                    <p className="text-2xl font-bold">{dashboardData.overview.totalClicked}</p>
                    <p className="text-xs text-gray-500">{dashboardData.overview.clickRate}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <MessageSquare className="h-8 w-8 text-orange-500" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Responded</p>
                    <p className="text-2xl font-bold">{dashboardData.overview.totalResponded}</p>
                    <p className="text-xs text-gray-500">{dashboardData.overview.responseRate}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Response Funnel */}
          <Card>
            <CardHeader>
              <CardTitle>Response Funnel</CardTitle>
              <CardDescription>Progression from emails sent to responses received</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Sent</span>
                  <span className="text-sm text-gray-600">{dashboardData.overview.totalSent}</span>
                </div>
                <Progress value={100} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Opened</span>
                  <span className="text-sm text-gray-600">{dashboardData.overview.totalOpened}</span>
                </div>
                <Progress value={dashboardData.overview.openRate} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Clicked</span>
                  <span className="text-sm text-gray-600">{dashboardData.overview.totalClicked}</span>
                </div>
                <Progress value={dashboardData.overview.clickRate} className="h-2" />
                
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Responded</span>
                  <span className="text-sm text-gray-600">{dashboardData.overview.totalResponded}</span>
                </div>
                <Progress value={dashboardData.overview.responseRate} className="h-2" />
              </div>
            </CardContent>
          </Card>

          {/* Checks Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Availability Checks</CardTitle>
                  <CardDescription>Manage individual availability checks</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="no_response">No Response</option>
                    <option value="interested">Interested</option>
                    <option value="not_interested">Not Interested</option>
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedChecks.length === filteredChecks.length && filteredChecks.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Talent</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Email Tracking</TableHead>
                    <TableHead>Rate</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Response</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredChecks.map((check) => (
                    <TableRow key={check.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedChecks.includes(check.id)}
                          onCheckedChange={(checked) => handleSelectCheck(check.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{check.director.name}</div>
                          <div className="text-sm text-gray-500">{check.director.email}</div>
                          <div className="text-xs text-gray-400">{check.director.location}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          check.interestedStatus === 'interested' ? 'default' :
                          check.interestedStatus === 'not_interested' ? 'destructive' : 
                          'secondary'
                        }>
                          {check.interestedStatus.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-xs">
                          {check.emailOpenedAt && (
                            <Badge variant="outline" className="text-green-600">
                              <Eye className="w-3 h-3 mr-1" />
                              {check.notificationOpens}
                            </Badge>
                          )}
                          {check.emailClickedAt && (
                            <Badge variant="outline" className="text-blue-600">
                              <MousePointer className="w-3 h-3 mr-1" />
                              {check.notificationClicks}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {check.proposedDayRate ? (
                          <div>
                            <span className="font-medium">${check.proposedDayRate}/day</span>
                            {check.rateAccepted !== undefined && (
                              <Badge 
                                variant={check.rateAccepted ? 'default' : 'destructive'}
                                className="ml-2 text-xs"
                              >
                                {check.rateAccepted ? 'Accepted' : 'Declined'}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400">Not set</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {check.requestSentAt ? 
                          new Date(check.requestSentAt).toLocaleDateString() : 
                          'Not sent'
                        }
                      </TableCell>
                      <TableCell className="text-sm">
                        {check.responseReceivedAt ? 
                          new Date(check.responseReceivedAt).toLocaleDateString() : 
                          'No response'
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Decline Reasons</CardTitle>
                <CardDescription>Why talent declined opportunities</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {dashboardData.analytics.declineReasons.map((reason, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{reason.reason.replace('_', ' ')}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-500 h-2 rounded-full" 
                            style={{ width: `${reason.percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 w-12">{reason.count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Rate Acceptance</CardTitle>
                <CardDescription>How talent responded to proposed rates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-600">Accepted</span>
                    <span className="font-medium">{dashboardData.analytics.rateAcceptance.accepted}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-red-600">Declined</span>
                    <span className="font-medium">{dashboardData.analytics.rateAcceptance.declined}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="font-medium">{dashboardData.analytics.rateAcceptance.pending}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Email Performance Tab */}
        <TabsContent value="email" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Email Sequence Performance</CardTitle>
              <CardDescription>Performance of each email in the sequence</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Step</TableHead>
                    <TableHead>Email Type</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Opened</TableHead>
                    <TableHead>Clicked</TableHead>
                    <TableHead>Responded</TableHead>
                    <TableHead>Response Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dashboardData.emailPerformance.sequenceStats.map((stat) => (
                    <TableRow key={stat.step}>
                      <TableCell>{stat.step}</TableCell>
                      <TableCell className="font-medium">{stat.name}</TableCell>
                      <TableCell>{stat.sent}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{stat.opened}</span>
                          <span className="text-xs text-gray-500">
                            ({stat.sent > 0 ? Math.round((stat.opened / stat.sent) * 100) : 0}%)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{stat.clicked}</span>
                          <span className="text-xs text-gray-500">
                            ({stat.opened > 0 ? Math.round((stat.clicked / stat.opened) * 100) : 0}%)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{stat.responded}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {stat.sent > 0 ? Math.round((stat.responded / stat.sent) * 100) : 0}%
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configuration Tab */}
        <TabsContent value="configuration" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dashboard Configuration</CardTitle>
              <CardDescription>Configure availability check settings</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                Configuration panel coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AvailabilityCheckDashboard;