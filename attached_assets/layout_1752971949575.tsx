import React, { useMemo } from "react";
import SidebarLayout, { NavGroup } from "./sidebar-layout";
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
  Video,
  Camera,
  Scissors,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "./components/ui/alert";
import { ProjectTabs } from "@/components/dashboard/project-tabs";

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function AdminLayout({ children, title }: AdminLayoutProps) {
  // Mock data for demonstration - replace with real API calls
  const mockPendingCount = 23;
  
  // Memoized badge component for better performance
  const PendingBadge = useMemo(() => {
    return () => {
      if (mockPendingCount > 0) {
        return (
          <Badge variant="secondary" className="ml-auto">
            {mockPendingCount}
          </Badge>
        );
      }
      return null;
    };
  }, [mockPendingCount]);

  // Memoized navigation groups for better performance
  const navGroups: NavGroup[] = useMemo(() => [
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
              icon: <Video className="h-5 w-5" />,
            },
            {
              title: "Creators",
              href: "/admin/creators", 
              icon: <Sparkles className="h-5 w-5" />,
            },
            {
              title: "Photographers",
              href: "/admin/photographers",
              icon: <Camera className="h-5 w-5" />,
            },
            {
              title: "Editors",
              href: "/admin/editors",
              icon: <Scissors className="h-5 w-5" />,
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
  ], [PendingBadge]); // Dependencies for memoization

  return (
    <SidebarLayout 
      headerTitle="Distinkt Admin" 
      navGroups={navGroups} 
      title={title}
    >
      <div className="space-y-6">
        <ProjectTabs />
        {children}
      </div>
    </SidebarLayout>
  );
}