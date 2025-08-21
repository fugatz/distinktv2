import React, { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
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
import EditorLayout from '@/components/editor/layout';
import { Loader2, Upload, X } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  videoUrl: z.string().url('Please enter a valid video URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  category: z.enum(['commercial', 'music_video', 'feature', 'documentary', 'short_film', 'social_content', 'other']),
  clientName: z.string().optional(),
  year: z.number().min(1900).max(new Date().getFullYear()).optional(),
  software: z.array(z.string()).optional(),
  featured: z.boolean(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

export default function EditorPortfolioEdit() {
  const { user } = useAuth();
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [videoPreview, setVideoPreview] = useState<string>('');

  // Get editor profile
  const { data: editorData } = useQuery({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'editor',
  });

  const editorProfile = editorData?.profile;

  // Get portfolio item
  const { data: portfolioItem, isLoading } = useQuery({
    queryKey: [`/api/editors/${editorProfile?.id}/portfolio/${id}`],
    enabled: !!editorProfile?.id && !!id,
  });

  const form = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      videoUrl: '',
      thumbnailUrl: '',
      category: 'commercial',
      clientName: '',
      year: new Date().getFullYear(),
      software: [],
      featured: false,
    },
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = form;

  // Update form when portfolio item loads
  useEffect(() => {
    if (portfolioItem) {
      reset({
        title: portfolioItem.title,
        description: portfolioItem.description || '',
        videoUrl: portfolioItem.mediaUrls?.primary || '',
        thumbnailUrl: portfolioItem.thumbnailUrl || '',
        category: portfolioItem.category,
        clientName: portfolioItem.clientName || '',
        year: portfolioItem.year || new Date().getFullYear(),
        software: portfolioItem.software || [],
        featured: portfolioItem.featured,
      });
      setVideoPreview(portfolioItem.mediaUrls?.primary || '');
    }
  }, [portfolioItem, reset]);

  // Watch video URL for preview
  const videoUrl = watch('videoUrl');

  useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  // Handle file upload
  const handleVideoUpload = async (file: File) => {
    if (!editorProfile?.id) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error('Upload failed');

      const data = await response.json();
      setUploadedVideoUrl(data.url);
      setValue('videoUrl', data.url);
      setVideoPreview(data.url);
      toast({
        title: 'Success',
        description: 'Video uploaded successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to upload video',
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
      handleVideoUpload(file);
    }
  }, [editorProfile?.id]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/*': ['.mp4', '.mov', '.avi', '.mkv', '.webm']
    },
    maxSize: 500 * 1024 * 1024, // 500MB
    maxFiles: 1,
  });

  const removeVideo = () => {
    setUploadedFile(null);
    setUploadedVideoUrl('');
    setVideoPreview('');
    setValue('videoUrl', '');
  };

  const updateMutation = useMutation({
    mutationFn: async (data: PortfolioItemFormData) => {
      return apiRequest(`/api/editors/${editorProfile?.id}/portfolio/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Portfolio item updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      navigate('/editor/portfolio');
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
      <EditorLayout>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </EditorLayout>
    );
  }

  if (!portfolioItem) {
    return (
      <EditorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Portfolio Item Not Found</h1>
          <Button onClick={() => navigate('/editor/portfolio')}>
            Back to Portfolio
          </Button>
        </div>
      </EditorLayout>
    );
  }

  return (
    <EditorLayout>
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
                <Label>Video *</Label>
                
                {/* File Upload Area */}
                {!videoPreview && !uploadedVideoUrl && (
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
                      <p className="text-sm text-gray-600">Drop the video here...</p>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-600">Drag & drop a video here, or click to select</p>
                        <p className="text-xs text-gray-500 mt-2">MP4, MOV, AVI up to 500MB</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Video Preview */}
                {videoPreview && (
                  <div className="relative">
                    <div className="aspect-video bg-black rounded-lg overflow-hidden">
                      {videoPreview.includes('vimeo.com') || videoPreview.includes('youtube.com') ? (
                        <iframe
                          src={videoPreview.replace('watch?v=', 'embed/')}
                          className="w-full h-full"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={videoPreview}
                          className="w-full h-full object-cover"
                          controls
                        />
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={removeVideo}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {/* Upload Progress */}
                {isUploading && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <span className="ml-2 text-sm text-gray-600">Uploading video...</span>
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

                {/* Video URL Input */}
                <div>
                  <Label htmlFor="videoUrl">Video URL</Label>
                  <Input
                    id="videoUrl"
                    {...register('videoUrl')}
                    placeholder="https://vimeo.com/123456789, https://youtube.com/watch?v=..., or https://player.mave.io/..."
                    disabled={!!uploadedFile || isUploading}
                  />
                  {errors.videoUrl && !uploadedFile && (
                    <p className="text-sm text-red-500 mt-1">{errors.videoUrl.message}</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
                <Input
                  id="thumbnailUrl"
                  {...register('thumbnailUrl')}
                  placeholder="URL to thumbnail image"
                />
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
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="music_video">Music Video</SelectItem>
                    <SelectItem value="feature">Feature Film</SelectItem>
                    <SelectItem value="documentary">Documentary</SelectItem>
                    <SelectItem value="short_film">Short Film</SelectItem>
                    <SelectItem value="social_content">Social Content</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="clientName">Client</Label>
                <Input
                  id="clientName"
                  {...register('clientName')}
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
                  onClick={() => navigate('/editor/portfolio')}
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
    </EditorLayout>
  );
}