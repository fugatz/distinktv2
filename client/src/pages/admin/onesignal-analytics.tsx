import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiRequest } from '@/lib/queryClient';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  Bell, 
  Send, 
  Eye, 
  MousePointer, 
  Users, 
  TrendingUp, 
  Activity,
  Clock,
  Target,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

interface AnalyticsData {
  summary: {
    totalSent: number;
    totalDelivered: number;
    totalClicked: number;
    deliveryRate: number;
    clickThroughRate: number;
    activeUsers: number;
    totalEvents: number;
  };
  charts: {
    deliveryTrends: Array<{
      hour: string;
      event_type: string;
      count: number;
    }>;
    recentNotifications: Array<{
      notification_id: string;
      sent: number;
      delivered: number;
      clicked: number;
      last_event: string;
    }>;
    topPerformers: Array<{
      id: number;
      email: string;
      role: string;
      onesignal_engagement_score: number;
      recent_actions: number;
    }>;
  };
  timeRange: string;
}

interface ABTest {
  testId: string;
  name: string;
  status: string;
  variants: Array<{
    variantId: string;
    sent: number;
    clicked: number;
    clickRate: number;
  }>;
  winner: {
    variantId: string;
    clickRate: number;
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export default function OneSignalAnalytics() {
  const [timeRange, setTimeRange] = useState('24h');
  const [selectedNotification, setSelectedNotification] = useState<string | null>(null);

  // Fetch dashboard analytics
  const { data: analytics, isLoading, refetch } = useQuery({
    queryKey: ['/api/onesignal/analytics/dashboard', timeRange],
    queryFn: () => apiRequest(`/api/onesignal/analytics/dashboard?timeRange=${timeRange}`)
  });

  // Fetch A/B tests
  const { data: abTests } = useQuery({
    queryKey: ['/api/onesignal/analytics/ab-tests'],
    queryFn: () => apiRequest('/api/onesignal/analytics/ab-tests')
  });

  // Fetch notification status if selected
  const { data: notificationStatus } = useQuery({
    queryKey: ['/api/onesignal/analytics/notification', selectedNotification],
    queryFn: () => selectedNotification 
      ? apiRequest(`/api/onesignal/analytics/notification/${selectedNotification}/status`)
      : null,
    enabled: !!selectedNotification
  });

  // Process data for charts
  const processDeliveryTrends = () => {
    if (!analytics?.data?.charts?.deliveryTrends) return [];
    
    const groupedData = analytics.data.charts.deliveryTrends.reduce((acc: any, item: any) => {
      const hour = new Date(item.hour).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      if (!acc[hour]) {
        acc[hour] = { hour, sent: 0, delivered: 0, clicked: 0 };
      }
      
      acc[hour][item.event_type] = Number(item.count);
      return acc;
    }, {});
    
    return Object.values(groupedData);
  };

  const processEngagementData = () => {
    if (!analytics?.data?.charts?.topPerformers) return [];
    
    return analytics.data.charts.topPerformers.map((user: any) => ({
      name: user.email?.split('@')[0] || 'Unknown',
      score: user.onesignal_engagement_score || 0,
      actions: user.recent_actions || 0,
      role: user.role
    }));
  };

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

  const analyticsData = analytics?.data as AnalyticsData;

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

      {/* Main Analytics Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="engagement">User Engagement</TabsTrigger>
          <TabsTrigger value="testing">A/B Testing</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Delivery Trends Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Delivery Trends</CardTitle>
                <CardDescription>Notification delivery patterns over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={processDeliveryTrends()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="sent" 
                      stroke="#8884d8" 
                      strokeWidth={2}
                      name="Sent"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="delivered" 
                      stroke="#82ca9d" 
                      strokeWidth={2}
                      name="Delivered"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="clicked" 
                      stroke="#ffc658" 
                      strokeWidth={2}
                      name="Clicked"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Recent Notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Notifications</CardTitle>
                <CardDescription>Latest notification performance</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData?.charts?.recentNotifications?.slice(0, 5).map((notification, index) => (
                    <div 
                      key={notification.notification_id}
                      className="flex items-center justify-between p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                      onClick={() => setSelectedNotification(notification.notification_id)}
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
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Performance Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Performance Breakdown</CardTitle>
                <CardDescription>Notification funnel analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={[
                    { name: 'Sent', value: analyticsData?.summary?.totalSent || 0, fill: '#8884d8' },
                    { name: 'Delivered', value: analyticsData?.summary?.totalDelivered || 0, fill: '#82ca9d' },
                    { name: 'Clicked', value: analyticsData?.summary?.totalClicked || 0, fill: '#ffc658' }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Top Performing Notifications */}
            <Card>
              <CardHeader>
                <CardTitle>Best Performing</CardTitle>
                <CardDescription>Highest click-through rates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analyticsData?.charts?.recentNotifications
                    ?.sort((a, b) => {
                      const aRate = a.delivered > 0 ? (a.clicked / a.delivered) : 0;
                      const bRate = b.delivered > 0 ? (b.clicked / b.delivered) : 0;
                      return bRate - aRate;
                    })
                    ?.slice(0, 5)
                    .map((notification, index) => {
                      const clickRate = notification.delivered > 0 
                        ? ((notification.clicked / notification.delivered) * 100).toFixed(1)
                        : '0.0';
                      
                      return (
                        <div key={notification.notification_id} className="flex items-center justify-between p-2">
                          <div className="flex items-center space-x-2">
                            <Badge variant={index === 0 ? 'default' : 'secondary'}>
                              #{index + 1}
                            </Badge>
                            <span className="text-sm">
                              ...{notification.notification_id.slice(-8)}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-medium">{clickRate}%</span>
                            <TrendingUp className="h-4 w-4 text-green-500" />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* User Engagement Tab */}
        <TabsContent value="engagement" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Engagement Scores */}
            <Card>
              <CardHeader>
                <CardTitle>User Engagement</CardTitle>
                <CardDescription>Top engaged users by score</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={processEngagementData().slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="score" fill="#8884d8" name="Engagement Score" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Engagement by Role */}
            <Card>
              <CardHeader>
                <CardTitle>Engagement by Role</CardTitle>
                <CardDescription>User activity breakdown</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['director', 'creator', 'photographer', 'editor', 'client'].map((role) => {
                    const roleUsers = processEngagementData().filter(user => user.role === role);
                    const avgScore = roleUsers.length > 0 
                      ? (roleUsers.reduce((sum, user) => sum + user.score, 0) / roleUsers.length).toFixed(1)
                      : '0.0';
                    
                    return (
                      <div key={role} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Activity className="h-4 w-4" />
                          <span className="capitalize">{role}</span>
                          <Badge variant="outline">{roleUsers.length} users</Badge>
                        </div>
                        <span className="font-medium">{avgScore} avg score</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* A/B Testing Tab */}
        <TabsContent value="testing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>A/B Test Results</CardTitle>
              <CardDescription>Current and completed notification experiments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {abTests?.data?.length > 0 ? (
                  abTests.data.map((test: ABTest) => (
                    <div key={test.testId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">{test.name}</h3>
                        <Badge 
                          variant={test.status === 'active' ? 'default' : 'secondary'}
                        >
                          {test.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {test.variants.map((variant) => (
                          <div 
                            key={variant.variantId}
                            className={`p-3 border rounded ${
                              variant.variantId === test.winner?.variantId 
                                ? 'border-green-500 bg-green-50' 
                                : 'border-gray-200'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium">
                                Variant {variant.variantId}
                              </span>
                              {variant.variantId === test.winner?.variantId && (
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              )}
                            </div>
                            <div className="text-xs text-gray-600">
                              {variant.sent} sent • {variant.clicked} clicked
                            </div>
                            <div className="text-sm font-medium">
                              {variant.clickRate.toFixed(1)}% CTR
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No A/B Tests Found</h3>
                    <p className="text-gray-500 mb-4">Create your first A/B test to optimize notification performance</p>
                    <Button>Create A/B Test</Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Notification Detail Modal */}
      {selectedNotification && notificationStatus && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>Notification Details</CardTitle>
              <CardDescription>
                ID: {selectedNotification}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium">Status</p>
                    <p className="text-lg">{notificationStatus.data?.status || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Delivery Rate</p>
                    <p className="text-lg">{notificationStatus.data?.deliveryRate?.toFixed(1) || 0}%</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div className="p-3 bg-blue-50 rounded">
                    <p className="text-sm text-blue-600">Sent</p>
                    <p className="text-xl font-bold text-blue-700">
                      {notificationStatus.data?.sent || 0}
                    </p>
                  </div>
                  <div className="p-3 bg-green-50 rounded">
                    <p className="text-sm text-green-600">Delivered</p>
                    <p className="text-xl font-bold text-green-700">
                      {notificationStatus.data?.delivered || 0}
                    </p>
                  </div>
                  <div className="p-3 bg-orange-50 rounded">
                    <p className="text-sm text-orange-600">Clicked</p>
                    <p className="text-xl font-bold text-orange-700">
                      {notificationStatus.data?.clicked || 0}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <p className="text-sm text-gray-600">Dismissed</p>
                    <p className="text-xl font-bold text-gray-700">
                      {notificationStatus.data?.dismissed || 0}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end mt-6">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedNotification(null)}
                >
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}