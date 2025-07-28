import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, X, Search } from "lucide-react";

// Tag categories
const TAG_CATEGORIES = [
  "Style",
  "Industry",
  "Technical",
  "Experience",
  "Awards",
  "Location"
];

// Define tag schema
interface Tag {
  id: number;
  name: string;
  category: string;
}

export interface TagsFormValues {
  tags: number[];
}

interface TagsStepProps {
  defaultValues: TagsFormValues;
  onSaveData: (data: TagsFormValues) => void;
}

export function TagsStep({ defaultValues, onSaveData }: TagsStepProps) {
  // Fetch all tags from the API
  const { data: allTags = [], isLoading } = useQuery<Tag[]>({
    queryKey: ['/api/tags'],
  });

  const [selectedTags, setSelectedTags] = useState<number[]>(defaultValues.tags || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  // Filter tags based on search and category
  const getFilteredTags = () => {
    return allTags.filter((tag) => {
      // Hide Experience and Years of Experience category tags from talent users (duplicative of profile experience level)
      const isExperienceTag = tag.category === 'Experience' || tag.category === 'Years of Experience';
      const matchesSearch = tag.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === "all" || tag.category === activeCategory;
      return !isExperienceTag && matchesSearch && matchesCategory;
    });
  };

  const filteredTags = getFilteredTags();

  // Toggle tag selection
  const toggleTag = (tagId: number) => {
    let updatedTags;
    if (selectedTags.includes(tagId)) {
      updatedTags = selectedTags.filter((id) => id !== tagId);
    } else {
      updatedTags = [...selectedTags, tagId];
    }
    setSelectedTags(updatedTags);
    
    // Update parent component
    onSaveData({
      tags: updatedTags
    });
  };

  // Get tag name by ID
  const getTagNameById = (id: number) => {
    const tag = allTags.find((tag) => tag.id === id);
    return tag ? tag.name : "";
  };

  // Get tag counts by category
  const getTagCountsByCategory = () => {
    const counts: Record<string, number> = { all: 0 };
    
    // Initialize counts for all categories
    TAG_CATEGORIES.forEach((category) => {
      counts[category] = 0;
    });
    
    // Count tags by category (excluding Experience tags)
    allTags.forEach((tag) => {
      // Skip Experience and Years of Experience category tags for talent users
      if (tag.category !== 'Experience' && tag.category !== 'Years of Experience') {
        counts.all++;
        counts[tag.category] = (counts[tag.category] || 0) + 1;
      }
    });
    
    return counts;
  };

  const tagCounts = getTagCountsByCategory();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Tags & Expertise</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Select tags that represent your style, expertise, and areas of focus to help clients find you.
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-10 text-muted-foreground">Loading tags...</div>
      ) : (
        <>
          {/* Selected tags display */}
          <div className="space-y-2">
            <Label>Selected Tags ({selectedTags.length})</Label>
            <div className="p-4 border rounded-md min-h-20">
              {selectedTags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedTags.map((tagId) => (
                    <Badge key={tagId} variant="secondary" className="px-2 py-1 flex items-center">
                      {getTagNameById(tagId)}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0 ml-1"
                        onClick={() => toggleTag(tagId)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  No tags selected. Select tags from below.
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Search and category tabs */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search tags..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <Tabs defaultValue="all" className="w-full" onValueChange={setActiveCategory}>
              <TabsList className="mb-4 flex flex-wrap h-auto p-1">
                <TabsTrigger value="all" className="flex-grow">
                  All
                  <Badge variant="outline" className="ml-2">{tagCounts.all || 0}</Badge>
                </TabsTrigger>
                {TAG_CATEGORIES.map((category) => (
                  <TabsTrigger key={category} value={category} className="flex-grow">
                    {category}
                    <Badge variant="outline" className="ml-2">{tagCounts[category] || 0}</Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {filteredTags.map((tag) => (
                    <TagCard 
                      key={tag.id} 
                      tag={tag} 
                      isSelected={selectedTags.includes(tag.id)} 
                      onToggle={() => toggleTag(tag.id)} 
                    />
                  ))}
                </div>
                {filteredTags.length === 0 && (
                  <div className="text-center py-10 text-muted-foreground">
                    No tags found. Try adjusting your search or category.
                  </div>
                )}
              </TabsContent>

              {TAG_CATEGORIES.map((category) => (
                <TabsContent key={category} value={category} className="mt-0">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {filteredTags
                      .filter((tag) => tag.category === category)
                      .map((tag) => (
                        <TagCard 
                          key={tag.id} 
                          tag={tag} 
                          isSelected={selectedTags.includes(tag.id)} 
                          onToggle={() => toggleTag(tag.id)} 
                        />
                      ))}
                  </div>
                  {filteredTags.filter((tag) => tag.category === category).length === 0 && (
                    <div className="text-center py-10 text-muted-foreground">
                      No tags found. Try adjusting your search.
                    </div>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </>
      )}
    </div>
  );
}

interface TagCardProps {
  tag: Tag;
  isSelected: boolean;
  onToggle: () => void;
}

function TagCard({ tag, isSelected, onToggle }: TagCardProps) {
  return (
    <Card 
      className={`cursor-pointer transition-colors ${
        isSelected 
          ? "bg-primary/10 border-primary/50" 
          : "hover:bg-primary/5"
      }`}
      onClick={onToggle}
    >
      <CardContent className="p-3 flex justify-between items-center">
        <div>
          <div className="font-medium">{tag.name}</div>
          <div className="text-xs text-muted-foreground">{tag.category}</div>
        </div>
        {isSelected && (
          <div className="h-5 w-5 bg-primary rounded-full flex items-center justify-center">
            <Check className="h-3 w-3 text-white" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}