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
  Wand2
} from 'lucide-react';

import { API_ROUTES, ROUTES } from '@/lib/constants';

// Helper function to get the correct profile route based on user role
const getProfileRouteForRole = (role: string): string => {
  switch (role) {
    case 'director':
      return ROUTES.DIRECTOR_PROFILE_EDIT;
    case 'photographer':
      return ROUTES.PHOTOGRAPHER_PROFILE_EDIT;
    case 'editor':
      return ROUTES.EDITOR_PROFILE_EDIT;
    case 'creator':
      return ROUTES.CREATOR_PROFILE_EDIT;
    case 'client':
      return ROUTES.CLIENT_PROFILE;
    case 'admin':
      return ROUTES.ADMIN_SETTINGS;
    default:
      return '/profile'; // fallback
  }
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
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-3 sm:gap-6">
          <Link href="/">
            <div className="flex items-center">
              <DistinktWordmark 
                className="cursor-pointer text-base sm:text-xl" 
              />
            </div>
          </Link>
          
          {/* Public Navigation - always visible */}
          <nav className="flex items-center gap-2 sm:gap-4 lg:gap-6">
            <Link href="/about">
              <div className="text-xs sm:text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer whitespace-nowrap">
                About
              </div>
            </Link>
            <Link href="/how-it-works">
              <div className="text-xs sm:text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer whitespace-nowrap">
                How it works
              </div>
            </Link>
          </nav>

          {user && (
            <nav className="hidden md:flex items-center gap-6">
              {/* Client and Admin Navigation */}
              {user.role !== 'director' && (
                <>
                  <Link href="/projects">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Projects
                    </div>
                  </Link>
                  <Link href="/directors">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Directors
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                </>
              )}
              
              {/* Director Navigation */}
              {user.role === 'director' && (
                <>
                  <Link href="/director-dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                </>
              )}
              
              {/* Photographer Navigation */}
              {user.role === 'photographer' && (
                <>
                  <Link href="/photographer/dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                </>
              )}
              
              {/* Editor Navigation */}
              {user.role === 'editor' && (
                <>
                  <Link href="/editor/dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                </>
              )}
              
              {/* Creator Navigation */}
              {user.role === 'creator' && (
                <>
                  <Link href="/creator/dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                      Messages
                    </div>
                  </Link>
                  <MyProfileLink userId={user.id} />
                </>
              )}
              
              {/* Admin-specific Navigation */}
              {user.role === 'admin' && (
                <Link href="/admin">
                  <div className="text-sm font-medium transition-colors hover:text-[#FFA500] cursor-pointer">
                    Admin
                  </div>
                </Link>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-full">
                  <Avatar>
                    <AvatarImage 
                      src={user.profileImageUrl || undefined} 
                      alt={user.name || "User"} 
                    />
                    <AvatarFallback>{getInitials(user.name || user.email || "U")}</AvatarFallback>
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
                  <Link href={getProfileRouteForRole(user.role)}>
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
            <div className="flex items-center gap-2 sm:gap-4">
              <Link href="/login">
                <Button variant="outline" className="text-xs sm:text-sm font-medium h-8 px-3 sm:h-10 sm:px-4">
                  Log in
                </Button>
              </Link>
              <Link href="/register">
                <Button className="bg-black text-[#6a8d8d] hover:bg-gray-800 text-xs sm:text-sm font-medium h-8 px-3 sm:h-10 sm:px-4">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};