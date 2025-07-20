import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export const mockStats: DashboardStat[] = [
  {
    title: "Total Projects",
    value: "1,234",
    change: "+12% from last month",
    trend: "up",
    icon: <FileText className="h-4 w-4" />,
    variant: "default"
  },
  {
    title: "Active Matches",
    value: "89",
    change: "+5% from last week", 
    trend: "up",
    icon: <Brain className="h-4 w-4" />,
    variant: "success"
  },
  {
    title: "Pending Reviews",
    value: "23",
    change: "Awaiting approval",
    trend: "neutral",
    icon: <Clock className="h-4 w-4" />,
    variant: "warning"
  },
  {
    title: "Active Talent",
    value: "456",
    change: "+8% this quarter",
    trend: "up", 
    icon: <Users className="h-4 w-4" />,
    variant: "default"
  },
  {
    title: "Completed Projects",
    value: "342",
    change: "+15% this month",
    trend: "up",
    icon: <CheckCircle className="h-4 w-4" />,
    variant: "success"
  },
  {
    title: "Success Rate",
    value: "94.2%",
    change: "+2.1% improvement",
    trend: "up",
    icon: <TrendingUp className="h-4 w-4" />,
    variant: "success"
  },
  {
    title: "Response Time",
    value: "2.4h",
    change: "-15min faster",
    trend: "up",
    icon: <Clock className="h-4 w-4" />,
    variant: "success"
  },
  {
    title: "Issues",
    value: "5",
    change: "-3 from last week",
    trend: "up",
    icon: <AlertCircle className="h-4 w-4" />,
    variant: "destructive"
  }
];

interface DashboardStatsProps {
  stats?: DashboardStat[];
  isLoading?: boolean;
}

export function DashboardStats({ stats = mockStats, isLoading = false }: DashboardStatsProps) {
  if (isLoading) {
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