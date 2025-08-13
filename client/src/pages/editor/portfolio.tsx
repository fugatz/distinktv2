import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { 
  Film, 
  Eye, 
  Edit,
  Trash2,
  Plus,
  Star,
  ExternalLink,
  Grip
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import EditorLayout from '@/components/editor/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortablePortfolioItem } from '@/components/portfolio/SortablePortfolioItem';
import { apiRequest } from '@/lib/queryClient';

interface EditorProfile {
  id: number;
  userId: number;
  bio: string;
  location: string;
  website: string;
  experienceLevel: string;
  photoUrl?: string;
}

interface PortfolioItem {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: string;
  clientName?: string;
  agencyName?: string;
  year?: number;
  projectType?: string;
  durationSeconds?: number;
  directorName?: string;
  role?: string;
  softwareUsed?: string[];
  featured: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

const EditorPortfolio: React.FC = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Get current user's editor profile
  const { data: editorProfile, isLoading: profileLoading } = useQuery<EditorProfile>({
    queryKey: [`/api/editors/user/${user?.id}`],
    enabled: !!user && user.role === 'editor',
  });

  // Get portfolio items for current editor
  const { data: portfolioResponse, isLoading: portfolioLoading, error: portfolioError } = useQuery<{
    id: number;
    name: string;
    talentType: string;
    portfolioItems: PortfolioItem[];
  }>({
    queryKey: [`/api/editors/${editorProfile?.id}/portfolio`],
    enabled: !!editorProfile?.id,
  });

  const portfolioItems = portfolioResponse?.portfolioItems || [];

  // Update local state when profile data loads
  React.useEffect(() => {
    if (user?.profileImageUrl) {
      setProfilePhotoUrl(user.profileImageUrl);
    }
  }, [user?.profileImageUrl]);

  console.log('Editor profile:', editorProfile);
  console.log('Portfolio items:', portfolioItems);
  console.log('Portfolio loading:', portfolioLoading);
  console.log('Portfolio error:', portfolioError);

  // Reorder mutation
  const reorderMutation = useMutation({
    mutationFn: async (newItems: PortfolioItem[]) => {
      const reorderData = newItems.map((item, index) => ({
        id: item.id,
        displayOrder: index
      }));
      
      return apiRequest('POST', `/api/editors/${editorProfile?.id}/portfolio/reorder`, {
        items: reorderData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      toast({
        title: "Success",
        description: "Portfolio items reordered successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reorder portfolio items",
        variant: "destructive",
      });
    },
  });

  // Featured toggle mutation
  const toggleFeaturedMutation = useMutation({
    mutationFn: async ({ itemId, featured }: { itemId: number; featured: boolean }) => {
      return apiRequest('PATCH', `/api/editors/${editorProfile?.id}/portfolio/${itemId}/featured`, {
        featured
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      toast({
        title: "Success",
        description: "Portfolio item updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update portfolio item",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (itemId: number) => {
      return apiRequest('DELETE', `/api/editors/${editorProfile?.id}/portfolio/${itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
      toast({
        title: "Success",
        description: "Portfolio item deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete portfolio item",
        variant: "destructive",
      });
    },
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = portfolioItems.findIndex((item) => item.id.toString() === active.id);
      const newIndex = portfolioItems.findIndex((item) => item.id.toString() === over.id);

      const newItems = arrayMove(portfolioItems, oldIndex, newIndex);
      reorderMutation.mutate(newItems);
    }
  };

  const handleToggleFeatured = (itemId: number, currentFeatured: boolean) => {
    toggleFeaturedMutation.mutate({ itemId, featured: !currentFeatured });
  };

  const handleDelete = (itemId: number) => {
    if (window.confirm('Are you sure you want to delete this portfolio item?')) {
      deleteMutation.mutate(itemId);
    }
  };

  if (profileLoading || portfolioLoading) {
    return (
      <EditorLayout>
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
      </EditorLayout>
    );
  }

  if (!user || user.role !== 'editor') {
    return (
      <EditorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">You need to be logged in as an editor to view this page.</p>
          <Button onClick={() => navigate('/login')}>
            Login
          </Button>
        </div>
      </EditorLayout>
    );
  }

  if (!editorProfile) {
    return (
      <EditorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
          <p className="text-gray-600 mb-6">Please complete your editor profile to view your portfolio.</p>
          <Button onClick={() => navigate('/editor/profile')}>
            Complete Profile
          </Button>
        </div>
      </EditorLayout>
    );
  }

  if (portfolioError) {
    console.log('Portfolio Error:', portfolioError);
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

  // Filter portfolio items based on selected category
  const filteredPortfolioItems = selectedCategory === 'all' 
    ? portfolioItems 
    : portfolioItems.filter(item => item.category === selectedCategory);

  const handleItemAdded = () => {
    queryClient.invalidateQueries({ queryKey: [`/api/editors/${editorProfile?.id}/portfolio`] });
    setIsAddModalOpen(false);
  };

  return (
    <EditorLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Portfolio</h1>
            <p className="text-gray-600">Manage your editing portfolio and showcase your best work</p>
          </div>
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => navigate(`/portfolio/editor/${editorProfile.id}`)}
              className="flex items-center gap-2"
            >
              <Eye className="h-4 w-4" />
              View Public Portfolio
            </Button>
            <Button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-2 bg-[#6A8D8D] hover:bg-[#5A7D7D]"
            >
              <Plus className="h-4 w-4" />
              Add Edit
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
            
            {editorProfile && editorProfile.id ? (
              <ProfileImageUpload
                talentType="editor"
                talentId={editorProfile.id}
                talentName="Editor"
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

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Edits</CardTitle>
              <Film className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{portfolioItems.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Featured</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {portfolioItems.filter(item => item.featured).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <Badge variant="secondary">{categoriesWithItems.length}</Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{categoriesWithItems.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Public Portfolio</CardTitle>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/portfolio/editor/${editorProfile.id}`)}
                className="text-xs"
              >
                View Public
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Category Filter */}
        {allCategories.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {allCategories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={selectedCategory === category ? "bg-[#6A8D8D] hover:bg-[#5A7D7D]" : ""}
              >
                {category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)}
                <Badge variant="secondary" className="ml-2">
                  {category === 'all' ? portfolioItems.length : portfolioByCategory[category]?.length || 0}
                </Badge>
              </Button>
            ))}
          </div>
        )}

        {/* Portfolio Items */}
        {filteredPortfolioItems.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <Film className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No edits yet</h3>
              <p className="text-gray-600 mb-6">Start building your portfolio by adding your best editing work</p>
              <Button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-[#6A8D8D] hover:bg-[#5A7D7D]"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Edit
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
              items={filteredPortfolioItems.map(item => item.id.toString())}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPortfolioItems.map((item) => (
                  <SortablePortfolioItem
                    key={item.id}
                    item={item}
                    onToggleFeatured={handleToggleFeatured}
                    onDelete={handleDelete}
                    talentType="editor"
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Add Portfolio Item Modal */}
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          talentId={editorProfile.id}
          talentType="editor"
          onSuccess={handleItemAdded}
        />
      </div>
    </EditorLayout>
  );
};

export default EditorPortfolio;