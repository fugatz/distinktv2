import React from "react";
import Layout from "@/components/admin/layout";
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

  // Create stat cards data
  const getStatCards = () => {
    if (!dashboardData) return [];
    const { userStats, tagStats } = dashboardData;
    
    return [
      { name: "Directors", value: userStats.directors, icon: <Film className="h-5 w-5" /> },
      { name: "Clients", value: userStats.clients, icon: <Briefcase className="h-5 w-5" /> },
      { name: "Total Users", value: userStats.total, icon: <Users className="h-5 w-5" /> },
      { name: "Total Tags", value: tagStats?.total || 0, icon: <Tag className="h-5 w-5" /> },
    ];
  };

  // Transform project status data for chart
  const getProjectStatusData = () => {
    if (!dashboardData?.projectStats) return [];
    
    // Filter out the 'total' property which isn't a status
    const statusEntries = Object.entries(dashboardData.projectStats)
      .filter(([key]) => key !== 'total')
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: value as number
      }));
      
    return statusEntries;
  };

  // Transform tag category data for chart
  const getTagCategoryData = () => {
    if (!dashboardData?.tagStats?.byCategory) return [];
    return Object.entries(dashboardData.tagStats.byCategory).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value: value as number
    }));
  };

  // Loading state
  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <span className="ml-3 text-xl">Loading dashboard data...</span>
        </div>
      </Layout>
    );
  }

  // Error state
  if (error) {
    return (
      <Layout>
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-500">Error Loading Dashboard</h1>
          <p className="mt-4">There was a problem loading the dashboard data.</p>
          <p className="mt-2 text-gray-500">Please try refreshing the page or contact support if the issue persists.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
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
              <CardTitle>Project Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {getProjectStatusData().length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={getProjectStatusData()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {getProjectStatusData().map((entry, index) => (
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
                    <p className="text-muted-foreground">No project data available</p>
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

        <Card>
          <CardHeader>
            <CardTitle>Monthly Growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {dashboardData?.monthlyStats?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dashboardData.monthlyStats}
                    margin={{
                      top: 20,
                      right: 30,
                      left: 20,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="users"
                      name="New Users"
                      fill="#8884d8"
                      barSize={20}
                    />
                    <Bar
                      dataKey="projects"
                      name="New Projects"
                      fill="#82ca9d"
                      barSize={20}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-muted-foreground">No monthly data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-2xl font-bold mb-4">Recent Activity</h2>
          <Card>
            <CardContent className="p-0">
              {dashboardData?.recentUsers?.length > 0 || dashboardData?.recentProjects?.length > 0 ? (
                <div className="divide-y">
                  {dashboardData.recentUsers?.slice(0, 3).map((user, i) => (
                    <div key={`user-${i}`} className="p-4 flex items-center">
                      <div className="bg-primary/10 p-2 rounded-full mr-4">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">
                          New {user.role} registered: {user.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(user.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {dashboardData.recentProjects?.slice(0, 3).map((project, i) => (
                    <div key={`project-${i}`} className="p-4 flex items-center">
                      <div className="bg-primary/10 p-2 rounded-full mr-4">
                        <Briefcase className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">
                          New project created: {project.title}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(project.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center">
                  <p className="text-muted-foreground">No recent activity available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}