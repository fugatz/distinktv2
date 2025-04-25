import { useQuery } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { API_ROUTES } from "@/lib/constants";
import { 
  Users, 
  UserCheck, 
  FilmIcon, 
  Activity, 
  Tag, 
  CheckCircle, 
  Clock, 
  Layers, 
  TrendingUp,
  DollarSign
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

// Define types for our admin statistics
interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  verifiedUsers: number;
  totalDirectors: number;
  totalClients: number;
  totalProjects: number;
  projectBreakdown: {
    draft: number;
    matching: number;
    shortlisting: number;
    selection: number;
    completed: number;
    cancelled: number;
  };
  totalTags: number;
  tagCategories: {
    name: string;
    count: number;
  }[];
  recentActivity: {
    id: number;
    type: string;
    description: string;
    timestamp: string;
  }[];
  averageProjectBudget: number;
  topIndustries: {
    name: string;
    count: number;
  }[];
}

// Mock data for now, in a real app this would come from the API
const mockAdminStats: AdminStats = {
  totalUsers: 248,
  activeUsers: 187,
  verifiedUsers: 145,
  totalDirectors: 86,
  totalClients: 159,
  totalProjects: 93,
  projectBreakdown: {
    draft: 15,
    matching: 28,
    shortlisting: 22,
    selection: 12,
    completed: 12,
    cancelled: 4
  },
  totalTags: 78,
  tagCategories: [
    { name: "Style", count: 24 },
    { name: "Industry", count: 18 },
    { name: "Experience", count: 8 },
    { name: "Awards", count: 16 },
    { name: "Other", count: 12 }
  ],
  recentActivity: [
    { id: 1, type: "user_registered", description: "New client registered: James Wilson", timestamp: "2024-04-24T15:32:00Z" },
    { id: 2, type: "project_created", description: "New project created: Summer 2025 Campaign", timestamp: "2024-04-24T12:17:00Z" },
    { id: 3, type: "director_selected", description: "Director selected for project: Spring Collection", timestamp: "2024-04-23T18:45:00Z" },
    { id: 4, type: "profile_updated", description: "Director profile updated: Maria Rodriguez", timestamp: "2024-04-23T14:22:00Z" },
    { id: 5, type: "project_completed", description: "Project marked as completed: Tech Product Launch", timestamp: "2024-04-22T09:11:00Z" }
  ],
  averageProjectBudget: 87500,
  topIndustries: [
    { name: "Fashion", count: 28 },
    { name: "Technology", count: 22 },
    { name: "Food & Beverage", count: 14 },
    { name: "Automotive", count: 11 },
    { name: "Beauty", count: 8 }
  ]
};

export default function AdminDashboardPage() {
  const { toast } = useToast();
  
  // This would normally fetch from the API
  const { data: stats, isLoading } = useQuery({
    queryKey: [API_ROUTES.ADMIN_STATS],
    queryFn: async () => {
      // In a real app, we would fetch from the API
      // For now, simulate a network delay and return mock data
      return new Promise<AdminStats>((resolve) => {
        setTimeout(() => resolve(mockAdminStats), 1000);
      });
    }
  });

  // Calculate percentages for user stats cards
  const calculatePercentage = (value: number, total: number) => {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // If the data is loading, show a loading state
  if (isLoading || !stats) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-2">Loading Dashboard</h2>
            <p className="text-muted-foreground">Fetching the latest platform statistics...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Calculate totals for projects
  const totalProjects = stats.totalProjects;
  const activeProjects = totalProjects - stats.projectBreakdown.cancelled;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Overview of the platform performance and key metrics.
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="activity">Recent Activity</TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            {/* User Statistics */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 12%</span> from last month
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Active Users</span>
                      <span className="font-medium">{stats.activeUsers} ({calculatePercentage(stats.activeUsers, stats.totalUsers)}%)</span>
                    </div>
                    <Progress value={calculatePercentage(stats.activeUsers, stats.totalUsers)} className="h-1" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Directors</CardTitle>
                  <FilmIcon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalDirectors}</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 8%</span> from last month
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Verified</span>
                      <span className="font-medium">{Math.round(stats.totalDirectors * 0.75)} ({Math.round(75)}%)</span>
                    </div>
                    <Progress value={75} className="h-1" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Clients</CardTitle>
                  <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalClients}</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 16%</span> from last month
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span>With Projects</span>
                      <span className="font-medium">{Math.round(stats.totalClients * 0.6)} ({Math.round(60)}%)</span>
                    </div>
                    <Progress value={60} className="h-1" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Projects</CardTitle>
                  <Layers className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalProjects}</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 10%</span> from last month
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Active Projects</span>
                      <span className="font-medium">{activeProjects} ({calculatePercentage(activeProjects, totalProjects)}%)</span>
                    </div>
                    <Progress value={calculatePercentage(activeProjects, totalProjects)} className="h-1" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Project Status Breakdown */}
            <div className="grid gap-4 grid-cols-1 md:grid-cols-6">
              <Card className="md:col-span-3">
                <CardHeader>
                  <CardTitle>Project Status Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Draft</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.draft}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.draft, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gray-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.draft, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Matching</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.matching}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.matching, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-amber-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-amber-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.matching, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Shortlisting</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.shortlisting}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.shortlisting, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-indigo-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-indigo-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.shortlisting, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Selection</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.selection}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.selection, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-blue-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.selection, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Completed</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.completed}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.completed, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.completed, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="w-16 text-xs">Cancelled</div>
                      <div className="w-full">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium">{stats.projectBreakdown.cancelled}</span>
                          <span>{calculatePercentage(stats.projectBreakdown.cancelled, totalProjects)}%</span>
                        </div>
                        <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-red-500" 
                            style={{ width: `${calculatePercentage(stats.projectBreakdown.cancelled, totalProjects)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Tag Categories */}
              <Card className="md:col-span-3">
                <CardHeader>
                  <CardTitle>Tag Categories</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm mb-4">
                    Total Tags: <span className="font-bold">{stats.totalTags}</span>
                  </div>
                  <div className="space-y-2">
                    {stats.tagCategories.map((category, index) => (
                      <div key={index} className="flex items-center">
                        <div className="w-20 text-xs">{category.name}</div>
                        <div className="w-full">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium">{category.count}</span>
                            <span>{calculatePercentage(category.count, stats.totalTags)}%</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary" 
                              style={{ width: `${calculatePercentage(category.count, stats.totalTags)}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            {/* Top Industries */}
            <Card>
              <CardHeader>
                <CardTitle>Top Industries</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  {stats.topIndustries.map((industry, index) => (
                    <div key={index} className="flex flex-col items-center p-4 border rounded-md">
                      <span className="text-lg font-semibold">{industry.name}</span>
                      <span className="text-3xl font-bold mt-2">{industry.count}</span>
                      <span className="text-xs text-muted-foreground mt-1">projects</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Project Budget</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${stats.averageProjectBudget.toLocaleString()}</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 5%</span> from last quarter
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Project Completion Rate</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">93%</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↑ 3%</span> from last quarter
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg. Matching Time</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">2.4 days</div>
                  <div className="mt-1 flex items-center text-xs text-muted-foreground">
                    <span className="text-green-500 mr-1">↓ 12%</span> from last quarter
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Platform Growth</CardTitle>
              </CardHeader>
              <CardContent className="h-80">
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">Analytics charts will be displayed here</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-8">
                  {stats.recentActivity.map((activity) => (
                    <div key={activity.id} className="flex">
                      <div className="mr-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Activity className="h-5 w-5 text-primary" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(activity.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}