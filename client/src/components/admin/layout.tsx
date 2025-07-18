import React from "react";
import SidebarLayout, { NavGroup } from "@/components/layout/sidebar-layout";
import {
  BarChart3,
  Tags,
  Users,
  Settings,
  FileText,
  MessageSquare,
  CheckCircle,
  Brain,
  Clock,
  FileCheck,
  Bell,
  Shield,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_API_ROUTES } from "@/lib/constants";

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function AdminLayout({ children, title }: AdminLayoutProps) {
  // Fetch pending projects count for badge
  const { data: pendingCountData } = useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60, // 1 minute
  });
  
  // Badge for pending reviews
  const PendingBadge = () => {
    if (pendingCountData && pendingCountData.count > 0) {
      return (
        <Badge variant="secondary" className="ml-auto">
          {pendingCountData.count}
        </Badge>
      );
    }
    return null;
  };

  // Define navigation groups for better organization
  const navGroups: NavGroup[] = [
    {
      name: "Overview",
      items: [
        {
          title: "Dashboard",
          href: "/admin",
          icon: <BarChart3 className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Content",
      items: [
        {
          title: "Projects",
          href: "/admin/projects",
          icon: <FileText className="h-5 w-5" />,
          subItems: [
            {
              title: "Project Reviews",
              href: "/admin/projects/review",
              icon: <FileCheck className="h-5 w-5" />,
              badge: PendingBadge,
            },
            {
              title: "AI Matching",
              href: "/admin/projects/matching",
              icon: <Brain className="h-5 w-5" />,
            },
            {
              title: "Availability Check",
              href: "/admin/projects/availability",
              icon: <Clock className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Creative Talent",
          href: "/admin/users",
          icon: <Users className="h-5 w-5" />,
          subItems: [
            {
              title: "Directors",
              href: "/admin/directors",
              icon: <Users className="h-5 w-5" />,
            },
            {
              title: "Creators",
              href: "/admin/creators",
              icon: <Users className="h-5 w-5" />,
            },
            {
              title: "Photographers",
              href: "/admin/photographers",
              icon: <Users className="h-5 w-5" />,
            },
            {
              title: "Editors",
              href: "/admin/editors",
              icon: <Users className="h-5 w-5" />,
            },
            {
              title: "Music Analysis",
              href: "/admin/music-analysis",
              icon: <Brain className="h-5 w-5" />,
            },
            {
              title: "Music Personality",
              href: "/admin/music-personality",
              icon: <Brain className="h-5 w-5" />,
            },
            {
              title: "Director Agreements",
              href: "/admin/director-agreements",
              icon: <CheckCircle className="h-5 w-5" />,
            },
            {
              title: "Director Verification",
              href: "/admin/verification",
              icon: <Shield className="h-5 w-5" />,
            },
          ]
        },
        {
          title: "Tags",
          href: "/admin/tags",
          icon: <Tags className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "Communication",
      items: [
        {
          title: "Messages",
          href: "/admin/messages",
          icon: <MessageSquare className="h-5 w-5" />,
        },
        {
          title: "Notifications",
          href: "/admin/notifications",
          icon: <Bell className="h-5 w-5" />,
        },
      ]
    },
    {
      name: "System",
      items: [
        {
          title: "Settings",
          href: "/admin/settings",
          icon: <Settings className="h-5 w-5" />,
        },
        {
          title: "Agreements",
          href: "/admin/agreements",
          icon: <FileText className="h-5 w-5" />,
        },
        {
          title: "Bulk Upload",
          href: "/admin/bulk-upload",
          icon: <Upload className="h-5 w-5" />,
        },
      ]
    }
  ];

  return (
    <SidebarLayout 
      headerTitle="Distinkt Admin" 
      navGroups={navGroups} 
      title={title}
    >
      {children}
    </SidebarLayout>
  );
}