import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { AlertTriangle, CheckCircle, Clock, Mail, Users, TrendingUp, Settings, RefreshCw } from 'lucide-react';

interface AvailabilityCheck {
  id: number;
  projectId: number;
  talentType: string;
  status: string;
  emailsSent: number;
  responsesReceived: number;
  scheduledAt: string;
  completedAt?: string;
  createdAt: string;
  projectBrief?: string;
  targetFilters?: any;
}

interface DashboardData {
  totalChecks: number;
  activeChecks: number;
  completedChecks: number;
  totalEmailsSent: number;
  totalResponses: number;
  responseRate: number;
  recentChecks: AvailabilityCheck[];
}

interface TalentPool {
  id: number;
  name: string;
  email: string;
  role: string;
  location?: string;
  available: boolean;
  lastChecked?: string;
}

export default function AdminAvailabilityChecks() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState('overview');

  // Fetch dashboard data
  const { data: dashboardData, isLoading: isDashboardLoading } = useQuery({
    queryKey: ['/api/admin/availability-checks/dashboard'],
    queryFn: async () => {
      const response = await fetch('/api/admin/availability-checks/dashboard', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch dashboard data');
      return response.json() as Promise<DashboardData>;
    }
  });

  // Fetch availability checks
  const { data: checks, isLoading: isChecksLoading } = useQuery({
    queryKey: ['/api/admin/availability-checks'],
    queryFn: async () => {
      const response = await fetch('/api/admin/availability-checks', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch availability checks');
      return response.json() as Promise<AvailabilityCheck[]>;
    }
  });

  // Fetch available talent
  const { data: talentPool, isLoading: isTalentLoading } = useQuery({
    queryKey: ['/api/admin/availability-checks/talent'],
    queryFn: async () => {
      const response = await fetch('/api/admin/availability-checks/talent', {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Failed to fetch talent pool');
      return response.json() as Promise<TalentPool[]>;
    }
  });

  // Create availability check mutation
  const createCheckMutation = useMutation({
    mutationFn: async (data: { projectId: number; talentType: string; filters?: any }) => {
      const response = await fetch('/api/admin/availability-checks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Failed to create availability check');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/availability-checks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/availability-checks/dashboard'] });
      toast({ title: 'Success', description: 'Availability check created successfully' });
    },
    onError: (error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: 'outline' as const, icon: Clock, color: 'text-yellow-600' },
      active: { variant: 'default' as const, icon: RefreshCw, color: 'text-blue-600' },
      completed: { variant: 'outline' as const, icon: CheckCircle, color: 'text-green-600' },
      failed: { variant: 'destructive' as const, icon: AlertTriangle, color: 'text-red-600' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className={`h-3 w-3 ${config.color}`} />
        {status}
      </Badge>
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Availability Check Management</h1>
          <p className="text-muted-foreground">Monitor and manage talent availability checks</p>
        </div>
        <Button
          onClick={() => queryClient.invalidateQueries()}
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="checks">Checks</TabsTrigger>
          <TabsTrigger value="talent">Talent Pool</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {isDashboardLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Checks</p>
                      <p className="text-2xl font-bold">{dashboardData?.totalChecks || 0}</p>
                    </div>
                    <Users className="h-8 w-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Active Checks</p>
                      <p className="text-2xl font-bold">{dashboardData?.activeChecks || 0}</p>
                    </div>
                    <Clock className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Emails Sent</p>
                      <p className="text-2xl font-bold">{dashboardData?.totalEmailsSent || 0}</p>
                    </div>
                    <Mail className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Response Rate</p>
                      <p className="text-2xl font-bold">{dashboardData?.responseRate ? `${dashboardData.responseRate.toFixed(1)}%` : '0%'}</p>
                    </div>
                    <TrendingUp className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Recent Availability Checks</CardTitle>
              <CardDescription>Latest talent availability checks</CardDescription>
            </CardHeader>
            <CardContent>
              {isDashboardLoading || isChecksLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="animate-pulse flex space-x-4">
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Project ID</TableHead>
                      <TableHead>Talent Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Response Rate</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboardData?.recentChecks?.slice(0, 5).map((check) => (
                      <TableRow key={check.id}>
                        <TableCell>#{check.projectId}</TableCell>
                        <TableCell className="capitalize">{check.talentType}</TableCell>
                        <TableCell>{getStatusBadge(check.status)}</TableCell>
                        <TableCell>
                          {check.emailsSent > 0 
                            ? `${Math.round((check.responsesReceived / check.emailsSent) * 100)}%`
                            : '0%'
                          }
                        </TableCell>
                        <TableCell>{formatDate(check.createdAt)}</TableCell>
                      </TableRow>
                    )) || (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          No availability checks found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checks" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>All Availability Checks</CardTitle>
              <CardDescription>Complete list of talent availability checks</CardDescription>
            </CardHeader>
            <CardContent>
              {isChecksLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="animate-pulse flex space-x-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Talent Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Emails Sent</TableHead>
                      <TableHead>Responses</TableHead>
                      <TableHead>Scheduled</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {checks?.map((check) => (
                      <TableRow key={check.id}>
                        <TableCell>#{check.id}</TableCell>
                        <TableCell>#{check.projectId}</TableCell>
                        <TableCell className="capitalize">{check.talentType}</TableCell>
                        <TableCell>{getStatusBadge(check.status)}</TableCell>
                        <TableCell>{check.emailsSent}</TableCell>
                        <TableCell>{check.responsesReceived}</TableCell>
                        <TableCell>{formatDate(check.scheduledAt)}</TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    )) || (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground">
                          No availability checks found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="talent" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Available Talent Pool</CardTitle>
              <CardDescription>Current talent available for projects</CardDescription>
            </CardHeader>
            <CardContent>
              {isTalentLoading ? (
                <div className="space-y-3">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="animate-pulse flex space-x-4">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Availability</TableHead>
                      <TableHead>Last Checked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {talentPool?.map((talent) => (
                      <TableRow key={talent.id}>
                        <TableCell className="font-medium">{talent.name}</TableCell>
                        <TableCell className="capitalize">{talent.role}</TableCell>
                        <TableCell>{talent.location || 'Not specified'}</TableCell>
                        <TableCell>
                          <Badge variant={talent.available ? 'default' : 'secondary'}>
                            {talent.available ? 'Available' : 'Unavailable'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {talent.lastChecked ? formatDate(talent.lastChecked) : 'Never'}
                        </TableCell>
                      </TableRow>
                    )) || (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">
                          No talent found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Analytics</CardTitle>
              <CardDescription>Performance metrics and insights</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                Analytics dashboard coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>System settings and preferences</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                Configuration panel coming soon...
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}