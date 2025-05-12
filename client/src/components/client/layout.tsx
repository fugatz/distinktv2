import React from "react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { ROUTES } from "@/lib/constants";
import {
  BarChart3,
  FileText,
  MessageSquare,
  Settings,
  Building,
  PlusCircle,
  Folder,
  Clock,
  Users,
  BellRing,
  FileCheck,
  UserCircle,
  Briefcase,
} from "lucide-react";

interface ClientLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function ClientLayout({ children, title }: ClientLayoutProps) {
  // Define navigation groups for clients
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/client",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "My Profile",
          href: ROUTES.CLIENT_PROFILE,
          icon: <UserCircle className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Projects",
      items: [
        {
          title: "All Projects",
          href: "/projects",
          icon: <Briefcase className="h-5 w-5" />,
        },
        {
          title: "Create Project",
          href: "/projects/new",
          icon: <PlusCircle className="h-5 w-5" />,
        },
        {
          title: "Project History",
          href: "/projects/history",
          icon: <Clock className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Organization",
      items: [
        {
          title: "Companies",
          href: "/companies",
          icon: <Building className="h-5 w-5" />,
        },
        {
          title: "Teams",
          href: "/team-dashboard",
          icon: <Users className="h-5 w-5" />,
        },
        {
          title: "Resources",
          href: "/resources",
          icon: <Folder className="h-5 w-5" />,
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
          href: "/client/notifications",
          icon: <BellRing className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Settings",
      items: [
        {
          title: "Account Settings",
          href: "/client/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Client" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}