import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { queryClient } from '@/lib/queryClient';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().max(500).optional(),
  videoUrl: z.string().url('Please enter a valid video URL'),
  thumbnailUrl: z.string().url().optional().or(z.literal('')),
  category: z.string().min(1, 'Category is required'),
  isPublic: z.boolean(),
  featured: z.boolean(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

interface PortfolioItem {
  id: number;
  title: string;
  description?: string | null;
  videoUrl: string;
  thumbnailUrl?: string | null;
  category: string;
  displayOrder?: number | null;
  sortOrder?: number | null;
  isPublic?: boolean | null;
  featured?: boolean | null;
  directorId: number;
  createdAt: Date;
  updatedAt: Date;
}

interface EditPortfolioItemModalProps {
  item: PortfolioItem;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditPortfolioItemModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: EditPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [videoPreview, setVideoPreview] = React.useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: item.title,
      description: item.description || '',
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl || '',
      category: item.category,
      isPublic: item.isPublic,
      featured: item.featured,
    },
  });

  const videoUrl = watch('videoUrl');

  React.useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com') || videoUrl.includes('mave.io') || videoUrl.includes('video-dns.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  React.useEffect(() => {
    // Reset form when item changes
    reset({
      title: item.title,
      description: item.description || '',
      videoUrl: item.videoUrl,
      thumbnailUrl: item.thumbnailUrl || '',
      category: item.category,
      isPublic: item.isPublic,
      featured: item.featured,
    });
  }, [item, reset]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/directors/${item.directorId}/portfolio/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to update portfolio item');

      // Invalidate both private and public portfolio caches
      queryClient.invalidateQueries({ queryKey: [`/api/directors/${item.directorId}/portfolio`] });
      queryClient.invalidateQueries({ queryKey: [`/api/public/directors/${item.directorId}/portfolio`] });

      toast({
        title: "Success",
        description: "Portfolio item updated successfully",
      });
      onSuccess();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update portfolio item",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Portfolio Item</DialogTitle>
          <DialogDescription>
            Update your portfolio item details
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title')}
              placeholder="Enter project title"
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1">{errors.title.message}</p>
            )}
          </div>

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
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Brief description of the project"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="category">Category *</Label>
            <Select
              onValueChange={(value) => setValue('category', value)}
              value={watch('category')}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="music-video">Music Video</SelectItem>
                <SelectItem value="branded-content">Branded Content</SelectItem>
                <SelectItem value="documentary">Documentary</SelectItem>
                <SelectItem value="narrative">Narrative</SelectItem>
                <SelectItem value="experimental">Experimental</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="thumbnailUrl">Custom Thumbnail URL (optional)</Label>
            <Input
              id="thumbnailUrl"
              {...register('thumbnailUrl')}
              placeholder="Leave empty to use video thumbnail"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="isPublic">Make Public</Label>
              <Switch
                id="isPublic"
                checked={watch('isPublic')}
                onCheckedChange={(checked) => setValue('isPublic', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="featured">Mark as Featured</Label>
              <Switch
                id="featured"
                checked={watch('featured')}
                onCheckedChange={(checked) => setValue('featured', checked)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Update Item'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}