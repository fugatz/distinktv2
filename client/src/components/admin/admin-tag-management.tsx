import { useState } from "react";
import { useTags, type Tag } from "@/hooks/use-tags";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Filter, Plus, Search, Pencil, Trash } from "lucide-react";

export default function AdminTagManagement() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [isNewTagDialogOpen, setIsNewTagDialogOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagCategory, setNewTagCategory] = useState("");
  const [newTagType, setNewTagType] = useState("self");

  // Use the tags hook
  const {
    tags = [],
    isLoadingTags,
    createTag,
    isCreatingTag,
  } = useTags();

  // Handle creating a new tag
  const handleCreateTag = () => {
    if (!newTagName || !newTagCategory) {
      toast({
        title: "Error",
        description: "Name and category are required",
        variant: "destructive",
      });
      return;
    }

    // Format the category name to match our standardized format
    let formattedCategory = newTagCategory.trim();
    formattedCategory = formattedCategory.charAt(0).toUpperCase() + formattedCategory.slice(1).toLowerCase();
    
    // Handle multi-word categories special cases
    if (formattedCategory.toLowerCase() === "years of experience") {
      formattedCategory = "Years of Experience";
    }

    // Standardize tag type to match database format
    const formattedType = newTagType === "self" ? "Self" : "Curator";

    createTag(
      {
        name: newTagName.trim(),
        category: formattedCategory,
        type: formattedType,
      },
      {
        onSuccess: () => {
          toast({
            title: "Success",
            description: "Tag created successfully",
          });
          // Reset form
          setNewTagName("");
          setNewTagCategory("");
          setNewTagType("self");
          setIsNewTagDialogOpen(false);
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create tag",
            variant: "destructive",
          });
        },
      }
    );
  };

  // Filter and group tags
  const filterTags = (tags: Tag[]) => {
    return tags.filter((tag: Tag) => {
      const matchesSearch =
        searchQuery === "" ||
        tag.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        filterCategory === "all" || tag.category === filterCategory;
      const matchesType = filterType === "all" || tag.type === filterType;
      return matchesSearch && matchesCategory && matchesType;
    });
  };

  const groupTagsByCategory = (tags: Tag[]) => {
    return tags.reduce((acc, tag) => {
      if (!acc[tag.category]) {
        acc[tag.category] = [];
      }
      acc[tag.category].push(tag);
      return acc;
    }, {} as Record<string, Tag[]>);
  };

  // Get all unique categories from tags
  const getCategories = () => {
    const categories = new Set<string>();
    tags.forEach((tag: Tag) => categories.add(tag.category));
    return Array.from(categories).sort();
  };

  const filteredTags = filterTags(tags);
  const groupedTags = groupTagsByCategory(filteredTags);
  const categories = getCategories();

  if (isLoadingTags) {
    return (
      <div className="py-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
        <p className="mt-2 text-sm text-muted-foreground">Loading tags...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold">Tag Management</h2>
          <p className="text-muted-foreground">
            Manage tags used for director profiles and project matching.
          </p>
        </div>
        <Button onClick={() => setIsNewTagDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add New Tag
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tags..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2 opacity-50" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2 opacity-50" />
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="Self">Self-assigned</SelectItem>
              <SelectItem value="Curator">Curator-assigned</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tags Display */}
      {filteredTags.length === 0 ? (
        <div className="text-center py-12 bg-muted/20 rounded-lg">
          <p className="text-muted-foreground">No tags found matching your criteria</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {Object.entries(groupedTags).map(([category, tags]) => (
            <Card key={category}>
              <CardHeader>
                <CardTitle className="capitalize">{category}</CardTitle>
                <CardDescription>
                  {tags.length} tag{tags.length !== 1 ? "s" : ""}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag.id}
                      variant={tag.type === "Curator" ? "default" : "outline"}
                      className="px-3 py-1"
                    >
                      {tag.name}
                      <span className="ml-2 text-xs opacity-70">
                        ({tag.type})
                      </span>
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Tag Dialog */}
      <Dialog open={isNewTagDialogOpen} onOpenChange={setIsNewTagDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Tag</DialogTitle>
            <DialogDescription>
              Add a new tag to be used for director profiles and projects.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="name" className="text-right text-sm font-medium">
                Name
              </label>
              <Input
                id="name"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                className="col-span-3"
                placeholder="e.g., Automotive, Cinematic, Documentary"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label
                htmlFor="category"
                className="text-right text-sm font-medium"
              >
                Category
              </label>
              <Input
                id="category"
                value={newTagCategory}
                onChange={(e) => setNewTagCategory(e.target.value)}
                className="col-span-3"
                placeholder="e.g., style, industry, experience"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <label htmlFor="type" className="text-right text-sm font-medium">
                Type
              </label>
              <Select
                value={newTagType}
                onValueChange={setNewTagType}
              >
                <SelectTrigger className="col-span-3" id="type">
                  <SelectValue placeholder="Tag type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Self">Self-assigned</SelectItem>
                  <SelectItem value="Curator">Curator-assigned</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsNewTagDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateTag}
              disabled={isCreatingTag}
            >
              {isCreatingTag ? "Creating..." : "Create Tag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}