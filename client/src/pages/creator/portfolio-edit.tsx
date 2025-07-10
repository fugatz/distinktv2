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
import { useAuth } from '@/hooks/useAuth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import CreatorLayout from '@/components/creator/layout';
import { Loader2 } from 'lucide-react';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  contentUrl: z.string().url('Please enter a valid content URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  platform: z.enum(['instagram', 'tiktok', 'youtube', 'twitter', 'facebook', 'linkedin', 'other']),
  contentType: z.enum(['video', 'image', 'carousel', 'reel', 'story', 'post', 'article', 'other']),
  platformId: z.string().optional(),
  views: z.number().optional(),
  likes: z.number().optional(),
  comments: z.number().optional(),
  shares: z.number().optional(),
  publishedAt: z.string(),
  featured: z.boolean(),
  sponsored: z.boolean(),
  brandPartner: z.string().optional(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

const platformDisplayNames: Record<string, string> = {
  'instagram': 'Instagram',
  'tiktok': 'TikTok',
  'youtube': 'YouTube',
  'twitter': 'Twitter/X',
  'facebook': 'Facebook',
  'linkedin': 'LinkedIn',
  'other': 'Other'
};

const contentTypeDisplayNames: Record<string, string> = {
  'video': 'Video',
  'image': 'Image',
  'carousel': 'Carousel',
  'reel': 'Reel',
  'story': 'Story',
  'post': 'Post',
  'article': 'Article',
  'other': 'Other'
};

export default function CreatorPortfolioEdit() {
  const { user } = useAuth();
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  // Get creator profile
  const { data: creatorData } = useQuery({
    queryKey: [`/api/creators/user/${user?.id}`],
    enabled: !!user?.id && user.role === 'creator',
  });

  const creatorProfile = creatorData?.profile;

  // Get portfolio item
  const { data: portfolioItem, isLoading } = useQuery({
    queryKey: [`/api/creators/${creatorProfile?.id}/portfolio/${id}`],
    enabled: !!creatorProfile?.id && !!id,
  });

  const form = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      contentUrl: '',
      thumbnailUrl: '',
      platform: 'instagram',
      contentType: 'video',
      platformId: '',
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      publishedAt: new Date().toISOString().split('T')[0],
      featured: false,
      sponsored: false,
      brandPartner: '',
    },
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = form;

  // Update form when portfolio item loads
  useEffect(() => {
    if (portfolioItem) {
      reset({
        title: portfolioItem.title,
        description: portfolioItem.description || '',
        contentUrl: portfolioItem.platformUrl || '',
        thumbnailUrl: portfolioItem.thumbnailUrl || '',
        platform: portfolioItem.platform,
        contentType: portfolioItem.contentType,
        platformId: portfolioItem.platformId || '',
        views: portfolioItem.views || 0,
        likes: portfolioItem.likes || 0,
        comments: portfolioItem.comments || 0,
        shares: portfolioItem.shares || 0,
        publishedAt: portfolioItem.publishedAt ? 
          new Date(portfolioItem.publishedAt).toISOString().split('T')[0] : 
          new Date().toISOString().split('T')[0],
        featured: portfolioItem.featured,
        sponsored: portfolioItem.sponsored || false,
        brandPartner: portfolioItem.brandPartner || '',
      });
    }
  }, [portfolioItem, reset]);

  const updateMutation = useMutation({
    mutationFn: async (data: PortfolioItemFormData) => {
      return apiRequest(`/api/creators/${creatorProfile?.id}/portfolio/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Portfolio item updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`] });
      navigate('/creator/portfolio');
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
      <CreatorLayout>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </CreatorLayout>
    );
  }

  if (!portfolioItem) {
    return (
      <CreatorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Portfolio Item Not Found</h1>
          <Button onClick={() => navigate('/creator/portfolio')}>
            Back to Portfolio
          </Button>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout>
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

              <div>
                <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
                <Input
                  id="thumbnailUrl"
                  {...register('thumbnailUrl')}
                  placeholder="URL to thumbnail image"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="platform">Platform *</Label>
                  <Select
                    onValueChange={(value) => setValue('platform', value)}
                    defaultValue={portfolioItem.platform}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(platformDisplayNames).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="contentType">Content Type *</Label>
                  <Select
                    onValueChange={(value) => setValue('contentType', value)}
                    defaultValue={portfolioItem.contentType}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(contentTypeDisplayNames).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="views">Views</Label>
                  <Input
                    id="views"
                    type="number"
                    {...register('views', { valueAsNumber: true })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label htmlFor="likes">Likes</Label>
                  <Input
                    id="likes"
                    type="number"
                    {...register('likes', { valueAsNumber: true })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="comments">Comments</Label>
                  <Input
                    id="comments"
                    type="number"
                    {...register('comments', { valueAsNumber: true })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label htmlFor="shares">Shares</Label>
                  <Input
                    id="shares"
                    type="number"
                    {...register('shares', { valueAsNumber: true })}
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="publishedAt">Published Date</Label>
                <Input
                  id="publishedAt"
                  type="date"
                  {...register('publishedAt')}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="featured"
                    checked={watch('featured')}
                    onCheckedChange={(checked) => setValue('featured', checked)}
                  />
                  <Label htmlFor="featured">Featured</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="sponsored"
                    checked={watch('sponsored')}
                    onCheckedChange={(checked) => setValue('sponsored', checked)}
                  />
                  <Label htmlFor="sponsored">Sponsored Content</Label>
                </div>
              </div>

              {watch('sponsored') && (
                <div>
                  <Label htmlFor="brandPartner">Brand Partner</Label>
                  <Input
                    id="brandPartner"
                    {...register('brandPartner')}
                    placeholder="Brand name"
                  />
                </div>
              )}

              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/creator/portfolio')}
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
    </CreatorLayout>
  );
}