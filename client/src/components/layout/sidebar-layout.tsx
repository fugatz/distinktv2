import React, { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn, getInitials } from "@/lib/utils";
import {
  Menu,
  X,
  LogOut,
  User,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Separator } from "@/components/ui/separator";
// Badge import removed as it's not used in this component
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProfileImage } from '@/hooks/use-profile-image';

export interface NavGroup {
  name: string;
  items: NavItem[];
}

export interface NavItem {
  title: string;
  href: string;
  icon: JSX.Element;
  badge?: () => JSX.Element | null;
  subItems?: NavItem[];
  description?: string; // Optional description for tooltips or additional context
}

interface SidebarLayoutProps {
  children: React.ReactNode;
  title?: string;
  navGroups: NavGroup[];
  headerTitle: string;
}

export default function SidebarLayout({ 
  children, 
  title, 
  navGroups, 
  headerTitle 
}: SidebarLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState(location);
  
  // Get profile image using custom hook
  const { profileImageUrl } = useProfileImage(user || { role: '', id: 0 });
  
  // Update current path when location changes
  useEffect(() => {
    setCurrentPath(location);
  }, [location]);
  
  // Helper function to check if a path is active
  const isActive = (path: string): boolean => {
    // Exact match
    if (currentPath === path) return true;
    
    // Handle special cases for nested routes
    if (path !== '/' && currentPath.startsWith(path + '/')) {
      return true;
    }
    
    // Special handling for profile edit routes and their sub-items
    if (path === '/editor-profile-edit' && (
      currentPath.includes('/editor/profile/') && currentPath.includes('/edit') ||
      currentPath === '/editor/tags' ||
      currentPath === '/editor/skills'
    )) {
      return true;
    }
    if (path === '/director-profile-edit' && (
      currentPath.includes('/director/profile/') && currentPath.includes('/edit') ||
      currentPath === '/director/tags'
    )) {
      return true;
    }
    if (path === '/photographer-profile-edit' && (
      currentPath.includes('/photographer/profile/') && currentPath.includes('/edit') ||
      currentPath === '/photographer/tags'
    )) {
      return true;
    }
    if (path === '/creator-profile-edit' && (
      currentPath.includes('/creator/profile/') && currentPath.includes('/edit') ||
      currentPath === '/creator/tags'
    )) {
      return true;
    }
    
    return false;
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Close sidebar when clicking outside on mobile
  const handleOverlayClick = () => {
    setSidebarOpen(false);
  };

  // Handle keyboard navigation
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setSidebarOpen(false);
    }
  };

  return (
    <div className="w-full bg-background" onKeyDown={handleKeyDown}>
      {/* Mobile sidebar toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 right-4 z-50 md:hidden"
        onClick={toggleSidebar}
        aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={sidebarOpen}
      >
        {sidebarOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <Menu className="h-6 w-6" />
        )}
      </Button>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={handleOverlayClick}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 transform bg-white border-r border-gray-200 p-4 shadow-lg transition-transform duration-200 ease-in-out overflow-y-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          "md:translate-x-0"
        )}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between mb-6 mt-2">
            <h1 className="text-xl font-bold text-primary">{headerTitle}</h1>
            
            {/* User Profile Dropdown */}
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-10 w-10 rounded-full p-0">
                    <Avatar className="h-8 w-8">
                      {profileImageUrl && (
                        <AvatarImage 
                          src={profileImageUrl} 
                          alt={user.name || "User"} 
                        />
                      )}
                      <AvatarFallback>
                        {getInitials(user.name || user.email || "U")}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {user.name || "User"}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/director/profile" className="flex w-full">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/director/settings" className="flex w-full">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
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
                        role="menuitem"
                        aria-current={isActive(item.href) ? "page" : undefined}
                      >
                        {item.icon}
                        <span className="ml-3 flex-1 min-w-0">{item.title}</span>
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
                              role="menuitem"
                              aria-current={isActive(subItem.href) ? "page" : undefined}
                            >
                              {subItem.icon}
                              <span className="ml-3 flex-1 min-w-0">{subItem.title}</span>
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
        </div>
      </div>

      {/* Main content */}
      <div className={cn(
        "transition-all duration-200 ease-in-out pb-24",
        "pt-20 md:pt-6 md:ml-72 px-6 py-6 md:p-6"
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