import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Camera, Film, Play, Building, Calendar, ExternalLink, X } from 'lucide-react';
import DirectorLayout from '@/components/director/layout';
import { AddPortfolioItemModal } from '@/components/director/AddPortfolioItemModal';

function transformVideoUrl(url: string): string {
  if (!url) return '';
  
  // Vimeo URLs
  if (url.includes('vimeo.com')) {
    // Extract video ID from various Vimeo URL formats
    const vimeoRegex = /(?:vimeo\.com\/(?:.*\/)?(?:video\/)?|player\.vimeo\.com\/video\/)(\d+)/;
    const match = url.match(vimeoRegex);
    if (match) {
      return `https://player.vimeo.com/video/${match[1]}?autoplay=1&title=0&byline=0&portrait=0`;
    }
  }
  
  // YouTube URLs
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    
    if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1].split('?')[0];
    } else if (url.includes('watch?v=')) {
      videoId = url.split('watch?v=')[1].split('&')[0];
    } else if (url.includes('embed/')) {
      videoId = url.split('embed/')[1].split('?')[0];
    }
    
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    }
  }
  
  // Return original URL if no transformation needed
  return url;
}

interface PortfolioItem {
  id: number;
  directorId: number;
  title: string;
  description?: string;
  category: string;
  imageUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  clientName?: string;
  year?: number;
  sortOrder: number;
  featured: boolean;
  creativeIntent?: string;
  technicalApproach?: string;
  clientContext?: string;
  directorRole?: string;
  budgetTier?: string;
  productionChallenges?: string;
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
  user: {
    id: number;
    name: string;
    email: string;
    profileImageUrl?: string;
  };
}

export default function DirectorPortfolio() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<PortfolioItem | null>(null);

  const { data: directorProfile } = useQuery<DirectorProfile>({
    queryKey: ['/api/directors/profile']
  });

  const { data: portfolioItems = [] } = useQuery<PortfolioItem[]>({
    queryKey: ['/api/directors/portfolio/items']
  });

  const formatCategoryName = (category: string) => {
    return category.charAt(0).toUpperCase() + category.slice(1).replace(/([A-Z])/g, ' $1');
  };

  // Group portfolio items by category
  const portfolioByCategory = portfolioItems.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, PortfolioItem[]>);

  // Get all categories that have items
  const availableCategories = Object.keys(portfolioByCategory);
  const allCategories = availableCategories.length > 1 ? ['all', ...availableCategories] : availableCategories;

  // Filter portfolio items based on selected category
  const filteredPortfolioItems = selectedCategory === 'all' 
    ? portfolioItems 
    : portfolioItems.filter(item => item.category === selectedCategory);

  return (
    <DirectorLayout>
      <div className="space-y-8">
        {/* Header */}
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
                .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.sortOrder - b.sortOrder)
                .map((item) => (
                  <Card 
                    key={item.id} 
                    className="cursor-pointer hover:shadow-lg transition-shadow group"
                    onClick={() => item.videoUrl && setSelectedVideo(item)}
                  >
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
                          <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center transform group-hover:scale-110 transition-transform">
                            <Play className="w-6 h-6 text-gray-900 ml-1" />
                          </div>
                        </div>
                      )}
                      
                      {item.videoUrl && (
                        <Badge className="absolute bottom-2 right-2 bg-black/80 text-white text-xs">
                          VIDEO
                        </Badge>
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
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Video Modal */}
      {selectedVideo && (
        <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] p-0">
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 z-50 bg-black/50 hover:bg-black/70 text-white"
                onClick={() => setSelectedVideo(null)}
              >
                <X className="h-4 w-4" />
              </Button>
              <div className="aspect-video bg-black">
                <iframe
                  src={transformVideoUrl(selectedVideo.videoUrl || '')}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  allowFullScreen
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-forms"
                />
              </div>
              <div className="p-4 bg-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">{selectedVideo.title}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      {selectedVideo.clientName && (
                        <span>{selectedVideo.clientName}</span>
                      )}
                      {selectedVideo.year && (
                        <span>{selectedVideo.year}</span>
                      )}
                    </div>
                  </div>
                  {selectedVideo.featured && (
                    <Badge variant="default">Featured</Badge>
                  )}
                </div>
                {selectedVideo.description && (
                  <p className="text-sm text-muted-foreground mt-2">
                    {selectedVideo.description}
                  </p>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Portfolio Item Modal */}
      {directorProfile && (
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          directorId={directorProfile.id}
        />
      )}
    </DirectorLayout>
  );
}