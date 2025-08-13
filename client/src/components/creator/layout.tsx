import React from "react";
import { 
  BarChart3, 
  Video, 
  Calendar,
  Briefcase,
  MessageSquare,
  BellRing,
  Settings,
  Users,
  Play,
  Tags,
  PenTool,
  TrendingUp,
  Package,
  DollarSign,
  Edit,
  ClipboardList
} from "lucide-react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { ROUTES } from "@/lib/constants";

interface CreatorLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function CreatorLayout({ children, title }: CreatorLayoutProps) {
  const { user } = useAuth();
  
  // Fetch creator profile data
  const { data: creatorData } = useQuery({
    queryKey: ["/api/creator/profile/current"],
    enabled: !!user && user.role === "creator",
  });
  
  // Safely extract and validate creator ID
  const getValidCreatorId = () => {
    if (!(creatorData as any)?.id) return null;
    const id = typeof (creatorData as any).id === 'string' ? parseInt((creatorData as any).id, 10) : (creatorData as any).id;
    return isNaN(id) ? null : id;
  };
  
  const creatorId = getValidCreatorId();

  // Define navigation groups for creators
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/creator/dashboard",
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          title: "Analytics",
          href: "/creator/analytics",
          icon: <TrendingUp className="h-5 w-5" />,
          description: "View your performance metrics"
        },
        {
          title: "My Portfolio",
          href: '/creator/portfolio',
          icon: <Video className="h-5 w-5" />,
          description: "Manage your content portfolio"
        },
        {
          title: "Edit Profile",
          href: ROUTES.CREATOR_PROFILE_EDIT,
          icon: <Edit className="h-5 w-5" />,
          description: "Edit your profile information and settings"
        },
        {
          title: "Edit Questionnaire",
          href: ROUTES.CREATOR_QUESTIONNAIRE,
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
          href: creatorId ? `/portfolio/creator/${creatorId}` : '#',
          icon: <Play className="h-5 w-5" />,
          description: "View your public portfolio"
        },
        {
          title: "Content Packages",
          href: "/creator/packages",
          icon: <Package className="h-5 w-5" />,
          description: "Manage your content offerings"
        },
        {
          title: "Tags & Niches",
          href: "/creator/tags",
          icon: <Tags className="h-5 w-5" />,
          description: "Manage your content niches"
        },
        {
          title: "Projects",
          href: "/creator/projects",
          icon: <Briefcase className="h-5 w-5" />,
          subItems: [
            {
              title: "Active Projects",
              href: "/creator/projects",
              icon: <PenTool className="h-5 w-5" />,
            },
            {
              title: "Availability",
              href: "/creator/availability",
              icon: <Calendar className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Earnings",
          href: "/creator/earnings",
          icon: <DollarSign className="h-5 w-5" />,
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
          href: "/creator/notifications",
          icon: <BellRing className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Settings",
      items: [
        {
          title: "Account Settings",
          href: "/creator/settings",
          icon: <Settings className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Creator" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}