import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, X, Search, Tag as TagIcon } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import CreatorLayout from '@/components/creator/layout';

interface Tag {
  id: number;
  name: string;
  type: string;
  category: string;
}

export default function CreatorTagsPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [availableTags, setAvailableTags] = useState<Tag[]>([]);

  // Fetch creator profile to get the creator ID
  const { data: creatorProfile, isLoading: loadingProfile, error: profileError } = useQuery<any>({
    queryKey: ['/api/creator/profile/current'],
    enabled: !!user?.id,
  });

  // Extract the profile ID from the creator profile
  const creatorId = creatorProfile?.id;

  // Fetch current creator tags
  const { data: creatorTags, isLoading: loadingTags, error: tagsError } = useQuery<Tag[]>({
    queryKey: [`/api/creators/${creatorId}/tags`],
    enabled: !!creatorId,
  });

  // Fetch all available tags
  const { data: allTags, isLoading: loadingAllTags, error: allTagsError } = useQuery<Tag[]>({
    queryKey: ['/api/tags'],
  });

  // Update selected tags when creator tags are loaded
  useEffect(() => {
    if (creatorTags) {
      setSelectedTags(creatorTags);
    }
  }, [creatorTags]);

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
      const response = await fetch(`/api/creators/${creatorId}/tags`, {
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
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorId}/tags`] });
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
      const response = await fetch(`/api/creators/${creatorId}/tags/${tagId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to remove tag');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorId}/tags`] });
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

  // Filter available tags based on search term and exclude selected tags
  const filteredAvailableTags = availableTags.filter(tag =>
    tag.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
    !selectedTags.some(selectedTag => selectedTag.id === tag.id)
  );

  // Group tags by category
  const groupedSelectedTags = selectedTags.reduce((acc, tag) => {
    if (!acc[tag.category]) {
      acc[tag.category] = [];
    }
    acc[tag.category].push(tag);
    return acc;
  }, {} as Record<string, Tag[]>);

  const groupedAvailableTags = filteredAvailableTags.reduce((acc, tag) => {
    if (!acc[tag.category]) {
      acc[tag.category] = [];
    }
    acc[tag.category].push(tag);
    return acc;
  }, {} as Record<string, Tag[]>);

  // Show error state if any query fails
  if (profileError || tagsError || allTagsError) {
    return (
      <CreatorLayout title="Tags & Specialties">
        <div className="container mx-auto p-6 max-w-6xl">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <p className="text-destructive text-lg font-semibold mb-2">Error loading tags</p>
              <p className="text-muted-foreground mb-4">
                {profileError ? 'Unable to load creator profile. Please try again.' : 
                 tagsError ? 'Unable to load your tags. Please try again.' :
                 'Unable to load available tags. Please try again.'}
              </p>
              <Button onClick={() => window.location.reload()}>Reload Page</Button>
            </CardContent>
          </Card>
        </div>
      </CreatorLayout>
    );
  }

  // Show loading state while auth, profile, or data is loading
  if (authLoading || loadingProfile || loadingTags || loadingAllTags || !user || !creatorId) {
    return (
      <CreatorLayout title="Tags & Specialties">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout title="Tags & Specialties">
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="flex items-center gap-2 mb-6">
          <TagIcon className="h-6 w-6" />
          <h1 className="text-3xl font-bold">Tags & Specialties</h1>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Selected Tags */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TagIcon className="h-5 w-5" />
                Your Tags ({selectedTags.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedTags.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                  No tags selected yet. Add some tags to help clients find you!
                </p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedSelectedTags).map(([category, tags]) => (
                    <div key={category}>
                      <h3 className="font-semibold text-sm text-muted-foreground mb-2">{category}</h3>
                      <div className="flex flex-wrap gap-2">
                        {tags.map(tag => (
                          <Badge
                            key={tag.id}
                            variant="secondary"
                            className="flex items-center gap-1 px-3 py-1"
                          >
                            {tag.name}
                            <X
                              className="h-3 w-3 cursor-pointer hover:text-destructive"
                              onClick={() => removeTagMutation.mutate(tag.id)}
                            />
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Available Tags */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Add Tags
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search tags..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                
                {filteredAvailableTags.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    {searchTerm ? 'No tags found matching your search.' : 'All available tags have been added.'}
                  </p>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {Object.entries(groupedAvailableTags).map(([category, tags]) => (
                      <div key={category}>
                        <h3 className="font-semibold text-sm text-muted-foreground mb-2">{category}</h3>
                        <div className="flex flex-wrap gap-2">
                          {tags.map(tag => (
                            <Badge
                              key={tag.id}
                              variant="outline"
                              className="flex items-center gap-1 px-3 py-1 cursor-pointer hover:bg-muted"
                              onClick={() => addTagMutation.mutate(tag.id)}
                            >
                              <Plus className="h-3 w-3" />
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </CreatorLayout>
  );
}