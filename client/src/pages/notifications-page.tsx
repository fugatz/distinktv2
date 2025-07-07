import React, { useState, useMemo, useCallback } from "react";
import DirectorLayout from "@/components/director/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  EyeOff
} from "lucide-react";

// Constants
const NOTIFICATION_TYPES = {
  ALL: 'all',
  PROJECT_INVITATIONS: 'project_invitations',
  MESSAGES: 'messages',
  UPDATES: 'updates',
  SYSTEM: 'system'
} as const;

const NOTIFICATION_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent'
} as const;

const NOTIFICATION_STATUS = {
  UNREAD: 'unread',
  READ: 'read',
  ARCHIVED: 'archived'
} as const;

// Types
type NotificationType = typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];
type NotificationPriority = typeof NOTIFICATION_PRIORITY[keyof typeof NOTIFICATION_PRIORITY];
type NotificationStatus = typeof NOTIFICATION_STATUS[keyof typeof NOTIFICATION_STATUS];

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  status: NotificationStatus;
  createdAt: string;
  readAt?: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: {
    projectId?: string;
    senderId?: string;
    senderName?: string;
    [key: string]: any;
  };
}

interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
}

// Mock data for demonstration (remove when implementing real API)
const MOCK_NOTIFICATIONS: Notification[] = [
  // Uncomment to see the component with data:
  /*
  {
    id: "1",
    type: NOTIFICATION_TYPES.PROJECT_INVITATIONS,
    title: "New Project Invitation",
    message: "You've been invited to direct 'Summer Campaign 2024' by Acme Productions",
    priority: NOTIFICATION_PRIORITY.HIGH,
    status: NOTIFICATION_STATUS.UNREAD,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
    actionUrl: "/projects/123",
    actionLabel: "View Project",
    metadata: {
      projectId: "123",
      senderId: "456",
      senderName: "Acme Productions"
    }
  },
  {
    id: "2",
    type: NOTIFICATION_TYPES.MESSAGES,
    title: "New Message",
    message: "Sarah Johnson sent you a message about your portfolio",
    priority: NOTIFICATION_PRIORITY.MEDIUM,
    status: NOTIFICATION_STATUS.UNREAD,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), // 2 hours ago
    metadata: {
      senderId: "789",
      senderName: "Sarah Johnson"
    }
  }
  */
];

// Utility functions
const getNotificationIcon = (type: NotificationType) => {
  const icons = {
    [NOTIFICATION_TYPES.PROJECT_INVITATIONS]: Calendar,
    [NOTIFICATION_TYPES.MESSAGES]: Mail,
    [NOTIFICATION_TYPES.UPDATES]: FileText,
    [NOTIFICATION_TYPES.SYSTEM]: AlertTriangle,
    [NOTIFICATION_TYPES.ALL]: Bell
  };
  return icons[type] || Bell;
};

const getPriorityColor = (priority: NotificationPriority) => {
  const colors = {
    [NOTIFICATION_PRIORITY.LOW]: 'bg-gray-100 text-gray-800',
    [NOTIFICATION_PRIORITY.MEDIUM]: 'bg-blue-100 text-blue-800',
    [NOTIFICATION_PRIORITY.HIGH]: 'bg-orange-100 text-orange-800',
    [NOTIFICATION_PRIORITY.URGENT]: 'bg-red-100 text-red-800'
  };
  return colors[priority];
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

const getTypeDisplayName = (type: NotificationType): string => {
  const names = {
    [NOTIFICATION_TYPES.ALL]: 'All',
    [NOTIFICATION_TYPES.PROJECT_INVITATIONS]: 'Project Invitations',
    [NOTIFICATION_TYPES.MESSAGES]: 'Messages',
    [NOTIFICATION_TYPES.UPDATES]: 'Updates',
    [NOTIFICATION_TYPES.SYSTEM]: 'System'
  };
  return names[type] || 'Unknown';
};

// Sub-components
interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onMarkAsUnread: (id: string) => void;
  onDelete: (id: string) => void;
  onAction?: (notification: Notification) => void;
}

const NotificationItem = React.memo<NotificationItemProps>(({
  notification,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete,
  onAction
}) => {
  const Icon = getNotificationIcon(notification.type);
  const isUnread = notification.status === NOTIFICATION_STATUS.UNREAD;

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
                {notification.metadata?.senderName && (
                  <span>From: {notification.metadata.senderName}</span>
                )}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {isUnread ? (
                  <DropdownMenuItem onClick={() => onMarkAsRead(notification.id)}>
                    <Check className="h-4 w-4 mr-2" />
                    Mark as read
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onClick={() => onMarkAsUnread(notification.id)}>
                    <EyeOff className="h-4 w-4 mr-2" />
                    Mark as unread
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem 
                  onClick={() => onDelete(notification.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {notification.actionUrl && notification.actionLabel && (
            <div className="mt-3">
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => onAction?.(notification)}
              >
                {notification.actionLabel}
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
  type: NotificationType;
}

const EmptyState = React.memo<EmptyStateProps>(({ type }) => {
  const getEmptyStateContent = () => {
    switch (type) {
      case NOTIFICATION_TYPES.PROJECT_INVITATIONS:
        return {
          icon: Calendar,
          title: "No project invitations",
          description: "When you receive project invitations, they'll appear here."
        };
      case NOTIFICATION_TYPES.MESSAGES:
        return {
          icon: Mail,
          title: "No messages",
          description: "Direct messages from clients and collaborators will show up here."
        };
      case NOTIFICATION_TYPES.UPDATES:
        return {
          icon: FileText,
          title: "No updates",
          description: "Project updates and status changes will appear here."
        };
      case NOTIFICATION_TYPES.SYSTEM:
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
        <Button variant="outline" onClick={onMarkAllAsRead}>
          <Check className="h-4 w-4 mr-2" />
          Mark all as read
        </Button>
      )}
      <Button variant="outline" onClick={onOpenSettings}>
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
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<NotificationType>(NOTIFICATION_TYPES.ALL);

  // Computed values
  const stats = useMemo((): NotificationStats => {
    const total = notifications.length;
    const unread = notifications.filter(n => n.status === NOTIFICATION_STATUS.UNREAD).length;
    
    const byType = Object.values(NOTIFICATION_TYPES).reduce((acc, type) => {
      if (type === NOTIFICATION_TYPES.ALL) {
        acc[type] = total;
      } else {
        acc[type] = notifications.filter(n => n.type === type).length;
      }
      return acc;
    }, {} as Record<NotificationType, number>);

    return { total, unread, byType };
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    if (activeTab === NOTIFICATION_TYPES.ALL) {
      return notifications;
    }
    return notifications.filter(n => n.type === activeTab);
  }, [notifications, activeTab]);

  // Event handlers
  const handleMarkAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === id 
          ? { ...n, status: NOTIFICATION_STATUS.READ, readAt: new Date().toISOString() }
          : n
      )
    );
  }, []);

  const handleMarkAsUnread = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(n => 
        n.id === id 
          ? { ...n, status: NOTIFICATION_STATUS.UNREAD, readAt: undefined }
          : n
      )
    );
  }, []);

  const handleDelete = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    const now = new Date().toISOString();
    setNotifications(prev => 
      prev.map(n => 
        n.status === NOTIFICATION_STATUS.UNREAD
          ? { ...n, status: NOTIFICATION_STATUS.READ, readAt: now }
          : n
      )
    );
  }, []);

  const handleOpenSettings = useCallback(() => {
    // TODO: Implement notification settings modal
    console.log('Open notification settings');
  }, []);

  const handleNotificationAction = useCallback((notification: Notification) => {
    if (notification.actionUrl) {
      // TODO: Navigate to the URL
      console.log('Navigate to:', notification.actionUrl);
    }
  }, []);

  return (
    <DirectorLayout title="Notifications">
      <div className="container mx-auto p-6">
        <NotificationHeader 
          stats={stats}
          onMarkAllAsRead={handleMarkAllAsRead}
          onOpenSettings={handleOpenSettings}
        />

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as NotificationType)}>
          <TabsList className="grid w-full grid-cols-5">
            {Object.values(NOTIFICATION_TYPES).map((type) => (
              <TabsTrigger 
                key={type} 
                value={type}
                className="flex items-center gap-2"
              >
                {getTypeDisplayName(type)}
                {stats.byType[type] > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {stats.byType[type]}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {Object.values(NOTIFICATION_TYPES).map((type) => (
            <TabsContent key={type} value={type} className="mt-6">
              {filteredNotifications.length === 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <EmptyState type={type} />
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
                      onAction={handleNotificationAction}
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