import React from "react";
import { 
  BarChart3, 
  Film, 
  Calendar,
  Briefcase,
  MessageSquare,
  BellRing,
  Settings,
  Users,
  FileVideo,
  Tags,
  PenTool,
  Scissors,
  Edit,
  ClipboardList
} from "lucide-react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { ROUTES } from "@/lib/constants";

interface EditorLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function EditorLayout({ children, title }: EditorLayoutProps) {
  const { user } = useAuth();
  
  // Fetch editor profile data
  const { data: editorData } = useQuery({
    queryKey: ["/api/editor/profile/current"],
    enabled: !!user && user.role === "editor",
  });
  
  const editorId = (editorData as any)?.id || '';

  // Define navigation groups for editors
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/editor/dashboard",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "My Portfolio",
          href: '/editor/portfolio',
          icon: <Film className="h-5 w-5" />,
          description: "Manage your editing portfolio"
        },
        {
          title: "Edit Profile",
          href: ROUTES.EDITOR_PROFILE_EDIT,
          icon: <Edit className="h-5 w-5" />,
          description: "Edit your profile information and settings",
          subItems: [
            {
              title: "Tags & Specialties",
              href: "/editor/tags",
              icon: <Tags className="h-5 w-5" />,
              description: "Manage your editing specialties"
            },
            {
              title: "Software & Skills",
              href: "/editor/skills",
              icon: <Scissors className="h-5 w-5" />,
              description: "Update your software proficiencies"
            },
          ]
        },
        {
          title: "Edit Questionnaire",
          href: ROUTES.EDITOR_QUESTIONNAIRE,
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
          href: user?.urlSlug ? `/portfolio/${user.urlSlug}` : (editorId ? `/portfolio/editor/${editorId}` : '#'),
          icon: <FileVideo className="h-5 w-5" />,
          description: "View your public portfolio"
        },

        {
          title: "Projects",
          href: "/editor/projects",
          icon: <Briefcase className="h-5 w-5" />,
          subItems: [
            {
              title: "Active Projects",
              href: "/editor/projects",
              icon: <PenTool className="h-5 w-5" />,
            },
            {
              title: "Availability",
              href: "/editor/availability",
              icon: <Calendar className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Teams",
          href: "/editor/teams",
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
          href: "/editor/notifications",
          icon: <BellRing className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Settings",
      items: [
        {
          title: "Account Settings",
          href: "/editor/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Editor" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}