import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { Loader2, Upload, X, Tag } from 'lucide-react';
import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';
import { CONTENT_NICHES } from '@/types/questionnaire';

// Different schemas for different talent types
const directorPortfolioSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  videoUrl: z.string().url('Please enter a valid video URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  category: z.string().min(1, 'Category is required'),
  clientName: z.string().optional(),
  year: z.number().min(1900).max(new Date().getFullYear()).optional(),
  isPublic: z.boolean(),
  featured: z.boolean(),
});

const photographerPortfolioSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url('Please enter a valid image URL'),
  category: z.string().min(1, 'Category is required'),
  client: z.string().optional(),
  year: z.number().min(1900).max(new Date().getFullYear()).optional(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean(),
});

const creatorPortfolioSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  contentUrl: z.string().url('Please enter a valid content URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  platform: z.enum(['tiktok', 'youtube', 'instagram', 'vimeo', 'twitter', 'linkedin', 'facebook']),
  contentType: z.enum(['post', 'story', 'reel', 'video', 'carousel', 'live']),
  views: z.number().optional().nullable(),
  likes: z.number().optional().nullable(),
  comments: z.number().optional().nullable(),
  shares: z.number().optional().nullable(),
  saves: z.number().optional().nullable(),
  publishedAt: z.string(),
  isSponsored: z.boolean().optional(),
  brandName: z.string().optional(),
  contentCategory: z.string().optional(),
  portfolioCategory: z.string().optional(),
  contentTags: z.array(z.string()).optional(),
  format: z.string().optional(),
  featured: z.boolean().optional(),
});

type DirectorFormData = z.infer<typeof directorPortfolioSchema>;
type PhotographerFormData = z.infer<typeof photographerPortfolioSchema>;
type CreatorFormData = z.infer<typeof creatorPortfolioSchema>;

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  talentId: number;
  talentType: 'director' | 'photographer' | 'creator' | 'editor';
  onSuccess?: () => void;
  directorId?: number; // For backward compatibility
  onItemAdded?: (data: any) => void; // For backward compatibility
}

export default function AddPortfolioItemModal({
  isOpen,
  onClose,
  talentId,
  talentType,
  onSuccess,
  directorId, // For backward compatibility
  onItemAdded, // For backward compatibility
}: AddPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [videoPreview, setVideoPreview] = React.useState('');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = React.useState<string>('');
  const [isUploading, setIsUploading] = React.useState(false);
  const [imagePreview, setImagePreview] = React.useState<string>('');
  const [selectedNiches, setSelectedNiches] = React.useState<string[]>([]);

  // Handle backward compatibility
  const effectiveTalentId = directorId || talentId;
  const effectiveTalentType = directorId ? 'director' : talentType;

  // Choose schema based on talent type
  const schema = effectiveTalentType === 'director' 
    ? directorPortfolioSchema 
    : effectiveTalentType === 'photographer' 
    ? photographerPortfolioSchema 
    : effectiveTalentType === 'editor'
    ? directorPortfolioSchema  // Use director schema for editors (same video-based structure)
    : creatorPortfolioSchema;

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: (effectiveTalentType === 'director' || effectiveTalentType === 'editor') ? {
      title: '',
      description: '',
      videoUrl: '',
      thumbnailUrl: '',
      category: 'commercial',
      clientName: '',
      year: new Date().getFullYear(),
      isPublic: true,
      featured: false,
    } : effectiveTalentType === 'photographer' ? {
      title: '',
      description: '',
      imageUrl: '',
      category: 'commercial',
      client: '',
      year: new Date().getFullYear(),
      tags: [],
      featured: false,
    } : {
      title: '',
      description: '',
      contentUrl: '',
      thumbnailUrl: '',
      platform: 'tiktok',
      contentType: 'video',
      views: undefined,
      likes: undefined,
      comments: undefined,
      shares: undefined,
      saves: undefined,
      publishedAt: new Date().toISOString().split('T')[0],
      isSponsored: false,
      brandName: '',
      contentCategory: '',
      portfolioCategory: '',
      format: '',
    },
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = form;

  // Watch platform selection to conditionally show metrics
  const selectedPlatform = effectiveTalentType === 'creator' ? watch('platform') : null;

  // Handle file upload for photographers
  const handleImageUpload = async (file: File) => {
    if (!effectiveTalentId) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      // Use talent-specific upload endpoint
      const uploadEndpoint = talentType === 'photographer' 
        ? `/api/photographers/${effectiveTalentId}/portfolio/upload`
        : '/api/upload'; // fallback for other talent types
        
      const response = await fetch(uploadEndpoint, {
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

  const onDrop = useCallback((acceptedFiles: File[]) => {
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
  }, [effectiveTalentId]);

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

  // Niche management helpers
  const handleAddNiche = (niche: string) => {
    if (!selectedNiches.includes(niche)) {
      const newNiches = [...selectedNiches, niche];
      setSelectedNiches(newNiches);
      setValue('contentTags', newNiches);
    }
  };

  const handleRemoveNiche = (niche: string) => {
    const newNiches = selectedNiches.filter(n => n !== niche);
    setSelectedNiches(newNiches);
    setValue('contentTags', newNiches.length > 0 ? newNiches : undefined);
  };

  // Watch video URL for director/editor preview
  const videoUrl = (effectiveTalentType === 'director' || effectiveTalentType === 'editor') ? watch('videoUrl') : '';
  // Watch content URL for creator preview and thumbnail fetching
  const contentUrl = effectiveTalentType === 'creator' ? watch('contentUrl') : '';

  React.useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com') || videoUrl.includes('mave.io') || videoUrl.includes('video-dns.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  // Auto-fetch thumbnail for TikTok URLs
  React.useEffect(() => {
    if (contentUrl && contentUrl.includes('tiktok.com')) {
      const fetchTiktokThumbnail = async () => {
        try {
          const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(contentUrl)}`);
          const data = await response.json();
          if (data.thumbnail_url) {
            setValue('thumbnailUrl', data.thumbnail_url);
            console.log('Auto-fetched TikTok thumbnail:', data.thumbnail_url);
          }
        } catch (error) {
          console.error('Failed to fetch TikTok thumbnail:', error);
        }
      };
      fetchTiktokThumbnail();
    }
  }, [contentUrl, setValue]);

  // Auto-fetch thumbnail for Vimeo URLs
  React.useEffect(() => {
    if (contentUrl && contentUrl.includes('vimeo.com')) {
      const fetchVimeoThumbnail = async () => {
        try {
          const response = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(contentUrl)}`);
          const data = await response.json();
          if (data.thumbnail_url) {
            setValue('thumbnailUrl', data.thumbnail_url);
            console.log('Auto-fetched Vimeo thumbnail:', data.thumbnail_url);
          }
        } catch (error) {
          console.error('Failed to fetch Vimeo thumbnail:', error);
        }
      };
      fetchVimeoThumbnail();
    }
  }, [contentUrl, setValue]);

  const onSubmit = async (data: any) => {
    console.log('AddPortfolioItemModal onSubmit called with data:', data);
    console.log('Effective talent type:', effectiveTalentType);
    console.log('Effective talent ID:', effectiveTalentId);
    
    setIsLoading(true);
    try {
      const endpoint = effectiveTalentType === 'director' 
        ? `/api/directors/${effectiveTalentId}/portfolio`
        : effectiveTalentType === 'photographer' 
        ? `/api/photographers/${effectiveTalentId}/portfolio`
        : effectiveTalentType === 'editor'
        ? `/api/editors/${effectiveTalentId}/portfolio`
        : `/api/creators/${effectiveTalentId}/portfolio`;

      console.log('Posting to endpoint:', endpoint);
      const response = await apiRequest('POST', endpoint, data);
      console.log('Portfolio item submission response:', response);

      toast({
        title: 'Success',
        description: 'Portfolio item added successfully',
      });
      
      reset();
      
      // Clear uploaded state
      setUploadedFile(null);
      setUploadedImageUrl('');
      setImagePreview('');
      
      // Handle callbacks
      if (onSuccess) {
        onSuccess();
      }
      if (onItemAdded) {
        onItemAdded(data);
      }
      
      onClose();
    } catch (error) {
      console.error('Portfolio form submission error:', error);
      console.error('Error details:', {
        message: error?.message,
        status: error?.status,
        response: error?.response
      });
      
      toast({
        title: 'Error',
        description: `Failed to add portfolio item: ${error?.message || 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Portfolio Item</DialogTitle>
          <DialogDescription>
            {(effectiveTalentType === 'director' || effectiveTalentType === 'editor') && 'Add a new video to your portfolio'}
            {effectiveTalentType === 'photographer' && 'Add a new photo to your portfolio'}
            {effectiveTalentType === 'creator' && 'Add your content to your portfolio'}
          </DialogDescription>
        </DialogHeader>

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

          {/* Director/Editor-specific fields */}
          {(effectiveTalentType === 'director' || effectiveTalentType === 'editor') && (
            <>
              <div>
                <Label htmlFor="videoUrl">Video URL *</Label>
                <Input
                  id="videoUrl"
                  {...register('videoUrl')}
                  placeholder="https://vimeo.com/123456789, https://youtube.com/watch?v=..., or https://player.mave.io/..."
                />
                {errors.videoUrl && (
                  <p className="text-sm text-red-500 mt-1">{errors.videoUrl.message}</p>
                )}
              </div>

              {videoPreview && (
                <div>
                  <Label>Preview</Label>
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    <VideoPlayer url={videoPreview} />
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL (optional)</Label>
                <Input
                  id="thumbnailUrl"
                  {...register('thumbnailUrl')}
                  placeholder="URL to thumbnail image"
                />
              </div>
            </>
          )}

          {/* Photographer-specific fields */}
          {effectiveTalentType === 'photographer' && (
            <>
              <div className="space-y-4">
                <Label>Upload Image *</Label>
                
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
            </>
          )}

          {/* Creator-specific fields */}
          {effectiveTalentType === 'creator' && (
            <>
              <div>
                <Label htmlFor="contentUrl">Content URL *</Label>
                <Input
                  id="contentUrl"
                  {...register('contentUrl')}
                  placeholder="Link to your content"
                />
                {errors.contentUrl && (
                  <p className="text-sm text-red-500 mt-1">{errors.contentUrl.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="platform">Platform *</Label>
                  <Select
                    onValueChange={(value) => setValue('platform', value)}
                    defaultValue="tiktok"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="vimeo">Vimeo</SelectItem>
                      <SelectItem value="twitter">Twitter/X</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="contentType">Content Type *</Label>
                  <Select
                    onValueChange={(value) => setValue('contentType', value)}
                    defaultValue="video"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="reel">Reel</SelectItem>
                      <SelectItem value="post">Post</SelectItem>
                      <SelectItem value="story">Story</SelectItem>
                      <SelectItem value="carousel">Carousel</SelectItem>
                      <SelectItem value="live">Live</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Niche Tagging */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <Label>Content Niches (Optional)</Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tag your content to help clients find it by category
                </p>
                
                <div className="flex flex-wrap items-center gap-2">
                  {/* Niche selector */}
                  <Select onValueChange={handleAddNiche}>
                    <SelectTrigger className="w-48" data-testid="select-niche-modal">
                      <SelectValue placeholder="Add a niche..." />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTENT_NICHES.filter(n => !selectedNiches.includes(n)).map(niche => (
                        <SelectItem key={niche} value={niche}>
                          {niche}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {/* Selected niches as badges */}
                  {selectedNiches.map(niche => (
                    <Badge 
                      key={niche} 
                      variant="secondary" 
                      className="gap-1"
                      data-testid={`badge-niche-modal-${niche}`}
                    >
                      {niche}
                      <button
                        type="button"
                        onClick={() => handleRemoveNiche(niche)}
                        className="ml-1 hover:bg-muted-foreground/20 rounded-full p-0.5"
                        data-testid={`button-remove-niche-modal-${niche}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                  
                  {selectedNiches.length === 0 && (
                    <span className="text-xs text-muted-foreground italic">
                      No niches selected
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description"
              rows={3}
            />
          </div>

          {/* Category field for director, editor and photographer */}
          {(effectiveTalentType === 'director' || effectiveTalentType === 'editor' || effectiveTalentType === 'photographer') && (
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select
                onValueChange={(value) => setValue('category', value)}
                defaultValue="commercial"
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {(effectiveTalentType === 'director' || effectiveTalentType === 'editor') ? (
                    <>
                      <SelectItem value="commercial">Commercial</SelectItem>
                      <SelectItem value="music_video">Music Video</SelectItem>
                      <SelectItem value="feature">Feature</SelectItem>
                      <SelectItem value="documentary">Documentary</SelectItem>
                      <SelectItem value="short_film">Short Film</SelectItem>
                      <SelectItem value="social_content">Social Content</SelectItem>
                      <SelectItem value="narrative">Narrative</SelectItem>
                      <SelectItem value="online_content">Online Content</SelectItem>
                      <SelectItem value="branded_content">Branded Content</SelectItem>
                      <SelectItem value="corporate">Corporate</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Client and Year fields */}
          {(effectiveTalentType === 'director' || effectiveTalentType === 'editor' || effectiveTalentType === 'photographer') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor={effectiveTalentType === 'director' ? 'clientName' : 'client'}>
                  Client Name
                </Label>
                <Input
                  id={effectiveTalentType === 'director' ? 'clientName' : 'client'}
                  {...register(effectiveTalentType === 'director' ? 'clientName' : 'client')}
                  placeholder="Client or brand name"
                />
              </div>
              <div>
                <Label htmlFor="year">Year</Label>
                <Input
                  id="year"
                  type="number"
                  {...register('year', { valueAsNumber: true })}
                  placeholder={new Date().getFullYear().toString()}
                />
              </div>
            </div>
          )}

          {/* Creator metrics */}
          {effectiveTalentType === 'creator' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                {/* Views - shown for all platforms */}
                <div>
                  <Label htmlFor="views">Views</Label>
                  <Input
                    id="views"
                    type="number"
                    {...register('views', { 
                      setValueAs: (v) => v === '' || v === null || isNaN(v) ? undefined : Number(v)
                    })}
                    placeholder="0"
                  />
                </div>
                
                {/* Likes - only for platforms that have likes (not Vimeo) */}
                {selectedPlatform !== 'vimeo' && (
                  <div>
                    <Label htmlFor="likes">Likes</Label>
                    <Input
                      id="likes"
                      type="number"
                      {...register('likes', { 
                        setValueAs: (v) => v === '' || v === null || isNaN(v) ? undefined : Number(v)
                      })}
                      placeholder="0"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isSponsored"
                  {...register('isSponsored')}
                />
                <Label htmlFor="isSponsored">Sponsored Content</Label>
              </div>

              {watch('isSponsored') && (
                <div>
                  <Label htmlFor="brandName">Brand Partner</Label>
                  <Input
                    id="brandName"
                    {...register('brandName')}
                    placeholder="Brand name"
                  />
                </div>
              )}
            </>
          )}

          {/* Featured switch */}
          {effectiveTalentType === 'creator' && (
            <div className="flex items-center space-x-2">
              <Switch
                id="isFeature"
                {...register('featured')}
              />
              <Label htmlFor="isFeature">Feature this item</Label>
            </div>
          )}
          
          {/* Featured switch for other talent types */}
          {effectiveTalentType !== 'creator' && (
            <div className="flex items-center space-x-2">
              <Switch
                id="featured"
                {...register('featured')}
              />
              <Label htmlFor="featured">Feature this item</Label>
            </div>
          )}

          {/* Public switch for directors */}
          {effectiveTalentType === 'director' && (
            <div className="flex items-center space-x-2">
              <Switch
                id="isPublic"
                {...register('isPublic')}
                defaultChecked
              />
              <Label htmlFor="isPublic">Make this item public</Label>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add to Portfolio
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}