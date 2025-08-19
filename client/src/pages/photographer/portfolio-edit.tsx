import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import PhotographerLayout from '@/components/photographer/layout';
import { Loader2, Upload, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url('Please enter a valid image URL'),
  category: z.string().min(1, 'Category is required'),
  client: z.string().optional(),
  year: z.number().min(1900).max(new Date().getFullYear()).optional(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

export default function PhotographerPortfolioEdit() {
  const { user } = useAuth();
  // Get the portfolio item ID from the URL path
  const [location] = useLocation();
  const pathSegments = location.split('/');
  const id = pathSegments[pathSegments.length - 1]; // Get the last segment as ID
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Get photographer profile
  const { data: photographerData } = useQuery<{ profile: { id: number; [key: string]: any } }>({
    queryKey: [`/api/photographers/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'photographer',
  });

  const photographerProfile = photographerData?.profile;

  // Get portfolio item
  const { data: portfolioResponse, isLoading } = useQuery<{ portfolioItem?: any; [key: string]: any }>({
    queryKey: [`/api/photographers/${photographerProfile?.id}/portfolio/${id}`],
    enabled: !!photographerProfile?.id && !!id,
  });

  // Extract portfolio item from response - handle different response formats
  const portfolioItem = portfolioResponse?.portfolioItem || portfolioResponse;
  
  // Debug logging
  useEffect(() => {
    if (portfolioResponse) {
      console.log('Portfolio API Response:', portfolioResponse);
    }
  }, [portfolioResponse]);

  const form = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      imageUrl: '',
      category: 'commercial',
      client: '',
      year: new Date().getFullYear(),
      tags: [],
      featured: false,
    },
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = form;

  // Update form when portfolio item loads
  useEffect(() => {
    if (portfolioItem) {
      // Handle different field names between photographer and director portfolio items
      const imageUrl = portfolioItem.imageUrl || portfolioItem.mediaUrls?.primary || '';
      const tags = portfolioItem.tags || portfolioItem.styleTags || [];
      const client = portfolioItem.client || portfolioItem.clientName || '';
      
      reset({
        title: portfolioItem.title,
        description: portfolioItem.description || '',
        imageUrl: imageUrl,
        category: portfolioItem.category,
        client: client,
        year: portfolioItem.year || new Date().getFullYear(),
        tags: tags,
        featured: portfolioItem.featured,
      });
      setImagePreview(imageUrl);
    }
  }, [portfolioItem, reset]);

  // Handle file upload
  const handleImageUpload = async (file: File) => {
    if (!photographerProfile?.id) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`/api/photographers/${photographerProfile.id}/portfolio/upload`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setUploadedImageUrl(data.url);
      setValue('imageUrl', data.url);
      setImagePreview(data.url);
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

  const onDrop = React.useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setUploadedFile(file);
      handleImageUpload(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, [photographerProfile?.id]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    maxFiles: 1,
  });

  const removeImage = () => {
    setUploadedFile(null);
    setUploadedImageUrl('');
    setImagePreview('');
    setValue('imageUrl', '');
  };

  const updateMutation = useMutation({
    mutationFn: async (data: PortfolioItemFormData) => {
      return apiRequest('PUT', `/api/photographers/${photographerProfile?.id}/portfolio/${id}`, {
        title: data.title,
        description: data.description,
        imageUrl: data.imageUrl,
        category: data.category,
        client: data.client,
        year: data.year,
        tags: data.tags,
        featured: data.featured,
        mediaUrls: {
          primary: data.imageUrl,
          thumbnail: data.imageUrl
        }
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Portfolio item updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerProfile?.id}/portfolio`] });
      navigate('/photographer/portfolio');
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update portfolio item',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: PortfolioItemFormData) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <PhotographerLayout>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </PhotographerLayout>
    );
  }

  if (!portfolioItem) {
    return (
      <PhotographerLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Portfolio Item Not Found</h1>
          <Button onClick={() => navigate('/photographer/portfolio')}>
            Back to Portfolio
          </Button>
        </div>
      </PhotographerLayout>
    );
  }

  return (
    <PhotographerLayout>
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Edit Portfolio Item</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder="Enter title"
                />
                {errors.title && (
                  <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-4">
                <Label>Image *</Label>
                
                {/* File Upload Area */}
                {!imagePreview && !uploadedImageUrl && (
                  <div
                    {...getRootProps()}
                    className={cn(
                      "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                      isDragActive ? "border-primary bg-primary/5" : "border-gray-300 hover:border-gray-400"
                    )}
                  >
                    <input {...getInputProps()} />
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    {isDragActive ? (
                      <p className="text-sm text-gray-600">Drop the image here...</p>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-600">Drag & drop an image here, or click to select</p>
                        <p className="text-xs text-gray-500 mt-2">JPG, PNG, GIF up to 50MB</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Image Preview */}
                {imagePreview && (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full rounded-lg shadow-md"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={removeImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Upload Progress */}
                {isUploading && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2 text-sm text-gray-600">Uploading image...</span>
                  </div>
                )}

                {/* OR Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="bg-white px-2 text-gray-500">OR</span>
                  </div>
                </div>

                {/* Image URL Input */}
                <div>
                  <Label htmlFor="imageUrl">Image URL</Label>
                  <Input
                    id="imageUrl"
                    {...register('imageUrl')}
                    placeholder="Enter image URL"
                    disabled={!!uploadedFile || isUploading}
                  />
                  {errors.imageUrl && !uploadedFile && (
                    <p className="text-sm text-red-500 mt-1">{errors.imageUrl.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Brief description"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="category">Category *</Label>
                <Select
                  onValueChange={(value) => setValue('category', value)}
                  defaultValue={portfolioItem.category}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fashion">Fashion</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="editorial">Editorial</SelectItem>
                    <SelectItem value="portrait">Portrait</SelectItem>
                    <SelectItem value="wedding">Wedding</SelectItem>
                    <SelectItem value="event">Event</SelectItem>
                    <SelectItem value="product">Product</SelectItem>
                    <SelectItem value="food">Food</SelectItem>
                    <SelectItem value="architecture">Architecture</SelectItem>
                    <SelectItem value="landscape">Landscape</SelectItem>
                    <SelectItem value="pr">PR</SelectItem>
                    <SelectItem value="red_carpet">Red Carpet</SelectItem>
                    <SelectItem value="candid">Candid</SelectItem>
                    <SelectItem value="documentary">Documentary</SelectItem>
                    <SelectItem value="sports">Sports</SelectItem>
                    <SelectItem value="music">Music</SelectItem>
                    <SelectItem value="fine_art">Fine Art</SelectItem>
                    <SelectItem value="travel">Travel</SelectItem>
                    <SelectItem value="aerial_drone">Aerial / Drone</SelectItem>
                    <SelectItem value="automotive">Automotive</SelectItem>
                    <SelectItem value="lifestyle">Lifestyle</SelectItem>
                    <SelectItem value="corporate">Corporate</SelectItem>
                    <SelectItem value="real_estate">Real Estate</SelectItem>
                    <SelectItem value="boudoir">Boudoir</SelectItem>
                    <SelectItem value="newborn_family">Newborn / Family</SelectItem>
                    <SelectItem value="pet_animal">Pet / Animal</SelectItem>
                    <SelectItem value="science_medical">Science / Medical</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="client">Client</Label>
                <Input
                  id="client"
                  {...register('client')}
                  placeholder="Client name"
                />
              </div>

              <div>
                <Label htmlFor="year">Year</Label>
                <Input
                  id="year"
                  type="number"
                  {...register('year', { valueAsNumber: true })}
                  placeholder="Year"
                  min="1900"
                  max={new Date().getFullYear()}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="featured"
                  checked={watch('featured')}
                  onCheckedChange={(checked) => setValue('featured', checked)}
                />
                <Label htmlFor="featured">Featured</Label>
              </div>

              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/photographer/portfolio')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PhotographerLayout>
  );
}