import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Plus,
  X,
  Upload,
  Link,
  Star,
  DollarSign,
  Tag,
  Hash,
  Calendar,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const portfolioItemSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  description: z.string().max(500, 'Description must be less than 500 characters').optional(),
  contentUrl: z.string().min(1, 'Content URL is required').refine(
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
    { message: 'Must be a valid URL or uploaded file' }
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
    { message: 'Must be a valid URL or uploaded file' }
  ).optional().or(z.literal('')),
  platform: z.enum(['tiktok', 'instagram', 'youtube', 'vimeo', 'twitter', 'linkedin', 'facebook']),
  contentType: z.enum(['sponsored', 'organic', 'campaign', 'ugc']),
  format: z.enum(['video', 'image', 'carousel', 'story', 'reel', 'short']),
  brandName: z.string().optional(),
  featured: z.boolean().default(false),
  publishedAt: z.string(),
  views: z.number().min(0).optional(),
  likes: z.number().min(0).optional(),
  comments: z.number().min(0).optional(),
  shares: z.number().min(0).optional(),
  contentCategories: z.array(z.string()).optional(),
  hashtags: z.array(z.string()).optional(),
  campaign: z.string().optional(),
  collaborationType: z.enum(['sponsored', 'gifted', 'partnership']).optional(),
  collaborationFee: z.number().min(0).optional(),
  deliverables: z.array(z.string()).optional(),
});

type PortfolioItemFormData = z.infer<typeof portfolioItemSchema>;

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  contentUrl: string;
  thumbnailUrl?: string;
  platform: string;
  contentType: string;
  format: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagementRate: string;
  brandName?: string;
  featured: boolean;
  publishedAt: string;
  contentCategories?: string[];
  hashtags?: string[];
  campaign?: string;
}

interface AddPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: PortfolioItem | null;
  onSuccess: () => void;
}

const CONTENT_CATEGORIES = [
  'Beauty & Skincare',
  'Fashion & Style',
  'Lifestyle',
  'Technology',
  'Gaming',
  'Food & Beverage',
  'Travel',
  'Fitness & Health',
  'Comedy & Entertainment',
  'Education',
  'Finance',
  'Parenting',
  'Pets',
  'Home & DIY',
  'Art & Design',
  'Music',
  'Books & Literature',
  'Business',
  'Automotive',
  'Sports'
];

export function AddPortfolioItemModal({
  isOpen,
  onClose,
  editingItem,
  onSuccess
}: AddPortfolioItemModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [newCategory, setNewCategory] = React.useState('');
  const [newHashtag, setNewHashtag] = React.useState('');
  const [newDeliverable, setNewDeliverable] = React.useState('');

  const form = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
    defaultValues: {
      title: '',
      description: '',
      contentUrl: '',
      thumbnailUrl: '',
      platform: 'instagram',
      contentType: 'organic',
      format: 'video',
      brandName: '',
      featured: false,
      publishedAt: new Date().toISOString().split('T')[0],
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      contentCategories: [],
      hashtags: [],
      deliverables: [],
    },
  });

  React.useEffect(() => {
    if (editingItem) {
      form.reset({
        title: editingItem.title,
        description: editingItem.description || '',
        contentUrl: editingItem.contentUrl,
        thumbnailUrl: editingItem.thumbnailUrl || '',
        platform: editingItem.platform as any,
        contentType: editingItem.contentType as any,
        format: editingItem.format as any,
        brandName: editingItem.brandName || '',
        featured: editingItem.featured,
        publishedAt: editingItem.publishedAt,
        views: editingItem.views,
        likes: editingItem.likes,
        comments: editingItem.comments,
        shares: editingItem.shares,
        contentCategories: editingItem.contentCategories || [],
        hashtags: editingItem.hashtags || [],
      });
    } else {
      form.reset({
        title: '',
        description: '',
        contentUrl: '',
        thumbnailUrl: '',
        platform: 'instagram',
        contentType: 'organic',
        format: 'video',
        brandName: '',
        featured: false,
        publishedAt: new Date().toISOString().split('T')[0],
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        contentCategories: [],
        hashtags: [],
        deliverables: [],
      });
    }
  }, [editingItem, form]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    setIsSubmitting(true);
    try {
      const url = editingItem 
        ? `/api/creators/portfolio/${editingItem.id}`
        : '/api/creators/portfolio';
      
      const method = editingItem ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast({
          title: editingItem ? 'Portfolio item updated' : 'Portfolio item added',
          description: 'Your portfolio has been updated successfully.',
        });
        onSuccess();
      } else {
        const error = await response.json();
        throw new Error(error.message || 'Failed to save portfolio item');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Something went wrong',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addCategory = () => {
    if (newCategory && !form.getValues('contentCategories')?.includes(newCategory)) {
      const currentCategories = form.getValues('contentCategories') || [];
      form.setValue('contentCategories', [...currentCategories, newCategory]);
      setNewCategory('');
    }
  };

  const removeCategory = (category: string) => {
    const currentCategories = form.getValues('contentCategories') || [];
    form.setValue('contentCategories', currentCategories.filter(c => c !== category));
  };

  const addHashtag = () => {
    if (newHashtag && !form.getValues('hashtags')?.includes(newHashtag)) {
      const currentHashtags = form.getValues('hashtags') || [];
      form.setValue('hashtags', [...currentHashtags, newHashtag]);
      setNewHashtag('');
    }
  };

  const removeHashtag = (hashtag: string) => {
    const currentHashtags = form.getValues('hashtags') || [];
    form.setValue('hashtags', currentHashtags.filter(h => h !== hashtag));
  };

  const addDeliverable = () => {
    if (newDeliverable && !form.getValues('deliverables')?.includes(newDeliverable)) {
      const currentDeliverables = form.getValues('deliverables') || [];
      form.setValue('deliverables', [...currentDeliverables, newDeliverable]);
      setNewDeliverable('');
    }
  };

  const removeDeliverable = (deliverable: string) => {
    const currentDeliverables = form.getValues('deliverables') || [];
    form.setValue('deliverables', currentDeliverables.filter(d => d !== deliverable));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? 'Edit Portfolio Item' : 'Add Portfolio Item'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Basic Information */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Title */}
                  <div>
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      {...form.register('title')}
                      placeholder="Give your content a descriptive title"
                    />
                    {form.formState.errors.title && (
                      <p className="text-sm text-red-500 mt-1">
                        {form.formState.errors.title.message}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      {...form.register('description')}
                      placeholder="Describe the content, concept, or story behind this piece"
                      rows={3}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {form.watch('description')?.length || 0}/500 characters
                    </p>
                  </div>

                  {/* URLs */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="contentUrl">Content URL *</Label>
                      <Input
                        id="contentUrl"
                        {...form.register('contentUrl')}
                        placeholder="https://..."
                      />
                      {form.formState.errors.contentUrl && (
                        <p className="text-sm text-red-500 mt-1">
                          {form.formState.errors.contentUrl.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="thumbnailUrl">Thumbnail URL</Label>
                      <Input
                        id="thumbnailUrl"
                        {...form.register('thumbnailUrl')}
                        placeholder="https://... (optional)"
                      />
                    </div>
                  </div>

                  {/* Platform & Type */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="platform">Platform *</Label>
                      <Select
                        value={form.watch('platform')}
                        onValueChange={(value) => form.setValue('platform', value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="tiktok">TikTok</SelectItem>
                          <SelectItem value="instagram">Instagram</SelectItem>
                          <SelectItem value="youtube">YouTube</SelectItem>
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
                        value={form.watch('contentType')}
                        onValueChange={(value) => form.setValue('contentType', value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="organic">Organic</SelectItem>
                          <SelectItem value="sponsored">Sponsored</SelectItem>
                          <SelectItem value="campaign">Campaign</SelectItem>
                          <SelectItem value="ugc">UGC</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Format & Published Date */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="format">Format *</Label>
                      <Select
                        value={form.watch('format')}
                        onValueChange={(value) => form.setValue('format', value as any)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="video">Video</SelectItem>
                          <SelectItem value="image">Image</SelectItem>
                          <SelectItem value="carousel">Carousel</SelectItem>
                          <SelectItem value="story">Story</SelectItem>
                          <SelectItem value="reel">Reel</SelectItem>
                          <SelectItem value="short">Short</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="publishedAt">Published Date *</Label>
                      <Input
                        id="publishedAt"
                        type="date"
                        {...form.register('publishedAt')}
                      />
                    </div>
                  </div>

                  {/* Brand & Featured */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="brandName">Brand Name</Label>
                      <Input
                        id="brandName"
                        {...form.register('brandName')}
                        placeholder="Brand you collaborated with (if any)"
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="featured"
                        checked={form.watch('featured')}
                        onCheckedChange={(checked) => form.setValue('featured', !!checked)}
                      />
                      <Label htmlFor="featured" className="flex items-center">
                        <Star className="h-4 w-4 mr-1" />
                        Featured item (highlight in portfolio)
                      </Label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Performance & Categories */}
            <div className="space-y-4">
              {/* Performance Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <BarChart3 className="h-5 w-5 mr-2" />
                    Performance Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="views">Views</Label>
                      <Input
                        id="views"
                        type="number"
                        {...form.register('views', { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="likes">Likes</Label>
                      <Input
                        id="likes"
                        type="number"
                        {...form.register('likes', { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="comments">Comments</Label>
                      <Input
                        id="comments"
                        type="number"
                        {...form.register('comments', { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="shares">Shares</Label>
                      <Input
                        id="shares"
                        type="number"
                        {...form.register('shares', { valueAsNumber: true })}
                        placeholder="0"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Categories */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Tag className="h-5 w-5 mr-2" />
                    Categories
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Select value={newCategory} onValueChange={setNewCategory}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CONTENT_CATEGORIES
                          .filter(cat => !form.watch('contentCategories')?.includes(cat))
                          .map(category => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" onClick={addCategory} size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {form.watch('contentCategories')?.map(category => (
                      <Badge key={category} variant="secondary" className="flex items-center gap-1">
                        {category}
                        <X
                          className="h-3 w-3 cursor-pointer"
                          onClick={() => removeCategory(category)}
                        />
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Hashtags */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Hash className="h-5 w-5 mr-2" />
                    Hashtags
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={newHashtag}
                      onChange={(e) => setNewHashtag(e.target.value)}
                      placeholder="Enter hashtag (without #)"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addHashtag();
                        }
                      }}
                    />
                    <Button type="button" onClick={addHashtag} size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {form.watch('hashtags')?.map(hashtag => (
                      <Badge key={hashtag} variant="outline" className="flex items-center gap-1">
                        #{hashtag}
                        <X
                          className="h-3 w-3 cursor-pointer"
                          onClick={() => removeHashtag(hashtag)}
                        />
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Collaboration Details (if sponsored) */}
              {form.watch('contentType') === 'sponsored' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <DollarSign className="h-5 w-5 mr-2" />
                      Collaboration Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="collaborationType">Type</Label>
                        <Select
                          value={form.watch('collaborationType') || ''}
                          onValueChange={(value) => form.setValue('collaborationType', value as any)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sponsored">Sponsored</SelectItem>
                            <SelectItem value="gifted">Gifted</SelectItem>
                            <SelectItem value="partnership">Partnership</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="collaborationFee">Fee ($)</Label>
                        <Input
                          id="collaborationFee"
                          type="number"
                          {...form.register('collaborationFee', { valueAsNumber: true })}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Deliverables</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          value={newDeliverable}
                          onChange={(e) => setNewDeliverable(e.target.value)}
                          placeholder="e.g., 1 Instagram post, 2 stories"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addDeliverable();
                            }
                          }}
                        />
                        <Button type="button" onClick={addDeliverable} size="sm">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-1 mt-2">
                        {form.watch('deliverables')?.map(deliverable => (
                          <div key={deliverable} className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded">
                            <span>{deliverable}</span>
                            <X
                              className="h-4 w-4 cursor-pointer text-gray-500"
                              onClick={() => removeDeliverable(deliverable)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <Separator />

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editingItem ? 'Update Item' : 'Add Item'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}