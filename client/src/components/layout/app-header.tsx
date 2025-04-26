import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ROUTES } from "@/lib/constants";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth";
import { getInitials } from "@/lib/utils";

export function AppHeader() {
  const { user } = useAuth();
  const [location] = useLocation();
  
  const isActive = (path: string) => {
    return location === path;
  };

  const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link 
      href={href}
      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
        isActive(href)
          ? "border-primary text-gray-900"
          : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
      }`}
    >
      {children}
    </Link>
  );

  const MobileNavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link 
      href={href}
      className={`block px-3 py-2 rounded-md text-base font-medium ${
        isActive(href)
          ? "bg-primary text-white"
          : "text-gray-700 hover:bg-gray-100"
      }`}
    >
      {children}
    </Link>
  );

  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href={ROUTES.HOME} className="font-bold text-2xl text-primary">
                distinkt<span className="text-amber-500">.</span>co
              </Link>
            </div>
            <nav className="hidden sm:ml-6 sm:flex sm:space-x-8">
              <NavLink href={ROUTES.DIRECTORS}>Discover Directors</NavLink>
              <NavLink href={ROUTES.SERVICES}>Services</NavLink>
              {user && <NavLink href={ROUTES.DASHBOARD}>Projects</NavLink>}
              {user && user.role === "admin" && <NavLink href={ROUTES.ADMIN}>Admin</NavLink>}
              <NavLink href={ROUTES.HOW_IT_WORKS}>How It Works</NavLink>
            </nav>
          </div>
          
          <div className="hidden sm:ml-6 sm:flex sm:items-center">
            {user ? (
              <div className="flex items-center space-x-4">
                <Badge variant={user.role === "director" ? "blue" : "amber"} size="lg">
                  {user.role === "director" ? "Director" : user.role === "client" ? "Client" : "Admin"}
                </Badge>
                <Button variant="ghost" size="icon">
                  <Bell className="h-6 w-6 text-gray-400 hover:text-gray-500" />
                </Button>
                <Avatar>
                  <AvatarImage src={user.profileImageUrl || undefined} alt={user.name} />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link href={ROUTES.LOGIN}>
                  <Button variant="outline">Log in</Button>
                </Link>
                <Link href={ROUTES.REGISTER}>
                  <Button>Sign up</Button>
                </Link>
              </div>
            )}
          </div>
          
          <div className="-mr-2 flex items-center sm:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary"
                >
                  <span className="sr-only">Open main menu</span>
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="sm:hidden">
                <div className="pt-5 pb-6 px-2 space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Link href={ROUTES.HOME} className="font-bold text-xl text-primary">
                          distinkt<span className="text-amber-500">.</span>co
                      </Link>
                    </div>
                  </div>
                  <div className="mt-6">
                    <div className="space-y-1">
                      <MobileNavLink href={ROUTES.DIRECTORS}>
                        Discover Directors
                      </MobileNavLink>
                      <MobileNavLink href={ROUTES.SERVICES}>
                        Services
                      </MobileNavLink>
                      {user && (
                        <MobileNavLink href={ROUTES.DASHBOARD}>
                          Projects
                        </MobileNavLink>
                      )}
                      {user && user.role === "admin" && (
                        <MobileNavLink href={ROUTES.ADMIN}>
                          Admin
                        </MobileNavLink>
                      )}
                      <MobileNavLink href={ROUTES.HOW_IT_WORKS}>
                        How It Works
                      </MobileNavLink>
                    </div>
                  </div>
                  {!user && (
                    <div className="pt-4 flex flex-col space-y-2">
                      <Link href={ROUTES.LOGIN}>
                        <Button variant="outline" className="w-full">Log in</Button>
                      </Link>
                      <Link href={ROUTES.REGISTER}>
                        <Button className="w-full">Sign up</Button>
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
