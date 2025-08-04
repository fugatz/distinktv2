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
  PenTool,
  Edit,
  ClipboardList
} from "lucide-react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { ROUTES } from "@/lib/constants";

interface PhotographerLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function PhotographerLayout({ children, title }: PhotographerLayoutProps) {
  const { user } = useAuth();
  
  // Fetch photographer profile data
  const { data: photographerData } = useQuery({
    queryKey: ["/api/photographer/profile/current"],
    enabled: !!user && user.role === "photographer",
  });
  
  const photographerId = (photographerData as any)?.id || '';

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
        {
          title: "Edit Profile",
          href: ROUTES.PHOTOGRAPHER_PROFILE_EDIT,
          icon: <Edit className="h-5 w-5" />,
          description: "Edit your profile information and settings"
        },
        {
          title: "Edit Questionnaire",
          href: ROUTES.PHOTOGRAPHER_QUESTIONNAIRE,
          icon: <ClipboardList className="h-5 w-5" />,
          description: "Complete your professional questionnaire"
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Public Portfolio",
          href: user?.urlSlug ? `/portfolio/${user.urlSlug}` : (photographerId ? `/portfolio/photographer/${photographerId}` : '#'),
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