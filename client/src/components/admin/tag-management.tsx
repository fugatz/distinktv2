import { useState, useEffect } from "react";
import { useTags, type Tag } from "@/hooks/use-tags";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { X } from "lucide-react";

interface TagManagementProps {
  directorId: number;
  directorName: string;
}

export default function TagManagement({ directorId, directorName }: TagManagementProps) {
  const { toast } = useToast();
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  
  // Use the tags hook to get all available tags
  const { 
    tags = [],
    isLoadingTags
  } = useTags();

  // Fetch director's tags when component mounts
  useEffect(() => {
    const fetchDirectorTags = async () => {
      if (!directorId) return;
      
      setIsLoading(true);
      try {
        const response = await apiRequest('GET', `/api/directors/${directorId}/tags`);
        const data = await response.json();
        if (Array.isArray(data)) {
          setSelectedTags(data);
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to load director tags",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDirectorTags();
  }, [directorId, toast]);

  // Add a tag to the director
  const handleAddTag = async (tag: Tag) => {
    if (!directorId) return;
    
    try {
      await apiRequest(
        'POST',
        `/api/directors/${directorId}/tags`,
        { tagId: tag.id }
      );
      
      // Update local state
      setSelectedTags(prev => [...prev, tag]);
      
      toast({
        title: "Success",
        description: "Tag added successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add tag",
        variant: "destructive",
      });
    }
  };

  // Remove a tag from the director
  const handleRemoveTag = async (tagId: number) => {
    if (!directorId) return;
    
    try {
      await apiRequest(
        'DELETE',
        `/api/directors/${directorId}/tags/${tagId}`
      );
      
      // Update local state
      setSelectedTags(prev => prev.filter(tag => tag.id !== tagId));
      
      toast({
        title: "Success",
        description: "Tag removed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove tag",
        variant: "destructive",
      });
    }
  };

  // Group tags by category for selected tags
  const groupTagsByCategory = (tags: Tag[]) => {
    return tags.reduce((acc, tag) => {
      if (!acc[tag.category]) {
        acc[tag.category] = [];
      }
      acc[tag.category].push(tag);
      return acc;
    }, {} as Record<string, Tag[]>);
  };

  // Filter available tags (ones not already selected)
  const getAvailableTags = () => {
    return tags.filter((tag: Tag) => !selectedTags.some(selected => selected.id === tag.id));
  };

  // Group available tags by category
  const groupedAvailableTags = groupTagsByCategory(getAvailableTags());

  // Get unique categories from available tags
  const categories = Object.keys(groupedAvailableTags);

  // Get selected tags grouped by category
  const groupedSelectedTags = groupTagsByCategory(selectedTags);

  if (isLoading || isLoadingTags) {
    return (
      <div className="py-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
        <p className="mt-2 text-sm text-muted-foreground">Loading tags...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Manage Tags for {directorName}</h2>
        <p className="text-muted-foreground">
          These tags are used by the AI matching system but are not visible to the director.
          Add or remove tags to help the AI find the right projects for this director.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Selected Tags Section */}
        <Card>
          <CardHeader>
            <CardTitle>Director's Tags</CardTitle>
            <CardDescription>
              These tags help clients find your profile and match you with relevant projects.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {Object.keys(groupedSelectedTags).length === 0 ? (
                <p className="text-sm text-muted-foreground">No tags have been added yet.</p>
              ) : (
                Object.entries(groupedSelectedTags).map(([category, tags]) => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-sm font-medium capitalize">{category}</h3>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Badge 
                          key={tag.id} 
                          variant={tag.type === 'curator' ? 'default' : 'outline'}
                          className="flex items-center gap-1"
                        >
                          {tag.name}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                            onClick={() => handleRemoveTag(tag.id)}
                          >
                            <X className="h-3 w-3" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Available Tags Section */}
        <Card>
          <CardHeader>
            <CardTitle>Available Tags</CardTitle>
            <CardDescription>
              Add relevant tags to improve matching with potential projects.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs 
              defaultValue="all" 
              value={activeCategory}
              onValueChange={setActiveCategory}
              className="w-full"
            >
              <TabsList className="mb-4 flex flex-wrap h-auto">
                <TabsTrigger value="all">All</TabsTrigger>
                {categories.map(category => (
                  <TabsTrigger key={category} value={category}>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </TabsTrigger>
                ))}
              </TabsList>
              
              <TabsContent value="all" className="space-y-6">
                {categories.map(category => (
                  <div key={category} className="space-y-2">
                    <h3 className="text-sm font-medium capitalize">{category}</h3>
                    <div className="flex flex-wrap gap-2">
                      {groupedAvailableTags[category].map(tag => (
                        <Badge 
                          key={tag.id} 
                          variant="outline"
                          className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                          onClick={() => handleAddTag(tag)}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </TabsContent>
              
              {categories.map(category => (
                <TabsContent key={category} value={category} className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {groupedAvailableTags[category].map(tag => (
                      <Badge 
                        key={tag.id} 
                        variant="outline"
                        className="cursor-pointer hover:bg-primary hover:text-primary-foreground"
                        onClick={() => handleAddTag(tag)}
                      >
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}