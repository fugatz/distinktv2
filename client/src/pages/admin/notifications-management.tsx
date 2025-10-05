import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Bell, 
  Users, 
  Filter,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";

interface BackendNotification {
  id: number;
  userId: number;
  title: string;
  message: string;
  category: string;
  priority: string;
  channel: string;
  status: string;
  read: boolean;
  readAt: string | null;
  clicked: boolean;
  clickedAt: string | null;
  createdAt: string;
  deliveredAt: string | null;
  userName: string | null;
  userEmail: string | null;
}

interface NotificationResponse {
  notifications: BackendNotification[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  unreadCount: number;
}

const getPriorityColor = (priority: string) => {
  const colors: Record<string, string> = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-blue-100 text-blue-800',
    high: 'bg-orange-100 text-orange-800',
    urgent: 'bg-red-100 text-red-800'
  };
  return colors[priority] || 'bg-gray-100 text-gray-800';
};

const getStatusBadge = (notification: BackendNotification) => {
  if (notification.clicked) {
    return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Clicked</Badge>;
  }
  if (notification.read) {
    return <Badge className="bg-blue-100 text-blue-800"><CheckCircle className="h-3 w-3 mr-1" />Read</Badge>;
  }
  if (notification.status === 'delivered') {
    return <Badge className="bg-gray-100 text-gray-800"><Clock className="h-3 w-3 mr-1" />Delivered</Badge>;
  }
  if (notification.status === 'sent') {
    return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" />Sent</Badge>;
  }
  return <Badge variant="secondary">{notification.status}</Badge>;
};

const formatDateTime = (dateString: string | null) => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export default function AdminNotificationsManagement() {
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [userIdFilter, setUserIdFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Build query params (only include non-'all' filters)
  const queryParams: Record<string, string | number> = {};
  if (categoryFilter && categoryFilter !== 'all') {
    queryParams.category = categoryFilter;
  }
  if (statusFilter && statusFilter !== 'all') {
    queryParams.status = statusFilter;
  }
  if (userIdFilter && userIdFilter.trim() !== '') {
    queryParams.userId = parseInt(userIdFilter);
  }

  // Fetch notifications
  const { data, isLoading, isError, error, refetch } = useQuery<NotificationResponse>({
    queryKey: ['/api/notifications', queryParams],
    enabled: true
  });

  // Bulk operations mutations
  const bulkMarkAsReadMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(
        ids.map(id => 
          fetch(`/api/notifications/${id}/read`, { method: 'PUT', credentials: 'include' })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      setSelectedIds(new Set());
    }
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(
        ids.map(id => 
          fetch(`/api/notifications/${id}`, { method: 'DELETE', credentials: 'include' })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      setSelectedIds(new Set());
    }
  });

  // Filter notifications by search query (client-side)
  const filteredNotifications = useMemo(() => {
    if (!data?.notifications) return [];
    if (!searchQuery) return data.notifications;
    
    const query = searchQuery.toLowerCase();
    return data.notifications.filter(n => 
      n.title.toLowerCase().includes(query) ||
      n.message.toLowerCase().includes(query) ||
      n.userName?.toLowerCase().includes(query) ||
      n.userEmail?.toLowerCase().includes(query)
    );
  }, [data, searchQuery]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!data) {
      return {
        total: 0,
        unread: 0,
        clicked: 0,
        delivered: 0,
      };
    }
    
    const notifications = data.notifications || [];
    return {
      total: data.pagination.total,
      unread: data.unreadCount,
      clicked: notifications.filter(n => n.clicked).length,
      delivered: notifications.filter(n => n.status === 'delivered').length,
    };
  }, [data]);

  const handleExportCSV = () => {
    if (!filteredNotifications.length) return;

    const csvHeaders = ['ID', 'User', 'Email', 'Title', 'Category', 'Priority', 'Status', 'Read', 'Clicked', 'Created At'];
    const csvRows = filteredNotifications.map(n => [
      n.id,
      n.userName || 'Unknown',
      n.userEmail || 'N/A',
      `"${n.title}"`,
      n.category,
      n.priority,
      n.status,
      n.read ? 'Yes' : 'No',
      n.clicked ? 'Yes' : 'No',
      formatDateTime(n.createdAt)
    ]);

    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notifications-${new Date().toISOString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredNotifications.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNotifications.map(n => n.id)));
    }
  };

  const handleSelectOne = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkMarkAsRead = () => {
    if (selectedIds.size === 0) return;
    bulkMarkAsReadMutation.mutate(Array.from(selectedIds));
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Are you sure you want to delete ${selectedIds.size} notification(s)?`)) {
      bulkDeleteMutation.mutate(Array.from(selectedIds));
    }
  };

  if (isLoading) {
    return (
      <AdminLayout title="Notification Management">
        <div className="container mx-auto p-6">
          <Skeleton className="h-10 w-64 mb-6" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-96" />
        </div>
      </AdminLayout>
    );
  }

  if (isError) {
    return (
      <AdminLayout title="Notification Management">
        <div className="container mx-auto p-6">
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <XCircle className="h-6 w-6" />
                Error Loading Notifications
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-red-700 mb-4">
                {error instanceof Error ? error.message : 'Failed to load notifications. Please try again.'}
              </p>
              <Button onClick={() => refetch()} variant="outline" data-testid="button-retry">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Notification Management">
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Bell className="h-8 w-8" />
            Notification Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor and manage all system notifications
          </p>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <>
              <Button 
                variant="outline" 
                onClick={handleBulkMarkAsRead}
                disabled={bulkMarkAsReadMutation.isPending}
                data-testid="button-bulk-mark-read"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark {selectedIds.size} as Read
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                data-testid="button-bulk-delete"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Delete {selectedIds.size}
              </Button>
            </>
          )}
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={handleExportCSV} data-testid="button-export">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unread</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.unread}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Clicked</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.clicked}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Delivered</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">{stats.delivered}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="search">Search</Label>
              <Input
                id="search"
                placeholder="Search title, message, user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search"
              />
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id="category" data-testid="select-category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="project_invitation">Project Invitations</SelectItem>
                  <SelectItem value="availability_request">Availability Requests</SelectItem>
                  <SelectItem value="new_message">Messages</SelectItem>
                  <SelectItem value="project_award">Awards</SelectItem>
                  <SelectItem value="system_maintenance">System</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status" data-testid="select-status">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="userId">User ID</Label>
              <Input
                id="userId"
                type="number"
                placeholder="Filter by user ID"
                value={userIdFilter}
                onChange={(e) => setUserIdFilter(e.target.value)}
                data-testid="input-user-id"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Notifications ({filteredNotifications.length})</span>
            {searchQuery && (
              <Badge variant="outline">Filtered by: {searchQuery}</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedIds.size === filteredNotifications.length && filteredNotifications.length > 0}
                      onCheckedChange={handleSelectAll}
                      data-testid="checkbox-select-all"
                    />
                  </TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredNotifications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No notifications found matching your filters
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredNotifications.map((notification) => (
                    <TableRow key={notification.id} data-testid={`row-notification-${notification.id}`}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(notification.id)}
                          onCheckedChange={() => handleSelectOne(notification.id)}
                          data-testid={`checkbox-notification-${notification.id}`}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-sm">{notification.id}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{notification.userName || 'Unknown'}</span>
                          <span className="text-xs text-muted-foreground">{notification.userEmail || 'N/A'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          <div className="font-medium truncate">{notification.title}</div>
                          <div className="text-xs text-muted-foreground truncate">{notification.message}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{notification.category}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityColor(notification.priority)}>
                          {notification.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{notification.channel}</Badge>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(notification)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(notification.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
