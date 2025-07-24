import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_API_ROUTES } from "@/lib/constants";
import { 
  TrendingUp, 
  TrendingDown, 
  Users, 
  FileText, 
  Brain, 
  Clock,
  CheckCircle,
  AlertCircle
} from "lucide-react";

export interface DashboardStat {
  title: string;
  value: string;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon: React.ReactNode;
  variant?: "default" | "success" | "warning" | "destructive";
}

interface AdminStatsResponse {
  userCount: string;
  directorCount: string;
  photographerCount: string;
  editorCount: string;
  creatorCount: string;
  clientCount: string;
  projectCount: string;
  activeProjectCount: string;
  allTalentCount: string;
}

interface DashboardStatsProps {
  isLoading?: boolean;
}

export function DashboardStats({ isLoading = false }: DashboardStatsProps) {
  // Fetch real admin stats
  const { 
    data: adminStats, 
    isLoading: statsLoading,
    error: statsError 
  } = useQuery<AdminStatsResponse>({
    queryKey: ['/api/admin/stats'],
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });

  // Fetch pending projects count
  const { 
    data: pendingData, 
    isLoading: pendingLoading 
  } = useQuery<{ count: number }>({
    queryKey: [ADMIN_API_ROUTES.PENDING_PROJECTS_COUNT],
    staleTime: 1000 * 60 * 5, // 5 minutes - longer stale time to prevent frequent calls
    refetchOnWindowFocus: false,
    refetchInterval: false, // Explicitly disable polling
    retry: 2,
  });

  const isDataLoading = isLoading || statsLoading || pendingLoading;

  // Generate stats from real data
  const stats: DashboardStat[] = React.useMemo(() => {
    if (!adminStats) return [];
    
    return [
      {
        title: "Total Projects",
        value: adminStats.projectCount || "0",
        change: "All projects in system",
        trend: "neutral",
        icon: <FileText className="h-4 w-4" />,
        variant: "default"
      },
      {
        title: "Pending Projects",
        value: (pendingData?.count || "0").toString(),
        change: "Awaiting review",
        trend: "neutral",
        icon: <Clock className="h-4 w-4" />,
        variant: "warning"
      },
      {
        title: "Active Projects",
        value: adminStats.activeProjectCount || "0",
        change: "Currently active",
        trend: "up",
        icon: <CheckCircle className="h-4 w-4" />,
        variant: "success"
      },
      {
        title: "Total Users",
        value: adminStats.userCount || "0",
        change: "Registered users",
        trend: "up",
        icon: <Users className="h-4 w-4" />,
        variant: "default"
      },
      {
        title: "Directors",
        value: adminStats.directorCount || "0",
        change: "Active directors",
        trend: "up",
        icon: <Brain className="h-4 w-4" />,
        variant: "success"
      },
      {
        title: "Photographers",
        value: adminStats.photographerCount || "0",
        change: "Active photographers",
        trend: "up",
        icon: <TrendingUp className="h-4 w-4" />,
        variant: "success"
      },
      {
        title: "Editors",
        value: adminStats.editorCount || "0",
        change: "Active editors",
        trend: "up",
        icon: <TrendingUp className="h-4 w-4" />,
        variant: "success"
      },
      {
        title: "All Talent",
        value: adminStats.allTalentCount || "0",
        change: "Total talent users",
        trend: "up",
        icon: <Users className="h-4 w-4" />,
        variant: "success"
      }
    ];
  }, [adminStats, pendingData]);
  if (isDataLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="h-4 w-24 bg-muted animate-pulse rounded" />
              <div className="h-4 w-4 bg-muted animate-pulse rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-muted animate-pulse rounded mb-2" />
              <div className="h-3 w-32 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const getTrendIcon = (trend?: "up" | "down" | "neutral") => {
    switch (trend) {
      case "up":
        return <TrendingUp className="h-3 w-3 text-green-500" />;
      case "down":
        return <TrendingDown className="h-3 w-3 text-red-500" />;
      default:
        return null;
    }
  };

  const getBadgeVariant = (variant?: string) => {
    switch (variant) {
      case "success":
        return "default";
      case "warning":
        return "secondary";
      case "destructive":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) => (
        <Card key={index} className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
            <div className="text-muted-foreground">{stat.icon}</div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            {stat.change && (
              <div className="flex items-center gap-1 mt-1">
                {getTrendIcon(stat.trend)}
                <p className="text-xs text-muted-foreground">{stat.change}</p>
              </div>
            )}
            {stat.variant && stat.variant !== "default" && (
              <Badge 
                variant={getBadgeVariant(stat.variant)} 
                className="mt-2 text-xs"
              >
                {stat.variant === "warning" ? "Attention" : 
                 stat.variant === "destructive" ? "Critical" : "Good"}
              </Badge>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}