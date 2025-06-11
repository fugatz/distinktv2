import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "wouter";
import AdminLayout from "@/components/admin/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Camera, 
  MapPin, 
  Star, 
  Edit, 
  Globe,
  Mail,
  Phone,
  Calendar,
  Award,
  Eye,
  ExternalLink,
  Plus,
  X,
  Tag,
  Search
} from "lucide-react";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AdminPhotographerDetail() {
  const [, params] = useRoute("/admin/photographers/:id");
  const [, navigate] = useLocation();
  const photographerId = params?.id;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Tag management state
  const [selectedTagCategory, setSelectedTagCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch photographer data
  const { data: photographer, isLoading } = useQuery({
    queryKey: [`/api/admin/photographers/${photographerId}`],
    enabled: !!photographerId
  });

  // Fetch all available tags
  const { data: allTags = [] } = useQuery({
    queryKey: ["/api/tags"],
  });

  // Fetch photographer's current tags
  const { data: photographerTags = [] } = useQuery({
    queryKey: [`/api/photographers/${photographerId}/tags`],
    enabled: !!photographerId
  });

  // Add tag mutation
  const addTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      const response = await apiRequest("POST", `/api/photographers/${photographerId}/tags`, { tagId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerId}/tags`] });
      toast({
        title: "Tag Added",
        description: "Tag successfully added to photographer profile.",
      });
    },
    onError: (error: Error) => {
      const isDuplicateError = error.message.includes("already assigned");
      toast({
        title: isDuplicateError ? "Tag Already Added" : "Error",
        description: isDuplicateError 
          ? "This tag is already assigned to this photographer." 
          : error.message,
        variant: isDuplicateError ? "default" : "destructive",
      });
    }
  });

  // Remove tag mutation
  const removeTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      await apiRequest("DELETE", `/api/photographers/${photographerId}/tags/${tagId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerId}/tags`] });
      toast({
        title: "Tag Removed",
        description: "Tag successfully removed from photographer profile.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Loading photographer details...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (!photographer) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">Photographer Not Found</h2>
            <p className="text-muted-foreground mb-4">The photographer you're looking for doesn't exist.</p>
            <Button onClick={() => navigate("/admin/photographers")}>
              Back to Photographers
            </Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Photographer Details</h1>
            <p className="text-muted-foreground">
              View and manage photographer profile information
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline"
              onClick={() => navigate("/admin/photographers")}
            >
              Back to List
            </Button>
            <Button onClick={() => navigate(`/admin/photographers/${photographerId}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </div>
        </div>

        {/* Profile Overview */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start space-x-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={photographer.profileImageUrl} />
                <AvatarFallback className="text-lg">
                  {photographer.name ? photographer.name.split(' ').map(n => n[0]).join('') : 'PH'}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    <h2 className="text-2xl font-bold">{photographer.name || 'Unnamed Photographer'}</h2>
                    {photographer.verified && (
                      <Badge variant="secondary">
                        <Award className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    )}
                    <Badge variant={photographer.status === 'active' ? 'default' : 'secondary'}>
                      {photographer.status}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center space-x-6 text-sm text-muted-foreground">
                    <span className="flex items-center">
                      <Mail className="h-4 w-4 mr-1" />
                      {photographer.email}
                    </span>
                    <span className="flex items-center">
                      <MapPin className="h-4 w-4 mr-1" />
                      {photographer.location || 'Location not specified'}
                    </span>
                    <span className="flex items-center">
                      <Camera className="h-4 w-4 mr-1" />
                      {photographer.specialization || 'Specialization not specified'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-6 text-sm">
                  <span className="flex items-center">
                    <Star className="h-4 w-4 mr-1 text-yellow-500" />
                    {photographer.rating} rating
                  </span>
                  <span>{photographer.projectsCompleted} projects completed</span>
                  <span className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    Joined {new Date(photographer.joinedDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Information */}
        <Tabs defaultValue="profile" className="w-full">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Full Name</label>
                    <p className="text-sm">{photographer.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="text-sm">{photographer.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Location</label>
                    <p className="text-sm">{photographer.location}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Specialization</label>
                    <p className="text-sm">{photographer.specialization}</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Professional Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Experience Level</label>
                    <p className="text-sm">{photographer.experienceLevel || 'Not specified'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Average Rating</label>
                    <p className="text-sm">{photographer.rating}/5.0</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Projects Completed</label>
                    <p className="text-sm">{photographer.projectsCompleted}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Available for Work</label>
                    <p className="text-sm">{photographer.availableForWork ? 'Yes' : 'No'}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {photographer.bio && (
              <Card>
                <CardHeader>
                  <CardTitle>Biography</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed">{photographer.bio}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="portfolio" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Portfolio</CardTitle>
                <CardDescription>
                  Photography work and samples
                </CardDescription>
              </CardHeader>
              <CardContent>
                {photographer.portfolioUrls && photographer.portfolioUrls.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {photographer.portfolioUrls.map((url, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Portfolio {index + 1}</span>
                          <Button variant="ghost" size="sm" asChild>
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 truncate">{url}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No portfolio items uploaded yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="tags" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Current Tags */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="h-5 w-5" />
                    Current Tags ({photographerTags.length})
                  </CardTitle>
                  <CardDescription>
                    Tags currently assigned to this photographer
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {photographerTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {photographerTags.map((tag: any) => (
                        <Badge
                          key={tag.id}
                          variant="secondary"
                          className="flex items-center gap-1 pr-1"
                        >
                          <span className="text-xs text-muted-foreground">
                            {tag.category}:
                          </span>
                          {tag.name}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                            onClick={() => removeTagMutation.mutate(tag.id)}
                            disabled={removeTagMutation.isPending}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No tags assigned yet.</p>
                  )}
                </CardContent>
              </Card>

              {/* Add New Tags */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    Add Tags
                  </CardTitle>
                  <CardDescription>
                    Search and add tags to categorize this photographer
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Tag Category Filter */}
                  <div className="space-y-2">
                    <Label htmlFor="tag-category">Filter by Category</Label>
                    <Select value={selectedTagCategory} onValueChange={setSelectedTagCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="All categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All categories</SelectItem>
                        {Array.from(new Set(allTags.map((tag: any) => tag.category))).map((category: string) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Search Tags */}
                  <div className="space-y-2">
                    <Label htmlFor="tag-search">Search Tags</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="tag-search"
                        placeholder="Search tags..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  {/* Available Tags */}
                  <div className="space-y-2">
                    <Label>Available Tags</Label>
                    <div className="max-h-64 overflow-y-auto border rounded-md p-3 space-y-2">
                      {allTags
                        .filter((tag: any) => {
                          // Filter by category if selected
                          if (selectedTagCategory && selectedTagCategory !== "all" && tag.category !== selectedTagCategory) return false;
                          
                          // Filter by search term
                          if (searchTerm && !tag.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
                          
                          // Exclude already assigned tags
                          return !photographerTags.some((pTag: any) => pTag.id === tag.id);
                        })
                        .map((tag: any) => (
                          <div
                            key={tag.id}
                            className="flex items-center justify-between p-2 border rounded hover:bg-accent cursor-pointer"
                            onClick={() => addTagMutation.mutate(tag.id)}
                          >
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {tag.category}
                              </Badge>
                              <span className="text-sm">{tag.name}</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={addTagMutation.isPending}
                              className="h-6 w-6 p-0"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      
                      {allTags
                        .filter((tag: any) => {
                          if (selectedTagCategory && selectedTagCategory !== "all" && tag.category !== selectedTagCategory) return false;
                          if (searchTerm && !tag.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
                          return !photographerTags.some((pTag: any) => pTag.id === tag.id);
                        }).length === 0 && (
                        <p className="text-muted-foreground text-sm text-center py-4">
                          {searchTerm || selectedTagCategory 
                            ? "No matching tags found" 
                            : "All available tags have been assigned"}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tag Summary by Category */}
            <Card>
              <CardHeader>
                <CardTitle>Tag Summary by Category</CardTitle>
                <CardDescription>
                  Overview of tags organized by category
                </CardDescription>
              </CardHeader>
              <CardContent>
                {photographerTags.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Object.entries(
                      photographerTags.reduce((acc: any, tag: any) => {
                        if (!acc[tag.category]) acc[tag.category] = [];
                        acc[tag.category].push(tag);
                        return acc;
                      }, {})
                    ).map(([category, tags]: [string, any[]]) => (
                      <div key={category} className="space-y-2">
                        <h4 className="font-medium text-sm">{category}</h4>
                        <div className="flex flex-wrap gap-1">
                          {tags.map((tag: any) => (
                            <Badge key={tag.id} variant="outline" className="text-xs">
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No tags to summarize yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="projects" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Project History</CardTitle>
                <CardDescription>
                  Recent projects and collaborations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Project history will be displayed here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>
                  Account status and administrative controls
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Account Status</label>
                  <p className="text-sm">{photographer.status}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Verification Status</label>
                  <p className="text-sm">{photographer.verified ? 'Verified' : 'Unverified'}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Member Since</label>
                  <p className="text-sm">{new Date(photographer.joinedDate).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}