import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Plus, X, Search, Tag as TagIcon } from "lucide-react";
import { useAuth } from "@/lib/auth";
import EditorLayout from "@/components/editor/layout";

interface Tag {
  id: number;
  name: string;
  type: string;
  category: string;
}

export default function EditorTagsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Get current editor profile
  const { data: editorProfile, isLoading: loadingProfile } = useQuery<any>({
    queryKey: ['/api/editor/profile/current'],
    enabled: !!user?.id && user.role === "editor",
  });

  const editorId = editorProfile?.id;

  // Fetch editor tags
  const { data: editorTags, isLoading: loadingEditorTags } = useQuery<Tag[]>({
    queryKey: [`/api/editors/${editorId}/tags`],
    enabled: !!editorId,
  });

  // Fetch all available tags
  const { data: allTags, isLoading: loadingAllTags } = useQuery<Tag[]>({
    queryKey: ['/api/tags'],
  });

  // Update selected tags when editor tags are loaded
  useEffect(() => {
    if (editorTags) {
      setSelectedTags(editorTags);
    }
  }, [editorTags]);

  // Update available tags when all tags are loaded
  useEffect(() => {
    if (allTags) {
      // Filter out Experience and Years of Experience category tags for talent users
      // These tags are duplicative since talent already provides experience level in profile
      // but clients need them for filtering, so only hide from talent
      const filteredTags = allTags.filter(tag => 
        tag.category !== 'Experience' && tag.category !== 'Years of Experience'
      );
      setAvailableTags(filteredTags);
    }
  }, [allTags]);

  // Add tag mutation
  const addTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      if (!editorId) {
        throw new Error('Editor ID not available');
      }
      const response = await fetch(`/api/editors/${editorId}/tags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ tagId }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to add tag');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Tag added successfully",
        description: "The tag has been added to your profile.",
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/editors/${editorId}/tags`],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error adding tag",
        description: error.message || "Failed to add tag. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Remove tag mutation
  const removeTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      if (!editorId) {
        throw new Error('Editor ID not available');
      }
      const response = await fetch(`/api/editors/${editorId}/tags/${tagId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to remove tag');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Tag removed successfully",
        description: "The tag has been removed from your profile.",
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/editors/${editorId}/tags`],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error removing tag",
        description: error.message || "Failed to remove tag. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddTag = (tag: Tag) => {
    if (!selectedTags.find(t => t.id === tag.id)) {
      setSelectedTags(prev => [...prev, tag]);
      addTagMutation.mutate(tag.id);
    }
  };

  const handleRemoveTag = (tag: Tag) => {
    setSelectedTags(prev => prev.filter(t => t.id !== tag.id));
    removeTagMutation.mutate(tag.id);
  };

  // Filter available tags based on search term and exclude already selected tags
  const filteredTags = availableTags.filter(tag => 
    !selectedTags.find(t => t.id === tag.id) &&
    tag.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Group tags by category
  const groupedTags = filteredTags.reduce((acc, tag) => {
    const category = tag.category || 'General';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(tag);
    return acc;
  }, {} as Record<string, Tag[]>);

  // Group selected tags by category
  const groupedSelectedTags = selectedTags.reduce((acc, tag) => {
    const category = tag.category || 'General';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(tag);
    return acc;
  }, {} as Record<string, Tag[]>);

  // Show loading state while auth, profile, or data is loading
  if (authLoading || loadingProfile || loadingEditorTags || loadingAllTags || !user || !editorId) {
    return (
      <EditorLayout title="Tags & Specialties">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout title="Tags & Specialties">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Tags & Specialties</h1>
          <p className="text-gray-600">
            Manage your editing specialties and tags to help clients find you for the right projects.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Current Tags Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TagIcon className="h-5 w-5 mr-2" />
                Current Tags ({selectedTags.length})
              </CardTitle>
              <CardDescription>
                Tags currently assigned to your profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.keys(groupedSelectedTags).length > 0 ? (
                  Object.entries(groupedSelectedTags).map(([category, tags]) => (
                    <div key={category}>
                      <h3 className="font-semibold text-sm text-gray-700 mb-2">{category}</h3>
                      <div className="flex flex-wrap gap-2">
                        {tags.map((tag) => (
                          <Badge key={tag.id} variant="secondary" className="text-xs">
                            {tag.name}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="ml-1 h-4 w-4 p-0"
                              onClick={() => handleRemoveTag(tag)}
                              disabled={removeTagMutation.isPending}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <TagIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No tags assigned yet</p>
                    <p className="text-sm">Add tags from the available tags section to get started</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Available Tags Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Plus className="h-5 w-5 mr-2" />
                Available Tags
              </CardTitle>
              <CardDescription>
                Search and add tags to your profile
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Search Input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search tags..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Tag Categories */}
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {Object.keys(groupedTags).length > 0 ? (
                    Object.entries(groupedTags).map(([category, tags]) => (
                      <div key={category}>
                        <h3 className="font-semibold text-sm text-gray-700 mb-2">{category}</h3>
                        <div className="flex flex-wrap gap-2">
                          {tags.map((tag) => (
                            <Badge
                              key={tag.id}
                              variant="outline"
                              className="cursor-pointer hover:bg-primary hover:text-primary-foreground text-xs"
                              onClick={() => handleAddTag(tag)}
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>No tags found</p>
                      <p className="text-sm">Try adjusting your search term</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Help Section */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>About Tags & Specialties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-semibold mb-2">Tag Categories</h4>
                <ul className="space-y-1 text-gray-600">
                  <li><strong>Style:</strong> Your editing aesthetic and approach</li>
                  <li><strong>Industry:</strong> Sectors you work in</li>
                  <li><strong>Experience:</strong> Your level of expertise</li>
                  <li><strong>Location:</strong> Where you're based or available</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Tag Types</h4>
                <ul className="space-y-1 text-gray-600">
                  <li><strong>Self:</strong> Tags you can add to your own profile</li>
                  <li><strong>Curator:</strong> Tags assigned by our team based on your work</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </EditorLayout>
  );
}