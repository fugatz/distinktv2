import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";

interface PortfolioItem {
  id?: number;
  title: string;
  description?: string;
  category: string;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  featured?: boolean;
  creativeIntent?: string;
  technicalApproach?: string;
  clientContext?: string;
  directorRole?: string;
  budgetTier?: string;
  productionChallenges?: string;
}

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  directorId: number;
  editingItem?: PortfolioItem | null;
}

export function AddPortfolioItemModal({ 
  isOpen, 
  onClose, 
  directorId, 
  editingItem 
}: AddPortfolioItemModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<PortfolioItem>(() => ({
    title: editingItem?.title || "",
    description: editingItem?.description || "",
    category: editingItem?.category || "commercials",
    imageUrl: editingItem?.imageUrl || "",
    videoUrl: editingItem?.videoUrl || "",
    thumbnailUrl: editingItem?.thumbnailUrl || "",
    clientName: editingItem?.clientName || "",
    year: editingItem?.year || new Date().getFullYear(),
    featured: editingItem?.featured || false,
    creativeIntent: editingItem?.creativeIntent || "",
    technicalApproach: editingItem?.technicalApproach || "",
    clientContext: editingItem?.clientContext || "",
    directorRole: editingItem?.directorRole || "",
    budgetTier: editingItem?.budgetTier || "",
    productionChallenges: editingItem?.productionChallenges || "",
  }));

  const addPortfolioItemMutation = useMutation({
    mutationFn: async (data: PortfolioItem) => {
      if (editingItem?.id) {
        // Update existing item
        const response = await fetch(`/api/directors/${directorId}/portfolio/${editingItem.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });
        if (!response.ok) {
          throw new Error("Failed to update portfolio item");
        }
        return response.json();
      } else {
        // Create new item
        const response = await fetch(`/api/directors/${directorId}/portfolio`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        });
        if (!response.ok) {
          throw new Error("Failed to create portfolio item");
        }
        return response.json();
      }
    },
    onSuccess: () => {
      toast({
        title: editingItem?.id ? "Portfolio item updated" : "Portfolio item added",
        description: editingItem?.id 
          ? "Your portfolio item has been updated successfully." 
          : "Your new portfolio item has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${directorId}/portfolio`] });
      onClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save portfolio item. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: "Validation Error",
        description: "Title is required.",
        variant: "destructive",
      });
      return;
    }

    addPortfolioItemMutation.mutate(formData);
  };

  const updateField = (field: keyof PortfolioItem, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem?.id ? "Edit Portfolio Item" : "Add Portfolio Item"}
          </DialogTitle>
          <DialogDescription>
            {editingItem?.id
              ? "Update the details of your existing portfolio item" 
              : "Add a new video, image, or work sample to your portfolio"}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4">
            {/* Title - Required */}
            <div className="grid gap-2">
              <label htmlFor="title" className="text-sm font-medium">
                Title <span className="text-red-500">*</span>
              </label>
              <Input 
                id="title"
                placeholder="e.g. Apple iPhone 15 Commercial"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                required
              />
            </div>

            {/* Category */}
            <div className="grid gap-2">
              <label className="text-sm font-medium">Category</label>
              <Select value={formData.category} onValueChange={(value) => updateField('category', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="commercials">Commercials</SelectItem>
                  <SelectItem value="features">Features</SelectItem>
                  <SelectItem value="music_videos">Music Videos</SelectItem>
                  <SelectItem value="short_films">Short Films</SelectItem>
                  <SelectItem value="documentaries">Documentaries</SelectItem>
                  <SelectItem value="social">Social Content</SelectItem>
                  <SelectItem value="stills">Stills</SelectItem>
                  <SelectItem value="press">Press</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Client Name and Year */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label htmlFor="clientName" className="text-sm font-medium">
                  Client Name
                </label>
                <Input 
                  id="clientName"
                  placeholder="e.g. Apple"
                  value={formData.clientName}
                  onChange={(e) => updateField('clientName', e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <label htmlFor="year" className="text-sm font-medium">
                  Year
                </label>
                <Input 
                  id="year"
                  type="number"
                  placeholder="2024"
                  value={formData.year}
                  onChange={(e) => updateField('year', parseInt(e.target.value) || new Date().getFullYear())}
                />
              </div>
            </div>

            {/* Media URLs */}
            <div className="grid gap-2">
              <label htmlFor="videoUrl" className="text-sm font-medium">
                Video URL
              </label>
              <Input 
                id="videoUrl"
                placeholder="https://vimeo.com/123456789 or https://youtube.com/watch?v=..."
                value={formData.videoUrl}
                onChange={(e) => updateField('videoUrl', e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label htmlFor="thumbnailUrl" className="text-sm font-medium">
                Thumbnail URL
              </label>
              <Input 
                id="thumbnailUrl"
                placeholder="https://example.com/thumbnail.jpg"
                value={formData.thumbnailUrl}
                onChange={(e) => updateField('thumbnailUrl', e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <label htmlFor="imageUrl" className="text-sm font-medium">
                Image URL
              </label>
              <Input 
                id="imageUrl"
                placeholder="https://example.com/image.jpg"
                value={formData.imageUrl}
                onChange={(e) => updateField('imageUrl', e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="grid gap-2">
              <label htmlFor="description" className="text-sm font-medium">
                Description
              </label>
              <Textarea 
                id="description"
                placeholder="Describe this project..."
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                rows={3}
              />
            </div>

            {/* Director Role and Budget Tier */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label htmlFor="directorRole" className="text-sm font-medium">
                  Director Role
                </label>
                <Input 
                  id="directorRole"
                  placeholder="e.g. Director, Co-Director"
                  value={formData.directorRole}
                  onChange={(e) => updateField('directorRole', e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Budget Tier</label>
                <Select value={formData.budgetTier} onValueChange={(value) => updateField('budgetTier', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select budget tier" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low Budget">Low Budget</SelectItem>
                    <SelectItem value="Mid-Range">Mid-Range</SelectItem>
                    <SelectItem value="High-End">High-End</SelectItem>
                    <SelectItem value="Premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Featured Toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-sm font-medium">Featured Item</label>
                <p className="text-xs text-muted-foreground">
                  Featured items will be highlighted in your portfolio
                </p>
              </div>
              <Switch
                checked={formData.featured}
                onCheckedChange={(checked) => updateField('featured', checked)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={addPortfolioItemMutation.isPending}
            >
              {addPortfolioItemMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {editingItem?.id ? "Update" : "Add"} Portfolio Item
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}