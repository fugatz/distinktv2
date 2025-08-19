import React, { useState, forwardRef, useImperativeHandle } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, Play, Edit2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

// Portfolio item schema
const portfolioItemSchema = z.object({
  title: z.string().min(1, "Title is required"),
  videoUrl: z.string().min(1, "Video URL is required").refine(
    (val) => {
      if (!val) return false;
      // Accept relative paths (uploaded files) or full URLs
      if (val.startsWith('/uploads/') || val.startsWith('/api/')) {
        return true;
      }
      // Check if it's a valid URL
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Must be a valid URL or uploaded file" }
  ),
  thumbnailUrl: z.string().refine(
    (val) => {
      if (!val || val === '') return true;
      // Accept relative paths (uploaded files) or full URLs
      if (val.startsWith('/uploads/') || val.startsWith('/api/')) {
        return true;
      }
      // Check if it's a valid URL
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Must be a valid URL or uploaded file" }
  ).optional().or(z.literal("")),
  category: z.string().min(1, "Category is required"),
  client: z.string().optional(),
  description: z.string().optional(),
});

const portfolioSchema = z.object({
  reelUrl: z.string().refine(
    (val) => {
      if (!val || val === '') return true;
      // Accept relative paths (uploaded files) or full URLs
      if (val.startsWith('/uploads/') || val.startsWith('/api/')) {
        return true;
      }
      // Check if it's a valid URL
      try {
        new URL(val);
        return true;
      } catch {
        return false;
      }
    },
    { message: "Must be a valid URL or uploaded file" }
  ).optional().or(z.literal("")),
  items: z.array(portfolioItemSchema).default([]),
});

type PortfolioItem = z.infer<typeof portfolioItemSchema>;
type PortfolioFormValues = z.infer<typeof portfolioSchema>;

interface PortfolioQuestionnaireFormProps {
  directorId: number;
  initialData?: any;
  onComplete: () => void;
}

// Component ref interface for external control
export interface PortfolioQuestionnaireFormRef {
  submitForm: () => Promise<boolean>;
}

export const PortfolioQuestionnaireForm = forwardRef<PortfolioQuestionnaireFormRef, PortfolioQuestionnaireFormProps>(
  ({ directorId, initialData, onComplete }, ref) => {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    
    // Form state
    const [items, setItems] = useState<PortfolioItem[]>(initialData?.items || []);
    const [reelUrl, setReelUrl] = useState(initialData?.reelUrl || "");
    const [isAddingItem, setIsAddingItem] = useState(false);
    const [currentItemIndex, setCurrentItemIndex] = useState<number | null>(null);

    // Categories for portfolio items
    const categories = [
      "Commercial", 
      "Documentary", 
      "Music Video", 
      "Fashion Film", 
      "Short Film",
      "Brand Film",
      "Social Media",
      "Event Video",
    ];

    // Form for individual portfolio items
    const itemForm = useForm<PortfolioItem>({
      resolver: zodResolver(portfolioItemSchema),
      defaultValues: {
        title: "",
        videoUrl: "",
        thumbnailUrl: "",
        category: "",
        client: "",
        description: "",
      },
      mode: "onChange"
    });

    // Main form for portfolio data
    const form = useForm<PortfolioFormValues>({
      resolver: zodResolver(portfolioSchema),
      defaultValues: {
        reelUrl: initialData?.reelUrl || "",
        items: initialData?.items || [],
      },
      mode: "onChange"
    });

    // Save portfolio mutation
    const savePortfolioMutation = useMutation({
      mutationFn: async (data: PortfolioFormValues) => {
        console.log('🔍 Portfolio Questionnaire - Saving portfolio data:', data);
        
        const response = await apiRequest(`/api/directors/${directorId}/questionnaire/portfolio`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        
        console.log('🔍 Portfolio Questionnaire - Save response:', response);
        return response;
      },
      onSuccess: () => {
        console.log('✅ Portfolio questionnaire data saved successfully');
        toast({
          title: "Portfolio Saved",
          description: "Your portfolio information has been saved successfully.",
        });
        
        // Invalidate relevant queries
        queryClient.invalidateQueries({
          queryKey: ['/api/users', directorId, 'questionnaire']
        });
        
        onComplete();
      },
      onError: (error: any) => {
        console.error('❌ Error saving portfolio questionnaire:', error);
        toast({
          title: "Save Failed",
          description: error.message || "Failed to save portfolio information. Please try again.",
          variant: "destructive",
        });
      },
    });

    // Add or update portfolio item
    const onItemSubmit = (data: PortfolioItem) => {
      console.log('🔍 Portfolio Questionnaire - Item submission received:', data);
      
      let updatedItems: PortfolioItem[];
      
      if (currentItemIndex !== null) {
        // Update existing item
        updatedItems = [...items];
        updatedItems[currentItemIndex] = data;
        console.log('🔍 Portfolio Questionnaire - Updated existing item at index:', currentItemIndex);
      } else {
        // Add new item
        updatedItems = [...items, data];
        console.log('🔍 Portfolio Questionnaire - Added new item, total items now:', updatedItems.length);
      }
      
      setItems(updatedItems);
      setIsAddingItem(false);
      setCurrentItemIndex(null);
      itemForm.reset();
    };

    // Delete item
    const deleteItem = (index: number) => {
      const updatedItems = [...items];
      updatedItems.splice(index, 1);
      setItems(updatedItems);
      console.log('🔍 Portfolio Questionnaire - Deleted item, total items now:', updatedItems.length);
    };

    // Edit existing item
    const editItem = (index: number) => {
      setCurrentItemIndex(index);
      setIsAddingItem(true);
      const item = items[index];
      itemForm.reset(item);
    };

    // Submit form function exposed via ref
    const submitForm = async (): Promise<boolean> => {
      try {
        const portfolioData = {
          reelUrl,
          items
        };
        
        console.log('🔍 Portfolio Questionnaire - Submitting form with data:', portfolioData);
        
        await savePortfolioMutation.mutateAsync(portfolioData);
        return true;
      } catch (error) {
        console.error('❌ Portfolio questionnaire form submission failed:', error);
        return false;
      }
    };

    // Expose submit function via ref
    useImperativeHandle(ref, () => ({
      submitForm,
    }));

    return (
      <div className="space-y-6">
        {/* Reel URL Section */}
        <Card>
          <CardHeader>
            <CardTitle>Director Reel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="reelUrl">Reel URL</Label>
                <Input
                  id="reelUrl"
                  placeholder="https://vimeo.com/your-reel"
                  value={reelUrl}
                  onChange={(e) => setReelUrl(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Portfolio Items Section */}
        <Card>
          <CardHeader>
            <CardTitle>Portfolio Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Existing items */}
              {items.length > 0 && (
                <div className="grid gap-4">
                  {items.map((item, index) => (
                    <Card key={index} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold">{item.title}</h4>
                            <p className="text-sm text-gray-600">{item.category}</p>
                            {item.client && (
                              <p className="text-sm text-gray-500">Client: {item.client}</p>
                            )}
                            {item.description && (
                              <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                            )}
                            <a 
                              href={item.videoUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-800 text-sm inline-flex items-center mt-2"
                            >
                              <Play className="h-3 w-3 mr-1" />
                              Watch Video
                            </a>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => editItem(index)}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteItem(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Add new item button */}
              <Button
                variant="outline"
                onClick={() => {
                  setCurrentItemIndex(null);
                  setIsAddingItem(true);
                  itemForm.reset();
                }}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Portfolio Item
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save Portfolio Button */}
        <div className="flex justify-end">
          <Button 
            onClick={submitForm}
            disabled={savePortfolioMutation.isPending}
          >
            {savePortfolioMutation.isPending ? "Saving..." : "Save Portfolio"}
          </Button>
        </div>

        {/* Add/Edit Item Dialog */}
        <Dialog open={isAddingItem} onOpenChange={setIsAddingItem}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {currentItemIndex !== null ? "Edit Portfolio Item" : "Add Portfolio Item"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={itemForm.handleSubmit(onItemSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    {...itemForm.register("title")}
                    placeholder="Project title"
                  />
                  {itemForm.formState.errors.title && (
                    <p className="text-sm text-red-600 mt-1">
                      {itemForm.formState.errors.title.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={itemForm.watch("category")}
                    onValueChange={(value) => itemForm.setValue("category", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {itemForm.formState.errors.category && (
                    <p className="text-sm text-red-600 mt-1">
                      {itemForm.formState.errors.category.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="videoUrl">Video URL *</Label>
                <Input
                  id="videoUrl"
                  {...itemForm.register("videoUrl")}
                  placeholder="https://vimeo.com/your-video"
                />
                {itemForm.formState.errors.videoUrl && (
                  <p className="text-sm text-red-600 mt-1">
                    {itemForm.formState.errors.videoUrl.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
                <Input
                  id="thumbnailUrl"
                  {...itemForm.register("thumbnailUrl")}
                  placeholder="https://example.com/thumbnail.jpg"
                />
              </div>

              <div>
                <Label htmlFor="client">Client</Label>
                <Input
                  id="client"
                  {...itemForm.register("client")}
                  placeholder="Client name"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...itemForm.register("description")}
                  placeholder="Brief description of the project"
                  rows={3}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddingItem(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {currentItemIndex !== null ? "Update Item" : "Add Item"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }
);

PortfolioQuestionnaireForm.displayName = "PortfolioQuestionnaireForm";
export default PortfolioQuestionnaireForm;