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
import { useProfileImage } from '@/hooks/use-profile-image';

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

  if (!(directorData as any)?.questionnaire?.directorId) {
    return null;
  }

  const directorId = (directorData as any).questionnaire.directorId;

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
  const { data: directorData } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(userId)],
    enabled: !!userId,
  });

  if (!(directorData as any)?.questionnaire?.directorId) {
    return null;
  }

  const directorId = (directorData as any).questionnaire.directorId;

  return (
    <Link href={`/directors/${directorId}`}>
      <div className="flex w-full cursor-pointer items-center">
        <User className="mr-2 h-4 w-4" />
        <span>My Profile</span>
      </div>
    </Link>
  );
};

const ProfileAvatar: React.FC<{ user: any }> = ({ user }) => {
  const { profileImageUrl } = useProfileImage(user);

  // Debug: Log sidebar profile image data
  React.useEffect(() => {
    console.log('🔍 Sidebar Profile Avatar Debug:', {
      userId: user?.id,
      userRole: user?.role,
      userProfileImageUrl: user?.profileImageUrl,
      hookResult: profileImageUrl,
      timestamp: Date.now()
    });
  }, [user?.profileImageUrl, profileImageUrl]);

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include',
      });
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-full">
          <Avatar>
            <AvatarImage 
              src={profileImageUrl || undefined} 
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
  );
};

export const AppHeader: React.FC = () => {
  const { user } = useAuth();

  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link href="/">
                <DistinktWordmark className="h-8 w-auto text-black cursor-pointer hover:opacity-80 transition-opacity" />
              </Link>
            </div>
          </div>

          {/* Navigation */}
          {user && (
            <nav className="hidden md:flex md:items-center md:space-x-8">
              {/* Client Navigation */}
              {user.role === 'client' && (
                <>
                  <Link href="/dashboard">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Dashboard
                    </div>
                  </Link>
                  <Link href="/projects">
                    <div className="text-sm font-medium transition-colors hover:text-[#6A8D8D] cursor-pointer">
                      Projects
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

          <div className="flex items-center gap-2 sm:gap-4">
            {user ? (
              <ProfileAvatar user={user} />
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
      </div>
    </header>
  );
};