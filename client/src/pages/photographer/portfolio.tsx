import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import PhotographerLayout from '@/components/photographer/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { Plus, Camera, Eye, Edit2, Trash2, GripVertical, Star, Upload, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { apiRequest, queryClient } from '@/lib/queryClient';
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

interface PhotographerProfile {
  id: number;
  userId: number;
  bio?: string;
  specialty?: string[];
  experience?: string;
  photoUrl?: string;
}

interface PortfolioItem {
  id: number;
  photographerId: number;
  title: string;
  description?: string;
  category?: string;
  clientName?: string;
  year?: number;
  mediaUrls: {
    primary: string;
    thumbnail: string;
    gallery?: string[];
  };
  featured: boolean;
  displayOrder: number;
  createdAt: string;
}

const categoryDisplayNames: Record<string, string> = {
  'fashion': 'Fashion',
  'commercial': 'Commercial', 
  'editorial': 'Editorial',
  'portrait': 'Portrait',
  'wedding': 'Wedding',
  'event': 'Event',
  'product': 'Product',
  'food': 'Food',
  'architecture': 'Architecture',
  'landscape': 'Landscape',
  'other': 'Other'
};

// Sortable Portfolio Item Component
function SortablePortfolioItem({ 
  item, 
  photographerId, 
  onDelete,
  onToggleFeatured 
}: { 
  item: PortfolioItem; 
  photographerId: number;
  onDelete: (id: number) => void;
  onToggleFeatured: (id: number, featured: boolean) => void;
}) {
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
          <img
            src={item.mediaUrls.thumbnail || item.mediaUrls.primary}
            alt={item.title}
            className="w-full h-full object-cover"
          />
          {item.featured && (
            <Badge className="absolute top-2 left-2">Featured</Badge>
          )}
          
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
                  navigate(`/photographer/portfolio/edit/${item.id}`);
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
          <h3 className="font-semibold">{item.title}</h3>
          {item.description && (
            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{item.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            {item.clientName && (
              <Badge variant="secondary" className="text-xs">{item.clientName}</Badge>
            )}
            {item.year && (
              <Badge variant="outline" className="text-xs">{item.year}</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PhotographerPortfolio() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sortedItems, setSortedItems] = useState<PortfolioItem[]>([]);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Get photographer profile
  const { data: photographerProfile, isLoading: profileLoading } = useQuery<PhotographerProfile>({
    queryKey: ["/api/photographer/profile"],
    enabled: !!user && user.role === 'photographer',
  });

  // Get portfolio items
  const { data: portfolioResponse, isLoading: portfolioLoading, refetch } = useQuery<any>({
    queryKey: [`/api/photographers/${photographerProfile?.id}/portfolio`],
    enabled: !!photographerProfile?.id,
  });

  // Extract portfolio items from response  
  const portfolioItems: PortfolioItem[] = Array.isArray(portfolioResponse) ? portfolioResponse : 
                         Array.isArray(portfolioResponse?.portfolioItems) ? portfolioResponse.portfolioItems : 
                         [];

  // Update sorted items when portfolio items change
  React.useEffect(() => {
    if (portfolioItems.length > 0) {
      setSortedItems([...portfolioItems].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  }, [portfolioItems]);

  // Update local state when profile data loads
  React.useEffect(() => {
    if (user?.profileImageUrl) {
      setProfilePhotoUrl(user.profileImageUrl);
    }
  }, [user?.profileImageUrl]);

  // Reorder mutation - MOVED TO TOP BEFORE ANY EARLY RETURNS
  const reorderMutation = useMutation({
    mutationFn: async (items: { id: number; displayOrder: number }[]) => {
      if (!photographerProfile?.id) throw new Error('No photographer profile');
      return apiRequest('POST', `/api/photographers/${photographerProfile.id}/portfolio/reorder`, {
        items
      });
    },
    onSuccess: () => {
      if (photographerProfile?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerProfile.id}/portfolio`] });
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

  // Toggle featured mutation - MOVED TO TOP BEFORE ANY EARLY RETURNS
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ itemId, featured }: { itemId: number; featured: boolean }) => {
      if (!photographerProfile?.id) throw new Error('No photographer profile');
      return apiRequest('PATCH', `/api/photographers/${photographerProfile.id}/portfolio/${itemId}/featured`, {
        featured
      });
    },
    onSuccess: () => {
      if (photographerProfile?.id) {
        queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerProfile.id}/portfolio`] });
      }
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

  if (profileLoading || portfolioLoading) {
    return (
      <PhotographerLayout>
        <div className="space-y-6">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-1/3 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-64 bg-gray-300 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </PhotographerLayout>
    );
  }

  if (!user || user.role !== 'photographer') {
    return (
      <PhotographerLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">You need to be logged in as a photographer to view this page.</p>
          <Button onClick={() => navigate('/login')}>
            Login
          </Button>
        </div>
      </PhotographerLayout>
    );
  }

  if (!photographerProfile) {
    return (
      <PhotographerLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
          <p className="text-gray-600 mb-6">Please complete your photographer profile to view your portfolio.</p>
          <Button onClick={() => navigate('/photographer/profile/edit')}>
            Complete Profile
          </Button>
        </div>
      </PhotographerLayout>
    );
  }

  // Group portfolio items by category
  const portfolioByCategory = portfolioItems.reduce((acc, item) => {
    const category = item.category || 'other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, PortfolioItem[]>);

  // Get all categories that have items
  const categoriesWithItems = Object.keys(portfolioByCategory).filter(
    category => portfolioByCategory[category].length > 0
  );

  // Add 'all' as first option if there are multiple categories
  const allCategories = categoriesWithItems.length > 1 ? ['all', ...categoriesWithItems] : categoriesWithItems;

  // Filter sorted items based on selected category
  const filteredPortfolioItems = selectedCategory === 'all' 
    ? sortedItems 
    : sortedItems.filter(item => item.category === selectedCategory);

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
      await apiRequest('DELETE', `/api/photographers/${photographerProfile.id}/portfolio/${itemId}`);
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

  const formatCategoryName = (category: string) => {
    return categoryDisplayNames[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <PhotographerLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground mt-2">
              Manage your photography work and showcase your best shots
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href={`/portfolio/photographer/${photographerProfile?.id || ''}`}>
              <Button variant="outline">
                <Eye className="h-4 w-4 mr-2" />
                View Public Portfolio
              </Button>
            </Link>
            <Badge variant="outline" className="text-sm">
              {selectedCategory === 'all' ? portfolioItems.length : filteredPortfolioItems.length} Photo{(selectedCategory === 'all' ? portfolioItems.length : filteredPortfolioItems.length) !== 1 ? 's' : ''}
            </Badge>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add New Photo
            </Button>
          </div>
        </div>



        {/* Category Tabs */}
        {allCategories.length > 1 && (
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList>
              {allCategories.map((category) => (
                <TabsTrigger key={category} value={category}>
                  {formatCategoryName(category)}
                  {category !== 'all' && (
                    <Badge variant="secondary" className="ml-2">
                      {portfolioByCategory[category].length}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {/* Portfolio Grid */}
        {filteredPortfolioItems.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Camera className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold mb-2">No portfolio items yet</h3>
              <p className="text-gray-600 mb-4">
                Start showcasing your photography work by adding your first photo.
              </p>
              <Button onClick={() => setIsAddModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Photo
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
                    photographerId={photographerProfile?.id || 0}
                    onDelete={handleDeleteItem}
                    onToggleFeatured={handleToggleFeatured}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Add Portfolio Item Modal */}
        {photographerProfile && (
          <AddPortfolioItemModal
            isOpen={isAddModalOpen}
            onClose={() => setIsAddModalOpen(false)}
            talentId={photographerProfile?.id || 0}
            talentType="photographer"
            onSuccess={() => {
              // Force refetch portfolio data
              if (photographerProfile?.id) {
                queryClient.invalidateQueries({ queryKey: [`/api/photographers/${photographerProfile.id}/portfolio`] });
                queryClient.refetchQueries({ queryKey: [`/api/photographers/${photographerProfile.id}/portfolio`] });
              }
              refetch();
              setIsAddModalOpen(false);
              toast({
                title: 'Portfolio Updated',
                description: 'Your portfolio has been refreshed with the new item.',
              });
            }}
          />
        )}

        {/* Profile Image Upload Section - Moved to Bottom */}
        <Card className="border-l-4 border-l-blue-500 mt-8">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-sm">Profile Photo</h3>
                <Badge variant="outline" className="text-xs">Optional</Badge>
                <Badge variant="secondary" className="text-xs">Not Portfolio Item</Badge>
              </div>
            </div>
            <p className="text-xs text-gray-600 mb-3">
              This is your profile picture that appears in your public profile. Use "Add New Photo" above for portfolio items.
            </p>
            
            {photographerProfile?.id && (
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={profilePhotoUrl} alt="Profile Photo" />
                  <AvatarFallback className="text-xs">
                    {user?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'PH'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="compact-profile-upload"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      
                      const formData = new FormData();
                      formData.append('profileImage', file);
                      
                      try {
                        const response = await fetch(`/api/photographers/${photographerProfile.id}/profile-image`, {
                          method: 'POST',
                          body: formData,
                          credentials: 'include',
                        });
                        const result = await response.json();
                        if (result.photoUrl) {
                          setProfilePhotoUrl(result.photoUrl);
                          // Invalidate all relevant queries to update sidebar avatar
                          queryClient.invalidateQueries({ queryKey: ['/api/me'] });  // Auth/user data
                          queryClient.invalidateQueries({ queryKey: ['/api/photographer/profile'] });  // Profile hook
                          queryClient.invalidateQueries({ queryKey: ['/api/photographer/profile/current'] });  // Current profile
                          toast({
                            title: "Profile image updated",
                            description: "Your profile image has been uploaded and sidebar updated.",
                          });
                        }
                      } catch (error) {
                        toast({
                          title: "Upload failed",
                          description: "Please try again.",
                          variant: "destructive",
                        });
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7"
                    onClick={() => document.getElementById('compact-profile-upload')?.click()}
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Upload New
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PhotographerLayout>
  );
}