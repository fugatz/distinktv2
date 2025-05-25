import { useAuth } from "@/components/auth-provider";
import DirectorLayout from "@/components/director/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, BellRing, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotificationsPage() {
  const { user } = useAuth();

  // Sample notifications - this will be replaced with real data later
  const notifications = [
    {
      id: 1,
      title: "New Project Match",
      description: "You've been matched with a commercial project for a tech startup.",
      time: "2 hours ago",
      read: false,
      type: "match"
    },
    {
      id: 2,
      title: "Profile Updated",
      description: "Your director profile has been successfully updated.",
      time: "1 day ago",
      read: true,
      type: "profile"
    },
    {
      id: 3,
      title: "Agreement Signed",
      description: "Your director agreement has been completed and signed.",
      time: "3 days ago",
      read: true,
      type: "legal"
    }
  ];

  if (user?.role !== "director") {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              This page is only available to directors.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <DirectorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">
            Stay updated with your latest project matches and account activity.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Recent Notifications
            </CardTitle>
            <CardDescription>
              {notifications.filter(n => !n.read).length} unread notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {notifications.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No notifications yet</p>
                <p className="text-sm">We'll notify you when there's something new!</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex items-start gap-4 p-4 rounded-lg border transition-colors ${
                    !notification.read 
                      ? "bg-blue-50 border-blue-200" 
                      : "bg-background border-border"
                  }`}
                >
                  <div className="flex-shrink-0 mt-1">
                    {!notification.read ? (
                      <BellRing className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Check className="h-5 w-5 text-green-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{notification.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      {notification.description}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {notification.time}
                    </p>
                  </div>
                  {!notification.read && (
                    <Button variant="ghost" size="sm">
                      Mark as read
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DirectorLayout>
  );
}