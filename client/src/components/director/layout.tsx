import React from "react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { API_ROUTES } from "@/lib/constants";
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
} from "lucide-react";

interface DirectorLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function DirectorLayout({ children, title }: DirectorLayoutProps) {
  const { user } = useAuth();
  
  // Fetch the director profile ID using the questionnaire endpoint
  const { data: directorData } = useQuery({
    queryKey: [API_ROUTES.DIRECTOR_QUESTIONNAIRE(user?.id || 0)],
    queryFn: async () => {
      if (!user || user.role !== "director") {
        return null;
      }
      
      const res = await fetch(
        API_ROUTES.DIRECTOR_QUESTIONNAIRE(user.id), 
        { credentials: "include" }
      );
      
      if (!res.ok) {
        return null;
      }
      
      return await res.json();
    },
    enabled: !!user && user.role === "director",
  });
  
  // Extract the director profile ID from the questionnaire data
  const directorId = directorData?.questionnaire?.directorId || '';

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
          title: "My Profile",
          href: directorId ? `/directors/${directorId}` : '/director/profile',
          icon: <UserCircle className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Portfolio",
          href: directorId ? `/directors/${directorId}` : '/director/portfolio',
          icon: <VideoIcon className="h-5 w-5" />,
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