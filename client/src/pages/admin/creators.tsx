import React, { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Filter, 
  Users, 
  Calendar, 
  Star, 
  MapPin, 
  Briefcase, 
  Eye, 
  Edit, 
  Trash2, 
  Plus, 
  Music, 
  Globe, 
  Instagram, 
  Youtube, 
  Video, 
  ExternalLink,
  Archive,
  TrendingUp,
  AlertCircle,
  Loader2
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useDebounce } from "@/hooks/use-debounce";

// Type definitions
interface CreatorProfile {
  id: number;
  userId: number;
  displayName: string;
  bio: string;
  shortBio: string;
  location: string;
  website: string;
  availableForWork: boolean;
  experienceLevel: 'micro' | 'emerging' | 'established' | 'top_tier';
  creatorType: string;
  primaryPlatform: 'instagram' | 'youtube' | 'tiktok' | 'twitter' | 'linkedin' | 'facebook' | 'multi_platform';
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

interface CreatorsResponse {
  creators: CreatorProfile[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

interface EditFormData {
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
}

// Constants
const EXPERIENCE_LEVELS = [
  { value: 'micro', label: 'Micro (1K-10K)', color: 'bg-green-100 text-green-800' },
  { value: 'emerging', label: 'Emerging (10K-100K)', color: 'bg-blue-100 text-blue-800' },
  { value: 'established', label: 'Established (100K-1M)', color: 'bg-purple-100 text-purple-800' },
  { value: 'top_tier', label: 'Top Tier (1M+)', color: 'bg-orange-100 text-orange-800' }
] as const;

const PLATFORMS = [
  { value: 'instagram', label: 'Instagram', icon: Instagram },
  { value: 'youtube', label: 'YouTube', icon: Youtube },
  { value: 'tiktok', label: 'TikTok', icon: Video },
  { value: 'twitter', label: 'Twitter', icon: Globe },
  { value: 'linkedin', label: 'LinkedIn', icon: Briefcase },
  { value: 'facebook', label: 'Facebook', icon: Globe },
  { value: 'multi_platform', label: 'Multi-Platform', icon: Globe }
] as const;

const CONTENT_NICHES = [
  'Lifestyle', 'Fashion', 'Tech', 'Food', 'Travel', 'Fitness',
  'Beauty', 'Gaming', 'Education', 'Entertainment', 'Business',
  'Health', 'Sports', 'Music', 'Art', 'Photography'
];

export default function AdminCreatorsPage() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedExperience, setSelectedExperience] = useState<string>("all");
  const [selectedNiche, setSelectedNiche] = useState<string>("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  
  // Debounce search term
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedCreator, setSelectedCreator] = useState<CreatorProfile | null>(null);
  
  // Edit form state
  const [editForm, setEditForm] = useState<EditFormData>({
    displayName: "",
    bio: "",
    shortBio: "",
    location: "",
    website: "",
    availableForWork: true,
    experienceLevel: "",
    creatorType: "",
    primaryPlatform: "",
    contentNiche: [],
    totalFollowers: 0,
    avgEngagementRate: ""
  });

  // Fetch creators with debounced search
  const { 
    data: creatorsData, 
    isLoading: creatorsLoading,
    error: creatorsError,
    isFetching 
  } = useQuery<CreatorsResponse>({
    queryKey: ["/api/admin/creators/search", {
      search: debouncedSearchTerm,
      platform: selectedPlatform,
      experienceLevel: selectedExperience,
      niche: selectedNiche,
      available: availabilityFilter,
      page: currentPage,
      limit: itemsPerPage
    }],
    placeholderData: (previousData) => previousData,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch creator statistics
  const { 
    data: stats,
    isLoading: statsLoading,
    error: statsError 
  } = useQuery<CreatorStats>({
    queryKey: ["/api/admin/creators/stats"],
    staleTime: 1000 * 60 * 10, // 10 minutes
  });

  // Archive creator mutation
  const archiveCreatorMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/admin/creators/${creatorId}/archive`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to archive creator');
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

  // Update creator mutation
  const updateCreatorMutation = useMutation({
    mutationFn: async (data: { id: number; updates: Partial<EditFormData> }) => {
      const response = await fetch(`/api/admin/creators/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data.updates),
        credentials: 'include',
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update creator');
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
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handler functions
  const handleViewCreator = useCallback((creator: CreatorProfile) => {
    setSelectedCreator(creator);
    setViewModalOpen(true);
  }, []);

  const handleEditCreator = useCallback((creator: CreatorProfile) => {
    setSelectedCreator(creator);
    setEditForm({
      displayName: creator.displayName || "",
      bio: creator.bio || "",
      shortBio: creator.shortBio || "",
      location: creator.location || "",
      website: creator.website || "",
      availableForWork: creator.availableForWork ?? true,
      experienceLevel: creator.experienceLevel || "",
      creatorType: creator.creatorType || "",
      primaryPlatform: creator.primaryPlatform || "",
      contentNiche: creator.contentNiche || [],
      totalFollowers: creator.totalFollowers || 0,
      avgEngagementRate: creator.avgEngagementRate || ""
    });
    setEditModalOpen(true);
  }, []);

  const handleDeleteCreator = useCallback((creator: CreatorProfile) => {
    setSelectedCreator(creator);
    setDeleteModalOpen(true);
  }, []);

  const handleSaveEdit = useCallback(() => {
    if (selectedCreator) {
      updateCreatorMutation.mutate({
        id: selectedCreator.id,
        updates: editForm
      });
    }
  }, [selectedCreator, editForm, updateCreatorMutation]);

  const clearFilters = useCallback(() => {
    setSearchTerm("");
    setSelectedPlatform("all");
    setSelectedExperience("all");
    setSelectedNiche("all");
    setAvailabilityFilter("all");
    setCurrentPage(1);
  }, []);

  // Memoized values
  const creators = useMemo(() => creatorsData?.creators || [], [creatorsData?.creators]);
  const totalPages = useMemo(() => Math.ceil((creatorsData?.total || 0) / itemsPerPage), [creatorsData?.total, itemsPerPage]);

  // Helper functions
  const getExperienceBadgeColor = useCallback((level: string) => {
    const experience = EXPERIENCE_LEVELS.find(exp => exp.value === level);
    return experience?.color || 'bg-gray-100 text-gray-800';
  }, []);

  const getPlatformIcon = useCallback((platform: string) => {
    const platformData = PLATFORMS.find(p => p.value === platform);
    const Icon = platformData?.icon || Globe;
    return <Icon className="w-4 h-4" />;
  }, []);

  const formatFollowers = useCallback((count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  }, []);

  // Pagination handlers
  const handlePreviousPage = useCallback(() => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  }, [totalPages]);

  // Loading state for initial load
  if (statsLoading && !stats) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Skeleton className="h-12 w-1/3" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-1/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Error state
  if (statsError || creatorsError) {
    return (
      <AdminLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {statsError?.message || creatorsError?.message || 'Failed to load data'}
          </AlertDescription>
        </Alert>
      </AdminLayout>
    );
  }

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
                <div className="flex items-center text-xs text-green-600">
                  <TrendingUp className="mr-1 h-3 w-3" />
                  +{stats.recentSignups} this month
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available Now</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.availableCreators}</div>
                <p className="text-xs text-muted-foreground">
                  {Math.round((stats.availableCreators / stats.totalCreators) * 100)}% of total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Platform</CardTitle>
                <Globe className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.topPlatforms[0]?.platform || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.topPlatforms[0]?.count || 0} creators
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Niche</CardTitle>
                <Briefcase className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.topNiches[0]?.niche || 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {stats.topNiches[0]?.count || 0} creators
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Tabs */}
        <Tabs defaultValue="creators" className="space-y-4">
          <TabsList>
            <TabsTrigger value="creators">Creators</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="creators" className="space-y-4">
            {/* Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Filters
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Search creators..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                    {isFetching && (
                      <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 animate-spin text-gray-400" />
                    )}
                  </div>

                  <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                    <SelectTrigger>
                      <SelectValue placeholder="Platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Platforms</SelectItem>
                      {PLATFORMS.map(platform => (
                        <SelectItem key={platform.value} value={platform.value}>
                          <div className="flex items-center gap-2">
                            {React.createElement(platform.icon, { className: "w-4 h-4" })}
                            {platform.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedExperience} onValueChange={setSelectedExperience}>
                    <SelectTrigger>
                      <SelectValue placeholder="Experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      {EXPERIENCE_LEVELS.map(level => (
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedNiche} onValueChange={setSelectedNiche}>
                    <SelectTrigger>
                      <SelectValue placeholder="Niche" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Niches</SelectItem>
                      {CONTENT_NICHES.map(niche => (
                        <SelectItem key={niche} value={niche}>
                          {niche}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={availabilityFilter} onValueChange={setAvailabilityFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Availability" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="unavailable">Unavailable</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button variant="outline" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Creators Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {creatorsLoading && !creators.length ? (
                [...Array(8)].map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <div className="flex items-center space-x-4">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2">
                          <Skeleton className="h-4 w-[150px]" />
                          <Skeleton className="h-4 w-[100px]" />
                        </div>
                      </div>
                      <div className="mt-4 space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : creators.length === 0 ? (
                <div className="col-span-full">
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <Users className="h-12 w-12 text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No creators found</h3>
                      <p className="text-gray-500 text-center">
                        {searchTerm || selectedPlatform !== "all" || selectedExperience !== "all" || selectedNiche !== "all" || availabilityFilter !== "all"
                          ? "Try adjusting your filters to see more results."
                          : "No creators have been added yet."}
                      </p>
                      {(searchTerm || selectedPlatform !== "all" || selectedExperience !== "all" || selectedNiche !== "all" || availabilityFilter !== "all") && (
                        <Button variant="outline" onClick={clearFilters} className="mt-4">
                          Clear Filters
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                creators.map((creator) => (
                  <Card key={creator.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Avatar>
                            <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${creator.displayName}`} />
                            <AvatarFallback>
                              {creator.displayName?.slice(0, 2).toUpperCase() || "CR"}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold text-gray-900">{creator.displayName}</h3>
                            <p className="text-sm text-gray-500">{creator.userEmail}</p>
                          </div>
                        </div>
                        <Badge 
                          variant={creator.availableForWork ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {creator.availableForWork ? "Available" : "Busy"}
                        </Badge>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2">
                          {getPlatformIcon(creator.primaryPlatform)}
                          <span className="text-sm text-gray-600">
                            {PLATFORMS.find(p => p.value === creator.primaryPlatform)?.label || creator.primaryPlatform}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            {formatFollowers(creator.totalFollowers)} followers
                          </span>
                        </div>

                        {creator.avgEngagementRate && (
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">
                              {creator.avgEngagementRate} engagement
                            </span>
                          </div>
                        )}

                        {creator.location && (
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-600">{creator.location}</span>
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-400" />
                          <span className="text-sm text-gray-600">
                            Member since {new Date(creator.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1 mb-4">
                        <Badge className={getExperienceBadgeColor(creator.experienceLevel)}>
                          {EXPERIENCE_LEVELS.find(exp => exp.value === creator.experienceLevel)?.label || creator.experienceLevel}
                        </Badge>
                        {creator.contentNiche?.slice(0, 2).map((niche) => (
                          <Badge key={niche} variant="outline" className="text-xs">
                            {niche}
                          </Badge>
                        ))}
                        {creator.contentNiche?.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{creator.contentNiche.length - 2} more
                          </Badge>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewCreator(creator)}
                          className="flex-1"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditCreator(creator)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeleteCreator(creator)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Archive className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, creatorsData?.total || 0)} of {creatorsData?.total || 0} creators
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = currentPage - 2 + i;
                      if (page < 1 || page > totalPages) return null;
                      return (
                        <Button
                          key={page}
                          variant={page === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-4">
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Experience Level Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {Object.entries(stats.experienceLevels).map(([level, count]) => {
                        const experience = EXPERIENCE_LEVELS.find(exp => exp.value === level);
                        const percentage = stats.totalCreators > 0 ? (count / stats.totalCreators) * 100 : 0;
                        return (
                          <div key={level} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Badge className={experience?.color || 'bg-gray-100 text-gray-800'}>
                                {experience?.label || level}
                              </Badge>
                            </div>
                            <div className="text-sm text-gray-600">
                              {count} ({percentage.toFixed(1)}%)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Platform Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {stats.topPlatforms.slice(0, 5).map(({ platform, count }) => {
                        const platformData = PLATFORMS.find(p => p.value === platform);
                        const percentage = stats.totalCreators > 0 ? (count / stats.totalCreators) * 100 : 0;
                        return (
                          <div key={platform} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {platformData && React.createElement(platformData.icon, { className: "w-4 h-4" })}
                              <span className="font-medium">{platformData?.label || platform}</span>
                            </div>
                            <div className="text-sm text-gray-600">
                              {count} ({percentage.toFixed(1)}%)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Content Niches</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {stats.topNiches.slice(0, 8).map(({ niche, count }) => {
                        const percentage = stats.totalCreators > 0 ? (count / stats.totalCreators) * 100 : 0;
                        return (
                          <div key={niche} className="flex items-center justify-between">
                            <span className="font-medium">{niche}</span>
                            <div className="text-sm text-gray-600">
                              {count} ({percentage.toFixed(1)}%)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Availability Rate</span>
                        <span className="font-medium">
                          {stats.totalCreators > 0 
                            ? Math.round((stats.availableCreators / stats.totalCreators) * 100)
                            : 0}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Recent Signups</span>
                        <span className="font-medium">{stats.recentSignups} this month</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Platform Diversity</span>
                        <span className="font-medium">{stats.topPlatforms.length} platforms</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Niche Diversity</span>
                        <span className="font-medium">{stats.topNiches.length} niches</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* View Creator Modal */}
        <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Creator Profile</DialogTitle>
              <DialogDescription>
                View detailed creator information
              </DialogDescription>
            </DialogHeader>
            {selectedCreator && (
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${selectedCreator.displayName}`} />
                    <AvatarFallback>
                      {selectedCreator.displayName?.slice(0, 2).toUpperCase() || "CR"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-xl font-semibold">{selectedCreator.displayName}</h3>
                    <p className="text-gray-600">{selectedCreator.userEmail}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge className={getExperienceBadgeColor(selectedCreator.experienceLevel)}>
                        {EXPERIENCE_LEVELS.find(exp => exp.value === selectedCreator.experienceLevel)?.label || selectedCreator.experienceLevel}
                      </Badge>
                      <Badge variant={selectedCreator.availableForWork ? "default" : "secondary"}>
                        {selectedCreator.availableForWork ? "Available" : "Busy"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Platform</Label>
                    <div className="flex items-center gap-2 mt-1">
                      {getPlatformIcon(selectedCreator.primaryPlatform)}
                      <span>{PLATFORMS.find(p => p.value === selectedCreator.primaryPlatform)?.label || selectedCreator.primaryPlatform}</span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Followers</Label>
                    <p className="mt-1">{formatFollowers(selectedCreator.totalFollowers)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Engagement Rate</Label>
                    <p className="mt-1">{selectedCreator.avgEngagementRate || 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Location</Label>
                    <p className="mt-1">{selectedCreator.location || 'Not specified'}</p>
                  </div>
                </div>

                {selectedCreator.bio && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Bio</Label>
                    <p className="mt-1 text-gray-600">{selectedCreator.bio}</p>
                  </div>
                )}

                {selectedCreator.shortBio && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Short Bio</Label>
                    <p className="mt-1 text-gray-600">{selectedCreator.shortBio}</p>
                  </div>
                )}

                {selectedCreator.contentNiche && selectedCreator.contentNiche.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Content Niches</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedCreator.contentNiche.map((niche) => (
                        <Badge key={niche} variant="outline">
                          {niche}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedCreator.website && (
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Website</Label>
                    <div className="mt-1">
                      <a 
                        href={selectedCreator.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 inline-flex items-center gap-1"
                      >
                        {selectedCreator.website}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Member since:</span> {new Date(selectedCreator.createdAt).toLocaleDateString()}
                  </div>
                  <div>
                    <span className="font-medium">Last updated:</span> {new Date(selectedCreator.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Creator Modal */}
        <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Creator</DialogTitle>
              <DialogDescription>
                Update creator profile information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    value={editForm.displayName}
                    onChange={(e) => setEditForm(prev => ({ ...prev, displayName: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={editForm.location}
                    onChange={(e) => setEditForm(prev => ({ ...prev, location: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={editForm.bio}
                  onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="shortBio">Short Bio</Label>
                <Textarea
                  id="shortBio"
                  value={editForm.shortBio}
                  onChange={(e) => setEditForm(prev => ({ ...prev, shortBio: e.target.value }))}
                  rows={2}
                  maxLength={160}
                />
                <div className="text-xs text-gray-500 mt-1">
                  {editForm.shortBio.length}/160 characters
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="experienceLevel">Experience Level</Label>
                  <Select 
                    value={editForm.experienceLevel} 
                    onValueChange={(value) => setEditForm(prev => ({ ...prev, experienceLevel: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map(level => (
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="primaryPlatform">Primary Platform</Label>
                  <Select 
                    value={editForm.primaryPlatform} 
                    onValueChange={(value) => setEditForm(prev => ({ ...prev, primaryPlatform: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map(platform => (
                        <SelectItem key={platform.value} value={platform.value}>
                          <div className="flex items-center gap-2">
                            {React.createElement(platform.icon, { className: "w-4 h-4" })}
                            {platform.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="totalFollowers">Total Followers</Label>
                  <Input
                    id="totalFollowers"
                    type="number"
                    value={editForm.totalFollowers}
                    onChange={(e) => setEditForm(prev => ({ ...prev, totalFollowers: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="avgEngagementRate">Engagement Rate</Label>
                  <Input
                    id="avgEngagementRate"
                    value={editForm.avgEngagementRate}
                    onChange={(e) => setEditForm(prev => ({ ...prev, avgEngagementRate: e.target.value }))}
                    placeholder="e.g., 3.5%"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  value={editForm.website}
                  onChange={(e) => setEditForm(prev => ({ ...prev, website: e.target.value }))}
                  placeholder="https://"
                />
              </div>

              <div>
                <Label>Content Niches</Label>
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {CONTENT_NICHES.map(niche => (
                    <div key={niche} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`niche-${niche}`}
                        checked={editForm.contentNiche.includes(niche)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEditForm(prev => ({ ...prev, contentNiche: [...prev.contentNiche, niche] }));
                          } else {
                            setEditForm(prev => ({ 
                              ...prev, 
                              contentNiche: prev.contentNiche.filter(n => n !== niche) 
                            }));
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor={`niche-${niche}`} className="text-sm">
                        {niche}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="availableForWork"
                  checked={editForm.availableForWork}
                  onCheckedChange={(checked) => setEditForm(prev => ({ ...prev, availableForWork: checked }))}
                />
                <Label htmlFor="availableForWork">Available for work</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleSaveEdit}
                disabled={updateCreatorMutation.isPending}
              >
                {updateCreatorMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Modal */}
        <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Archive Creator</DialogTitle>
              <DialogDescription>
                Are you sure you want to archive this creator profile? This action will remove them from active listings but preserve their data for historical purposes.
              </DialogDescription>
            </DialogHeader>
            {selectedCreator && (
              <div className="py-4">
                <div className="flex items-center space-x-3">
                  <Avatar>
                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${selectedCreator.displayName}`} />
                    <AvatarFallback>
                      {selectedCreator.displayName?.slice(0, 2).toUpperCase() || "CR"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{selectedCreator.displayName}</p>
                    <p className="text-sm text-gray-500">{selectedCreator.userEmail}</p>
                  </div>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={() => {
                  if (selectedCreator) {
                    archiveCreatorMutation.mutate(selectedCreator.id);
                    setDeleteModalOpen(false);
                  }
                }}
                disabled={archiveCreatorMutation.isPending}
              >
                {archiveCreatorMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Archive Creator
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}