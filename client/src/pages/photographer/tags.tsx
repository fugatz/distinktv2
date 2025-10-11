import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import PhotographerLayout from '@/components/photographer/layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, X, Search, Tag as TagIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface Tag {
  id: number;
  name: string;
  type: string;
  category: string;
}

interface PhotographerTag {
  id: number;
  photographerId: number;
  tagId: number;
  tag: Tag;
}

export default function PhotographerTagsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);

  // Fetch photographer profile to get the photographer ID
  const { data: photographerProfile, isLoading: loadingProfile } = useQuery<any>({
    queryKey: ['/api/photographer/profile/current'],
    enabled: !!user?.id,
  });

  // Extract the profile ID from the photographer profile
  const photographerId = photographerProfile?.id;

  // Debug logging
  console.log('📸 Photographer profile data:', photographerProfile);
  console.log('📸 Photographer ID extracted:', photographerId);

  // Fetch current photographer tags
  const { data: photographerTags, isLoading: loadingTags } = useQuery<Tag[]>({
    queryKey: [`/api/photographers/${photographerId}/tags`],
    enabled: !!photographerId,
  });

  // Fetch all available tags
  const { data: allTags, isLoading: loadingAllTags } = useQuery<Tag[]>({
    queryKey: ['/api/tags'],
  });

  // Update selected tags when photographer tags are loaded
  useEffect(() => {
    if (photographerTags) {
      setSelectedTags(photographerTags);
    }
  }, [photographerTags]);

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
      const response = await fetch(`/api/photographers/${photographerId}/tags`, {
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
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerId}/tags`] });
      toast({
        title: "Tag added",
        description: "Tag has been successfully added to your profile.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add tag. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Remove tag mutation
  const removeTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      const response = await fetch(`/api/photographers/${photographerId}/tags/${tagId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to remove tag');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerId}/tags`] });
      toast({
        title: "Tag removed",
        description: "Tag has been successfully removed from your profile.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove tag. Please try again.",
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
  if (authLoading || loadingProfile || loadingTags || loadingAllTags || !user || !photographerId) {
    return (
      <PhotographerLayout title="Tags & Specialties">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </PhotographerLayout>
    );
  }

  return (
    <PhotographerLayout title="Tags & Specialties">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Tags & Specialties</h1>
            <p className="text-gray-600 mt-2">
              Manage your professional tags to improve AI matching with relevant projects
            </p>
          </div>
          <TagIcon className="h-8 w-8 text-gray-400" />
        </div>

        {/* Current Tags */}
        <Card>
          <CardHeader>
            <CardTitle>Your Current Tags</CardTitle>
            <CardDescription>
              These tags help our AI match you with relevant projects ({selectedTags.length} selected)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedTags.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No tags selected yet. Add some tags below to improve your project matching.
              </p>
            ) : (
              <div className="space-y-4">
                {Object.entries(groupedSelectedTags).map(([category, tags]) => (
                  <div key={category}>
                    <h4 className="font-medium text-sm text-gray-700 mb-2">{category}</h4>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Badge
                          key={tag.id}
                          variant="default"
                          className="flex items-center gap-1 px-3 py-1"
                        >
                          {tag.name}
                          <button
                            onClick={() => handleRemoveTag(tag)}
                            disabled={removeTagMutation.isPending}
                            className="ml-1 hover:bg-white/20 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add New Tags */}
        <Card>
          <CardHeader>
            <CardTitle>Add New Tags</CardTitle>
            <CardDescription>
              Search and add tags that describe your skills and specialties
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search */}
            <div className="space-y-2">
              <Label htmlFor="search">Search Tags</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search for tags (e.g., fashion, commercial, portrait, product)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Available Tags */}
            <div className="space-y-4">
              {Object.keys(groupedTags).length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  {searchTerm ? 'No tags found matching your search.' : 'All available tags are already selected.'}
                </p>
              ) : (
                Object.entries(groupedTags).map(([category, tags]) => (
                  <div key={category}>
                    <h4 className="font-medium text-sm text-gray-700 mb-2">{category}</h4>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Button
                          key={tag.id}
                          variant="outline"
                          size="sm"
                          onClick={() => handleAddTag(tag)}
                          disabled={addTagMutation.isPending}
                          className="flex items-center gap-1 hover:bg-primary hover:text-primary-foreground"
                        >
                          <Plus className="h-3 w-3" />
                          {tag.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <TagIcon className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h4 className="font-medium text-blue-900">How Tags Help You</h4>
                <p className="text-blue-800 text-sm mt-1">
                  Tags are used by our AI matching system to connect you with relevant projects. 
                  The more accurate your tags, the better your project matches will be.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PhotographerLayout>
  );
}