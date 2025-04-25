import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user } = useAuth();
  const [location] = useLocation();
  
  // Check if user is admin
  if (!user || user.role !== "admin") {
    return (
      <div className="container mx-auto py-8">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don't have permission to access the admin panel.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      
      <div className="flex flex-col md:flex-row gap-8">
        {/* Navigation */}
        <div className="w-full md:w-64 mb-6 md:mb-0">
          <NavigationMenu orientation="vertical" className="w-full max-w-none">
            <NavigationMenuList className="flex flex-col space-y-2 w-full">
              <NavigationMenuItem className="w-full">
                <Link href="/admin">
                  <NavigationMenuLink 
                    className={navigationMenuTriggerStyle() + " w-full justify-start " + 
                      (location === "/admin" ? "bg-muted" : "")}
                  >
                    Dashboard
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem className="w-full">
                <Link href="/admin/users">
                  <NavigationMenuLink 
                    className={navigationMenuTriggerStyle() + " w-full justify-start " + 
                      (location.startsWith("/admin/users") ? "bg-muted" : "")}
                  >
                    User Management
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem className="w-full">
                <Link href="/admin/tags">
                  <NavigationMenuLink 
                    className={navigationMenuTriggerStyle() + " w-full justify-start " + 
                      (location.startsWith("/admin/tags") ? "bg-muted" : "")}
                  >
                    Tag Management
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem className="w-full">
                <Link href="/admin/projects">
                  <NavigationMenuLink 
                    className={navigationMenuTriggerStyle() + " w-full justify-start " + 
                      (location.startsWith("/admin/projects") ? "bg-muted" : "")}
                  >
                    Project Review
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem className="w-full">
                <Link href="/admin/settings">
                  <NavigationMenuLink 
                    className={navigationMenuTriggerStyle() + " w-full justify-start " + 
                      (location.startsWith("/admin/settings") ? "bg-muted" : "")}
                  >
                    Platform Settings
                  </NavigationMenuLink>
                </Link>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </div>
        
        {/* Main Content */}
        <div className="flex-1 bg-card rounded-lg border p-6">
          {children}
        </div>
      </div>
    </div>
  );
}