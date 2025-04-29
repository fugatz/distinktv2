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
import { 
  User, 
  LogOut, 
  MessageSquare, 
  FilePlus, 
  GanttChart, 
  Users,
  Settings
} from 'lucide-react';

import { API_ROUTES } from '@/lib/constants';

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
      <a className="text-sm font-medium transition-colors hover:text-primary">
        My Profile
      </a>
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
      <a className="flex w-full cursor-pointer items-center">
        <User className="mr-2 h-4 w-4" />
        <span>My Profile</span>
      </a>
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
            <a className="flex items-center space-x-2">
              <span className="font-bold text-xl">Distinkt.co</span>
            </a>
          </Link>

          {user && (
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/projects">
                <a className="text-sm font-medium transition-colors hover:text-primary">
                  Projects
                </a>
              </Link>
              {user.role !== 'director' && (
                <Link href="/directors">
                  <a className="text-sm font-medium transition-colors hover:text-primary">
                    Directors
                  </a>
                </Link>
              )}
              <Link href="/messages">
                <a className="text-sm font-medium transition-colors hover:text-primary">
                  Messages
                </a>
              </Link>
              {user.role === 'director' && (
                <>
                  <Link href="/director-dashboard">
                    <a className="text-sm font-medium transition-colors hover:text-primary">
                      My Projects
                    </a>
                  </Link>
                  <MyProfileLink userId={user.id} />
                </>
              )}
              {user.role === 'admin' && (
                <Link href="/admin">
                  <a className="text-sm font-medium transition-colors hover:text-primary">
                    Admin
                  </a>
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-4">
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
                    <a className="flex w-full cursor-pointer items-center">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </a>
                  </Link>
                </DropdownMenuItem>
                
                <DropdownMenuItem asChild>
                  <Link href="/messages">
                    <a className="flex w-full cursor-pointer items-center">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      <span>Messages</span>
                    </a>
                  </Link>
                </DropdownMenuItem>
                
                {user.role === 'client' && (
                  <DropdownMenuItem asChild>
                    <Link href="/projects/new">
                      <a className="flex w-full cursor-pointer items-center">
                        <FilePlus className="mr-2 h-4 w-4" />
                        <span>Create Project</span>
                      </a>
                    </Link>
                  </DropdownMenuItem>
                )}
                
                {user.role === 'director' && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/director-dashboard">
                        <a className="flex w-full cursor-pointer items-center">
                          <GanttChart className="mr-2 h-4 w-4" />
                          <span>My Projects</span>
                        </a>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <DirectorProfileLink userId={user.id} />
                    </DropdownMenuItem>
                  </>
                )}
                
                {user.role === 'admin' && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/admin/projects">
                        <a className="flex w-full cursor-pointer items-center">
                          <GanttChart className="mr-2 h-4 w-4" />
                          <span>Manage Projects</span>
                        </a>
                      </Link>
                    </DropdownMenuItem>
                    
                    <DropdownMenuItem asChild>
                      <Link href="/admin/users">
                        <a className="flex w-full cursor-pointer items-center">
                          <Users className="mr-2 h-4 w-4" />
                          <span>Manage Users</span>
                        </a>
                      </Link>
                    </DropdownMenuItem>
                    
                    <DropdownMenuItem asChild>
                      <Link href="/admin/settings">
                        <a className="flex w-full cursor-pointer items-center">
                          <Settings className="mr-2 h-4 w-4" />
                          <span>Settings</span>
                        </a>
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
                <a>
                  <Button variant="outline" size="sm">
                    Log in
                  </Button>
                </a>
              </Link>
              <Link href="/register">
                <a>
                  <Button size="sm">
                    Sign up
                  </Button>
                </a>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};