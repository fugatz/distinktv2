import React from 'react';
import { Link } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from '@/lib/utils';
import { Button } from "@/components/ui/button";
import { DistinktWordmark } from '@/components/ui/logo';
import { 
  User, 
  LogOut, 
  MessageSquare, 
  FilePlus, 
  GanttChart, 
  Users,
  Settings, 
  Wand2,
  Moon,
  Sun
} from 'lucide-react';
import { useTheme } from '@/components/theme/theme-provider';

import { API_ROUTES } from '@/lib/constants';

// Simple theme toggle component for switching between light and dark mode
const ThemeModeToggle = () => {
  const { theme, setTheme } = useTheme();
  
  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      className="rounded-full"
      onClick={toggleTheme}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
};

// Component to fetch director profile ID and render My Profile link in the navbar
const MyProfileLink: React.FC<{ userId: number }> = ({ userId }) => {
  // Use the questionnaire endpoint to get the director profile ID
  const { data: directorData, isLoading } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(userId)],
    enabled: !!userId,
  });

  if (isLoading) {
    return <span className="text-sm font-medium text-muted-foreground">Loading...</span>;
  }

  if (!directorData?.questionnaire?.directorId) {
    return null;
  }

  const directorId = directorData.questionnaire.directorId;

  return (
    <Link href={`/directors/${directorId}`}>
      <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
        My Profile
      </div>
    </Link>
  );
};

// Component to fetch director profile ID and render My Profile link in the dropdown menu
const DirectorProfileLink: React.FC<{ userId: number }> = ({ userId }) => {
  // Use the questionnaire endpoint to get the director profile ID
  const { data: directorData, isLoading } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(userId)],
    enabled: !!userId,
  });

  if (isLoading || !directorData?.questionnaire?.directorId) {
    return null;
  }

  const directorId = directorData.questionnaire.directorId;

  return (
    <Link href={`/directors/${directorId}`}>
      <div className="flex w-full cursor-pointer items-center">
        <User className="mr-2 h-4 w-4" />
        <span>My Profile</span>
      </div>
    </Link>
  );
};

export const AppHeader: React.FC = () => {
  const { user, logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/">
            <div className="flex items-center">
              <DistinktWordmark 
                width={150}
                height={40}
                className="cursor-pointer" 
              />
            </div>
          </Link>

          {user && (
            <nav className="hidden md:flex items-center gap-6">
              {/* Client and Admin Navigation */}
              {user.role !== 'director' && (
                <>
                  <Link href="/projects">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Projects
                    </div>
                  </Link>
                  <Link href="/directors">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Directors
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                </>
              )}
              
              {/* Director Navigation */}
              {user.role === 'director' && (
                <>
                  <Link href="/director-dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                  <MyProfileLink userId={user.id} />
                </>
              )}
              
              {/* Admin-specific Navigation */}
              {user.role === 'admin' && (
                <Link href="/admin">
                  <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                    Admin
                  </div>
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Dark mode toggle */}
          <ThemeModeToggle />
          
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar>
                    <AvatarImage 
                      src={user.profileImageUrl || undefined} 
                      alt={user.name} 
                    />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <div className="flex w-full cursor-pointer items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </div>
                  </Link>
                </DropdownMenuItem>
                
                <DropdownMenuItem asChild>
                  <Link href="/messages">
                    <div className="flex w-full cursor-pointer items-center">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      <span>Messages</span>
                    </div>
                  </Link>
                </DropdownMenuItem>
                
                {user.role === 'client' && (
                  <DropdownMenuItem asChild>
                    <Link href="/projects/new">
                      <div className="flex w-full cursor-pointer items-center">
                        <FilePlus className="mr-2 h-4 w-4" />
                        <span>Create Project</span>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                )}
                
                {user.role === 'director' && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/director-dashboard">
                        <div className="flex w-full cursor-pointer items-center">
                          <GanttChart className="mr-2 h-4 w-4" />
                          <span>My Projects</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <DirectorProfileLink userId={user.id} />
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/directors/wizard">
                        <div className="flex w-full cursor-pointer items-center">
                          <Wand2 className="mr-2 h-4 w-4" />
                          <span>Profile Wizard</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/director/settings">
                        <div className="flex w-full cursor-pointer items-center">
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Settings</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                
                {user.role === 'admin' && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/projects">
                        <div className="flex w-full cursor-pointer items-center">
                          <GanttChart className="mr-2 h-4 w-4" />
                          <span>Manage Projects</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    
                    <DropdownMenuItem asChild>
                      <Link href="/admin/users">
                        <div className="flex w-full cursor-pointer items-center">
                          <Users className="mr-2 h-4 w-4" />
                          <span>Manage Users</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    
                    <DropdownMenuItem asChild>
                      <Link href="/directors/wizard">
                        <div className="flex w-full cursor-pointer items-center">
                          <Wand2 className="mr-2 h-4 w-4" />
                          <span>Profile Wizard</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/settings">
                        <div className="flex w-full cursor-pointer items-center">
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Settings</span>
                        </div>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                
                <DropdownMenuSeparator />
                
                <DropdownMenuItem
                  className="text-destructive cursor-pointer"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex gap-2">
              <Link href="/login">
                <div>
                  <Button variant="outline" size="sm">
                    Log in
                  </Button>
                </div>
              </Link>
              <Link href="/register">
                <div>
                  <Button size="sm">
                    Sign up
                  </Button>
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};