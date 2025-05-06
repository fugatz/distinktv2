import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Mail,
  MessageSquare,
  Calendar,
  Star,
  BriefcaseBusiness,
  FileCheck,
  Plus,
  History,
  User,
} from "lucide-react";
import { ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { API_ROUTES } from "@/lib/constants";

interface ClientLayoutProps {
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

export default function ClientLayout({ children, title }: ClientLayoutProps) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState(location);
  
  // Fetch active projects count for badge
  const { data: projectsData } = useQuery<any[]>({
    queryKey: [API_ROUTES.PROJECTS],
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
    if (path !== '/client' && currentPath.startsWith(path + '/')) {
      return true;
    }
    
    return false;
  };
  
  // Badge for active projects
  const ActiveProjectsBadge = () => {
    if (projectsData) {
      const activeCount = projectsData.filter(p => 
        p.status === "matching" || 
        p.status === "availability_check" || 
        p.status === "shortlisting" || 
        p.status === "selection"
      ).length;
      
      if (activeCount > 0) {
        return (
          <Badge variant="secondary" className="ml-auto">
            {activeCount}
          </Badge>
        );
      }
    }
    return null;
  };
  
  // Badge for projects needing attention
  const NeedsAttentionBadge = () => {
    if (projectsData) {
      const count = projectsData.filter(p => p.status === "draft" && p.adminFeedback).length;
      
      if (count > 0) {
        return (
          <Badge variant="destructive" className="ml-auto">
            {count}
          </Badge>
        );
      }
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
          href: ROUTES.CLIENT_DASHBOARD,
          icon: <LayoutDashboard className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Projects",
      items: [
        {
          title: "Active Projects",
          href: ROUTES.CLIENT_PROJECTS, // Main projects page
          icon: <BriefcaseBusiness className="h-5 w-5" />,
          badge: ActiveProjectsBadge,
        },
        {
          title: "Needs Attention",
          href: "/projects/attention", // Will be implemented later
          icon: <FileCheck className="h-5 w-5" />,
          badge: NeedsAttentionBadge,
        },
        {
          title: "Project History",
          href: "/projects/history", // Will be implemented later
          icon: <History className="h-5 w-5" />,
        },
        {
          title: "Create New Project",
          href: "/projects/new", // Existing page
          icon: <Plus className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Directors",
      items: [
        {
          title: "My Shortlisted",
          href: "/directors/shortlisted", // Will be implemented later
          icon: <Star className="h-5 w-5" />,
        },
        {
          title: "All Directors",
          href: ROUTES.DIRECTORS, // Use existing director discovery page
          icon: <Users className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Communication",
      items: [
        {
          title: "Messages",
          href: ROUTES.CLIENT_MESSAGES,
          icon: <MessageSquare className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Account",
      items: [
        {
          title: "Profile",
          href: ROUTES.CLIENT_PROFILE,
          icon: <User className="h-5 w-5" />,
        },
        {
          title: "Settings",
          href: "/settings", // Will be implemented later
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
            <h1 className="text-2xl font-bold text-primary">Distinkt</h1>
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