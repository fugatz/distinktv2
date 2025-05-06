import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Tags,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  FileText,
  MessageSquare,
  CheckCircle,
  Inbox,
  Brain,
  UserCheck,
  Clock,
  PenTool,
  FileCheck,
  Bell,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_API_ROUTES } from "@/lib/constants";

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

// Group type for sidebar menu organization
type NavGroup = {
  name: string;
  items: NavItem[];
}

// Navigation item type
type NavItem = {
  title: string;
  href: string;
  icon: JSX.Element;
  badge?: () => JSX.Element | null;
  subItems?: NavItem[];
}

export default function AdminLayout({ children, title }: AdminLayoutProps) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState(location);
  
  // Fetch pending projects count for badge
  const { data: pendingCountData } = useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60, // 1 minute
  });
  
  // Update current path when location changes
  useEffect(() => {
    setCurrentPath(location);
  }, [location]);
  
  // Helper function to check if a path is active
  const isActive = (path: string): boolean => {
    // Exact match
    if (currentPath === path) return true;
    
    // Handle special cases for nested routes
    if (path !== '/admin' && path !== '/admin/projects' && 
        currentPath.startsWith(path + '/')) {
      return true;
    }
    
    return false;
  };
  
  // Badge for pending reviews
  const PendingBadge = () => {
    if (pendingCountData && pendingCountData.count > 0) {
      return (
        <Badge variant="secondary" className="ml-auto">
          {pendingCountData.count}
        </Badge>
      );
    }
    return null;
  };

  // Define navigation groups for better organization
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/admin",
          icon: <BarChart3 className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Projects",
          href: "/admin/projects",
          icon: <FileText className="h-5 w-5" />,
          subItems: [
            {
              title: "Project Reviews",
              href: "/admin/projects/review",
              icon: <FileCheck className="h-5 w-5" />,
              badge: PendingBadge,
            },
            {
              title: "AI Matching",
              href: "/admin/projects/matching",
              icon: <Brain className="h-5 w-5" />,
            },
            {
              title: "Availability Check",
              href: "/admin/projects/availability",
              icon: <Clock className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Users & Directors",
          href: "/admin/users",
          icon: <Users className="h-5 w-5" />,
          subItems: [
            {
              title: "Director Agreements",
              href: "/admin/director-agreements",
              icon: <CheckCircle className="h-5 w-5" />,
            },
            {
              title: "Director Verification",
              href: "/admin/verification",
              icon: <Shield className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Tags",
          href: "/admin/tags",
          icon: <Tags className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Communication",
      items: [
        {
          title: "Messages",
          href: "/admin/messages",
          icon: <MessageSquare className="h-5 w-5" />,
        },
        {
          title: "Notifications",
          href: "/admin/notifications",
          icon: <Bell className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "System",
      items: [
        {
          title: "Settings",
          href: "/admin/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  const handleLogout = async () => {
    await logout();
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="w-full bg-background">
      {/* Mobile sidebar toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={toggleSidebar}
      >
        {sidebarOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <Menu className="h-6 w-6" />
        )}
      </Button>

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 transform bg-card p-4 shadow-lg transition-transform duration-200 ease-in-out overflow-y-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center mb-6 mt-2">
            <h1 className="text-2xl font-bold text-primary">Distinkt Admin</h1>
          </div>

          <nav className="space-y-6 flex-1">
            {navGroups.map((group) => (
              <div key={group.name} className="space-y-1">
                <h3 className="text-xs uppercase tracking-wider text-muted-foreground px-3 mb-2 font-semibold">
                  {group.name}
                </h3>
                
                {group.items.map((item) => (
                  <div key={item.href} className="space-y-1">
                    <Link href={item.href}>
                      <div
                        className={cn(
                          "flex items-center px-4 py-2.5 text-sm font-medium rounded-md hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer",
                          isActive(item.href)
                            ? "bg-primary/10 text-primary"
                            : "text-foreground"
                        )}
                      >
                        {item.icon}
                        <span className="ml-3 flex-1">{item.title}</span>
                        {item.badge && item.badge()}
                      </div>
                    </Link>
                    
                    {/* Render sub-items if they exist and the parent is active */}
                    {item.subItems && isActive(item.href) && (
                      <div className="pl-10 space-y-1 mt-1">
                        {item.subItems.map((subItem) => (
                          <Link key={subItem.href} href={subItem.href}>
                            <div
                              className={cn(
                                "flex items-center px-4 py-2 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer",
                                isActive(subItem.href)
                                  ? "bg-primary/5 text-primary font-medium"
                                  : "text-muted-foreground"
                              )}
                            >
                              {subItem.icon}
                              <span className="ml-3 flex-1">{subItem.title}</span>
                              {subItem.badge && subItem.badge()}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </nav>

          <div className="mt-auto">
            <Separator className="my-4" />
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className={cn(
        "transition-all duration-200 ease-in-out pb-24",
        "md:ml-64 p-6"
      )}>
        <div className="max-w-7xl mx-auto">
          {title && (
            <div className="mb-6">
              <h1 className="text-3xl font-bold">{title}</h1>
            </div>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}