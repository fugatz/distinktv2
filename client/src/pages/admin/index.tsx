import React from "react";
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
} from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();

  // Optimized queries with performance improvements
  const { data: dashboardData, isLoading, error } = useQuery<{
    userCount: string;
    directorCount: string;
    clientCount: string;
    projectCount: string;
    activeProjectCount: string;
  }>({
    queryKey: ["/api/admin/stats"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
  
  // Fetch tags data with performance optimization
  const { data: tagsData, isLoading: tagsLoading } = useQuery<Array<{
    id: number;
    name: string;
    type: string;
    category: string;
  }>>({
    queryKey: ["/api/tags"],
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
  
  // Fetch unverified users with performance optimization
  const { data: unverifiedData, isLoading: unverifiedLoading } = useQuery<{
    directors: Array<{
      id: number;
      name: string;
      email: string;
      role: string;
      createdAt: string;
      verified: boolean;
    }>;
    clients: Array<{
      id: number;
      name: string;
      email: string;
      role: string;
      createdAt: string;
      verified: boolean;
    }>;
    totalCount: number;
  }>({
    queryKey: ["/api/admin/users/unverified"],
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  // Check if dashboard is ready to prevent flashing
  const isDashboardReady = !isLoading && !tagsLoading && !unverifiedLoading && dashboardData;
  
  // Mutation to verify a user - handles user verification status updates
  const verifyUserMutation = useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      try {
        // Use a simple fetch instead of apiRequest to handle response manually
        const response = await fetch(`/api/admin/users/${id}/verify`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ verified: true }),
          credentials: 'include',
        });
        
        if (!response.ok) {
          throw new Error('Failed to verify user');
        }
        
        return await response.json();
      } catch (error) {
        console.error('Verification error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate queries that depend on user verification status
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users/unverified"] });
      
      // Show success toast
      toast({
        title: "User Verified",
        description: "User has been successfully verified",
        variant: "default",
      });
    },
    onError: (error: any) => {
      // Show error toast
      toast({
        title: "Verification Failed",
        description: error.message || "Failed to verify user",
        variant: "destructive",
      });
    }
  });

  // Create stat cards data
  const getStatCards = () => {
    if (!dashboardData) return [];
    
    return [
      { name: "All Talent", value: dashboardData.allTalentCount || (Number(dashboardData.directorCount) + Number(dashboardData.photographerCount || 0) + Number(dashboardData.editorCount || 0) + Number(dashboardData.creatorCount || 0)), icon: <Film className="h-5 w-5" /> },
      { name: "Clients", value: dashboardData.clientCount, icon: <Briefcase className="h-5 w-5" /> },
      { name: "Total Users", value: dashboardData.userCount, icon: <Users className="h-5 w-5" /> },
      { name: "Active Projects", value: dashboardData.activeProjectCount, icon: <Tag className="h-5 w-5" /> },
    ];
  };

  // Transform tag type data for chart
  const getTagTypeData = () => {
    if (!tagsData || !Array.isArray(tagsData)) return [];
    
    // Count tags by type
    const typeCount = tagsData.reduce((acc: Record<string, number>, tag) => {
      const type = tag.type.charAt(0).toUpperCase() + tag.type.slice(1);
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});
    
    // Convert to chart format
    return Object.entries(typeCount).map(([name, value]) => ({
      name,
      value
    }));
  };

  // Transform tag category data for chart
  const getTagCategoryData = () => {
    if (!tagsData || !Array.isArray(tagsData)) return [];
    
    // Count tags by category
    const categoryCount = tagsData.reduce((acc: Record<string, number>, tag) => {
      const category = tag.category.charAt(0).toUpperCase() + tag.category.slice(1);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});
    
    // Convert to chart format
    return Object.entries(categoryCount).map(([name, value]) => ({
      name,
      value
    }));
  };

  // Coordinated loading state - prevents flashing during query transitions
  if (!isDashboardReady) {
    return (
      <AdminLayout title="Dashboard">
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
          <div className="grid grid-cols-2 lg:grid-cols-4 h-screen">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-slate-600 to-slate-700 animate-pulse"
              />
            ))}
          </div>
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
          <p className="text-muted-foreground">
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

        {/* Verification Needed Section */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4 flex items-center">
            <AlertTriangle className="mr-2 h-6 w-6 text-yellow-500" />
            Verification Needed
          </h2>
          
          {unverifiedLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary mr-2" />
              <span>Loading verification data...</span>
            </div>
          ) : (
            <>
              {unverifiedData && unverifiedData.directors && unverifiedData.clients && (unverifiedData.directors.length > 0 || unverifiedData.clients.length > 0) ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Unverified Directors Card */}
                  <Card className="col-span-1">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Film className="mr-2 h-5 w-5 text-blue-500" />
                        New Talent
                        {unverifiedData?.directors?.length > 0 && (
                          <Badge variant="secondary" className="ml-2">{unverifiedData.directors.length}</Badge>
                        )}
                      </CardTitle>
                      <CardDescription>Talent pending verification</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {unverifiedData?.directors?.length > 0 ? (
                        <div className="space-y-4">
                          {unverifiedData.directors.map((director) => (
                            <div key={director.id} className="flex items-center justify-between border-b pb-3">
                              <div>
                                <div className="font-medium">{director.name}</div>
                                <div className="text-sm text-muted-foreground">{director.email}</div>
                                <div className="text-xs flex items-center mt-1">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Registered {new Date(director.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Link href={`/directors/${director.id}`} target="_blank">
                                  <Button size="sm" variant="outline">
                                    <Eye className="mr-1 h-4 w-4" />
                                    Portfolio
                                  </Button>
                                </Link>
                                <Button 
                                  size="sm" 
                                  onClick={() => verifyUserMutation.mutate({ id: director.id })}
                                  disabled={verifyUserMutation.isPending}
                                >
                                  {verifyUserMutation.isPending ? (
                                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                  ) : (
                                    <UserCheck className="mr-1 h-4 w-4" />
                                  )}
                                  Verify
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center text-muted-foreground">
                          <p>No directors awaiting verification</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Unverified Clients Card */}
                  <Card className="col-span-1">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Briefcase className="mr-2 h-5 w-5 text-green-500" />
                        New Clients
                        {unverifiedData?.clients?.length > 0 && (
                          <Badge variant="secondary" className="ml-2">{unverifiedData.clients.length}</Badge>
                        )}
                      </CardTitle>
                      <CardDescription>Clients pending verification</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {unverifiedData?.clients?.length > 0 ? (
                        <div className="space-y-4">
                          {unverifiedData.clients.map((client) => (
                            <div key={client.id} className="flex items-center justify-between border-b pb-3">
                              <div>
                                <div className="font-medium">{client.name}</div>
                                <div className="text-sm text-muted-foreground">{client.email}</div>
                                <div className="text-xs flex items-center mt-1">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Registered {new Date(client.createdAt).toLocaleDateString()}
                                </div>
                              </div>
                              <Button 
                                size="sm" 
                                onClick={() => verifyUserMutation.mutate({ id: client.id })}
                                disabled={verifyUserMutation.isPending}
                              >
                                {verifyUserMutation.isPending ? (
                                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                ) : (
                                  <UserCheck className="mr-1 h-4 w-4" />
                                )}
                                Verify
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 text-center text-muted-foreground">
                          <p>No clients awaiting verification</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card>
                  <CardContent className="p-8 text-center">
                    <div className="mb-4 flex justify-center">
                      <UserCheck className="h-12 w-12 text-green-500" />
                    </div>
                    <h3 className="text-xl font-medium mb-2">All users are verified</h3>
                    <p className="text-muted-foreground">There are no new users requiring verification at this time.</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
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
      </div>
    </AdminLayout>
  );
}