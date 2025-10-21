import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  GripVertical,
  Settings,
  Upload,
  Star,
  Camera,
  Film,
  Play,
  Building,
  Calendar,
  ExternalLink
} from 'lucide-react';
import { VideoPlayer } from '@/components/portfolio/VideoPlayer';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import { ProfileImageUpload } from '@/components/profile/ProfileImageUpload';
import { queryClient } from '@/lib/queryClient';
import { EditPortfolioItemModal } from '@/components/director/EditPortfolioItemModal';
import DirectorLayout from "@/components/director/layout";

interface PortfolioItem {
  id: number;
  title: string;
  description?: string;
  videoUrl: string;
  thumbnailUrl?: string;
  imageUrl?: string;
  category: string;
  displayOrder: number;
  sortOrder?: number;
  isPublic: boolean;
  featured: boolean;
  clientName?: string;
  year?: number;
  creativeIntent?: string;
  technicalApproach?: string;
  creativeCategories?: string[];
  visualStyles?: string[];
}

interface DirectorProfile {
  id: number;
  userId: number;
  bio?: string;
  location?: string;
  dayRate?: number;
  availableForWork: boolean;
  experienceLevel?: string;
  photoUrl?: string;
  user: {
    id: number;
    name: string;
    email: string;
    profileImageUrl?: string;
  };
}

const categoryDisplayNames: Record<string, string> = {
  features: "Features",
  commercials: "Commercials", 
  music_videos: "Music Videos",
  short_films: "Short Films",
  documentaries: "Documentaries",
  social: "Social Content",
  stills: "Stills",
  press: "Press",
  other: "Other"
};

const formatCategoryName = (category: string) => {
  return categoryDisplayNames[category] || category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
};

export default function DirectorPortfolio() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);

  // Get current user's director profile
  const { data: directorProfile, isLoading: profileLoading } = useQuery<DirectorProfile>({
    queryKey: ["/api/director/profile"],
    enabled: !!user && user.role === 'director',
  });

  // Update local state when profile data loads - prioritize user.profileImageUrl
  React.useEffect(() => {
    const imageUrl = user?.profileImageUrl || directorProfile?.photoUrl;
    if (imageUrl) {
      setProfilePhotoUrl(imageUrl);
    }
  }, [directorProfile?.photoUrl, user?.profileImageUrl]);

  // Get portfolio items for current director
  const { data: portfolioItems = [], isLoading: portfolioLoading, error: portfolioError } = useQuery<PortfolioItem[]>({
    queryKey: [`/api/directors/${directorProfile?.id}/portfolio`],
    enabled: !!directorProfile?.id,
  });

  // Debug logging
  console.log('Director profile:', directorProfile);
  console.log('Portfolio items:', portfolioItems);
  console.log('Portfolio loading:', portfolioLoading);
  console.log('Portfolio error:', portfolioError);

  // Only show loading if profile is loading, or if portfolio is loading AND query is enabled
  if (profileLoading || (portfolioLoading && !!directorProfile?.id)) {
    return (
      <DirectorLayout>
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
      </DirectorLayout>
    );
  }

  if (!user || user.role !== 'director') {
    return (
      <DirectorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600 mb-6">You need to be logged in as a director to view this page.</p>
          <Button onClick={() => navigate('/login')}>
            Login
          </Button>
        </div>
      </DirectorLayout>
    );
  }

  if (!directorProfile) {
    return (
      <DirectorLayout>
        <div className="text-center py-16">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Profile Not Found</h1>
          <p className="text-gray-600 mb-6">Please complete your director profile to view your portfolio.</p>
          <Button onClick={() => navigate('/director/profile')}>
            Complete Profile
          </Button>
        </div>
      </DirectorLayout>
    );
  }

  // Debug logging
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

  return (
    <DirectorLayout>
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
            
            {directorProfile && directorProfile.id ? (
              <ProfileImageUpload
                talentType="director"
                talentId={directorProfile.id}
                talentName={user?.name || 'Director'}
                currentImageUrl={profilePhotoUrl}
                onImageUpdated={(newUrl) => {
                  setProfilePhotoUrl(newUrl);
                  // Invalidate React Query cache to refresh profile data
                  queryClient.invalidateQueries({ queryKey: ["/api/director/profile"] });
                  queryClient.invalidateQueries({ queryKey: ["/api/me"] });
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
                <Camera className="w-8 h-8 text-gray-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">No Portfolio Items Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Start building your portfolio by adding your best creative work
                </p>
                <Button>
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
                          
                          {item.thumbnailUrl || item.imageUrl ? (
                            <img
                              src={item.thumbnailUrl || item.imageUrl}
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
                                    <Building className="w-3 h-3" />
                                    <span>{item.clientName}</span>
                                  </div>
                                )}
                                {item.year && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>{item.year}</span>
                                  </div>
                                )}
                              </div>
                              <Badge variant="outline" className="text-xs">
                                {formatCategoryName(item.category)}
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </DialogTrigger>
                    
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="flex items-center justify-between">
                          <span>{item.title}</span>
                          {item.featured && (
                            <Badge variant="default">Featured</Badge>
                          )}
                        </DialogTitle>
                      </DialogHeader>
                      
                      <div className="space-y-6">
                        {/* Media */}
                        {item.videoUrl ? (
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
                        ) : item.imageUrl ? (
                          <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : null}
                        
                        {/* Project details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold mb-2">Project Details</h4>
                              <div className="space-y-2 text-sm">
                                {item.clientName && (
                                  <div className="flex items-center gap-2">
                                    <Building className="w-4 h-4 text-muted-foreground" />
                                    <span>Client: {item.clientName}</span>
                                  </div>
                                )}
                                {item.year && (
                                  <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-muted-foreground" />
                                    <span>Year: {item.year}</span>
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <Film className="w-4 h-4 text-muted-foreground" />
                                  <span>Category: {formatCategoryName(item.category)}</span>
                                </div>
                              </div>
                            </div>
                            
                            {item.description && (
                              <div>
                                <h4 className="font-semibold mb-2">Description</h4>
                                <p className="text-sm text-muted-foreground">{item.description}</p>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-4">
                            {item.creativeIntent && (
                              <div>
                                <h4 className="font-semibold mb-2">Creative Intent</h4>
                                <p className="text-sm text-muted-foreground">{item.creativeIntent}</p>
                              </div>
                            )}
                            
                            {item.technicalApproach && (
                              <div>
                                <h4 className="font-semibold mb-2">Technical Approach</h4>
                                <p className="text-sm text-muted-foreground">{item.technicalApproach}</p>
                              </div>
                            )}
                            
                            {(item.creativeCategories && item.creativeCategories.length > 0) && (
                              <div>
                                <h4 className="font-semibold mb-2">Creative Categories</h4>
                                <div className="flex flex-wrap gap-1">
                                  {item.creativeCategories.map((category, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {category}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {(item.visualStyles && item.visualStyles.length > 0) && (
                              <div>
                                <h4 className="font-semibold mb-2">Visual Styles</h4>
                                <div className="flex flex-wrap gap-1">
                                  {item.visualStyles.map((style, index) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {style}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm">
                            Edit Project
                          </Button>
                          {item.videoUrl && (
                            <Button size="sm">
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Open Video
                            </Button>
                          )}
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Portfolio Item Modal */}
      {directorProfile && (
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          talentId={directorProfile.id}
          talentType="director"
          onSuccess={() => {
            // Refresh the portfolio data
            window.location.reload();
          }}
        />
      )}
    </DirectorLayout>
  );
}