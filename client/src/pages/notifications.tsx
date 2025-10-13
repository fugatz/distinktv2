import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Bell, 
  BellRing, 
  Check, 
  Trash2, 
  Search,
  Mail,
  MessageSquare,
  Briefcase,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle2,
  Filter,
  MailOpen
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

// Import all role-specific layouts
import DirectorLayout from "@/components/director/layout";
import PhotographerLayout from "@/components/photographer/layout";
import EditorLayout from "@/components/editor/layout";
import CreatorLayout from "@/components/creator/layout";
import ClientLayout from "@/components/client/layout";
import AdminLayout from "@/components/admin/layout";

interface Notification {
  id: number;
  userId: number;
  queueId: number | null;
  title: string;
  message: string;
  category: string;
  priority: string;
  channel: string;
  onesignalNotificationId: string | null;
  status: string;
  read: boolean;
  readAt: Date | null;
  clicked: boolean;
  clickedAt: Date | null;
  data: any;
  createdAt: Date;
  deliveredAt: Date | null;
  userName: string | null;
  userEmail: string | null;
}

interface NotificationsResponse {
  notifications: Notification[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
  unreadCount: number;
}

const categoryIcons = {
  project_updates: Briefcase,
  messages: MessageSquare,
  system: AlertCircle,
  availability: Clock,
  agreements: FileText,
  portfolio: Mail,
  analytics: CheckCircle2,
};

const categoryLabels = {
  project_updates: "Project Updates",
  messages: "Messages",
  system: "System",
  availability: "Availability",
  agreements: "Agreements",
  portfolio: "Portfolio",
  analytics: "Analytics",
};

const priorityColors = {
  low: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100",
  urgent: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100",
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [limit, setLimit] = useState(50);

  // Reset limit when filters change
  useEffect(() => {
    setLimit(50);
  }, [selectedCategory, filterStatus]);

  // Fetch notifications
  const { data, isLoading, error, refetch } = useQuery<NotificationsResponse>({
    queryKey: ['/api/notifications', selectedCategory, filterStatus, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('limit', limit.toString());
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      if (filterStatus === 'unread') {
        params.append('unreadOnly', 'true');
      }
      const url = `/api/notifications?${params.toString()}`;
      return apiRequest('GET', url);
    },
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return apiRequest('PUT', `/api/notifications/${notificationId}/read`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      toast({
        title: "Marked as read",
        description: "Notification has been marked as read",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mark notification as read",
        variant: "destructive",
      });
    },
  });

  // Mark as unread mutation
  const markAsUnreadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return apiRequest('PUT', `/api/notifications/${notificationId}/unread`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      toast({
        title: "Marked as unread",
        description: "Notification has been marked as unread",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mark notification as unread",
        variant: "destructive",
      });
    },
  });

  // Mark all as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('PUT', '/api/notifications/mark-all-read', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      toast({
        title: "All marked as read",
        description: "All notifications have been marked as read",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to mark all as read",
        variant: "destructive",
      });
    },
  });

  // Delete notification mutation
  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return apiRequest('DELETE', `/api/notifications/${notificationId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      toast({
        title: "Deleted",
        description: "Notification has been deleted",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete notification",
        variant: "destructive",
      });
    },
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  // Filter notifications by search query
  const filteredNotifications = notifications.filter(notification => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      notification.title.toLowerCase().includes(query) ||
      notification.message.toLowerCase().includes(query)
    );
  });

  // Get the appropriate layout based on user role
  const getLayout = () => {
    if (!user) return null;
    
    switch (user.role) {
      case 'director':
        return DirectorLayout;
      case 'photographer':
        return PhotographerLayout;
      case 'editor':
        return EditorLayout;
      case 'creator':
        return CreatorLayout;
      case 'client':
        return ClientLayout;
      case 'admin':
        return AdminLayout;
      default:
        return DirectorLayout; // fallback
    }
  };

  const Layout = getLayout();

  if (!user) {
    return (
      <div className="container mx-auto py-8" data-testid="notifications-unauthorized">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              Please log in to view your notifications.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!Layout) {
    return (
      <div className="container mx-auto py-8" data-testid="notifications-no-layout">
        <Card>
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>
              Unable to load page layout.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const content = (
    <div className="container mx-auto py-8 px-4 max-w-5xl" data-testid="notifications-page">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="notifications-title">
              <Bell className="h-8 w-8" />
              Notifications
            </h1>
            <p className="text-muted-foreground mt-1" data-testid="notifications-subtitle">
              Stay updated with your latest activity
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending}
              data-testid="button-mark-all-read"
            >
              <MailOpen className="h-4 w-4 mr-2" />
              Mark All as Read
            </Button>
          )}
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div className="flex items-center gap-4 flex-1 w-full">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search notifications..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                    data-testid="input-search-notifications"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={filterStatus === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterStatus('all')}
                  data-testid="filter-all"
                >
                  All
                </Button>
                <Button
                  variant={filterStatus === 'unread' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilterStatus('unread')}
                  data-testid="filter-unread"
                >
                  Unread {unreadCount > 0 && `(${unreadCount})`}
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Tabs for Categories */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
            <TabsTrigger value="all" className="text-xs" data-testid="tab-all">
              All
            </TabsTrigger>
            {Object.entries(categoryLabels).map(([key, label]) => (
              <TabsTrigger key={key} value={key} className="text-xs" data-testid={`tab-${key}`}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedCategory} className="space-y-4 mt-6">
            {/* Loading State */}
            {isLoading && (
              <Card data-testid="notifications-loading">
                <CardContent className="py-8">
                  <div className="animate-pulse space-y-4">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="flex gap-4">
                        <div className="h-10 w-10 bg-muted rounded-full" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-1/3" />
                          <div className="h-3 bg-muted rounded w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Error State */}
            {error && (
              <Card data-testid="notifications-error">
                <CardContent className="py-8">
                  <div className="text-center text-muted-foreground">
                    <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
                    <p className="font-medium">Failed to load notifications</p>
                    <p className="text-sm mt-2">{error instanceof Error ? error.message : "Unknown error"}</p>
                    <Button onClick={() => refetch()} variant="outline" className="mt-4" data-testid="button-retry">
                      Try Again
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Empty State */}
            {!isLoading && !error && filteredNotifications.length === 0 && (
              <Card data-testid="notifications-empty">
                <CardContent className="py-12">
                  <div className="text-center text-muted-foreground">
                    <Bell className="h-16 w-16 mx-auto mb-4 opacity-50" />
                    <p className="font-medium text-lg">No notifications yet</p>
                    <p className="text-sm mt-2">
                      {searchQuery
                        ? "No notifications match your search"
                        : "We'll notify you when there's something new!"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Notifications List */}
            {!isLoading && !error && filteredNotifications.length > 0 && (
              <div className="space-y-2" data-testid="notifications-list">
                {filteredNotifications.map((notification) => {
                  const IconComponent = categoryIcons[notification.category as keyof typeof categoryIcons] || Bell;
                  const priorityColor = priorityColors[notification.priority as keyof typeof priorityColors] || priorityColors.low;

                  return (
                    <Card
                      key={notification.id}
                      className={`transition-all hover:shadow-md ${
                        !notification.read
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900"
                          : "bg-background"
                      }`}
                      data-testid={`notification-${notification.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          {/* Icon */}
                          <div className="flex-shrink-0 mt-1">
                            {!notification.read ? (
                              <div className="relative">
                                <IconComponent className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                <div className="absolute -top-1 -right-1 h-3 w-3 bg-blue-600 rounded-full" />
                              </div>
                            ) : (
                              <IconComponent className="h-6 w-6 text-muted-foreground" />
                            )}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <h4 className="font-semibold text-sm" data-testid={`notification-title-${notification.id}`}>
                                  {notification.title}
                                </h4>
                                <p className="text-sm text-muted-foreground mt-1" data-testid={`notification-message-${notification.id}`}>
                                  {notification.message}
                                </p>
                              </div>
                              <Badge className={`${priorityColor} text-xs`} data-testid={`notification-priority-${notification.id}`}>
                                {notification.priority}
                              </Badge>
                            </div>

                            <div className="flex items-center gap-3 mt-3 flex-wrap">
                              <span className="text-xs text-muted-foreground" data-testid={`notification-time-${notification.id}`}>
                                {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                              </span>
                              <Badge variant="outline" className="text-xs" data-testid={`notification-category-${notification.id}`}>
                                {categoryLabels[notification.category as keyof typeof categoryLabels] || notification.category}
                              </Badge>
                              {notification.channel && (
                                <Badge variant="secondary" className="text-xs" data-testid={`notification-channel-${notification.id}`}>
                                  {notification.channel}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex-shrink-0 flex gap-2">
                            {!notification.read ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsReadMutation.mutate(notification.id)}
                                disabled={markAsReadMutation.isPending}
                                data-testid={`button-mark-read-${notification.id}`}
                                title="Mark as read"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsUnreadMutation.mutate(notification.id)}
                                disabled={markAsUnreadMutation.isPending}
                                data-testid={`button-mark-unread-${notification.id}`}
                                title="Mark as unread"
                              >
                                <MailOpen className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteNotificationMutation.mutate(notification.id)}
                              disabled={deleteNotificationMutation.isPending}
                              data-testid={`button-delete-${notification.id}`}
                              title="Delete notification"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Pagination Info and Load More */}
        {data && data.pagination.total > 0 && (
          <Card>
            <CardContent className="py-4">
              <div className="text-center space-y-4">
                <div className="text-sm text-muted-foreground" data-testid="pagination-info">
                  Showing {filteredNotifications.length} of {data.pagination.total} notifications
                  {unreadCount > 0 && ` • ${unreadCount} unread`}
                </div>
                {data.pagination.hasMore && (
                  <Button
                    variant="outline"
                    onClick={() => setLimit(prev => prev + 50)}
                    data-testid="button-load-more"
                  >
                    Load More Notifications
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  return <Layout>{content}</Layout>;
}
