import React from "react";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Users,
  Film,
  Briefcase,
  Tag,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

// Color palette for charts
const COLORS = [
  "#8884d8",
  "#83a6ed",
  "#8dd1e1",
  "#82ca9d",
  "#a4de6c",
  "#d0ed57",
];

export default function AdminDashboard() {
  // Fetch dashboard statistics
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ["/api/admin/stats"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
  
  // Fetch tags data
  const { data: tagsData } = useQuery({
    queryKey: ["/api/tags"],
  });

  // Create stat cards data
  const getStatCards = () => {
    if (!dashboardData) return [];
    
    return [
      { name: "Directors", value: dashboardData.directorCount, icon: <Film className="h-5 w-5" /> },
      { name: "Clients", value: dashboardData.clientCount, icon: <Briefcase className="h-5 w-5" /> },
      { name: "Total Users", value: dashboardData.userCount, icon: <Users className="h-5 w-5" /> },
      { name: "Active Projects", value: dashboardData.activeProjectCount, icon: <Tag className="h-5 w-5" /> },
    ];
  };

  // Transform tag type data for chart
  const getTagTypeData = () => {
    if (!tagsData) return [];
    
    // Count tags by type
    const typeCount = tagsData.reduce((acc: Record<string, number>, tag: any) => {
      const type = tag.type.charAt(0).toUpperCase() + tag.type.slice(1);
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    
    // Convert to chart format
    return Object.entries(typeCount).map(([name, value]) => ({
      name,
      value: value as number
    }));
  };

  // Transform tag category data for chart
  const getTagCategoryData = () => {
    if (!tagsData) return [];
    
    // Count tags by category
    const categoryCount = tagsData.reduce((acc: Record<string, number>, tag: any) => {
      const category = tag.category.charAt(0).toUpperCase() + tag.category.slice(1);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});
    
    // Convert to chart format
    return Object.entries(categoryCount).map(([name, value]) => ({
      name,
      value: value as number
    }));
  };

  // Loading state
  if (isLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading dashboard data...</span>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <AdminLayout title="Dashboard Error">
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Dashboard</h1>
          <p className="mt-4">There was a problem loading the dashboard data.</p>
          <p className="mt-2 text-gray-500">Please try refreshing the page or contact support if the issue persists.</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Platform overview and statistics
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {getStatCards().map((stat, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.name}
                </CardTitle>
                <div className="text-primary">
                  {stat.icon}
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground">
                  Platform total
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Tag Types</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {getTagTypeData().length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getTagTypeData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getTagTypeData().map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">No tag type data available</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-1">
            <CardHeader>
              <CardTitle>Tag Categories</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {getTagCategoryData().length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getTagCategoryData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getTagCategoryData().map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-muted-foreground">No tag data available</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Growth section - currently disabled */}
        {/* 
        <Card>
          <CardHeader>
            <CardTitle>Monthly Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">No monthly data available</p>
              </div>
            </div>
          </CardContent>
        </Card>
        */}

        {/* Recent Activity section - commented out until API serves recent users and projects */}
        {/*
        <div>
          <h2 className="text-2xl font-bold mb-4">Recent Activity</h2>
          <Card>
            <CardContent className="p-0">
              <div className="p-6 text-center">
                <p className="text-muted-foreground">No recent activity available</p>
              </div>
            </CardContent>
          </Card>
        </div>
        */}
      </div>
    </AdminLayout>
  );
}