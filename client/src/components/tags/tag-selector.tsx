import { useState } from "react";
import { useTags, type Tag } from "@/hooks/use-tags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface TagSelectorProps {
  entityId: number;
  entityType: "director" | "project";
  selectedTags: Tag[];
  onTagsChange?: (tags: Tag[]) => void;
  canAddCuratorTags?: boolean;
  allowCustomTags?: boolean;
  categories?: string[];
}

export function TagSelector({
  entityId,
  entityType,
  selectedTags = [],
  onTagsChange,
  canAddCuratorTags = false,
  allowCustomTags = true,
  categories = ["style", "industry", "expertise", "location"]
}: TagSelectorProps) {
  const { toast } = useToast();
  const [newTagName, setNewTagName] = useState("");
  const [newTagCategory, setNewTagCategory] = useState(categories[0]);
  const [newTagType, setNewTagType] = useState("self");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const {
    tags = [],
    isLoadingTags,
    tagsError,
    createTag,
    isCreatingTag,
    addDirectorTag,
    addProjectTag,
    removeDirectorTag,
    removeProjectTags
  } = useTags();
  
  // Add debugging to see what's coming from the tags hook
  console.log('Tags from hook:', tags);
  console.log('Type of tags:', typeof tags);
  console.log('Is array?', Array.isArray(tags));
  
  // Filter available tags to show only those not already selected
  const availableTags = Array.isArray(tags) 
    ? tags.filter((tag: Tag) => !selectedTags.some((selected) => selected.id === tag.id))
    : [];
  
  // Group tags by category for display
  const selectedTagsByCategory = categories.map(category => ({
    category,
    tags: selectedTags.filter(tag => tag.category === category)
  }));
  
  // Handle adding a pre-existing tag
  const handleAddExistingTag = (tagId: number) => {
    // Ensure tags is an array before using array methods
    const tagToAdd = Array.isArray(tags) 
      ? tags.find((tag: Tag) => tag.id === tagId)
      : undefined;
    
    if (!tagToAdd) return;
    
    try {
      // Call the appropriate API based on entity type
      if (entityType === "director") {
        addDirectorTag({ directorId: entityId, tagId });
      } else {
        addProjectTag({ projectId: entityId, tagId });
      }
      
      // Update local state if callback provided
      if (onTagsChange) {
        onTagsChange([...selectedTags, tagToAdd]);
      }
      
      // Show success message
      toast({
        title: "Tag Added",
        description: "Tag added successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error adding tag",
        description: error.message || "Failed to add tag",
        variant: "destructive"
      });
    }
  };
  
  // Handle creating and adding a new tag
  const handleCreateTag = () => {
    if (!newTagName.trim()) {
      toast({
        title: "Error",
        description: "Tag name cannot be empty",
        variant: "destructive"
      });
      return;
    }
    
    // Check if curator tag and has permission
    if (newTagType === "curator" && !canAddCuratorTags) {
      toast({
        title: "Permission denied",
        description: "Only admins can create curator tags",
        variant: "destructive"
      });
      return;
    }
    
    // Create new tag data
    const newTagData = { 
      name: newTagName.trim(), 
      category: newTagCategory, 
      type: newTagType 
    };
    
    try {
      createTag(newTagData);
      
      // For demo only: simulate successful tag creation with a temporary tag
      const tempTag: Tag = {
        id: Date.now(), // Temporary ID
        ...newTagData
      };
      
      // Update local state if callback provided
      if (onTagsChange) {
        onTagsChange([...selectedTags, tempTag]);
      }
      
      // Reset form
      setNewTagName("");
      setIsDialogOpen(false);
      
      toast({
        title: "Success",
        description: "Tag created successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error creating tag",
        description: error.message || "Failed to create new tag",
        variant: "destructive"
      });
    }
  };
  
  // Handle removing a tag
  const handleRemoveTag = (tagId: number) => {
    try {
      // Call appropriate API based on entity type
      if (entityType === "director") {
        removeDirectorTag({ directorId: entityId, tagId });
      } else {
        // For projects, we need a more complex approach to maintain tags
        // First, update local state to remove the tag
        const updatedTags = selectedTags.filter(tag => tag.id !== tagId);
        
        // For an existing project (with non-zero ID), make the API call
        if (entityId > 0) {
          // Remove all tags and re-add the ones we want to keep
          removeProjectTags(entityId);
          
          // Re-add the remaining tags
          updatedTags.forEach(tag => {
            addProjectTag({ projectId: entityId, tagId: tag.id });
          });
        }
        
        // Update local state with the updated tags list
        if (onTagsChange) {
          onTagsChange(updatedTags);
        }
      }
      
      // Show success message
      toast({
        title: "Tag Removed",
        description: "Tag removed successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error removing tag",
        description: error.message || "Failed to remove tag",
        variant: "destructive"
      });
    }
  };
  
  if (isLoadingTags) {
    return <div className="p-4 text-center">Loading tags...</div>;
  }
  
  if (tagsError) {
    return (
      <div className="p-4 text-center text-red-500">
        Error loading tags: {(tagsError as Error).message}
      </div>
    );
  }
  
  return (
    <div className="w-full space-y-6">
      {/* Selected Tags Display */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Selected Tags</h3>
        
        {selectedTagsByCategory.map(({ category, tags }) => (
          tags.length > 0 && (
            <div key={category} className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700 capitalize">{category}</h4>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <div 
                    key={tag.id} 
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium
                      ${tag.type === 'curator' 
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-gray-100 text-gray-800 border border-gray-200'
                      }`}
                  >
                    <span>{tag.name}</span>
                    {tag.type === 'curator' && <span className="text-blue-600">✓</span>}
                    <button
                      onClick={() => handleRemoveTag(tag.id)}
                      className="ml-1 text-gray-500 hover:text-red-600 transition-colors"
                      aria-label="Remove tag"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        ))}
        
        {selectedTags.length === 0 && (
          <p className="text-sm text-gray-500 py-4 border border-dashed border-gray-300 rounded-lg text-center">
            No tags selected. Choose from the categories below to add tags.
          </p>
        )}
      </div>

      <Separator />
      
      {/* Browse and Add Tags Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Browse Tags</h3>
          {allowCustomTags && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  + Create New Tag
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create a new tag</DialogTitle>
                  <DialogDescription>
                    Add a new tag to categorize this {entityType}.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <label htmlFor="tagName" className="text-sm font-medium">
                      Tag Name
                    </label>
                    <Input
                      id="tagName"
                      placeholder="Enter tag name"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                    />
                  </div>
                  
                  <div className="grid gap-2">
                    <label htmlFor="tagCategory" className="text-sm font-medium">
                      Category
                    </label>
                    <Select 
                      value={newTagCategory} 
                      onValueChange={setNewTagCategory}
                    >
                      <SelectTrigger id="tagCategory">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category.charAt(0).toUpperCase() + category.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {canAddCuratorTags && (
                    <div className="grid gap-2">
                      <label htmlFor="tagType" className="text-sm font-medium">
                        Tag Type
                      </label>
                      <Select 
                        value={newTagType} 
                        onValueChange={setNewTagType}
                      >
                        <SelectTrigger id="tagType">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="self">Self-assigned</SelectItem>
                          <SelectItem value="curator">Curator (verified)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateTag}
                    disabled={isCreatingTag || !newTagName.trim()}
                  >
                    {isCreatingTag ? "Creating..." : "Create and Add"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
        
        {/* Available tags organized by category */}
        <div className="grid gap-6">
          {categories.map((category) => {
            const tagsInCategory = availableTags.filter(
              (tag: Tag) => tag.category === category
            );
            
            if (tagsInCategory.length === 0) {
              return (
                <div key={category} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-medium text-gray-700 capitalize">{category}</h4>
                    <span className="text-xs text-gray-500">({tagsInCategory.length} available)</span>
                  </div>
                  <p className="text-sm text-gray-400 italic">No {category} tags available</p>
                </div>
              );
            }
            
            return (
              <div key={category} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-medium text-gray-700 capitalize">{category}</h4>
                  <span className="text-xs text-gray-500">({tagsInCategory.length} available)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {tagsInCategory.map((tag: Tag) => (
                    <button
                      key={tag.id}
                      onClick={() => handleAddExistingTag(tag.id)}
                      className={`p-2 text-sm text-left rounded-lg border transition-all hover:shadow-sm
                        ${tag.type === 'curator' 
                          ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100 hover:border-blue-300'
                          : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 hover:border-gray-300'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate">{tag.name}</span>
                        {tag.type === 'curator' && (
                          <span className="text-blue-600 text-xs ml-1">✓</span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        
        {availableTags.length === 0 && (
          <div className="text-center py-8 border border-dashed border-gray-300 rounded-lg">
            <p className="text-sm text-gray-500">
              All available tags have been selected.
            </p>
            {allowCustomTags && (
              <p className="text-sm text-gray-400 mt-1">
                Create a new tag above to add more options.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}