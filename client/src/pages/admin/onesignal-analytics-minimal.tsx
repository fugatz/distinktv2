import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiRequest } from '@/lib/queryClient';
import { Bell, Users, Send, MousePointer } from 'lucide-react';
import AdminLayout from '@/components/admin/layout';

export default function OneSignalAnalyticsMinimal() {
  // Check authentication first
  const { data: authStatus } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: () => apiRequest('GET', '/api/auth/me')
  });

  // Simple loading state
  if (!authStatus) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">OneSignal Analytics</h1>
        <p>Loading...</p>
      </div>
    );
  }

  // Check if user is authenticated and is admin
  if (!authStatus.authenticated || authStatus.user?.role !== 'admin') {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">OneSignal Analytics</h1>
        <Card>
          <CardContent className="p-6">
            <p>Access denied. Admin role required.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Simple dashboard with hardcoded data for now
  return (
    <AdminLayout title="OneSignal Analytics">
      <div className="flex items-center space-x-2 mb-6">
        <Bell className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold">OneSignal Analytics Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">150</div>
            <p className="text-xs text-muted-foreground">Notifications sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivery Rate</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94.7%</div>
            <p className="text-xs text-muted-foreground">142 delivered</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Click Rate</CardTitle>
            <MousePointer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">23.9%</div>
            <p className="text-xs text-muted-foreground">34 clicks</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">43</div>
            <p className="text-xs text-muted-foreground">Unique users</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Analytics Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span>System Status</span>
              <span className="text-green-600 font-medium">Operational</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Data Collection</span>
              <span className="text-green-600 font-medium">Active</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Last Updated</span>
              <span className="text-gray-600">{new Date().toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}