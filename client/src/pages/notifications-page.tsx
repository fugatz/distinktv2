import React, { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import DirectorLayout from "@/components/director/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { 
  Bell, 
  CheckCircle, 
  Settings, 
  MoreVertical,
  Mail,
  Calendar,
  FileText,
  Users,
  AlertTriangle,
  Clock,
  Check,
  Trash2,
  Eye,
  EyeOff,
  Loader2
} from "lucide-react";

// Constants  
const NOTIFICATION_CATEGORIES = {
  ALL: 'all',
  PROJECT_INVITATION: 'project_invitation',
  AVAILABILITY_REQUEST: 'availability_request',
  NEW_MESSAGE: 'new_message',
  PROJECT_AWARD: 'project_award',
  SYSTEM_MAINTENANCE: 'system_maintenance'
} as const;

// Types
type NotificationCategory = typeof NOTIFICATION_CATEGORIES[keyof typeof NOTIFICATION_CATEGORIES];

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
  data: any;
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

interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationCategory, number>;
}

// Utility functions
const getNotificationIcon = (category: string) => {
  const icons: Record<string, any> = {
    project_invitation: Calendar,
    availability_request: Calendar,
    new_message: Mail,
    project_award: FileText,
    system_maintenance: AlertTriangle,
    all: Bell
  };
  return icons[category] || Bell;
};

const getPriorityColor = (priority: string) => {
  const colors: Record<string, string> = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-blue-100 text-blue-800',
    high: 'bg-orange-100 text-orange-800',
    urgent: 'bg-red-100 text-red-800'
  };
  return colors[priority] || 'bg-gray-100 text-gray-800';
};

const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  
  return date.toLocaleDateString();
};

const getCategoryDisplayName = (category: string): string => {
  const names: Record<string, string> = {
    all: 'All',
    project_invitation: 'Project Invitations',
    availability_request: 'Availability Requests',
    new_message: 'Messages',
    project_award: 'Awards',
    system_maintenance: 'System'
  };
  return names[category] || 'Unknown';
};

// Sub-components
interface NotificationItemProps {
  notification: BackendNotification;
  onMarkAsRead: (id: number) => void;
  onMarkAsUnread: (id: number) => void;
  onDelete: (id: number) => void;
}

const NotificationItem = React.memo<NotificationItemProps>(({
  notification,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete
}) => {
  const Icon = getNotificationIcon(notification.category);
  const isUnread = !notification.read;

  return (
    <div className={`p-4 border rounded-lg transition-all hover:bg-accent/50 ${
      isUnread ? 'bg-blue-50/50 border-blue-200' : 'bg-white'
    }`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-full ${isUnread ? 'bg-blue-100' : 'bg-gray-100'}`}>
          <Icon className={`h-4 w-4 ${isUnread ? 'text-blue-600' : 'text-gray-600'}`} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className={`text-sm font-medium ${isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
                  {notification.title}
                </h4>
                {isUnread && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                <Badge 
                  variant="secondary" 
                  className={`text-xs ${getPriorityColor(notification.priority)}`}
                >
                  {notification.priority}
                </Badge>
              </div>
              
              <p className="text-sm text-gray-600 mb-2">
                {notification.message}
              </p>
              
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatTimeAgo(notification.createdAt)}
                </span>
                {notification.userName && (
                  <span>From: {notification.userName}</span>
                )}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8"
                  data-testid={`button-actions-${notification.id}`}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isUnread ? (
                  <DropdownMenuItem 
                    onClick={() => onMarkAsRead(notification.id)}
                    data-testid={`menu-mark-read-${notification.id}`}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Mark as read
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem 
                    onClick={() => onMarkAsUnread(notification.id)}
                    data-testid={`menu-mark-unread-${notification.id}`}
                  >
                    <EyeOff className="h-4 w-4 mr-2" />
                    Mark as unread
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem 
                  onClick={() => onDelete(notification.id)}
                  className="text-destructive"
                  data-testid={`menu-delete-${notification.id}`}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {notification.data?.actionUrl && (
            <div className="mt-3">
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => window.location.href = notification.data.actionUrl}
                data-testid={`button-action-${notification.id}`}
              >
                View Details
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

NotificationItem.displayName = 'NotificationItem';

interface EmptyStateProps {
  category: string;
}

const EmptyState = React.memo<EmptyStateProps>(({ category }) => {
  const getEmptyStateContent = () => {
    switch (category) {
      case 'project_invitation':
        return {
          icon: Calendar,
          title: "No project invitations",
          description: "When you receive project invitations, they'll appear here."
        };
      case 'new_message':
        return {
          icon: Mail,
          title: "No messages",
          description: "Direct messages from clients and collaborators will show up here."
        };
      case 'project_award':
        return {
          icon: FileText,
          title: "No awards",
          description: "Project awards and confirmations will appear here."
        };
      case 'system_maintenance':
        return {
          icon: AlertTriangle,
          title: "No system notifications",
          description: "Important system updates and account notices will show here."
        };
      default:
        return {
          icon: CheckCircle,
          title: "All caught up!",
          description: "No new notifications at the moment. When you receive project invitations, messages, or updates, they'll appear here."
        };
    }
  };

  const { icon: Icon, title, description } = getEmptyStateContent();

  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-12 w-12 text-muted-foreground mb-4" />
      <h3 className="text-lg font-medium mb-2">{title}</h3>
      <p className="text-muted-foreground max-w-md">
        {description}
      </p>
    </div>
  );
});

EmptyState.displayName = 'EmptyState';

interface NotificationHeaderProps {
  stats: NotificationStats;
  onMarkAllAsRead: () => void;
  onOpenSettings: () => void;
}

const NotificationHeader = React.memo<NotificationHeaderProps>(({
  stats,
  onMarkAllAsRead,
  onOpenSettings
}) => (
  <div className="flex items-center justify-between mb-6">
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
      <p className="text-muted-foreground mt-1">
        Stay updated with project invitations, messages, and account activities
        {stats.unread > 0 && (
          <span className="ml-2 inline-flex items-center">
            • <Badge variant="secondary" className="ml-1">{stats.unread} unread</Badge>
          </span>
        )}
      </p>
    </div>
    
    <div className="flex items-center gap-2">
      {stats.unread > 0 && (
        <Button 
          variant="outline" 
          onClick={onMarkAllAsRead}
          data-testid="button-mark-all-read"
        >
          <Check className="h-4 w-4 mr-2" />
          Mark all as read
        </Button>
      )}
      <Button 
        variant="outline" 
        onClick={onOpenSettings}
        data-testid="button-settings"
      >
        <Settings className="h-4 w-4 mr-2" />
        Settings
      </Button>
    </div>
  </div>
));

NotificationHeader.displayName = 'NotificationHeader';

// Main component
export default function NotificationsPage() {
  // State management
  const [activeTab, setActiveTab] = useState<string>('all');

  // Fetch notifications from backend
  const { data, isLoading, refetch } = useQuery<NotificationResponse>({
    queryKey: ['/api/notifications', activeTab !== 'all' ? { category: activeTab } : {}],
    enabled: true
  });

  // Mutations
  const markAsReadMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/notifications/${id}/read`, { method: 'PUT', credentials: 'include' });
      if (!res.ok) throw new Error('Failed to mark as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });

  const markAsUnreadMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/notifications/${id}/unread`, { method: 'PUT', credentials: 'include' });
      if (!res.ok) throw new Error('Failed to mark as unread');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/mark-all-read', { method: 'PUT', credentials: 'include' });
      if (!res.ok) throw new Error('Failed to mark all as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/notifications/${id}`, { method: 'DELETE', credentials: 'include' });
      if (!res.ok) throw new Error('Failed to delete notification');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });

  // Computed values
  const stats = useMemo((): NotificationStats => {
    const total = data?.notifications.length || 0;
    const unread = data?.unreadCount || 0;
    
    const byType = Object.values(NOTIFICATION_CATEGORIES).reduce((acc, category) => {
      if (category === 'all') {
        acc[category] = total;
      } else {
        acc[category] = data?.notifications.filter(n => n.category === category).length || 0;
      }
      return acc;
    }, {} as Record<NotificationCategory, number>);

    return { total, unread, byType };
  }, [data]);

  const filteredNotifications = useMemo(() => {
    if (!data) return [];
    if (activeTab === 'all') {
      return data.notifications;
    }
    return data.notifications.filter(n => n.category === activeTab);
  }, [data, activeTab]);

  // Event handlers
  const handleMarkAsRead = useCallback((id: number) => {
    markAsReadMutation.mutate(id);
  }, [markAsReadMutation]);

  const handleMarkAsUnread = useCallback((id: number) => {
    markAsUnreadMutation.mutate(id);
  }, [markAsUnreadMutation]);

  const handleDelete = useCallback((id: number) => {
    deleteMutation.mutate(id);
  }, [deleteMutation]);

  const handleMarkAllAsRead = useCallback(() => {
    markAllAsReadMutation.mutate();
  }, [markAllAsReadMutation]);

  const handleOpenSettings = useCallback(() => {
    window.location.href = '/settings/notifications';
  }, []);

  if (isLoading) {
    return (
      <DirectorLayout title="Notifications">
        <div className="container mx-auto p-6">
          <div className="flex items-center justify-between mb-6">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-10 w-48" />
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </DirectorLayout>
    );
  }

  return (
    <DirectorLayout title="Notifications">
      <div className="container mx-auto p-6">
        <NotificationHeader 
          stats={stats}
          onMarkAllAsRead={handleMarkAllAsRead}
          onOpenSettings={handleOpenSettings}
        />

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5">
            {Object.values(NOTIFICATION_CATEGORIES).map((category) => (
              <TabsTrigger 
                key={category} 
                value={category}
                className="flex items-center gap-2"
                data-testid={`tab-${category}`}
              >
                {getCategoryDisplayName(category)}
                {stats.byType[category] > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {stats.byType[category]}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {Object.values(NOTIFICATION_CATEGORIES).map((category) => (
            <TabsContent key={category} value={category} className="mt-6">
              {filteredNotifications.length === 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <EmptyState category={category} />
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredNotifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkAsRead={handleMarkAsRead}
                      onMarkAsUnread={handleMarkAsUnread}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </DirectorLayout>
  );
}