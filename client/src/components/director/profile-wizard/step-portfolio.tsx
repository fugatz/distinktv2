import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle, Trash2, Video } from "lucide-react";
import { useState } from "react";

// Portfolio item schema
const portfolioItemSchema = z.object({
  title: z.string().min(2, { message: "Title is required." }),
  videoUrl: z.string().min(1, { message: "Video URL is required." }).refine(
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
    { message: "Must be a valid URL or uploaded file." }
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
    { message: "Must be a valid URL or uploaded file." }
  ).optional().or(z.literal("")),
  category: z.string().min(1, { message: "Category is required." }),
  client: z.string().optional(),
  description: z.string().max(500, { message: "Description cannot exceed 500 characters." }).optional().or(z.literal("")),
});

// Entire portfolio schema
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
    { message: "Must be a valid URL or uploaded file." }
  ).optional().or(z.literal("")),
  items: z.array(portfolioItemSchema).min(1, { message: "Add at least one portfolio item." }),
});

export type PortfolioItem = z.infer<typeof portfolioItemSchema>;
export type PortfolioFormValues = z.infer<typeof portfolioSchema>;

interface PortfolioStepProps {
  defaultValues: PortfolioFormValues;
  onSaveData: (data: PortfolioFormValues) => void;
}

export function PortfolioStep({ defaultValues, onSaveData }: PortfolioStepProps) {
  const [items, setItems] = useState<PortfolioItem[]>(defaultValues.items || []);
  const [currentItemIndex, setCurrentItemIndex] = useState<number | null>(null);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [reelUrl, setReelUrl] = useState(defaultValues.reelUrl || "");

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

  // Form for the reel URL
  const reelForm = useForm({
    resolver: zodResolver(z.object({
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
        { message: "Must be a valid URL or uploaded file." }
      ).optional().or(z.literal("")),
    })),
    defaultValues: {
      reelUrl: defaultValues.reelUrl || "",
    },
    mode: "onChange"
  });

  // Edit existing item
  const editItem = (index: number) => {
    setCurrentItemIndex(index);
    setIsAddingItem(true);
    const item = items[index];
    itemForm.reset(item);
  };

  // Delete item
  const deleteItem = (index: number) => {
    const updatedItems = [...items];
    updatedItems.splice(index, 1);
    setItems(updatedItems);
    
    // Update parent component with new data
    onSaveData({
      reelUrl,
      items: updatedItems
    });
  };

  // Add or update item
  const onItemSubmit = (data: PortfolioItem) => {
    console.log('🔍 Portfolio Form - Item submission received:', data);
    
    let updatedItems: PortfolioItem[];
    
    if (currentItemIndex !== null) {
      // Update existing item
      updatedItems = [...items];
      updatedItems[currentItemIndex] = data;
      console.log('🔍 Portfolio Form - Updated existing item at index:', currentItemIndex);
    } else {
      // Add new item
      updatedItems = [...items, data];
      console.log('🔍 Portfolio Form - Added new item, total items now:', updatedItems.length);
    }
    
    setItems(updatedItems);
    setIsAddingItem(false);
    setCurrentItemIndex(null);
    itemForm.reset();
    
    // Update parent component with new data
    const portfolioData = {
      reelUrl,
      items: updatedItems
    };
    console.log('🔍 Portfolio Form - Sending data to parent:', portfolioData);
    onSaveData(portfolioData);
  };

  // Update reel URL
  const handleReelUrlChange = (newReelUrl: string) => {
    setReelUrl(newReelUrl);
    onSaveData({
      reelUrl: newReelUrl,
      items
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Portfolio & Work Samples</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Showcase your best work to attract clients.
        </p>
      </div>

      {/* Reel URL Section */}
      <div className="space-y-4">
        <h4 className="text-md font-medium">Featured Reel</h4>
        <Form {...reelForm}>
          <form className="space-y-4">
            <FormField
              control={reelForm.control}
              name="reelUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reel URL</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="https://vimeo.com/yourreelurl" 
                      {...field} 
                      onChange={(e) => {
                        field.onChange(e);
                        handleReelUrlChange(e.target.value);
                      }}
                    />
                  </FormControl>
                  <FormDescription>Your primary showreel that will be featured at the top of your profile.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      </div>

      {/* Portfolio Items Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h4 className="text-md font-medium">Portfolio Items ({items.length})</h4>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              setIsAddingItem(true);
              setCurrentItemIndex(null);
              itemForm.reset({
                title: "",
                videoUrl: "",
                thumbnailUrl: "",
                category: "",
                client: "",
                description: "",
              });
            }}
          >
            <PlusCircle className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </div>

        {/* List existing items */}
        <div className="space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              No portfolio items yet. Click "Add Item" to add your work.
            </div>
          ) : (
            items.map((item, index) => (
              <Card key={index} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-center p-4">
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center mr-4">
                      <Video className="h-6 w-6 text-gray-500" />
                    </div>
                    <div className="flex-1">
                      <h5 className="font-medium">{item.title}</h5>
                      <div className="flex text-sm text-muted-foreground">
                        <span className="mr-3">{item.category}</span>
                        {item.client && <span>Client: {item.client}</span>}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => editItem(index)}
                      >
                        Edit
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => deleteItem(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Add/Edit Item Form */}
        {isAddingItem && (
          <Card className="mt-4 p-4">
            <CardContent className="p-4">
              <h5 className="font-medium mb-4">
                {currentItemIndex !== null ? "Edit Portfolio Item" : "Add Portfolio Item"}
              </h5>
              <Form {...itemForm}>
                <form onSubmit={itemForm.handleSubmit(onItemSubmit)} className="space-y-4">
                  <FormField
                    control={itemForm.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="Brand Commercial" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={itemForm.control}
                    name="videoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Video URL</FormLabel>
                        <FormControl>
                          <Input placeholder="https://vimeo.com/yourvideourl" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={itemForm.control}
                    name="thumbnailUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Thumbnail URL (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com/thumbnail.jpg" {...field} />
                        </FormControl>
                        <FormDescription>Custom thumbnail image URL. If not provided, one will be generated from the video.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={itemForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category} value={category}>
                                {category}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={itemForm.control}
                    name="client"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Client name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={itemForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Brief description of this project" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-2 pt-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => {
                        setIsAddingItem(false);
                        setCurrentItemIndex(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">
                      {currentItemIndex !== null ? "Update Item" : "Add Item"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}