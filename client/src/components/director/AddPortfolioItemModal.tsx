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

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onItemAdded: (newItem: any) => void;
  directorId?: number;
}

export function AddPortfolioItemModal({
  isOpen,
  onClose,
  onItemAdded,
  directorId,
}: AddPortfolioItemModalProps) {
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
      isPublic: true,
      featured: false,
      category: 'commercial',
    },
  });

  const videoUrl = watch('videoUrl');

  React.useEffect(() => {
    if (videoUrl && (videoUrl.includes('vimeo.com') || videoUrl.includes('youtube.com') || videoUrl.includes('mave.io') || videoUrl.includes('video-dns.com'))) {
      setVideoPreview(videoUrl);
    }
  }, [videoUrl]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsLoading(true);
    try {
      if (!directorId) {
        throw new Error('Director ID is required');
      }
      
      const response = await fetch(`/api/directors/${directorId}/portfolio`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to add portfolio item');

      toast({
        title: "Success",
        description: "Portfolio item added successfully",
      });
      reset();
      onItemAdded(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add portfolio item",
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
          <DialogTitle>Add Portfolio Item</DialogTitle>
          <DialogDescription>
            Add a new video to your portfolio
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
              defaultValue="commercial"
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
              {isLoading ? 'Adding...' : 'Add Item'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}