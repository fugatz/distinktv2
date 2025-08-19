import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { motion } from 'framer-motion';
import { ArrowLeft, Camera, Upload, X, FileImage } from 'lucide-react';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(['fashion', 'commercial', 'editorial', 'portrait', 'wedding', 'event', 'product', 'food', 'architecture', 'landscape', 'pr', 'red_carpet', 'candid', 'documentary', 'sports', 'music', 'fine_art', 'travel', 'aerial_drone', 'automotive', 'lifestyle', 'corporate', 'real_estate', 'boudoir', 'newborn_family', 'pet_animal', 'science_medical', 'other']),
  client: z.string().optional(),
  year: z.number().min(2000).max(new Date().getFullYear()),
  cameraUsed: z.string().optional(),
  lensUsed: z.string().optional(),
  imageUrl: z.string().min(1, 'Image is required').refine(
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
    { message: 'Must be a valid URL or uploaded image' }
  ),
  tags: z.string().optional(),
});

type PortfolioItemForm = z.infer<typeof portfolioItemSchema>;

const CATEGORIES = [
  { value: 'fashion', label: 'Fashion' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'editorial', label: 'Editorial' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'wedding', label: 'Wedding' },
  { value: 'event', label: 'Event' },
  { value: 'product', label: 'Product' },
  { value: 'food', label: 'Food' },
  { value: 'architecture', label: 'Architecture' },
  { value: 'landscape', label: 'Landscape' },
  { value: 'pr', label: 'PR' },
  { value: 'red_carpet', label: 'Red Carpet' },
  { value: 'candid', label: 'Candid' },
  { value: 'documentary', label: 'Documentary' },
  { value: 'sports', label: 'Sports' },
  { value: 'music', label: 'Music' },
  { value: 'fine_art', label: 'Fine Art' },
  { value: 'travel', label: 'Travel' },
  { value: 'aerial_drone', label: 'Aerial / Drone' },
  { value: 'automotive', label: 'Automotive' },
  { value: 'lifestyle', label: 'Lifestyle' },
  { value: 'corporate', label: 'Corporate' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'boudoir', label: 'Boudoir' },
  { value: 'newborn_family', label: 'Newborn / Family' },
  { value: 'pet_animal', label: 'Pet / Animal' },
  { value: 'science_medical', label: 'Science / Medical' },
  { value: 'other', label: 'Other' },
];

const PhotographerPortfolioAdd: React.FC = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);

  // Get photographer ID from URL parameter or use current user
  const pathSegments = window.location.pathname.split('/');
  const urlPhotographerId = pathSegments[3]; // /photographer/portfolio/:id/add
  const photographerId = urlPhotographerId && !isNaN(parseInt(urlPhotographerId)) ? urlPhotographerId : null;

  // Fetch photographer profile - either by ID or current user
  const { data: photographerData, isLoading } = useQuery<{ id: number; name: string; [key: string]: any }>({
    queryKey: photographerId ? [`/api/photographers/${photographerId}`] : [`/api/photographers/profile/${user?.id}`],
    enabled: !!user?.id,
  });

  const handleImageUpload = async (file: File) => {
    if (!photographerData?.id) {
      toast({
        title: 'Error',
        description: 'Photographer profile not found',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch(`/api/photographers/${photographerData.id}/portfolio/upload`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload image');
      }
      
      const data = await response.json();
      setUploadedImageUrl(data.url);
      form.setValue('imageUrl', data.url);
      
      toast({
        title: 'Success',
        description: 'Image uploaded successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to upload image',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const form = useForm<PortfolioItemForm>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'commercial',
      client: '',
      year: new Date().getFullYear(),
      cameraUsed: '',
      lensUsed: '',
      imageUrl: '',
      tags: '',
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PortfolioItemForm) => {
      if (!photographerData?.id) {
        throw new Error('Photographer profile not found');
      }
      const response = await apiRequest('POST', `/api/photographers/${photographerData.id}/portfolio`, {
        ...data,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()) : [],
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Portfolio item added successfully',
      });
      const profileId = photographerData?.id;
      if (profileId) {
        queryClient.invalidateQueries({ queryKey: [`/api/photographers/${profileId}/portfolio`] });
      }
      navigate('/photographer/dashboard');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add portfolio item',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: PortfolioItemForm) => {
    if (!photographerData?.id) {
      toast({
        title: 'Error',
        description: 'Photographer profile not found',
        variant: 'destructive',
      });
      return;
    }
    createMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-[#6A8D8D] mx-auto"></div>
          <p className="mt-4 text-[#6A8D8D] font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#E8F4F8] to-[#D1E7DD]">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#2C5530] mb-2">
                Add Portfolio Item
              </h1>
              <p className="text-[#6A8D8D] text-lg">
                Showcase your photography work
              </p>
            </div>
            <Button 
              variant="outline"
              onClick={() => navigate('/photographer/dashboard')}
              className="border-[#6A8D8D] text-[#6A8D8D] hover:bg-[#6A8D8D] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </motion.div>

        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-[#2C5530]">
                <Camera className="w-5 h-5 mr-2" />
                Portfolio Details
              </CardTitle>
              <CardDescription>
                Add details about your photography work
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title *</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Project title" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="border-gray-300 focus:border-[#6A8D8D]">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {CATEGORIES.map((cat) => (
                                <SelectItem key={cat.value} value={cat.value}>
                                  {cat.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description *</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe the project, your approach, and any notable aspects"
                            className="min-h-[120px] border-gray-300 focus:border-[#6A8D8D]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="client"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Client name (optional)" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="year"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Year *</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              placeholder="2024" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="cameraUsed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Camera Used</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Canon EOS R5" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="lensUsed"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Lens Used</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., 24-70mm f/2.8" 
                              {...field}
                              className="border-gray-300 focus:border-[#6A8D8D]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Portfolio Image *</FormLabel>
                        <div className="space-y-4">
                          {/* Option 1: Upload file */}
                          <div className="space-y-2">
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-[#6A8D8D] transition-colors">
                              {uploadedImageUrl ? (
                                <div className="space-y-3">
                                  <div className="relative inline-block">
                                    <img 
                                      src={uploadedImageUrl} 
                                      alt="Uploaded" 
                                      className="max-h-40 mx-auto rounded"
                                    />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setUploadedImageUrl('');
                                        form.setValue('imageUrl', '');
                                      }}
                                      className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-red-500 hover:bg-red-600 text-white p-0"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                  <p className="text-sm text-[#6A8D8D]">Image uploaded successfully</p>
                                </div>
                              ) : (
                                <>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleImageUpload(file);
                                      }
                                    }}
                                    className="hidden"
                                    id="image-upload"
                                    disabled={isUploading}
                                  />
                                  <label
                                    htmlFor="image-upload"
                                    className="cursor-pointer"
                                  >
                                    <FileImage className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                                    <p className="text-sm font-medium text-gray-700">
                                      {isUploading ? 'Uploading...' : 'Click to upload image'}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">
                                      JPG, PNG, GIF up to 50MB
                                    </p>
                                  </label>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Divider */}
                          <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                              <span className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-xs">
                              <span className="bg-white px-2 text-gray-500">OR</span>
                            </div>
                          </div>

                          {/* Option 2: Enter URL */}
                          <div>
                            <FormControl>
                              <Input 
                                placeholder="Enter image URL (e.g., https://example.com/image.jpg)" 
                                {...field}
                                disabled={isUploading || !!uploadedImageUrl}
                                className="border-gray-300 focus:border-[#6A8D8D]"
                              />
                            </FormControl>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., nature, portrait, black-and-white (comma separated)" 
                            {...field}
                            className="border-gray-300 focus:border-[#6A8D8D]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end space-x-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate('/photographer/dashboard')}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      className="bg-[#6A8D8D] hover:bg-[#5A7D7D] text-white"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {createMutation.isPending ? 'Adding...' : 'Add to Portfolio'}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default PhotographerPortfolioAdd;