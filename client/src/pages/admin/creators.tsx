import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Search, Filter, Users, Calendar, Star, MapPin, Briefcase, Eye, Edit, Trash2, Plus, Music, Globe, Instagram, Youtube, Video, ExternalLink } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface CreatorProfile {
  id: number;
  userId: number;
  displayName: string;
  bio: string;
  shortBio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: string;
  creatorType: string;
  primaryPlatform: string;
  contentNiche: string[];
  totalFollowers: number;
  avgEngagementRate: string;
  userName: string;
  userEmail: string;
  portfolioItems?: any[];
  socialAccounts?: any[];
  packages?: any[];
  createdAt: string;
  updatedAt: string;
}

interface CreatorStats {
  totalCreators: number;
  availableCreators: number;
  experienceLevels: Record<string, number>;
  topPlatforms: Array<{ platform: string; count: number }>;
  topNiches: Array<{ niche: string; count: number }>;
  recentSignups: number;
}

export default function AdminCreatorsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedExperience, setSelectedExperience] = useState<string>("all");
  const [selectedNiche, setSelectedNiche] = useState<string>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  
  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<CreatorProfile | null>(null);
  
  // Edit form state
  const [editForm, setEditForm] = useState({
    displayName: "",
    bio: "",
    shortBio: "",
    location: "",
    website: "",
    availableForWork: true,
    experienceLevel: "",
    creatorType: "",
    primaryPlatform: "",
    contentNiche: [] as string[],
    totalFollowers: 0,
    avgEngagementRate: ""
  });

  // Fetch creators with filters
  const { data: creatorsData, isLoading: creatorsLoading } = useQuery<{
    creators: CreatorProfile[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }>({
    queryKey: ["/api/admin/creators/search", {
      search: searchTerm,
      platform: selectedPlatform,
      experienceLevel: selectedExperience,
      niche: selectedNiche,
      available: availabilityFilter,
      page: currentPage,
      limit: itemsPerPage
    }],
    enabled: true,
  });

  // Fetch creator statistics
  const { data: stats } = useQuery<CreatorStats>({
    queryKey: ["/api/admin/creators/stats"],
    enabled: true,
  });

  // Archive creator mutation
  const archiveCreatorMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/admin/creators/${creatorId}/archive`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error('Failed to archive creator');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators/search"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators/stats"] });
      toast({
        title: "Success",
        description: "Creator profile archived successfully",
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

  // Handler functions
  const handleViewCreator = (creator: CreatorProfile) => {
    setSelectedCreator(creator);
    setViewModalOpen(true);
  };

  const handleEditCreator = (creator: CreatorProfile) => {
    setSelectedCreator(creator);
    setEditForm({
      displayName: creator.displayName || "",
      bio: creator.bio || "",
      shortBio: creator.shortBio || "",
      location: creator.location || "",
      website: creator.website || "",
      availableForWork: creator.availableForWork || true,
      experienceLevel: creator.experienceLevel || "",
      creatorType: creator.creatorType || "",
      primaryPlatform: creator.primaryPlatform || "",
      contentNiche: creator.contentNiche || [],
      totalFollowers: creator.totalFollowers || 0,
      avgEngagementRate: creator.avgEngagementRate || ""
    });
    setEditModalOpen(true);
  };

  // Update creator mutation
  const updateCreatorMutation = useMutation({
    mutationFn: async (data: { id: number; updates: any }) => {
      const response = await fetch(`/api/admin/creators/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
      });
      if (!response.ok) {
        throw new Error('Failed to update creator');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/creators/search"] });
      setEditModalOpen(false);
      toast({
        title: "Success",
        description: "Creator updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update creator",
        variant: "destructive",
      });
    },
  });

  const handleSaveEdit = () => {
    if (selectedCreator) {
      updateCreatorMutation.mutate({
        id: selectedCreator.id,
        updates: editForm
      });
    }
  };

  const creators = creatorsData?.creators || [];
  const totalPages = Math.ceil((creatorsData?.total || 0) / itemsPerPage);

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedPlatform("all");
    setSelectedExperience("all");
    setSelectedNiche("all");
    setAvailabilityFilter("all");
    setCurrentPage(1);
  };

  const getExperienceBadgeColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'micro': return 'bg-green-100 text-green-800';
      case 'emerging': return 'bg-blue-100 text-blue-800';
      case 'established': return 'bg-purple-100 text-purple-800';
      case 'top_tier': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform?.toLowerCase()) {
      case 'instagram': return <Instagram className="w-4 h-4" />;
      case 'youtube': return <Youtube className="w-4 h-4" />;
      case 'tiktok': return <Video className="w-4 h-4" />;
      default: return <Globe className="w-4 h-4" />;
    }
  };

  const formatFollowers = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Creators Management</h1>
            <p className="text-gray-600">Manage creator profiles and content portfolios</p>
          </div>
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Creator
          </Button>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Creators</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalCreators}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available Now</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.availableCreators}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.totalCreators > 0 ? ((stats.availableCreators / stats.totalCreators) * 100).toFixed(1) : 0}% available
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
                <CardTitle className="text-sm font-medium">Top Platform</CardTitle>
                <Video className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.topPlatforms?.[0]?.platform || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.topPlatforms?.[0]?.count || 0} creators
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Creators Overview</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  Search & Filter Creators
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Search</label>
                    <Input
                      placeholder="Search creators..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Platform</label>
                    <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                      <SelectTrigger>
                        <SelectValue placeholder="All platforms" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All platforms</SelectItem>
                        <SelectItem value="instagram">Instagram</SelectItem>
                        <SelectItem value="youtube">YouTube</SelectItem>
                        <SelectItem value="tiktok">TikTok</SelectItem>
                        <SelectItem value="multi_platform">Multi-Platform</SelectItem>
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
                        <SelectItem value="micro">Micro</SelectItem>
                        <SelectItem value="emerging">Emerging</SelectItem>
                        <SelectItem value="established">Established</SelectItem>
                        <SelectItem value="top_tier">Top Tier</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Niche</label>
                    <Select value={selectedNiche} onValueChange={setSelectedNiche}>
                      <SelectTrigger>
                        <SelectValue placeholder="All niches" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All niches</SelectItem>
                        <SelectItem value="lifestyle">Lifestyle</SelectItem>
                        <SelectItem value="fashion">Fashion</SelectItem>
                        <SelectItem value="tech">Tech</SelectItem>
                        <SelectItem value="food">Food</SelectItem>
                        <SelectItem value="travel">Travel</SelectItem>
                        <SelectItem value="fitness">Fitness</SelectItem>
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
                    Showing {creators.length} of {creatorsData?.total || 0} creators
                  </p>
                  <Button variant="outline" onClick={clearFilters}>
                    <Filter className="w-4 h-4 mr-2" />
                    Clear Filters
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Creators List */}
            {creatorsLoading ? (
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
                {creators.map((creator: CreatorProfile) => (
                  <Card key={creator.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-4">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${creator.displayName}`} />
                            <AvatarFallback>
                              {creator.displayName.split(' ').map(n => n[0]).join('').toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-lg">{creator.displayName}</h3>
                              {creator.availableForWork ? (
                                <Badge className="bg-green-100 text-green-800">Available</Badge>
                              ) : (
                                <Badge variant="secondary">Busy</Badge>
                              )}
                              {getPlatformIcon(creator.primaryPlatform)}
                            </div>
                            
                            <p className="text-sm text-gray-600">{creator.userEmail}</p>
                            
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              {creator.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {creator.location}
                                </span>
                              )}
                              <Badge className={getExperienceBadgeColor(creator.experienceLevel)}>
                                {creator.experienceLevel?.replace('_', ' ') || 'N/A'}
                              </Badge>
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {formatFollowers(creator.totalFollowers)} followers
                              </span>
                              {creator.website && (
                                <span className="flex items-center gap-1">
                                  <Globe className="w-3 h-3" />
                                  Website available
                                </span>
                              )}
                            </div>

                            {creator.contentNiche && creator.contentNiche.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {creator.contentNiche.slice(0, 3).map((niche, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {niche}
                                  </Badge>
                                ))}
                                {creator.contentNiche.length > 3 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{creator.contentNiche.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewCreator(creator)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleEditCreator(creator)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-orange-600 hover:text-orange-700"
                            onClick={() => archiveCreatorMutation.mutate(creator.id)}
                            disabled={archiveCreatorMutation.isPending}
                            title="Archive creator profile (preserves data for AI training)"
                          >
                            <Archive className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Creator Analytics</CardTitle>
                <CardDescription>
                  Analytics and insights about creator performance and engagement
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-500">
                  Analytics dashboard coming soon...
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* View Creator Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Creator Profile Details</DialogTitle>
          </DialogHeader>
          {selectedCreator && (
            <div className="space-y-6">
              <div className="flex items-start gap-6">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedCreator.displayName}`} />
                  <AvatarFallback>
                    {selectedCreator.displayName.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-2xl font-bold">{selectedCreator.displayName}</h3>
                    {selectedCreator.availableForWork ? (
                      <Badge className="bg-green-100 text-green-800">Available</Badge>
                    ) : (
                      <Badge variant="secondary">Busy</Badge>
                    )}
                  </div>
                  <p className="text-gray-600 mb-2">{selectedCreator.userEmail}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    {selectedCreator.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {selectedCreator.location}
                      </span>
                    )}
                    <Badge className={getExperienceBadgeColor(selectedCreator.experienceLevel)}>
                      {selectedCreator.experienceLevel?.replace('_', ' ') || 'N/A'}
                    </Badge>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {formatFollowers(selectedCreator.totalFollowers)} followers
                    </span>
                    {selectedCreator.website && (
                      <a 
                        href={selectedCreator.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Website
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Profile Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Bio</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedCreator.bio || 'No bio provided'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Short Bio</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedCreator.shortBio || 'No short bio provided'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Creator Type</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedCreator.creatorType || 'Not specified'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Primary Platform</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedCreator.primaryPlatform || 'Not specified'}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Content & Performance</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Content Niches</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedCreator.contentNiche && selectedCreator.contentNiche.length > 0 ? (
                          selectedCreator.contentNiche.map((niche, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {niche}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-sm text-gray-500">No niches specified</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Total Followers</Label>
                      <p className="text-sm text-gray-600 mt-1">{formatFollowers(selectedCreator.totalFollowers)}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Average Engagement Rate</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedCreator.avgEngagementRate || 'Not available'}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Creator Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Creator Profile</DialogTitle>
          </DialogHeader>
          {selectedCreator && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    value={editForm.displayName}
                    onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                    placeholder="Creator display name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    placeholder="Creator location"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  placeholder="Creator bio"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="shortBio">Short Bio</Label>
                <Textarea
                  id="shortBio"
                  value={editForm.shortBio}
                  onChange={(e) => setEditForm({ ...editForm, shortBio: e.target.value })}
                  placeholder="Short bio"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="website">Website</Label>
                  <Input
                    id="website"
                    value={editForm.website}
                    onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                    placeholder="Website URL"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="primaryPlatform">Primary Platform</Label>
                  <Select 
                    value={editForm.primaryPlatform} 
                    onValueChange={(value) => setEditForm({ ...editForm, primaryPlatform: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="twitter">Twitter</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="experienceLevel">Experience Level</Label>
                  <Select 
                    value={editForm.experienceLevel} 
                    onValueChange={(value) => setEditForm({ ...editForm, experienceLevel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="micro">Micro</SelectItem>
                      <SelectItem value="emerging">Emerging</SelectItem>
                      <SelectItem value="established">Established</SelectItem>
                      <SelectItem value="premium">Premium</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="totalFollowers">Total Followers</Label>
                  <Input
                    id="totalFollowers"
                    type="number"
                    value={editForm.totalFollowers}
                    onChange={(e) => setEditForm({ ...editForm, totalFollowers: parseInt(e.target.value) || 0 })}
                    placeholder="Total followers"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="availableForWork"
                  checked={editForm.availableForWork}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, availableForWork: checked })}
                />
                <Label htmlFor="availableForWork">Available for work</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleSaveEdit}
                  disabled={updateCreatorMutation.isPending}
                >
                  {updateCreatorMutation.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}