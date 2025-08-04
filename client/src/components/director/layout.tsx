import React from "react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { API_ROUTES, ROUTES } from "@/lib/constants";
import {
  BarChart3,
  FileText,
  MessageSquare,
  Settings,
  UserCircle,
  VideoIcon,
  PenTool,
  BellRing,
  CalendarClock,
  Briefcase,
  Users,
  Pencil,
  Tags,
  Edit,
  ClipboardList,
} from "lucide-react";

interface DirectorLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function DirectorLayout({ children, title }: DirectorLayoutProps) {
  const { user } = useAuth();
  
  // Fetch the director profile ID using the current director profile endpoint
  const { data: directorProfile } = useQuery({
    queryKey: ['/api/director/profile/current'],
    queryFn: async () => {
      if (!user || user.role !== "director") {
        return null;
      }
      
      const res = await fetch('/api/director/profile/current', { 
        credentials: "include" 
      });
      
      if (!res.ok) {
        return null;
      }
      
      return await res.json();
    },
    enabled: !!user && user.role === "director",
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes to prevent repeated calls
  });
  
  // Extract the director profile ID from the profile data
  const directorId = directorProfile?.id || '';

  // Define navigation groups for directors
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/director-dashboard",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "My Portfolio",
          href: '/director/portfolio',
          icon: <Pencil className="h-5 w-5" />,
          description: "Edit my portfolio and professional information"
        },
        {
          title: "Edit Profile",
          href: ROUTES.DIRECTOR_PROFILE_EDIT,
          icon: <Edit className="h-5 w-5" />,
          description: "Edit your profile information and settings"
        },
        {
          title: "Edit Questionnaire",
          href: ROUTES.DIRECTOR_QUESTIONNAIRE,
          icon: <ClipboardList className="h-5 w-5" />,
          description: "Complete your professional questionnaire"
        },
        {
          title: "Tags & Specialties",
          href: "/director/tags",
          icon: <Tags className="h-5 w-5" />,
          description: "Manage your professional tags and specialties"
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Public Portfolio",
          href: user?.urlSlug ? `/portfolio/${user.urlSlug}` : (directorId ? `/portfolio/director/${directorId}` : '#'),
          icon: <VideoIcon className="h-5 w-5" />,
          description: "View my public-facing portfolio as others see it"
        },
        {
          title: "Projects",
          href: "/director-dashboard",
          icon: <Briefcase className="h-5 w-5" />,
          subItems: [
            {
              title: "Active Projects",
              href: "/director-dashboard",
              icon: <PenTool className="h-5 w-5" />,
            },
            {
              title: "Availability",
              href: directorId ? `/directors/${directorId}/availability` : "/director/availability",
              icon: <CalendarClock className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Teams",
          href: "/team-dashboard",
          icon: <Users className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Communication",
      items: [
        {
          title: "Messages",
          href: "/messages",
          icon: <MessageSquare className="h-5 w-5" />,
        },
        {
          title: "Notifications",
          href: "/director/notifications",
          icon: <BellRing className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Settings",
      items: [
        {
          title: "Account Settings",
          href: "/director/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Director" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}