import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiRequest } from '@/lib/queryClient';
import { useLocation } from 'wouter';
import { 
  Bell, 
  Send, 
  Eye, 
  MousePointer, 
  Users, 
  TrendingUp, 
  Activity,
  AlertCircle,
  LogIn
} from 'lucide-react';

export default function OneSignalAnalyticsSimple() {
  const [timeRange, setTimeRange] = useState('24h');
  const [, setLocation] = useLocation();
  
  // Check authentication status
  const { data: authStatus, isLoading: authLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: () => apiRequest('/api/auth/me'),
    retry: false
  });

  // Fetch dashboard analytics (only if authenticated)
  const { data: analytics, isLoading: analyticsLoading, refetch, error } = useQuery({
    queryKey: ['/api/onesignal/analytics/dashboard', timeRange],
    queryFn: () => apiRequest(`/api/onesignal/analytics/dashboard?timeRange=${timeRange}`),
    enabled: authStatus?.authenticated && authStatus?.user?.role === 'admin',
    retry: false
  });
  
  // Handle authentication redirect
  useEffect(() => {
    if (!authLoading && authStatus && !authStatus.authenticated) {
      setLocation('/login'); // Redirect to login page
    }
  }, [authStatus, authLoading, setLocation]);

  // Loading state for authentication check
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Activity className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Not authenticated - show login prompt
  if (!authStatus?.authenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardHeader className="text-center">
            <LogIn className="h-12 w-12 mx-auto mb-4 text-blue-600" />
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>Please log in to access the analytics dashboard</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => setLocation('/login')} className="w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not admin - show access denied
  if (authStatus.user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-600" />
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Only administrators can access the analytics dashboard</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button onClick={() => setLocation('/dashboard')} variant="outline" className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isLoading = analyticsLoading;

  // Show error state if analytics API fails
  if (error) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Bell className="h-6 w-6 text-red-600" />
          <h1 className="text-2xl font-bold">OneSignal Analytics</h1>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Error Loading Analytics</CardTitle>
            <CardDescription>Unable to fetch analytics data</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <div>
                <p className="font-medium">Analytics data could not be loaded</p>
                <p className="text-sm text-gray-500">Please try refreshing the page or contact support</p>
              </div>
            </div>
            <Button onClick={() => refetch()} className="mt-4" variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-6">
          <Bell className="h-6 w-6" />
          <h1 className="text-2xl font-bold">OneSignal Analytics</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const analyticsData = analytics?.data;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Bell className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">OneSignal Analytics Dashboard</h1>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select time range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1h">Last Hour</SelectItem>
              <SelectItem value="24h">Last 24 Hours</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => refetch()} variant="outline">
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.summary?.totalSent || 0}</div>
            <p className="text-xs text-muted-foreground">Notifications sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.summary?.deliveryRate || 0}%</div>
            <p className="text-xs text-muted-foreground">
              {analyticsData?.summary?.totalDelivered || 0} delivered
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Click Rate</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.summary?.clickThroughRate || 0}%</div>
            <p className="text-xs text-muted-foreground">
              {analyticsData?.summary?.totalClicked || 0} clicks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData?.summary?.activeUsers || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analyticsData?.summary?.totalEvents || 0} total events
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Overview */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Notifications</CardTitle>
                <CardDescription>Latest notification performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData?.charts?.recentNotifications?.slice(0, 5).map((notification: any, index: number) => (
                    <div 
                      key={notification.notification_id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <div>
                          <p className="font-medium text-sm">
                            Notification {notification.notification_id.slice(-8)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(notification.last_event).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex space-x-4 text-sm">
                        <span className="text-blue-600">{notification.sent} sent</span>
                        <span className="text-green-600">{notification.delivered} delivered</span>
                        <span className="text-orange-600">{notification.clicked} clicked</span>
                      </div>
                    </div>
                  )) || (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Recent Notifications</h3>
                      <p className="text-gray-500">Send some notifications to see analytics data here</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Performance Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Performance Summary</CardTitle>
                <CardDescription>Key metrics for {timeRange}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      <span>Overall Performance</span>
                    </div>
                    <span className="text-green-600 font-medium">Good</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Delivery Rate</span>
                      <span>{analyticsData?.summary?.deliveryRate || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${analyticsData?.summary?.deliveryRate || 0}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Click-Through Rate</span>
                      <span>{analyticsData?.summary?.clickThroughRate || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${analyticsData?.summary?.clickThroughRate || 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Details</CardTitle>
              <CardDescription>Detailed breakdown of notification performance</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {analyticsData?.summary?.totalSent || 0}
                  </div>
                  <div className="text-sm text-blue-600">Total Sent</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {analyticsData?.summary?.totalDelivered || 0}
                  </div>
                  <div className="text-sm text-green-600">Total Delivered</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">
                    {analyticsData?.summary?.totalClicked || 0}
                  </div>
                  <div className="text-sm text-orange-600">Total Clicked</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Engagement</CardTitle>
              <CardDescription>User interaction with notifications</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData?.charts?.topPerformers?.slice(0, 5).map((user: any, index: number) => (
                  <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Activity className="h-4 w-4 text-blue-500" />
                      <div>
                        <span className="font-medium">{user.email?.split('@')[0] || 'Unknown'}</span>
                        <div className="text-xs text-gray-500 capitalize">{user.role}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{user.onesignal_engagement_score || 0}</div>
                      <div className="text-xs text-gray-500">engagement score</div>
                    </div>
                  </div>
                )) || (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No User Data</h3>
                    <p className="text-gray-500">User engagement data will appear as notifications are sent</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}