import React from "react";
import { 
  BarChart3, 
  Camera, 
  Calendar,
  Briefcase,
  MessageSquare,
  BellRing,
  Settings,
  Users,
  Image,
  Tags,
  PenTool
} from "lucide-react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

interface PhotographerLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function PhotographerLayout({ children, title }: PhotographerLayoutProps) {
  const { user } = useAuth();
  
  // Fetch photographer profile data
  const { data: photographerData } = useQuery({
    queryKey: [`/api/photographers/user/${user?.id}`],
    enabled: !!user?.id && user.role === "photographer",
  });
  
  const photographerId = photographerData?.profile?.id || '';

  // Define navigation groups for photographers
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/photographer/dashboard",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "My Portfolio",
          href: '/photographer/portfolio',
          icon: <Camera className="h-5 w-5" />,
          description: "Manage your photography portfolio"
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Public Portfolio",
          href: photographerId ? `/portfolio/photographer/${photographerId}` : '#',
          icon: <Image className="h-5 w-5" />,
          description: "View your public portfolio"
        },
        {
          title: "Tags & Specialties",
          href: "/photographer/tags",
          icon: <Tags className="h-5 w-5" />,
          description: "Manage your photography specialties"
        },
        {
          title: "Projects",
          href: "/photographer/projects",
          icon: <Briefcase className="h-5 w-5" />,
          subItems: [
            {
              title: "Active Projects",
              href: "/photographer/projects",
              icon: <PenTool className="h-5 w-5" />,
            },
            {
              title: "Availability",
              href: "/photographer/availability",
              icon: <Calendar className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Teams",
          href: "/photographer/teams",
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
          href: "/photographer/notifications",
          icon: <BellRing className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Settings",
      items: [
        {
          title: "Account Settings",
          href: "/photographer/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Photographer" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}