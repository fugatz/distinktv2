import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Camera, 
  MapPin, 
  Star, 
  Eye, 
  Edit, 
  Search,
  Filter,
  Users,
  Award,
  TrendingUp,
  Calendar
} from "lucide-react";
import { ADMIN_API_ROUTES } from "@/lib/constants";

export default function AdminPhotographers() {
  const [, navigate] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [specializationFilter, setSpecializationFilter] = useState("all");

  // Fetch photographers data
  const { data: photographers, isLoading } = useQuery({
    queryKey: [ADMIN_API_ROUTES.PHOTOGRAPHERS, { search: searchTerm, status: statusFilter, specialization: specializationFilter }],
    initialData: []
  });

  // Fetch photographer statistics
  const { data: stats } = useQuery({
    queryKey: ['/api/admin/photographers/stats'],
    initialData: {
      total: 40,
      verified: 32,
      active: 28,
      newThisMonth: 6,
      topSpecializations: [
        { name: "Portrait", count: 12 },
        { name: "Commercial", count: 10 },
        { name: "Fashion", count: 8 },
        { name: "Product", count: 6 },
        { name: "Event", count: 4 }
      ],
      averageRating: 4.3,
      totalProjects: 185
    }
  });

  const mockPhotographers = [
    {
      id: 1,
      name: "Sarah Chen",
      email: "sarah.chen@email.com",
      specialization: "Portrait",
      experienceLevel: "Expert",
      location: "Los Angeles, CA",
      rating: 4.8,
      projectsCompleted: 24,
      profileImageUrl: null,
      verified: true,
      status: "active",
      joinedDate: "2023-03-15"
    },
    {
      id: 2,
      name: "Marcus Rodriguez",
      email: "marcus.r@email.com",
      specialization: "Commercial",
      experienceLevel: "Senior",
      location: "New York, NY",
      rating: 4.6,
      projectsCompleted: 18,
      profileImageUrl: null,
      verified: true,
      status: "active",
      joinedDate: "2023-05-22"
    },
    {
      id: 3,
      name: "Emma Thompson",
      email: "emma.t@email.com",
      specialization: "Fashion",
      experienceLevel: "Expert",
      location: "London, UK",
      rating: 4.9,
      projectsCompleted: 31,
      profileImageUrl: null,
      verified: true,
      status: "active",
      joinedDate: "2023-01-08"
    }
  ];

  const displayPhotographers = photographers.length > 0 ? photographers : mockPhotographers;

  return (
    <AdminLayout title="Photographers Management">
      <div className="space-y-6">
        {/* Header Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Photographers</CardTitle>
              <Camera className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-500 inline-flex items-center">
                  <TrendingUp className="mr-1 h-3 w-3" />
                  {stats.newThisMonth}
                </span>{" "}
                new this month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Verified</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.verified}</div>
              <p className="text-xs text-muted-foreground">
                {Math.round((stats.verified / stats.total) * 100)}% verification rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.active}</div>
              <p className="text-xs text-muted-foreground">
                Currently taking projects
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Avg Rating</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.averageRating}</div>
              <p className="text-xs text-muted-foreground">
                From {stats.totalProjects} projects
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardHeader>
            <CardTitle>Search & Filter</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search photographers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>

              <Select value={specializationFilter} onValueChange={setSpecializationFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by specialization" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specializations</SelectItem>
                  <SelectItem value="portrait">Portrait</SelectItem>
                  <SelectItem value="commercial">Commercial</SelectItem>
                  <SelectItem value="fashion">Fashion</SelectItem>
                  <SelectItem value="product">Product</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Photographers List */}
        <Tabs defaultValue="list" className="w-full">
          <TabsList>
            <TabsTrigger value="list">List View</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>
          
          <TabsContent value="list" className="space-y-4">
            {displayPhotographers.map((photographer) => (
              <Card key={photographer.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={photographer.profileImageUrl} />
                        <AvatarFallback>
                          {photographer.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold">{photographer.name}</h3>
                          {photographer.verified && (
                            <Badge variant="secondary" className="text-xs">
                              <Award className="h-3 w-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                          <Badge variant="outline" className="text-xs">
                            {photographer.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <span>{photographer.email}</span>
                          <span className="flex items-center">
                            <MapPin className="h-3 w-3 mr-1" />
                            {photographer.location}
                          </span>
                          <span className="flex items-center">
                            <Camera className="h-3 w-3 mr-1" />
                            {photographer.specialization}
                          </span>
                        </div>
                        
                        <div className="flex items-center space-x-4 text-sm">
                          <span className="flex items-center">
                            <Star className="h-3 w-3 mr-1 text-yellow-500" />
                            {photographer.rating}
                          </span>
                          <span>{photographer.projectsCompleted} projects</span>
                          <span className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            Joined {new Date(photographer.joinedDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/admin/photographers/${photographer.id}`)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/admin/photographers/${photographer.id}/edit`)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
          
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Top Specializations</CardTitle>
                  <CardDescription>
                    Most popular photography specializations
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.topSpecializations.map((spec, index) => (
                      <div key={spec.name} className="flex items-center justify-between">
                        <span className="text-sm font-medium">{spec.name}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-24 bg-secondary rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full" 
                              style={{ width: `${(spec.count / stats.total) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">{spec.count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Performance Metrics</CardTitle>
                  <CardDescription>
                    Key performance indicators
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Verification Rate</span>
                      <span className="text-sm">{Math.round((stats.verified / stats.total) * 100)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Active Rate</span>
                      <span className="text-sm">{Math.round((stats.active / stats.total) * 100)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Average Projects</span>
                      <span className="text-sm">{Math.round(stats.totalProjects / stats.total)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Growth This Month</span>
                      <span className="text-sm text-green-500">+{stats.newThisMonth}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}