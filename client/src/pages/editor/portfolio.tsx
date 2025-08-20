import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { 
  Film, 
  Plus,
  Star,
  Play,
  Camera
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import EditorLayout from '@/components/editor/layout';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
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

const categoryDisplayNames: Record<string, string> = {
  commercial: "Commercial",
  music_video: "Music Video", 
  feature: "Feature",
  documentary: "Documentary",
  short_film: "Short Film",
  social_content: "Social Content",
  narrative: "Narrative",
  online_content: "Online Content",
  branded_content: "Branded Content",
  corporate: "Corporate",
  other: "Other"
};

const formatCategoryName = (category: string) => {
  return categoryDisplayNames[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
};

const EditorPortfolio: React.FC = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Portfolio</h1>
            <p className="text-muted-foreground mt-2">
              Manage your creative work and showcase your best projects
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="text-sm">
              {selectedCategory === 'all' ? portfolioItems.length : filteredPortfolioItems.length} Project{(selectedCategory === 'all' ? portfolioItems.length : filteredPortfolioItems.length) !== 1 ? 's' : ''}
            </Badge>
            <Button onClick={() => setIsAddModalOpen(true)}>
              Add New Project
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
                  queryClient.invalidateQueries({ queryKey: ['/api/me'] });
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

        {portfolioItems.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent className="space-y-4">
              <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
                <Film className="w-8 h-8 text-gray-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">No Portfolio Items Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Start building your portfolio by adding your best creative work
                </p>
                <Button onClick={() => setIsAddModalOpen(true)}>
                  Add Your First Project
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Category tabs */}
            {allCategories.length > 1 && (
              <div className="border-b">
                <nav className="flex space-x-8">
                  {allCategories.map((category) => {
                    const itemCount = category === 'all' 
                      ? portfolioItems.length 
                      : portfolioByCategory[category]?.length || 0;
                    const isActive = selectedCategory === category;
                    
                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`py-2 px-1 text-sm font-medium border-b-2 transition-colors ${
                          isActive
                            ? 'text-foreground border-primary'
                            : 'text-muted-foreground border-transparent hover:text-foreground hover:border-gray-300'
                        }`}
                      >
                        {category === 'all' ? 'All' : formatCategoryName(category)} ({itemCount})
                      </button>
                    );
                  })}
                </nav>
              </div>
            )}

            {/* Portfolio grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPortfolioItems
                .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.displayOrder - b.displayOrder)
                .map((item) => (
                  <Dialog key={item.id}>
                    <DialogTrigger asChild>
                      <Card className="cursor-pointer hover:shadow-lg transition-shadow group">
                        <div className="relative aspect-video bg-gray-100 overflow-hidden rounded-t-lg">
                          {item.featured && (
                            <Badge className="absolute top-2 left-2 z-10" variant="default">
                              Featured
                            </Badge>
                          )}
                          
                          {item.thumbnailUrl ? (
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-200 group-hover:bg-gray-300 transition-colors">
                              <Film className="w-12 h-12 text-gray-400" />
                            </div>
                          )}
                          
                          {item.videoUrl && (
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                              <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center">
                                <Play className="w-6 h-6 text-gray-900 ml-1" />
                              </div>
                            </div>
                          )}
                        </div>
                        
                        <CardContent className="p-4">
                          <div className="space-y-2">
                            <h3 className="font-semibold line-clamp-1">{item.title}</h3>
                            {item.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {item.description}
                              </p>
                            )}
                            
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-4">
                                {item.clientName && (
                                  <div className="flex items-center gap-1">
                                    <span>{item.clientName}</span>
                                  </div>
                                )}
                                {item.year && (
                                  <div className="flex items-center gap-1">
                                    <span>{item.year}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </DialogTrigger>
                    
                    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <span>{item.title}</span>
                          {item.featured && (
                            <Badge variant="default">Featured</Badge>
                          )}
                        </DialogTitle>
                      </DialogHeader>
                      
                      <div className="space-y-6">
                        {/* Media */}
                        {item.videoUrl && (
                          <div className="aspect-video bg-black rounded-lg overflow-hidden">
                            <VideoPlayer
                              url={item.videoUrl}
                              title={item.title}
                              className="w-full h-full"
                              controls={true}
                              autoplay={false}
                              muted={false}
                            />
                          </div>
                        )}
                        
                        {/* Project details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Project Details</h4>
                              <div className="space-y-2 text-sm">
                                {item.clientName && (
                                  <div className="flex items-center gap-2">
                                    <span>Client: {item.clientName}</span>
                                  </div>
                                )}
                                {item.year && (
                                  <div className="flex items-center gap-2">
                                    <span>Year: {item.year}</span>
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <span>Category: {item.category}</span>
                                </div>
                                {item.agencyName && (
                                  <div className="flex items-center gap-2">
                                    <span>Agency: {item.agencyName}</span>
                                  </div>
                                )}
                                {item.directorName && (
                                  <div className="flex items-center gap-2">
                                    <span>Director: {item.directorName}</span>
                                  </div>
                                )}
                                {item.role && (
                                  <div className="flex items-center gap-2">
                                    <span>Role: {item.role}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {item.description && (
                              <div>
                                <h4 className="font-semibold mb-2">Description</h4>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                ))}
            </div>
          </div>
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