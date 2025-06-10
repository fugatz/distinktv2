import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, UserCheck, Tag, Briefcase, Users, Activity, Calendar, ArrowUpRight, PieChart, BarChart, LineChart, TrendingUp, TrendingDown } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { 
  Area, 
  AreaChart, 
  Bar, 
  BarChart as ReBarChart, 
  CartesianGrid, 
  Legend, 
  Line, 
  LineChart as ReLineChart, 
  Pie, 
  PieChart as RePieChart, 
  ResponsiveContainer, 
  Tooltip, 
  XAxis, 
  YAxis 
} from "recharts";

// Sample data for charts
const monthlyUserData = [
  { name: 'Jan', directors: 20, photographers: 12, editors: 8, clients: 15 },
  { name: 'Feb', directors: 25, photographers: 15, editors: 10, clients: 18 },
  { name: 'Mar', directors: 28, photographers: 18, editors: 12, clients: 22 },
  { name: 'Apr', directors: 32, photographers: 20, editors: 14, clients: 26 },
  { name: 'May', directors: 35, photographers: 22, editors: 16, clients: 30 },
  { name: 'Jun', directors: 38, photographers: 25, editors: 18, clients: 34 },
  { name: 'Jul', directors: 45, photographers: 28, editors: 20, clients: 40 },
  { name: 'Aug', directors: 50, photographers: 30, editors: 22, clients: 44 },
  { name: 'Sep', directors: 55, photographers: 32, editors: 24, clients: 50 },
  { name: 'Oct', directors: 60, photographers: 35, editors: 26, clients: 55 },
  { name: 'Nov', directors: 65, photographers: 38, editors: 28, clients: 60 },
  { name: 'Dec', directors: 70, photographers: 40, editors: 30, clients: 65 },
];

const projectStatusData = [
  { name: 'Draft', value: 25 },
  { name: 'Matching', value: 35 },
  { name: 'Shortlisting', value: 20 },
  { name: 'Selection', value: 15 },
  { name: 'Completed', value: 5 },
];

const tagCategoryData = [
  { name: 'Style', count: 45 },
  { name: 'Industry', count: 32 },
  { name: 'Expertise', count: 28 },
  { name: 'Location', count: 20 },
  { name: 'Awards', count: 15 },
  { name: 'Experience', count: 12 },
  { name: 'UNION', count: 5 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export default function AdminDashboard() {
  // For a real app, we would fetch this data from the API
  const { data: stats, isLoading, isError, error } = useQuery({
    queryKey: ['/api/admin/stats'],
    // This would fetch the actual stats in a real app
    initialData: {
      users: {
        total: 320,
        directors: 70,
        photographers: 40,
        editors: 30,
        clients: 65,
        admins: 5,
        verifiedPercentage: 85,
        newThisMonth: 25
      },
      projects: {
        total: 150,
        active: 85,
        completed: 45, 
        cancelled: 20,
        newThisMonth: 12
      },
      tags: {
        total: 157,
        categories: 7,
        mostUsed: "Documentary"
      },
      matches: {
        total: 230,
        averageScore: 78,
        successRate: 65
      }
    }
  });

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to load dashboard data: {(error as Error).message}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Admin Dashboard</h2>
        <p className="text-muted-foreground">
          View platform statistics and key performance indicators.
        </p>
      </div>

      <Separator />

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.users.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-500 inline-flex items-center">
                <TrendingUp className="mr-1 h-3 w-3" />
                {stats.users.newThisMonth}
              </span>{" "}
              new this month
            </p>
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span>Verified</span>
                <span>{stats.users.verifiedPercentage}%</span>
              </div>
              <Progress value={stats.users.verifiedPercentage} className="h-1" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.projects.active}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-500 inline-flex items-center">
                <TrendingUp className="mr-1 h-3 w-3" />
                {stats.projects.newThisMonth}
              </span>{" "}
              new this month
            </p>
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span>Completion Rate</span>
                <span>{Math.round((stats.projects.completed / stats.projects.total) * 100)}%</span>
              </div>
              <Progress 
                value={Math.round((stats.projects.completed / stats.projects.total) * 100)} 
                className="h-1" 
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Tags</CardTitle>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.tags.total}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Across {stats.tags.categories} categories
            </p>
            <div className="mt-3">
              <div className="text-xs mb-1">
                <span>Most used: </span>
                <span className="font-medium">{stats.tags.mostUsed}</span>
              </div>
              <div className="flex gap-1 mt-2">
                {COLORS.slice(0, 5).map((color, i) => (
                  <div key={i} className="w-full h-1 rounded-full" style={{ backgroundColor: color }} />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Match Success</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.matches.successRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              Based on {stats.matches.total} total matches
            </p>
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span>Avg Match Score</span>
                <span>{stats.matches.averageScore}/100</span>
              </div>
              <Progress value={stats.matches.averageScore} className="h-1" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <div className="mt-8">
        <Tabs defaultValue="users">
          <TabsList className="mb-4">
            <TabsTrigger value="users">
              <Users className="h-4 w-4 mr-2" />
              User Growth
            </TabsTrigger>
            <TabsTrigger value="projects">
              <Briefcase className="h-4 w-4 mr-2" />
              Project Status
            </TabsTrigger>
            <TabsTrigger value="tags">
              <Tag className="h-4 w-4 mr-2" />
              Tag Distribution
            </TabsTrigger>
            <TabsTrigger value="activity">
              <Activity className="h-4 w-4 mr-2" />
              Platform Activity
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="users" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Creative Talent Growth (2023)</CardTitle>
                <CardDescription>
                  Monthly growth of directors, photographers, editors, and clients on the platform
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ReLineChart
                    data={monthlyUserData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="directors"
                      stroke="#8884d8"
                      activeDot={{ r: 8 }}
                    />
                    <Line type="monotone" dataKey="photographers" stroke="#00C49F" />
                    <Line type="monotone" dataKey="editors" stroke="#FFBB28" />
                    <Line type="monotone" dataKey="clients" stroke="#82ca9d" />
                  </ReLineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>User Distribution</CardTitle>
                  <CardDescription>
                    Breakdown of users by role
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={[
                          { name: 'Directors', value: stats.users.directors },
                          { name: 'Photographers', value: stats.users.photographers },
                          { name: 'Editors', value: stats.users.editors },
                          { name: 'Clients', value: stats.users.clients },
                          { name: 'Admins', value: stats.users.admins },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Directors', value: stats.users.directors },
                          { name: 'Clients', value: stats.users.clients },
                          { name: 'Admins', value: stats.users.admins },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Verification Status</CardTitle>
                  <CardDescription>
                    Percentage of verified vs unverified users
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={[
                          { name: 'Verified', value: stats.users.verifiedPercentage },
                          { name: 'Unverified', value: 100 - stats.users.verifiedPercentage },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Verified', value: stats.users.verifiedPercentage },
                          { name: 'Unverified', value: 100 - stats.users.verifiedPercentage },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="projects" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Status Distribution</CardTitle>
                <CardDescription>
                  Current projects by status
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart
                    data={projectStatusData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="value" name="Projects" fill="#8884d8" />
                  </ReBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Project Completion</CardTitle>
                  <CardDescription>
                    Completed vs in-progress projects
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={[
                          { name: 'Completed', value: stats.projects.completed },
                          { name: 'Active', value: stats.projects.active },
                          { name: 'Cancelled', value: stats.projects.cancelled },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Completed', value: stats.projects.completed },
                          { name: 'Active', value: stats.projects.active },
                          { name: 'Cancelled', value: stats.projects.cancelled },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Projects</CardTitle>
                  <CardDescription>
                    New projects started each month
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={monthlyUserData.map(d => ({ name: d.name, projects: Math.floor(d.clients * 0.8) }))}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="colorProj" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" />
                      <YAxis />
                      <CartesianGrid strokeDasharray="3 3" />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="projects"
                        stroke="#8884d8"
                        fillOpacity={1}
                        fill="url(#colorProj)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="tags" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Tags by Category</CardTitle>
                <CardDescription>
                  Distribution of tags across categories
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ReBarChart
                    data={tagCategoryData}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" name="Number of Tags" fill="#82ca9d" />
                  </ReBarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Tag Types</CardTitle>
                  <CardDescription>
                    Self-assigned vs curator tags
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={[
                          { name: 'Self-assigned', value: 65 },
                          { name: 'Curator', value: 35 },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Self-assigned', value: 65 },
                          { name: 'Curator', value: 35 },
                        ].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Most Used Tags</CardTitle>
                  <CardDescription>
                    Top tags by usage frequency
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ReBarChart
                      data={[
                        { name: 'Documentary', count: 30 },
                        { name: 'Commercial', count: 25 },
                        { name: 'Music Video', count: 22 },
                        { name: 'Fashion', count: 18 },
                        { name: 'Narrative', count: 15 },
                      ]}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 60, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" name="Usage Count" fill="#8884d8" />
                    </ReBarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Platform Activity</CardTitle>
                <CardDescription>
                  User actions and engagement over time
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={[
                      { name: 'Week 1', logins: 120, actions: 85, matches: 45 },
                      { name: 'Week 2', logins: 145, actions: 97, matches: 52 },
                      { name: 'Week 3', logins: 135, actions: 90, matches: 48 },
                      { name: 'Week 4', logins: 160, actions: 110, matches: 65 },
                      { name: 'Week 5', logins: 180, actions: 125, matches: 70 },
                      { name: 'Week 6', logins: 175, actions: 120, matches: 68 },
                      { name: 'Week 7', logins: 190, actions: 140, matches: 75 },
                      { name: 'Week 8', logins: 210, actions: 160, matches: 85 },
                    ]}
                    margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorLogins" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorActions" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#82ca9d" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorMatches" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ffc658" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#ffc658" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <CartesianGrid strokeDasharray="3 3" />
                    <Tooltip />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="logins"
                      stroke="#8884d8"
                      fillOpacity={1}
                      fill="url(#colorLogins)"
                    />
                    <Area
                      type="monotone"
                      dataKey="actions"
                      stroke="#82ca9d"
                      fillOpacity={1}
                      fill="url(#colorActions)"
                    />
                    <Area
                      type="monotone"
                      dataKey="matches"
                      stroke="#ffc658"
                      fillOpacity={1}
                      fill="url(#colorMatches)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>User Retention</CardTitle>
                  <CardDescription>
                    Weekly active users and retention rate
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={[
                        { week: 'Week 1', retention: 100 },
                        { week: 'Week 2', retention: 85 },
                        { week: 'Week 3', retention: 78 },
                        { week: 'Week 4', retention: 72 },
                        { week: 'Week 5', retention: 68 },
                        { week: 'Week 6', retention: 65 },
                        { week: 'Week 7', retention: 63 },
                        { week: 'Week 8', retention: 62 },
                      ]}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="retention"
                        name="Retention %"
                        stroke="#8884d8"
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Match Success Rate</CardTitle>
                  <CardDescription>
                    Success rate by month
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={[
                        { name: 'Jan', rate: 60 },
                        { name: 'Feb', rate: 62 },
                        { name: 'Mar', rate: 64 },
                        { name: 'Apr', rate: 63 },
                        { name: 'May', rate: 65 },
                        { name: 'Jun', rate: 68 },
                        { name: 'Jul', rate: 70 },
                        { name: 'Aug', rate: 72 },
                        { name: 'Sep', rate: 74 },
                        { name: 'Oct', rate: 75 },
                        { name: 'Nov', rate: 78 },
                        { name: 'Dec', rate: 80 },
                      ]}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="rate"
                        name="Success Rate %"
                        stroke="#82ca9d"
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}