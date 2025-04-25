import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  BarChart3, 
  Users, 
  Settings, 
  Tag, 
  Folder, 
  Home,
  Layers 
} from "lucide-react";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger 
} from "@/components/ui/tooltip";
import { ROUTES } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/utils";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  // Routes configuration for admin sidebar
  const navItems = [
    { 
      href: ROUTES.ADMIN, 
      label: "Dashboard", 
      icon: <BarChart3 className="h-5 w-5" /> 
    },
    { 
      href: ROUTES.ADMIN_USERS, 
      label: "Users", 
      icon: <Users className="h-5 w-5" /> 
    },
    { 
      href: ROUTES.ADMIN_TAGS, 
      label: "Tags", 
      icon: <Tag className="h-5 w-5" /> 
    },
    { 
      href: ROUTES.ADMIN_PROJECTS, 
      label: "Projects", 
      icon: <Folder className="h-5 w-5" /> 
    },
    { 
      href: ROUTES.ADMIN_SETTINGS, 
      label: "Settings", 
      icon: <Settings className="h-5 w-5" /> 
    },
  ];

  // Check if a route is active
  const isActive = (path: string) => {
    return location === path;
  };

  // If user is not an admin, redirect
  if (!user || user.role !== "admin") {
    return (
      <div className="flex items-center justify-center h-screen flex-col gap-4">
        <h1 className="text-2xl font-bold">Admin Access Required</h1>
        <p className="text-muted-foreground mb-4">You don't have permission to access this area.</p>
        <Link href={ROUTES.HOME}>
          <Button>
            <Home className="mr-2 h-4 w-4" />
            Return to Home
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      {/* Sidebar */}
      <aside className="hidden md:flex md:flex-col bg-muted/40 border-r">
        {/* Admin Brand */}
        <div className="p-4 border-b">
          <Link href={ROUTES.ADMIN} className="inline-flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">Admin Panel</span>
          </Link>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                  isActive(item.href)
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </div>
            </Link>
          ))}
        </nav>
        
        {/* Return to App Button */}
        <div className="p-4 border-t">
          <Link href={ROUTES.HOME}>
            <Button variant="outline" className="w-full justify-start">
              <Home className="mr-2 h-4 w-4" />
              Return to App
            </Button>
          </Link>
        </div>
      </aside>
      
      {/* Main Content */}
      <div className="flex flex-col min-h-screen">
        {/* Admin Header */}
        <header className="border-b bg-background px-4 py-3 flex items-center justify-between">
          {/* Mobile Logo and Menu */}
          <div className="md:hidden flex items-center">
            <Link href={ROUTES.ADMIN} className="inline-flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              <span className="font-bold text-lg">Admin</span>
            </Link>
          </div>
          
          {/* Mobile Navigation */}
          <nav className="md:hidden flex space-x-2">
            <TooltipProvider>
              {navItems.map((item) => (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>
                    <Link href={item.href}>
                      <Button 
                        variant={isActive(item.href) ? "default" : "ghost"} 
                        size="icon" 
                        className="h-9 w-9"
                      >
                        {item.icon}
                        <span className="sr-only">{item.label}</span>
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </TooltipProvider>
          </nav>
          
          {/* User Menu */}
          <div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.profileImageUrl || undefined} alt={user.name} />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={ROUTES.ADMIN_SETTINGS}>Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={ROUTES.HOME}>Return to App</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-red-600 cursor-pointer"
                  onClick={() => logout()}
                >
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        
        {/* Page Content */}
        <main className="flex-1 px-4 md:px-6 lg:px-8 py-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}