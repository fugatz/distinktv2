import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { 
  BarChart3,
  TrendingUp,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Filter,
  Grid3X3,
  List,
  Star,
  Calendar,
  Target,
  Plus,
  Edit2,
  Trash2,
  GripVertical,
  ExternalLink,
  Tag
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import CreatorLayout from '@/components/creator/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import TikTokPortfolioCard from '@/components/portfolio/TikTokPortfolioCard';
import PlatformContentSelector from '@/components/portfolio/PlatformContentSelector';
import { SiInstagram, SiYoutube, SiTiktok, SiTwitter, SiFacebook, SiLinkedin, SiVimeo, SiSnapchat } from 'react-icons/si';
import { CONTENT_NICHES } from '@/types/questionnaire';

interface PortfolioStats {
  totalItems: number;
  totalViews: number;
  totalEngagement: number;
  avgEngagementRate: number;
  featuredItems: number;
  sponsoredContent: number;
  topPerformingPlatform: string;
}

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
  contentTags?: string[];
  hashtags?: string[];
  campaign?: string;
  displayOrder: number;
}

interface PlatformData {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

// Tag Edit Modal Component
function TagEditModal({
  item,
  isOpen,
  onClose,
  onSave
}: {
  item: PortfolioItem;
  isOpen: boolean;
  onClose: () => void;
  onSave: (itemId: number, tags: string[]) => void;
}) {
  const [selectedTags, setSelectedTags] = useState<string[]>(item.contentTags || []);

  const handleToggleTag = (tagId: string) => {
    setSelectedTags(prev => 
      prev.includes(tagId) 
        ? prev.filter(t => t !== tagId)
        : [...prev, tagId]
    );
  };

  const handleSave = () => {
    onSave(item.id, selectedTags);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Content Tags</DialogTitle>
          <DialogDescription>
            Select niche tags that describe this content. These help clients find your work.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-3">
            {CONTENT_NICHES.map((niche) => (
              <div key={niche.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`tag-${niche.id}`}
                  checked={selectedTags.includes(niche.id)}
                  onCheckedChange={() => handleToggleTag(niche.id)}
                  data-testid={`checkbox-tag-${niche.id}`}
                />
                <Label
                  htmlFor={`tag-${niche.id}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {niche.label}
                </Label>
              </div>
            ))}
          </div>

          {selectedTags.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Selected tags ({selectedTags.length}):
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedTags.map(tagId => {
                  const niche = CONTENT_NICHES.find(n => n.id === tagId);
                  return (
                    <Badge key={tagId} variant="secondary">
                      {niche?.label}
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} data-testid="button-cancel-tags">
            Cancel
          </Button>
          <Button onClick={handleSave} data-testid="button-save-tags">
            Save Tags
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Sortable Platform Component
function SortablePlatform({ platform }: { platform: PlatformData }) {
  const { 
    attributes, 
    listeners, 
    setNodeRef, 
    transform, 
    transition,
    isDragging 
  } = useSortable({ id: platform.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const Icon = platform.icon;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 transition-all ${isDragging ? 'shadow-2xl z-50' : 'shadow-sm'}`}
      data-testid={`platform-item-${platform.id}`}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
      >
        <GripVertical className="h-5 w-5 text-gray-400" />
      </div>
      <div className={`p-2 rounded-lg ${platform.color}`}>
        <Icon className="h-5 w-5 text-white" />
      </div>
      <span className="font-medium text-gray-900 dark:text-white">{platform.name}</span>
    </div>
  );
}

// Sortable Portfolio Item Component
function SortablePortfolioItem({ 
  item, 
  creatorId, 
  onDelete,
  onToggleFeatured,
  onEditTags
}: { 
  item: PortfolioItem; 
  creatorId: number;
  onDelete: (id: number) => void;
  onToggleFeatured: (id: number, featured: boolean) => void;
  onEditTags: (item: PortfolioItem) => void;
}) {
  const { 
    attributes, 
    listeners, 
    setNodeRef, 
    transform, 
    transition,
    isDragging 
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      'tiktok': 'bg-black text-white',
      'instagram': 'bg-gradient-to-br from-purple-600 to-pink-600 text-white',
      'youtube': 'bg-red-600 text-white',
      'twitter': 'bg-blue-500 text-white',
      'linkedin': 'bg-blue-700 text-white',
      'facebook': 'bg-blue-600 text-white',
    };
    return colors[platform.toLowerCase()] || 'bg-gray-600 text-white';
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative group bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 ${isDragging ? 'shadow-2xl z-50' : ''}`}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-2 left-2 p-1 rounded cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-white/90 dark:bg-gray-800/90 hover:bg-white dark:hover:bg-gray-700"
      >
        <GripVertical className="h-4 w-4 text-gray-600 dark:text-gray-300" />
      </div>

      {/* Featured Star */}
      {item.featured && (
        <div className="absolute top-2 right-2 z-10">
          <Star className="h-5 w-5 text-yellow-500 fill-current" />
        </div>
      )}

      {/* Content */}
      <div className={`relative overflow-hidden rounded-t-lg ${
        // Social platforms (TikTok, Instagram) use vertical 9:16 aspect ratio
        ['tiktok', 'instagram', 'snapchat'].includes(item.platform.toLowerCase())
          ? 'aspect-[9/16]'
          : 'aspect-[16/9]'
      }`}>
        {item.thumbnailUrl ? (
          <img 
            src={item.thumbnailUrl} 
            alt={item.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <div className="text-sm font-medium">{item.platform}</div>
              <div className="text-xs">{item.contentType}</div>
            </div>
          </div>
        )}
        
        {/* Platform Badge */}
        <div className="absolute top-3 left-3">
          <Badge className={`${getPlatformColor(item.platform)} text-xs`}>
            {item.platform}
          </Badge>
        </div>
      </div>

      {/* Details */}
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-2 line-clamp-2">{item.title}</h3>
        
        {item.description && (
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-2">
            {item.description}
          </p>
        )}
        
        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-300 mb-3">
          <div className="flex items-center gap-1">
            <Eye className="h-4 w-4" />
            {formatNumber(item.views)}
          </div>
          <div className="flex items-center gap-1">
            <Heart className="h-4 w-4" />
            {formatNumber(item.likes)}
          </div>
          <div className="flex items-center gap-1">
            <MessageCircle className="h-4 w-4" />
            {formatNumber(item.comments)}
          </div>
          <div className="flex items-center gap-1">
            <Share2 className="h-4 w-4" />
            {formatNumber(item.shares)}
          </div>
        </div>

        {/* Content Tags */}
        {item.contentTags && item.contentTags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {item.contentTags.map(tagId => {
              const niche = CONTENT_NICHES.find(n => n.id === tagId);
              return niche ? (
                <Badge key={tagId} variant="secondary" className="text-xs">
                  {niche.label}
                </Badge>
              ) : null;
            })}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(item.contentUrl, '_blank', 'noopener,noreferrer')}
              data-testid={`button-view-${item.id}`}
            >
              <ExternalLink className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditTags(item)}
              title="Edit tags"
              data-testid={`button-edit-tags-${item.id}`}
            >
              <Tag className="h-4 w-4" />
            </Button>
            <Button
              variant={item.featured ? 'default' : 'outline'}
              size="sm"
              onClick={() => onToggleFeatured(item.id, !item.featured)}
              title={item.featured ? 'Remove from featured' : 'Make featured'}
              data-testid={`button-feature-${item.id}`}
            >
              <Star className={cn("h-4 w-4", item.featured && "fill-yellow-500 text-yellow-500")} />
            </Button>
          </div>
          
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onDelete(item.id)}
            data-testid={`button-delete-${item.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CreatorPortfolio() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [sortBy, setSortBy] = useState('newest');
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sortedItems, setSortedItems] = useState<PortfolioItem[]>([]);
  const [editingTagsItem, setEditingTagsItem] = useState<PortfolioItem | null>(null);
  const [platformOrder, setPlatformOrder] = useState<PlatformData[]>([]);

  // Platform data with icons and colors
  const AVAILABLE_PLATFORMS: Record<string, PlatformData> = {
    'tiktok': { id: 'tiktok', name: 'TikTok', icon: SiTiktok, color: 'bg-black' },
    'youtube': { id: 'youtube', name: 'YouTube', icon: SiYoutube, color: 'bg-red-600' },
    'instagram': { id: 'instagram', name: 'Instagram', icon: SiInstagram, color: 'bg-gradient-to-br from-purple-600 to-pink-600' },
    'vimeo': { id: 'vimeo', name: 'Vimeo', icon: SiVimeo, color: 'bg-blue-500' },
    'twitter': { id: 'twitter', name: 'Twitter', icon: SiTwitter, color: 'bg-blue-400' },
    'facebook': { id: 'facebook', name: 'Facebook', icon: SiFacebook, color: 'bg-blue-600' },
    'linkedin': { id: 'linkedin', name: 'LinkedIn', icon: SiLinkedin, color: 'bg-blue-700' },
    'snapchat': { id: 'snapchat', name: 'Snapchat', icon: SiSnapchat, color: 'bg-yellow-400' },
  };

  // Get creator profile
  const { data: creatorProfile } = useQuery<{id: number; platformOrder?: string[] | null; [key: string]: any}>({
    queryKey: ["/api/creator/profile/current"],
    enabled: !!user?.id && user.role === 'creator',
  });

  const { data: portfolioResponse, isLoading, refetch } = useQuery<{portfolioItems: PortfolioItem[]}>({
    queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`],
    enabled: !!creatorProfile?.id,
  });

  // Extract portfolio items from response  
  const portfolioItems: PortfolioItem[] = Array.isArray(portfolioResponse) ? portfolioResponse : 
                         Array.isArray(portfolioResponse?.portfolioItems) ? portfolioResponse.portfolioItems : 
                         [];

  // Update sorted items when portfolio items change
  React.useEffect(() => {
    if (portfolioItems.length > 0) {
      setSortedItems([...portfolioItems].sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)));
    }
  }, [portfolioItems]);

  // Initialize platform order from creator profile and portfolio items
  React.useEffect(() => {
    if (portfolioItems.length === 0) return;

    // Get unique platforms from portfolio items
    const uniquePlatforms = Array.from(new Set(portfolioItems.map(item => item.platform.toLowerCase())));
    
    // If creator has saved platform order, use it
    if (creatorProfile?.platformOrder && Array.isArray(creatorProfile.platformOrder)) {
      const orderedPlatforms = creatorProfile.platformOrder
        .filter(platformId => uniquePlatforms.includes(platformId.toLowerCase()))
        .map(platformId => AVAILABLE_PLATFORMS[platformId.toLowerCase()])
        .filter(Boolean);
      
      // Add any platforms not in saved order
      const remainingPlatforms = uniquePlatforms
        .filter(platform => !creatorProfile.platformOrder?.map(p => p.toLowerCase()).includes(platform))
        .map(platformId => AVAILABLE_PLATFORMS[platformId])
        .filter(Boolean);
      
      setPlatformOrder([...orderedPlatforms, ...remainingPlatforms]);
    } else {
      // No saved order, use default order based on portfolio items
      const defaultOrder = uniquePlatforms
        .map(platformId => AVAILABLE_PLATFORMS[platformId])
        .filter(Boolean);
      setPlatformOrder(defaultOrder);
    }
  }, [portfolioItems, creatorProfile?.platformOrder]);

  // Sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: async (items: { id: number; displayOrder: number }[]) => {
      if (!creatorProfile?.id) throw new Error('No creator profile');
      return apiRequest('POST', `/api/creators/${creatorProfile.id}/portfolio/reorder`, {
        items
      });
    },
    onSuccess: () => {
      if (creatorProfile?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile.id}/portfolio`] });
      }
      toast({
        title: 'Success',
        description: 'Portfolio order updated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update portfolio order',
        variant: 'destructive',
      });
    },
  });

  // Toggle featured mutation
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ itemId, featured }: { itemId: number; featured: boolean }) => {
      if (!creatorProfile?.id) throw new Error('No creator profile');
      return apiRequest('PATCH', `/api/creators/${creatorProfile.id}/portfolio/${itemId}/featured`, {
        featured
      });
    },
    onSuccess: () => {
      if (creatorProfile?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile.id}/portfolio`] });
      }
      toast({
        title: 'Success', 
        description: 'Portfolio item updated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update portfolio item',
        variant: 'destructive',
      });
    },
  });

  // Update tags mutation
  const updateTagsMutation = useMutation({
    mutationFn: async ({ itemId, contentTags }: { itemId: number; contentTags: string[] }) => {
      if (!creatorProfile?.id) throw new Error('No creator profile');
      return apiRequest('PATCH', `/api/creators/${creatorProfile.id}/portfolio/${itemId}`, {
        contentTags
      });
    },
    onSuccess: () => {
      if (creatorProfile?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile.id}/portfolio`] });
      }
      toast({
        title: 'Success',
        description: 'Tags updated successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update tags',
        variant: 'destructive',
      });
    },
  });

  // Platform order mutation
  const platformOrderMutation = useMutation({
    mutationFn: async (platformOrder: string[]) => {
      if (!creatorProfile?.id) throw new Error('No creator profile');
      return apiRequest('PATCH', `/api/creators/${creatorProfile.id}/platform-order`, {
        platformOrder
      });
    },
    onSuccess: () => {
      if (creatorProfile?.id) {
        queryClient.invalidateQueries({ queryKey: ["/api/creator/profile/current"] });
      }
      toast({
        title: 'Success',
        description: 'Platform order saved',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to save platform order',
        variant: 'destructive',
      });
    },
  });

  // Handle drag end for portfolio items
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id && over) {
      setSortedItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Update display order for all items
        const reorderedItems = newItems.map((item, index) => ({
          id: item.id,
          displayOrder: index
        }));
        
        // Send reorder request
        reorderMutation.mutate(reorderedItems);
        
        return newItems.map((item, index) => ({
          ...item,
          displayOrder: index
        }));
      });
    }
  };

  // Handle drag end for platform order
  const handlePlatformDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id && over) {
      setPlatformOrder((platforms) => {
        const oldIndex = platforms.findIndex((p) => p.id === active.id);
        const newIndex = platforms.findIndex((p) => p.id === over.id);
        
        const newPlatforms = arrayMove(platforms, oldIndex, newIndex);
        
        // Save the new platform order
        platformOrderMutation.mutate(newPlatforms.map(p => p.id));
        
        return newPlatforms;
      });
    }
  };

  const handleEditTags = (item: PortfolioItem) => {
    setEditingTagsItem(item);
  };

  const handleSaveTags = (itemId: number, tags: string[]) => {
    updateTagsMutation.mutate({ itemId, contentTags: tags });
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      await apiRequest('DELETE', `/api/creators/${creatorProfile?.id}/portfolio/${itemId}`);
      toast({
        title: 'Success',
        description: 'Portfolio item deleted successfully',
      });
      refetch();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete portfolio item',
        variant: 'destructive',
      });
    }
  };

  const handleToggleFeatured = (itemId: number, featured: boolean) => {
    toggleFeaturedMutation.mutate({ itemId, featured });
  };

  const { data: statsData } = useQuery({
    queryKey: ['/api/creators/portfolio/stats'],
    queryFn: () => apiRequest('GET', '/api/creators/portfolio/stats')
  });

  // Use sortedItems for display
  const displayItems = sortedItems.length > 0 ? sortedItems : portfolioItems;
  const stats: PortfolioStats = statsData || {
    totalItems: 0,
    totalViews: 0,
    totalEngagement: 0,
    avgEngagementRate: 0,
    featuredItems: 0,
    sponsoredContent: 0,
    topPerformingPlatform: 'N/A'
  };

  const formatNumber = (num: number | undefined | null): string => {
    if (!num || isNaN(num)) return '0';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const filteredItems = displayItems.filter(item => {
    if (filterPlatform !== 'all' && item.platform !== filterPlatform) return false;
    if (filterType !== 'all' && item.contentType !== filterType) return false;
    return true;
  });

  const finalSortedItems = [...filteredItems].sort((a, b) => {
    // Always respect display order first for drag-and-drop
    if (sortBy === 'custom' || sortBy === 'newest') {
      return (a.displayOrder || 0) - (b.displayOrder || 0);
    }
    
    switch (sortBy) {
      case 'oldest':
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      case 'most_viewed':
        return b.views - a.views;
      case 'most_engaged':
        return parseFloat(b.engagementRate) - parseFloat(a.engagementRate);
      case 'featured_first':
        return b.featured ? 1 : -1;
      default:
        return (a.displayOrder || 0) - (b.displayOrder || 0);
    }
  });

  if (isLoading) {
    return (
      <CreatorLayout title="Portfolio">
        <div className="max-w-7xl mx-auto p-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-64 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout title="Portfolio">
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Portfolio</h1>
          <p className="text-gray-600 mt-1">
            Showcase your best content and track performance
          </p>
        </div>
      </div>

      {/* Portfolio Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Items</p>
                <p className="text-2xl font-bold">{stats.totalItems}</p>
              </div>
              <Grid3X3 className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Views</p>
                <p className="text-2xl font-bold">{formatNumber(stats.totalViews)}</p>
              </div>
              <Eye className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg. Engagement</p>
                <p className="text-2xl font-bold">{stats.avgEngagementRate.toFixed(1)}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Featured Items</p>
                <p className="text-2xl font-bold">{stats.featuredItems}</p>
              </div>
              <Star className="h-8 w-8 text-gray-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Content */}
      <Tabs defaultValue="portfolio" className="space-y-6">
        <TabsList>
          <TabsTrigger value="portfolio" data-testid="tab-portfolio">My Portfolio</TabsTrigger>
          <TabsTrigger value="content-selector" data-testid="tab-content-selector">Add Content</TabsTrigger>
          <TabsTrigger value="platform-order" data-testid="tab-platform-order">Platform Order</TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-analytics">Analytics</TabsTrigger>
          <TabsTrigger value="performance" data-testid="tab-performance">Performance</TabsTrigger>
          <TabsTrigger value="integrations" data-testid="tab-integrations">Integrations</TabsTrigger>
        </TabsList>

        <TabsContent value="portfolio" className="space-y-6">
          {/* Filters and Controls */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Button onClick={() => setIsAddModalOpen(true)} className="bg-primary hover:bg-primary/90">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Filters:</span>
                  </div>
                  
                  <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Platforms</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="twitter">Twitter</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="organic">Organic</SelectItem>
                      <SelectItem value="sponsored">Sponsored</SelectItem>
                      <SelectItem value="campaign">Campaign</SelectItem>
                      <SelectItem value="ugc">UGC</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Custom Order</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="most_viewed">Most Viewed</SelectItem>
                      <SelectItem value="most_engaged">Most Engaged</SelectItem>
                      <SelectItem value="featured_first">Featured First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio Grid with Drag and Drop */}
          {finalSortedItems.length > 0 ? (
            <DndContext 
              sensors={sensors} 
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={finalSortedItems.map(item => item.id)} strategy={rectSortingStrategy}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {finalSortedItems.map((item) => (
                    <SortablePortfolioItem
                      key={item.id}
                      item={item}
                      creatorId={creatorProfile?.id || 0}
                      onDelete={handleDeleteItem}
                      onToggleFeatured={handleToggleFeatured}
                      onEditTags={handleEditTags}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <div className="text-gray-500 mb-4">
                  <Target className="h-12 w-12 mx-auto mb-2" />
                  <h3 className="text-lg font-semibold mb-1">No Portfolio Items Yet</h3>
                  <p className="text-sm">Start building your portfolio by adding your best content</p>
                </div>
                <Button onClick={() => setIsAddModalOpen(true)} className="mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Item
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="content-selector" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Add Content from Platforms</CardTitle>
              <CardDescription>
                Select videos and posts from your connected platforms to add to your portfolio
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PlatformContentSelector />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="platform-order" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Platform Display Order</CardTitle>
              <CardDescription>
                Drag and drop to set the order platforms appear in your public portfolio. This helps you highlight your preferred platforms (e.g., TikTok over YouTube).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {platformOrder.length > 0 ? (
                <DndContext 
                  sensors={sensors} 
                  collisionDetection={closestCenter}
                  onDragEnd={handlePlatformDragEnd}
                >
                  <SortableContext items={platformOrder.map(p => p.id)}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {platformOrder.map((platform) => (
                        <SortablePlatform key={platform.id} platform={platform} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <p className="text-sm">Add portfolio items first to set platform display order</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Platform Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Platform Performance</CardTitle>
                <CardDescription>
                  Content performance across different platforms
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['TikTok', 'Instagram', 'YouTube', 'Twitter'].map((platform) => {
                    const platformItems = portfolioItems.filter(item => 
                      item.platform.toLowerCase() === platform.toLowerCase()
                    );
                    const avgEngagement = platformItems.length > 0 
                      ? platformItems.reduce((sum, item) => sum + parseFloat(item.engagementRate), 0) / platformItems.length
                      : 0;
                    
                    return (
                      <div key={platform} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{platform}</p>
                          <p className="text-sm text-gray-600">{platformItems.length} items</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{avgEngagement.toFixed(1)}%</p>
                          <p className="text-xs text-gray-500">avg engagement</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Content Types */}
            <Card>
              <CardHeader>
                <CardTitle>Content Type Distribution</CardTitle>
                <CardDescription>
                  Breakdown of your content by type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['sponsored', 'organic', 'campaign', 'ugc'].map((type) => {
                    const typeItems = portfolioItems.filter(item => item.contentType === type);
                    const percentage = portfolioItems.length > 0 
                      ? (typeItems.length / portfolioItems.length) * 100 
                      : 0;
                    
                    return (
                      <div key={type} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="capitalize font-medium">{type}</span>
                          <span className="text-sm text-gray-600">
                            {typeItems.length} ({percentage.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          {/* Top Performing Content */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Content</CardTitle>
              <CardDescription>
                Your highest performing portfolio items
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sortedItems
                  .sort((a, b) => parseFloat(b.engagementRate) - parseFloat(a.engagementRate))
                  .slice(0, 5)
                  .map((item, index) => (
                    <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-blue-600">#{index + 1}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{item.title}</p>
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <span className="capitalize">{item.platform}</span>
                          <span>•</span>
                          <span>{formatNumber(item.views)} views</span>
                          <span>•</span>
                          <span>{parseFloat(item.engagementRate).toFixed(1)}% engagement</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {item.contentType}
                        </Badge>
                        {item.featured && (
                          <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="integrations" className="space-y-6">
          {/* Help Text */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Plus className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Connect Your Platforms</h3>
                  <p className="text-sm text-muted-foreground">Authorize with your social platforms to automatically sync content to your portfolio</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                After connecting, visit the <strong>"Add Content"</strong> tab to browse and select which videos to showcase in your portfolio.
              </p>
            </CardContent>
          </Card>

          {/* TikTok Integration */}
          <TikTokPortfolioCard />

          {/* YouTube Integration - Now Active! */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-600 rounded-lg">
                  <SiYoutube className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle>YouTube</CardTitle>
                  <CardDescription>Connect YouTube to sync your channel videos</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Connect your YouTube account to automatically import your videos with views, likes, and engagement metrics. You can then curate which videos appear in your portfolio.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>How to connect:</strong> Click "Setup" in the Replit integrations panel, authorize with Google, then use the "Add Content" tab to sync and select your videos.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Instagram Placeholder */}
          <Card className="opacity-60">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500 rounded-lg">
                  <SiInstagram className="h-5 w-5 text-white" />
                </div>
                <div>
                  <CardTitle>Instagram (Coming Soon)</CardTitle>
                  <CardDescription>Connect Instagram to display Reels and profile metrics</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Instagram integration will allow you to showcase your Reels, Stories highlights, and engagement metrics directly on your portfolio.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>

    {/* Add Portfolio Item Modal */}
    <AddPortfolioItemModal
      isOpen={isAddModalOpen}
      onClose={() => setIsAddModalOpen(false)}
      onSuccess={() => {
        setIsAddModalOpen(false);
        refetch();
        toast({
          title: "Success",
          description: "Portfolio item added successfully",
        });
      }}
      talentType="creator"
      talentId={creatorProfile?.id || 0}
    />

    {/* Tag Edit Modal */}
    {editingTagsItem && (
      <TagEditModal
        item={editingTagsItem}
        isOpen={!!editingTagsItem}
        onClose={() => setEditingTagsItem(null)}
        onSave={handleSaveTags}
      />
    )}
    </CreatorLayout>
  );
}