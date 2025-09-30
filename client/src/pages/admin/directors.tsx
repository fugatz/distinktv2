import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, Filter, Users, Calendar, Star, MapPin, Briefcase, Eye, Edit, Trash2, Plus, Music, Globe } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface DirectorProfile {
  id: number;
  userId: number;
  bio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: string;
  portfolioUrls: string[];
  photoUrl: string;
  userName: string;
  userEmail: string;
  portfolioCount: number;
  tags: string[];
  spotifyPlaylistId?: string;
  spotifyConnected: boolean;
  createdAt: string;
  updatedAt: string;
}

interface DirectorStats {
  totalDirectors: number;
  availableDirectors: number;
  experienceLevels: Record<string, number>;
  topLocations: Array<{ location: string; count: number }>;
  recentSignups: number;
}

export default function AdminDirectorsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [selectedExperience, setSelectedExperience] = useState<string>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Fetch directors with filters
  const { data: directorsData, isLoading: directorsLoading } = useQuery<{
    directors: DirectorProfile[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }>({
    queryKey: ["/api/admin/directors/search", {
      search: searchTerm,
      location: selectedLocation,
      experienceLevel: selectedExperience,
      available: availabilityFilter,
      page: currentPage,
      limit: itemsPerPage
    }],
    enabled: true,
  });

  // Fetch director statistics
  const { data: stats } = useQuery<DirectorStats>({
    queryKey: ["/api/admin/directors/stats"],
    enabled: true,
  });

  // Delete director mutation
  const deleteDirectorMutation = useMutation({
    mutationFn: async (directorId: number) => {
      const response = await fetch(`/api/admin/directors/${directorId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete director');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/directors/search"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/directors/stats"] });
      toast({
        title: "Success",
        description: "Director profile deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const directors = directorsData?.directors || [];
  const totalPages = Math.ceil((directorsData?.total || 0) / itemsPerPage);

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedLocation("all");
    setSelectedExperience("all");
    setAvailabilityFilter("all");
    setCurrentPage(1);
  };

  const getExperienceBadgeColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'emerging': return 'bg-green-100 text-green-800';
      case 'mid-level': return 'bg-blue-100 text-blue-800';
      case 'established': return 'bg-purple-100 text-purple-800';
      case 'veteran': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Directors Management</h1>
          <p className="text-gray-600">Manage director profiles and portfolios</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Director
        </Button>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Directors</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalDirectors}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Available Now</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.availableDirectors}</div>
              <p className="text-xs text-muted-foreground">
                {((stats.availableDirectors / stats.totalDirectors) * 100).toFixed(1)}% available
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Recent Signups</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.recentSignups}</div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Top Location</CardTitle>
              <MapPin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.topLocations && stats.topLocations.length > 0 ? stats.topLocations[0].location : 'N/A'}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.topLocations && stats.topLocations.length > 0 ? stats.topLocations[0].count : 0} directors
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Directors Overview</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Search and Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Search className="w-5 h-5" />
                Search & Filter Directors
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Search</label>
                  <Input
                    placeholder="Search directors..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="All locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All locations</SelectItem>
                      <SelectItem value="Los Angeles, CA">Los Angeles, CA</SelectItem>
                      <SelectItem value="New York, NY">New York, NY</SelectItem>
                      <SelectItem value="London, UK">London, UK</SelectItem>
                      <SelectItem value="Berlin, Germany">Berlin, Germany</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Experience</label>
                  <Select value={selectedExperience} onValueChange={setSelectedExperience}>
                    <SelectTrigger>
                      <SelectValue placeholder="All levels" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All levels</SelectItem>
                      <SelectItem value="emerging">Emerging</SelectItem>
                      <SelectItem value="mid-level">Mid-Level</SelectItem>
                      <SelectItem value="established">Established</SelectItem>
                      <SelectItem value="veteran">Veteran</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Availability</label>
                  <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All statuses</SelectItem>
                      <SelectItem value="true">Available</SelectItem>
                      <SelectItem value="false">Busy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  Showing {directors.length} of {directorsData?.total || 0} directors
                </p>
                <Button variant="outline" onClick={clearFilters}>
                  <Filter className="w-4 h-4 mr-2" />
                  Clear Filters
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Directors List */}
          {directorsLoading ? (
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="pt-6">
                    <div className="flex items-center space-x-4">
                      <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                      <div className="space-y-2 flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {directors.map((director: DirectorProfile) => (
                <Card key={director.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={director.photoUrl} alt={director.userName} />
                          <AvatarFallback>
                            {director.userName?.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold">{director.userName}</h3>
                            <Badge 
                              variant={director.availableForWork ? "default" : "secondary"}
                              className={director.availableForWork ? "bg-green-100 text-green-800" : "text-xs"}
                            >
                              {director.availableForWork ? "Available" : "Busy"}
                            </Badge>
                            {director.spotifyConnected && (
                              <Badge variant="outline" className="text-xs">
                                <Music className="h-3 w-3 mr-1" />
                                Spotify
                              </Badge>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                            <span>{director.userEmail}</span>
                            <span className="flex items-center">
                              <MapPin className="h-3 w-3 mr-1" />
                              {director.location || "Location not specified"}
                            </span>
                            <span className="flex items-center">
                              <Briefcase className="h-3 w-3 mr-1" />
                              {director.experienceLevel || "Experience not specified"}
                            </span>
                          </div>
                          
                          <div className="flex items-center space-x-4 text-sm">
                            <span className="flex items-center">
                              <Star className="h-3 w-3 mr-1 text-yellow-500" />
                              {director.portfolioCount || 0} portfolio items
                            </span>
                            {director.website && (
                              <span className="flex items-center">
                                <Globe className="h-3 w-3 mr-1" />
                                Website available
                              </span>
                            )}
                            <span className="flex items-center text-gray-500">
                              ID: {director.id}
                            </span>
                          </div>
                          
                          {director.tags && director.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {director.tags.slice(0, 3).map((tag, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                              {director.tags.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{director.tags.length - 3} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setLocation(`/admin/directors/${director.userId}/view`)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setLocation(`/admin/directors/${director.userId}/edit`)}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Delete Director</DialogTitle>
                              <DialogDescription>
                                Are you sure you want to delete {director.userName}'s profile? This action cannot be undone.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="flex justify-end space-x-2">
                              <Button variant="outline">Cancel</Button>
                              <Button 
                                variant="destructive"
                                onClick={() => deleteDirectorMutation.mutate(director.id)}
                                disabled={deleteDirectorMutation.isPending}
                              >
                                {deleteDirectorMutation.isPending ? "Deleting..." : "Delete"}
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center space-x-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="flex items-center px-4 py-2 text-sm">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Experience Level Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.experienceLevels && Object.entries(stats.experienceLevels).map(([level, count]) => (
                      <div key={level} className="flex items-center justify-between">
                        <span className="capitalize">{level}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 h-2 bg-gray-200 rounded">
                            <div 
                              className="h-2 bg-blue-500 rounded"
                              style={{ width: `${(count / stats.totalDirectors) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Locations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {stats.topLocations && stats.topLocations.slice(0, 5).map((location, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span>{location.location}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-32 h-2 bg-gray-200 rounded">
                            <div 
                              className="h-2 bg-green-500 rounded"
                              style={{ width: `${(location.count / stats.totalDirectors) * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{location.count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </AdminLayout>
  );
}