import React, { useMemo } from "react";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  AlertTriangle,
  UserCheck,
  Clock,
  ExternalLink,
  Eye,
  Camera,
  Edit,
  UserPlus,
  Building,
  BarChart3,
} from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Type definitions for better type safety
interface DashboardStats {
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

interface Tag {
  id: number;
  name: string;
  type: string;
  category: string;
}

interface UnverifiedUser {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  verified: boolean;
}

interface UnverifiedData {
  directors: UnverifiedUser[];
  clients: UnverifiedUser[];
  photographers: UnverifiedUser[];
  editors: UnverifiedUser[];
  creators: UnverifiedUser[];
  totalCount: number;
}

interface ChartDataPoint {
  name: string;
  value: number;
}

// Color palette for charts
const COLORS = [
  "#8b5cf6", // Purple
  "#3b82f6", // Blue
  "#10b981", // Green
  "#f59e0b", // Amber
  "#ef4444", // Red
  "#6366f1", // Indigo
];

// Icon mapping for talent types
const TALENT_ICONS = {
  director: Film,
  photographer: Camera,
  editor: Edit,
  creator: UserPlus,
} as const;

export default function AdminDashboard() {
  const { toast } = useToast();

  // Fetch dashboard statistics
  const { 
    data: dashboardData, 
    isLoading: statsLoading, 
    error: statsError 
  } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/stats"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    retry: 2,
  });
  
  // Fetch tags data
  const { 
    data: tagsData, 
    isLoading: tagsLoading,
    error: tagsError 
  } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
    staleTime: 1000 * 60 * 10, // 10 minutes - tags change less frequently
    refetchOnWindowFocus: false,
  });
  
  // Fetch unverified users
  const { 
    data: unverifiedData, 
    isLoading: unverifiedLoading,
    error: unverifiedError 
  } = useQuery<UnverifiedData>({
    queryKey: ["/api/admin/users/unverified"],
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60 * 5, // Auto-refresh every 5 minutes
  });

  // Fetch recent clients
  const { 
    data: recentClientsData, 
    isLoading: recentClientsLoading,
    error: recentClientsError 
  } = useQuery<any[]>({
    queryKey: ["/api/admin/clients/recent"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch recent projects
  const { 
    data: recentProjectsData, 
    isLoading: recentProjectsLoading,
    error: recentProjectsError 
  } = useQuery<any[]>({
    queryKey: ["/api/admin/projects/recent"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Check if any queries are loading
  const isLoading = statsLoading || tagsLoading || unverifiedLoading;
  const hasError = statsError || tagsError || unverifiedError;
  
  // Mutation to verify a user
  const verifyUserMutation = useMutation({
    mutationFn: async ({ id, role }: { id: number; role: string }) => {
      const response = await fetch(`/api/admin/users/${id}/verify`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ verified: true }),
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to verify user');
      }
      
      return await response.json();
    },
    onSuccess: (_, variables) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/unverified"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      
      // Show success toast with role context
      toast({
        title: "User Verified",
        description: `${variables.role.charAt(0).toUpperCase() + variables.role.slice(1)} has been successfully verified`,
        variant: "default",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to verify user",
        variant: "destructive",
      });
    }
  });

  // Memoized stat cards data
  const statCards = useMemo(() => {
    if (!dashboardData) return [];
    
    return [
      { 
        name: "All Talent", 
        value: dashboardData.allTalentCount || String(
          Number(dashboardData.directorCount || 0) + 
          Number(dashboardData.photographerCount || 0) + 
          Number(dashboardData.editorCount || 0) + 
          Number(dashboardData.creatorCount || 0)
        ), 
        icon: <Film className="h-5 w-5" />,
        trend: "+12%",
        trendUp: true
      },
      { 
        name: "Clients", 
        value: dashboardData.clientCount, 
        icon: <Briefcase className="h-5 w-5" />,
        trend: "+8%",
        trendUp: true
      },
      { 
        name: "Total Users", 
        value: dashboardData.userCount, 
        icon: <Users className="h-5 w-5" />,
        trend: "+15%",
        trendUp: true
      },
      { 
        name: "Active Projects", 
        value: dashboardData.activeProjectCount, 
        icon: <Tag className="h-5 w-5" />,
        trend: "+5%",
        trendUp: true
      },
    ];
  }, [dashboardData]);

  // Memoized tag type data for chart
  const tagTypeData = useMemo((): ChartDataPoint[] => {
    if (!tagsData || !Array.isArray(tagsData)) return [];
    
    const typeCount = tagsData.reduce((acc: Record<string, number>, tag) => {
      const type = tag.type.charAt(0).toUpperCase() + tag.type.slice(1);
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(typeCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tagsData]);

  // Memoized tag category data for chart
  const tagCategoryData = useMemo((): ChartDataPoint[] => {
    if (!tagsData || !Array.isArray(tagsData)) return [];
    
    const categoryCount = tagsData.reduce((acc: Record<string, number>, tag) => {
      const category = tag.category.charAt(0).toUpperCase() + tag.category.slice(1);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(categoryCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [tagsData]);

  // Helper to get talent route
  const getTalentRoute = (role: string, id: number): string => {
    const routes: Record<string, string> = {
      director: `/admin/directors/${id}`,
      photographer: `/admin/photographers/${id}`,
      editor: `/admin/editors/${id}`,
      creator: `/admin/creators/${id}`,
    };
    return routes[role] || `/admin/users/${id}`;
  };

  // Loading state
  if (isLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardHeader className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (hasError) {
    const errorMessage = statsError?.message || tagsError?.message || unverifiedError?.message;
    
    return (
      <AdminLayout title="Dashboard">
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-600 flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5" />
              Error Loading Dashboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600">{errorMessage || 'Failed to load dashboard data'}</p>
            <Button 
              className="mt-4" 
              onClick={() => window.location.reload()}
              variant="outline"
            >
              Reload Page
            </Button>
          </CardContent>
        </Card>
      </AdminLayout>
    );
  }

  // Group unverified users by role
  const unverifiedByRole = {
    directors: unverifiedData?.directors || [],
    photographers: unverifiedData?.photographers || [],
    editors: unverifiedData?.editors || [],
    creators: unverifiedData?.creators || [],
    clients: unverifiedData?.clients || [],
  };

  const totalUnverified = Object.values(unverifiedByRole).reduce(
    (sum, users) => sum + users.length, 
    0
  );

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div>
          <p className="text-muted-foreground">
            Platform overview and statistics
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat, i) => (
            <Card key={i} className="hover:shadow-lg transition-shadow">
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
                <div className="flex items-center text-xs">
                  <TrendingUp className={`mr-1 h-3 w-3 ${stat.trendUp ? 'text-green-500' : 'text-red-500'}`} />
                  <span className={stat.trendUp ? 'text-green-500' : 'text-red-500'}>
                    {stat.trend}
                  </span>
                  <span className="text-muted-foreground ml-1">from last month</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pending Verification Section */}
        {totalUnverified > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <h2 className="text-xl font-semibold">Users Pending Verification</h2>
                <Badge variant="secondary">{totalUnverified}</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                Auto-refreshes every 5 minutes
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Object.entries(unverifiedByRole).map(([role, users]) => {
                if (users.length === 0) return null;
                
                const Icon = TALENT_ICONS[role as keyof typeof TALENT_ICONS] || Users;
                const displayUsers = users.slice(0, 3);
                const remainingCount = users.length - 3;

                return (
                  <Card key={role} className="border-amber-200">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center text-base">
                        <Icon className="mr-2 h-4 w-4" />
                        {role.charAt(0).toUpperCase() + role.slice(1)}s
                        <Badge variant="outline" className="ml-2">
                          {users.length}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {displayUsers.map((user) => (
                        <div key={user.id} className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">
                              {user.name}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {user.email}
                            </div>
                            <div className="flex items-center text-xs text-muted-foreground">
                              <Clock className="mr-1 h-3 w-3" />
                              {new Date(user.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex gap-1 ml-2">
                            <Link href={getTalentRoute(user.role, user.id)}>
                              <Button size="sm" variant="outline" className="h-8 w-8 p-0">
                                <Eye className="h-3 w-3" />
                              </Button>
                            </Link>
                            <Button 
                              size="sm" 
                              onClick={() => verifyUserMutation.mutate({ 
                                id: user.id, 
                                role: user.role 
                              })}
                              disabled={verifyUserMutation.isPending}
                              className="h-8 w-8 p-0"
                            >
                              {verifyUserMutation.isPending ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <UserCheck className="h-3 w-3" />
                              )}
                            </Button>
                          </div>
                        </div>
                      ))}
                      
                      {remainingCount > 0 && (
                        <div className="text-center pt-2 border-t">
                          <Link href={`/admin/${role}s`}>
                            <Button variant="ghost" size="sm" className="text-xs">
                              +{remainingCount} more {role}s
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </Button>
                          </Link>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* No Verification Needed */}
        {totalUnverified === 0 && !unverifiedLoading && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-6">
              <div className="flex items-center">
                <UserCheck className="mr-2 h-5 w-5 text-green-500" />
                <span className="text-green-700">All users are verified! No pending verification needed.</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Clients Section */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Building className="h-5 w-5 text-blue-500" />
            <h2 className="text-xl font-semibold">New Clients</h2>
          </div>
          
          {recentClientsLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : recentClientsData && recentClientsData.length > 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {recentClientsData.slice(0, 5).map((client) => (
                    <div key={client.id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-sm">
                            {client.name?.charAt(0) || "?"}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{client.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {client.companyName || client.email}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(client.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Link href={`/admin/users/${client.userId}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </div>
                  ))}
                  
                  {recentClientsData.length > 5 && (
                    <div className="text-center pt-2 border-t">
                      <Link href="/admin/clients">
                        <Button variant="ghost" size="sm">
                          +{recentClientsData.length - 5} more clients
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Building className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No new clients yet</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Recent Projects Section */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Briefcase className="h-5 w-5 text-green-500" />
            <h2 className="text-xl font-semibold">New Projects</h2>
          </div>
          
          {recentProjectsLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : recentProjectsData && recentProjectsData.length > 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {recentProjectsData.slice(0, 5).map((project) => (
                    <div key={project.id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium">{project.title}</h3>
                          <Badge variant={
                            project.status === 'pending_review' ? 'destructive' :
                            project.status === 'matching' ? 'default' :
                            project.status === 'draft' ? 'secondary' : 'outline'
                          }>
                            {project.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {project.clientName} • {project.companyName}
                        </p>
                        <div className="flex items-center space-x-4 mt-1">
                          <p className="text-xs text-muted-foreground">
                            {new Date(project.createdAt).toLocaleDateString()}
                          </p>
                          {project.budgetMin && project.budgetMax && (
                            <p className="text-xs text-muted-foreground">
                              ${project.budgetMin.toLocaleString()} - ${project.budgetMax.toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <Link href={`/admin/projects/${project.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </div>
                  ))}
                  
                  {recentProjectsData.length > 5 && (
                    <div className="text-center pt-2 border-t">
                      <Link href="/admin/projects">
                        <Button variant="ghost" size="sm">
                          +{recentProjectsData.length - 5} more projects
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No new projects yet</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Charts Section - Moved to Bottom */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-purple-500" />
            <h2 className="text-xl font-semibold">Platform Analytics</h2>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Tag Distribution by Type</CardTitle>
                <CardDescription>
                  {tagTypeData.length} different tag types
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  {tagTypeData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={tagTypeData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {tagTypeData.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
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

            <Card>
              <CardHeader>
                <CardTitle>Tag Distribution by Category</CardTitle>
                <CardDescription>
                  {tagCategoryData.length} different categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  {tagCategoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={tagCategoryData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="name" 
                          angle={-45}
                          textAnchor="end"
                          height={80}
                          fontSize={12}
                        />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#8b5cf6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <p className="text-muted-foreground">No category data available</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}