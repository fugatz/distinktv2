import React, { useMemo } from "react";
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
  Video,
  Camera,
  Scissors,
  Sparkles,
  AlertCircle,
  Mail,
  TestTube,
  UserCheck,
  Star,
  Trophy,
  FilePenLine,
  Target,
  ClipboardCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_API_ROUTES } from "@/lib/constants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { usePendingProjectsCount } from "@/hooks/usePendingProjectsCount";


interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

// TypeScript types for API responses
interface PendingCountResponse {
  count: number;
}

interface ApiError {
  message: string;
  status?: number;
}

export default function AdminLayout({ children, title }: AdminLayoutProps) {
  // Use shared hook to prevent infinite loops
  const { 
    data: pendingCountData, 
    isLoading: pendingCountLoading,
    error: pendingCountError 
  } = usePendingProjectsCount();
  
  // Simple badge component without complex memoization
  const PendingBadge = () => {
    if (pendingCountLoading) {
      return (
        <Badge variant="outline" className="ml-auto">
          ...
        </Badge>
      );
    }
    
    if (pendingCountError) {
      return (
        <Badge variant="destructive" className="ml-auto">
          !
        </Badge>
      );
    }
    
    if (pendingCountData && pendingCountData.count > 0) {
      return (
        <Badge variant="secondary" className="ml-auto">
          {pendingCountData.count}
        </Badge>
      );
    }
    return null;
  };

  // Simple navigation groups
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
              title: "1. Project Reviews",
              href: "/admin/projects/review",
              icon: <FileCheck className="h-5 w-5" />,
              badge: PendingBadge,
            },
            {
              title: "2. AI Matching",
              href: "/admin/projects/matching",
              icon: <Brain className="h-5 w-5" />,
            },
            {
              title: "3. Admin Curation",
              href: "/admin/projects/curation",
              icon: <Target className="h-5 w-5" />,
            },
            {
              title: "4. Availability Check",
              href: "/admin/projects/availability",
              icon: <Clock className="h-5 w-5" />,
            },
            {
              title: "5. Prospects",
              href: "/admin/projects/prospects",
              icon: <MessageSquare className="h-5 w-5" />,
            },
            {
              title: "6. Client Selection",
              href: "/admin/projects/client-selection",
              icon: <UserCheck className="h-5 w-5" />,
            },
            {
              title: "7. Shortlist",
              href: "/admin/projects/shortlist",
              icon: <Star className="h-5 w-5" />,
            },
            {
              title: "8. Final Selection",
              href: "/admin/projects/final-selection",
              icon: <Trophy className="h-5 w-5" />,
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
        {
          title: "Email Management",
          href: "/admin/email-management",
          icon: <Mail className="h-5 w-5" />,
          subItems: [
            {
              title: "Email Settings",
              href: "/admin/email-management",
              icon: <Settings className="h-5 w-5" />,
            },
            {
              title: "OneSignal Advanced",
              href: "/debug/onesignal-advanced",
              icon: <Bell className="h-5 w-5" />,
            },
            {
              title: "Email Testing",
              href: "/debug/email-test",
              icon: <TestTube className="h-5 w-5" />,
            },
            {
              title: "OneSignal Test",
              href: "/test/onesignal",
              icon: <TestTube className="h-5 w-5" />,
            },
          ]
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

  // Error display for critical errors
  if (pendingCountError) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Unable to load admin interface. Please try refreshing the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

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