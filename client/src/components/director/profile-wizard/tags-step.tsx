import React, { useEffect, useState } from 'react';
import { WizardStepProps } from './wizard-layout';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DirectorTag } from '@/types/director';
import { useQuery } from '@tanstack/react-query';
import { API_ROUTES } from '@/lib/constants';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type TagGroup = {
  category: string;
  tags: DirectorTag[];
};

export const TagsStep: React.FC<WizardStepProps> = ({ 
  profile, 
  updateProfile 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  
  const { data: allTags = [], isLoading } = useQuery({
    queryKey: [API_ROUTES.TAGS],
  });
  
  const selectedTags = profile.tags || [];
  
  // Group tags by category
  const tagGroups: Record<string, TagGroup> = {};
  allTags.forEach((tag: DirectorTag) => {
    if (!tagGroups[tag.category]) {
      tagGroups[tag.category] = {
        category: tag.category,
        tags: [],
      };
    }
    tagGroups[tag.category].tags.push(tag);
  });
  
  // Convert to array for easier rendering
  const groupsArray = Object.values(tagGroups);
  
  const filteredGroups = activeTab === 'all' 
    ? groupsArray 
    : groupsArray.filter(group => group.category === activeTab);
  
  const searchResults = searchTerm 
    ? allTags.filter((tag: DirectorTag) => 
        tag.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];
  
  const isTagSelected = (tagId: number) => {
    return selectedTags.some(tag => tag.id === tagId);
  };
  
  const handleTagToggle = (tag: DirectorTag) => {
    let newTags;
    
    if (isTagSelected(tag.id)) {
      // Remove tag
      newTags = selectedTags.filter(t => t.id !== tag.id);
    } else {
      // Add tag
      newTags = [...selectedTags, tag];
    }
    
    updateProfile({ tags: newTags });
  };
  
  const categoryLabels: Record<string, string> = {
    'style': 'Style',
    'industry': 'Industry Expertise',
    'technique': 'Techniques',
    'visual': 'Visual Aesthetic',
    'mood': 'Mood & Tone',
  };
  
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label>Selected Tags ({selectedTags.length})</Label>
        <div className="bg-muted p-3 rounded-md min-h-20">
          <div className="flex flex-wrap gap-2">
            {selectedTags.length > 0 ? (
              selectedTags.map(tag => (
                <Badge 
                  key={tag.id} 
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => handleTagToggle(tag)}
                >
                  {tag.name} ✕
                </Badge>
              ))
            ) : (
              <div className="text-sm text-muted-foreground">
                No tags selected. Select tags below to define your style and expertise.
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Browse Available Tags</Label>
          <Input
            placeholder="Search tags..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-48"
          />
        </div>
        
        {searchTerm ? (
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Search Results</h3>
            <div className="flex flex-wrap gap-2">
              {searchResults.length > 0 ? (
                searchResults.map(tag => (
                  <Badge 
                    key={tag.id} 
                    variant={isTagSelected(tag.id) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => handleTagToggle(tag)}
                  >
                    {tag.name}
                  </Badge>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">
                  No tags found for "{searchTerm}"
                </div>
              )}
            </div>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full mb-4">
              <TabsTrigger value="all">All Categories</TabsTrigger>
              {groupsArray.map(group => (
                <TabsTrigger key={group.category} value={group.category}>
                  {categoryLabels[group.category] || group.category}
                </TabsTrigger>
              ))}
            </TabsList>
            
            <TabsContent value={activeTab} className="space-y-4 mt-2">
              {isLoading ? (
                <div className="text-center py-4">Loading tags...</div>
              ) : (
                filteredGroups.map(group => (
                  <div key={group.category} className="space-y-2">
                    <h3 className="text-sm font-medium">
                      {categoryLabels[group.category] || group.category}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {group.tags.map(tag => (
                        <Badge 
                          key={tag.id} 
                          variant={isTagSelected(tag.id) ? "default" : "outline"}
                          className="cursor-pointer"
                          onClick={() => handleTagToggle(tag)}
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
      
      <div className="mt-8 space-y-4">
        <Label htmlFor="musicPreferences">Music Preferences (Optional)</Label>
        <div className="text-sm text-muted-foreground mb-2">
          Enter artists or genres that inspire your work, separated by commas.
        </div>
        <Input
          id="musicPreferences"
          placeholder="e.g. Radiohead, Ambient Electronic, Jazz"
          value={profile.musicPreferences?.join(', ') || ''}
          onChange={(e) => {
            const values = e.target.value.split(',').map(v => v.trim()).filter(Boolean);
            updateProfile({ musicPreferences: values });
          }}
        />
        
        <Label htmlFor="visualReferences">Visual References (Optional)</Label>
        <div className="text-sm text-muted-foreground mb-2">
          Enter photographers, painters, or visual styles that influence your work, separated by commas.
        </div>
        <Input
          id="visualReferences"
          placeholder="e.g. Eggleston, Neon Noir, Brutalist Architecture"
          value={profile.visualReferences?.join(', ') || ''}
          onChange={(e) => {
            const values = e.target.value.split(',').map(v => v.trim()).filter(Boolean);
            updateProfile({ visualReferences: values });
          }}
        />
      </div>
    </div>
  );
};