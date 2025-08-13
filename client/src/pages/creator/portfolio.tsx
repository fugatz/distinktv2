import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { 
  Plus, 
  Eye, 
  Edit2, 
  Trash2, 
  Star,
  GripVertical,
  Play,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth';
import { queryClient } from '@/lib/queryClient';
import { apiRequest } from '@/lib/queryClient';
import CreatorLayout from '@/components/creator/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { tiktokDisplayAPI } from '@/utils/tiktok-share-kit';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { TikTokIntegration } from '@/components/creator/tiktok-integration';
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
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface CreatorPortfolioItem {
  id: number;
  creatorProfileId: number;
  title: string;
  description?: string;
  contentUrl: string;
  thumbnailUrl?: string;
  platform: string;
  contentType: string;
  viewCount?: number;
  engagementRate?: number;
  dateCreated?: string;
  featured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface SortablePortfolioItemProps {
  item: CreatorPortfolioItem;
  onDelete: (id: number) => void;
  onToggleFeatured: (id: number, featured: boolean) => void;
}

function SortablePortfolioItem({ item, onDelete, onToggleFeatured }: SortablePortfolioItemProps) {
  const [, navigate] = useLocation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card className="overflow-hidden group hover:shadow-lg transition-shadow cursor-move">
        <div className="relative aspect-video">
          {item.thumbnailUrl ? (
            <img
              src={item.thumbnailUrl}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Play className="h-12 w-12 text-white opacity-80" />
            </div>
          )}
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
          
          {/* Platform badge */}
          <Badge variant="secondary" className="absolute bottom-2 left-2">
            {item.platform}
          </Badge>
          
          {/* Drag Handle Indicator */}
          <div className="absolute top-2 right-2 bg-white/90 rounded p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <GripVertical className="h-5 w-5 text-gray-700" />
          </div>
          
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
            <div className="flex gap-2 pointer-events-auto">
              <Button
                size="sm"
                variant={item.featured ? "default" : "secondary"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFeatured(item.id, !item.featured);
                }}
                title={item.featured ? "Remove from featured" : "Mark as featured"}
              >
                <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/creator/portfolio/edit/${item.id}`);
                }}
              >
                <Edit2 className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Are you sure you want to delete this item?')) {
                    onDelete(item.id);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
        
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-lg line-clamp-1">{item.title}</h3>
            {item.engagementRate && (
              <Badge variant="outline">
                {(item.engagementRate * 100).toFixed(1)}% engagement
              </Badge>
            )}
          </div>
          {item.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {item.description}
            </p>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{item.contentType}</span>
            {item.viewCount && (
              <span>{item.viewCount.toLocaleString()} views</span>
            )}
          </div>
          {item.contentUrl && (
            <a 
              href={item.contentUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center text-sm text-primary hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              View on {item.platform} <ExternalLink className="h-3 w-3 ml-1" />
            </a>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function CreatorPortfolio() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [sortedItems, setSortedItems] = useState<CreatorPortfolioItem[]>([]);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch creator profile
  const { data: creatorProfile } = useQuery<any>({
    queryKey: [`/api/creator/profile/current`],
    enabled: !!user?.id && user.role === 'creator',
  });

  // Debug creator profile data
  React.useEffect(() => {
    if (creatorProfile) {
      console.log('🔍 Creator Profile Debug:', {
        creatorProfile,
        id: creatorProfile?.id,
        idType: typeof creatorProfile?.id,
        fullObject: JSON.stringify(creatorProfile, null, 2)
      });
    }
  }, [creatorProfile]);

  // Ensure creator ID is always a number for API calls
  const getValidCreatorId = () => {
    if (!creatorProfile?.id) return null;
    const id = typeof creatorProfile.id === 'string' ? parseInt(creatorProfile.id, 10) : creatorProfile.id;
    return isNaN(id) ? null : id;
  };

  // Update local state when profile data loads
  React.useEffect(() => {
    if (user?.profileImageUrl) {
      setProfilePhotoUrl(user.profileImageUrl);
    }
  }, [user?.profileImageUrl]);

  // Fetch portfolio items
  const { 
    data: portfolioItems = [], 
    isLoading, 
    refetch 
  } = useQuery<CreatorPortfolioItem[]>({
    queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`],
    enabled: !!creatorProfile?.id,
  });

  // Update sortedItems when portfolioItems changes
  useEffect(() => {
    if (Array.isArray(portfolioItems) && portfolioItems.length > 0) {
      setSortedItems([...portfolioItems].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  }, [portfolioItems]);

  // Get unique platforms for filtering
  const platforms = Array.isArray(portfolioItems) ? Array.from(new Set(portfolioItems.map((item: CreatorPortfolioItem) => item.platform))) : [];
  const allPlatforms = platforms.length > 1 ? ['all', ...platforms] : platforms;

  // Filter sorted items based on selected platform
  const filteredPortfolioItems = selectedPlatform === 'all' 
    ? sortedItems 
    : sortedItems.filter(item => item.platform === selectedPlatform);

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: async (items: { id: number; displayOrder: number }[]) => {
      return apiRequest('POST', `/api/creators/${creatorProfile?.id}/portfolio/reorder`, {
        items
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`] });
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
      return apiRequest('PATCH', `/api/creators/${creatorProfile?.id}/portfolio/${itemId}/featured`, {
        featured
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorProfile?.id}/portfolio`] });
      toast({
        title: 'Success',
        description: 'Featured status updated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update featured status',
        variant: 'destructive',
      });
    },
  });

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

  const handleDeleteItem = async (itemId: number) => {
    try {
      await apiRequest('DELETE', `/api/creators/portfolio/${itemId}`);
      toast({
        title: 'Success',
        description: 'Portfolio item deleted successfully',
      });
      refetch();
      // Also refresh stats
      queryClient.invalidateQueries({ queryKey: ['/api/creators/portfolio/stats'] });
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

  return (
    <CreatorLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground mt-2">
              Manage your content portfolio and showcase your best work
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href={getValidCreatorId() ? `/portfolio/creator/${getValidCreatorId()}` : '#'}>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                View Public Portfolio
              </Button>
            </Link>
            <Badge variant="outline" className="text-sm">
              {selectedPlatform === 'all' ? (Array.isArray(portfolioItems) ? portfolioItems.length : 0) : filteredPortfolioItems.length} Item{(selectedPlatform === 'all' ? (Array.isArray(portfolioItems) ? portfolioItems.length : 0) : filteredPortfolioItems.length) !== 1 ? 's' : ''}
            </Badge>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Content
            </Button>
          </div>
        </div>

        {/* Profile Image Upload Section */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold">Profile Photo</h2>
                <p className="text-sm text-muted-foreground">
                  Add a professional photo to your profile to help clients connect with your work
                </p>
              </div>
            </div>
            
            {creatorProfile && creatorProfile.id ? (
              <ProfileImageUpload
                talentType="creator"
                talentId={creatorProfile.id}
                talentName="Creator"
                currentImageUrl={profilePhotoUrl}
                onImageUpdated={(newUrl) => {
                  setProfilePhotoUrl(newUrl);
                  // Also invalidate user query to update sidebar
                  queryClient.invalidateQueries({ queryKey: ['/api/auth/current'] });
                  queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
                }}
              />
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>Loading profile data...</p>
                <p className="text-sm">Please wait a moment for your profile to initialize.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* TikTok Integration Section */}
        {creatorProfile && (
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold">TikTok Integration</h2>
                  <p className="text-sm text-muted-foreground">
                    Connect your TikTok account to automatically import your videos to your portfolio
                  </p>
                </div>
              </div>
              
              <div className="space-y-4">
                {getValidCreatorId() && (
                  <TikTokIntegration 
                    creatorId={getValidCreatorId()!}
                    onContentImported={() => {
                      refetch();
                      queryClient.invalidateQueries({ queryKey: ['/api/creators/portfolio/stats'] });
                    }}
                  />
                )}
                
                {/* TikTok Display API Button */}
                <div className="flex items-center gap-4 pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        // Initialize Display API if needed
                        await tiktokDisplayAPI.initialize();
                        
                        // Add TikTok content using Display API
                        const validId = getValidCreatorId();
                        if (!validId) {
                          throw new Error('Invalid creator ID');
                        }
                        console.log('🔍 Adding TikTok content for creator:', {
                          creatorProfileId: creatorProfile.id,
                          validId,
                          idType: typeof validId
                        });
                        await tiktokDisplayAPI.addTikTokContent(validId);
                        
                        toast({
                          title: 'TikTok Content Added',
                          description: 'Successfully imported your TikTok videos to portfolio',
                        });
                        
                        // Refresh portfolio data
                        refetch();
                        queryClient.invalidateQueries({ queryKey: ['/api/creators/portfolio/stats'] });
                      } catch (error) {
                        console.error('TikTok import failed:', error);
                        toast({
                          title: 'Import Failed',
                          description: 'Failed to import TikTok content. Please try again.',
                          variant: 'destructive',
                        });
                      }
                    }}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add TikTok Content
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Import your TikTok videos to your portfolio
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Platform Filter Tabs */}
        {allPlatforms.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {allPlatforms.map((platform) => (
              <Button
                key={platform}
                variant={selectedPlatform === platform ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPlatform(platform)}
              >
                {platform === 'all' ? 'All Platforms' : platform}
              </Button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-64 animate-pulse">
                <div className="h-full bg-muted" />
              </Card>
            ))}
          </div>
        ) : !Array.isArray(portfolioItems) || portfolioItems.length === 0 ? (
          <Card className="p-12 text-center">
            <CardContent>
              <h2 className="text-2xl font-semibold mb-2">No content yet</h2>
              <p className="text-muted-foreground mb-6">
                Start building your portfolio by adding your best content
              </p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Content
              </Button>
            </CardContent>
          </Card>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredPortfolioItems.map(item => item.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPortfolioItems.map((item) => (
                  <SortablePortfolioItem
                    key={item.id}
                    item={item}
                    onDelete={handleDeleteItem}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}


        
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => {
            console.log('Modal closing');
            setIsAddModalOpen(false);
          }}
          talentType="creator"
          talentId={creatorProfile?.id || 0}
          onSuccess={() => {
            console.log('Portfolio item added successfully');
            setIsAddModalOpen(false);
            refetch();
          }}
        />
        

      </div>
    </CreatorLayout>
  );
}