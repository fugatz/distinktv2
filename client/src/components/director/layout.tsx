import React from "react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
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
  // Define navigation groups for directors
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/director",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "My Profile",
          href: "/director/profile",
          icon: <UserCircle className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Portfolio",
          href: "/director/portfolio",
          icon: <VideoIcon className="h-5 w-5" />,
        },
        {
          title: "Projects",
          href: "/director/projects",
          icon: <Briefcase className="h-5 w-5" />,
          subItems: [
            {
              title: "Active Projects",
              href: "/director/projects/active",
              icon: <PenTool className="h-5 w-5" />,
            },
            {
              title: "Availability",
              href: "/director/projects/availability",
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